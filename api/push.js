// Vercel Serverless Function: Đăng ký / huỷ Web Push (VAPID) lưu vào Upstash Redis (Phase 9B · v1.54.0).
// Chỉ lưu PushSubscription + khung giờ nhắc — KHÔNG lưu từ vựng hay dữ liệu học tập lên server.
// Biến môi trường cần có trên Vercel:
//   UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN (đã dùng chung với api/pulse.js)
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY (sinh bằng: node tools/gen-vapid.mjs)
const crypto = require('node:crypto');

const SUBS_KEY = 'ielts:push:subs';

function getConfig() {
  const redisUrl = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '').replace(/\/+$/, '');
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
  const pub = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const priv = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const subject = (process.env.VAPID_SUBJECT || 'mailto:ielts-moi-ngay@dhsystem.local').trim();
  if (!redisUrl || !redisToken || !pub || !priv) return null;
  return { redisUrl, redisToken, pub, priv, subject };
}

async function redisCmd(cfg, cmd) {
  const res = await fetch(`${cfg.redisUrl}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.redisToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify([cmd]),
  });
  if (!res.ok) throw new Error(`Upstash ${res.status}`);
  const j = await res.json();
  return j?.[0]?.result;
}

function subIdOf(endpoint) {
  return crypto.createHash('sha256').update(String(endpoint)).digest('base64url').slice(0, 24);
}

function makeVapidJwt(cfg, endpoint) {
  const pubBuf = Buffer.from(cfg.pub, 'base64url');
  if (pubBuf.length !== 65 || pubBuf[0] !== 0x04) throw new Error('Invalid VAPID_PUBLIC_KEY');
  const x = pubBuf.subarray(1, 33).toString('base64url');
  const y = pubBuf.subarray(33, 65).toString('base64url');
  const key = crypto.createPrivateKey({
    key: { kty: 'EC', crv: 'P-256', x, y, d: cfg.priv },
    format: 'jwk',
  });
  const aud = new URL(endpoint).origin;
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
  const h = Buffer.from(JSON.stringify({ typ: 'JWT', alg: 'ES256' })).toString('base64url');
  const p = Buffer.from(JSON.stringify({ aud, exp, sub: cfg.subject })).toString('base64url');
  const sig = crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  return `${h}.${p}.${sig}`;
}

async function sendWakePush(cfg, endpoint) {
  const jwt = makeVapidJwt(cfg, endpoint);
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `vapid t=${jwt}, k=${cfg.pub}`,
      TTL: '3600',
      Urgency: 'normal',
      'Content-Length': '0',
    },
  });
  return { status: res.status, ok: res.ok };
}

// v3.2.1 (ENH-16): chỉ nhận endpoint của dịch vụ push trình duyệt đã biết (Chrome/Edge/Firefox/Safari/Windows),
// chặn trang khác gọi vào, giới hạn tần suất theo IP và chỉ cho bắn thử 1 lần/phút mỗi đăng ký.
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^android\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/,
  /(^|\.)notify\.windows\.com$/, /^web\.push\.apple\.com$/, /(^|\.)push\.apple\.com$/];
function validEndpoint(endpoint) {
  try {
    const u = new URL(endpoint);
    return u.protocol === 'https:' && !u.port && PUSH_HOSTS.some((re) => re.test(u.hostname)) && endpoint.length <= 1024;
  } catch { return false; }
}
function isCrossSite(req) {
  return String(req.headers?.['sec-fetch-site'] || '').toLowerCase() === 'cross-site';
}
function clientIp(req) {
  return String(req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim().slice(0, 64);
}
// Đếm số lần gọi trong cửa sổ `windowSec`; true nếu còn trong hạn mức. Redis lỗi thì cho qua (không chặn người dùng thật).
async function rateOk(cfg, key, limit, windowSec) {
  try {
    const n = await redisCmd(cfg, ['INCR', key]);
    if (n === 1) await redisCmd(cfg, ['EXPIRE', key, String(windowSec)]);
    return n <= limit;
  } catch { return true; }
}

function validTime(t) {
  return typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
}

async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const cfg = getConfig();
  if (req.method === 'GET') {
    if (!cfg) return res.status(200).json({ ok: true, configured: false });
    return res.status(200).json({ ok: true, configured: true, publicKey: cfg.pub });
  }

  if (!cfg) {
    return res.status(200).json({ ok: false, configured: false, error: 'vapid_not_configured' });
  }
  if (isCrossSite(req)) return res.status(403).json({ ok: false, error: 'forbidden_origin' });
  if (!(await rateOk(cfg, `ielts:rl:push:${clientIp(req)}`, 20, 600))) {
    return res.status(429).json({ ok: false, error: 'rate_limited' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const endpoint = body?.subscription?.endpoint || body?.endpoint || '';
    if (!endpoint || !validEndpoint(endpoint)) {
      return res.status(400).json({ ok: false, error: 'invalid_endpoint' });
    }
    const id = subIdOf(endpoint);

    if (req.method === 'DELETE') {
      await redisCmd(cfg, ['HDEL', SUBS_KEY, id]);
      return res.status(200).json({ ok: true, removed: true });
    }

    if (req.method !== 'POST') {
      return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }

    const times = Array.isArray(body.times) && body.times.length === 3 && body.times.every(validTime)
      ? body.times
      : ['08:00', '13:00', '20:00'];
    const tzOffset = Number.isFinite(+body.tzOffset) ? Math.max(-720, Math.min(840, Math.round(+body.tzOffset))) : 420;
    const extraVocab = body.extraVocab !== false;

    const record = { endpoint, times, tzOffset, extraVocab, updatedAt: Date.now() };
    await redisCmd(cfg, ['HSET', SUBS_KEY, id, JSON.stringify(record)]);

    // Nếu gọi kèm ?test=1 thì bắn ngay 1 tín hiệu Web Push đánh thức về máy
    const isTest = (req.url || '').includes('test=1') || body.test === true;
    if (isTest) {
      if (!(await rateOk(cfg, `ielts:rl:pushtest:${id}`, 1, 60))) {
        return res.status(429).json({ ok: false, error: 'rate_limited' });
      }
      const r = await sendWakePush(cfg, endpoint);
      if (r.status === 404 || r.status === 410) {
        await redisCmd(cfg, ['HDEL', SUBS_KEY, id]);
        return res.status(200).json({ ok: false, error: 'subscription_expired', status: r.status });
      }
      return res.status(200).json({ ok: r.ok, tested: true, status: r.status });
    }

    return res.status(200).json({ ok: true, id, times, extraVocab });
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'push_error' });
  }
}

module.exports = handler;
module.exports.getConfig = getConfig;
module.exports.redisCmd = redisCmd;
module.exports.sendWakePush = sendWakePush;
module.exports.SUBS_KEY = SUBS_KEY;
module.exports.validEndpoint = validEndpoint;
