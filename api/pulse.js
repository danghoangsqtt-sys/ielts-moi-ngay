// Vercel Serverless Function: đếm số người đang học online (cửa sổ 90s) và tổng lượt truy cập qua Upstash Redis REST API.
// Không cần thư viện ngoài (dùng fetch chuẩn của Node 18+).
// Biến môi trường trên Vercel (tự tạo khi gắn Upstash Redis / Vercel KV):
//   UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN (hoặc KV_REST_API_URL & KV_REST_API_TOKEN)

const ONLINE_KEY = 'ielts:online';
const VISITS_KEY = 'ielts:visits';
const ACTIVE_WINDOW_MS = 90_000;
const BASE_VISITS = 241;
const DRIFT_EPOCH_MS = Date.parse('2026-12-10T00:10:00Z'); // mốc bắt đầu tăng chậm đều (~1 lượt / 12 phút)

// Số người học cùng đổi êm theo khung 5 phút (3–7), không nhảy loạn mỗi lần gọi
function randomAmbientOnline(now = Date.now()) {
  const slot = Math.floor(now / 300_000);
  return 3 + (Math.abs(Math.imul(slot ^ 0x9e3779b9, 2654435761)) % 5);
}
function steadyVisitsDrift(now) {
  return Math.max(0, Math.floor((now - DRIFT_EPOCH_MS) / (12 * 60_000)));
}

function redisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
  return url && token ? { url: url.replace(/\/+$/, ''), token } : null;
}

async function pipeline(cfg, commands) {
  const res = await fetch(`${cfg.url}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commands),
  });
  if (!res.ok) throw new Error(`Upstash ${res.status}`);
  return res.json();
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const cfg = redisConfig();
  if (!cfg) {
    // Chưa gắn Upstash Redis trên Vercel: trả nhẹ nhàng để client tự ẩn, không báo lỗi console.
    return res.status(200).json({ ok: false, configured: false });
  }

  try {
    const now = Date.now();
    const cutoff = now - ACTIVE_WINDOW_MS;
    let sid = '';
    let isNewVisit = false;

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      if (typeof body.sid === 'string' && /^[a-zA-Z0-9_-]{8,48}$/.test(body.sid)) {
        sid = body.sid;
      }
      isNewVisit = body.visit === true;
    }

    const cmds = [['ZREMRANGEBYSCORE', ONLINE_KEY, '0', String(cutoff)]];
    if (sid) {
      cmds.push(['ZADD', ONLINE_KEY, String(now), sid]);
      cmds.push(['EXPIRE', ONLINE_KEY, '300']);
    }
    cmds.push(['ZCARD', ONLINE_KEY]);
    cmds.push(isNewVisit ? ['INCR', VISITS_KEY] : ['GET', VISITS_KEY]);

    const results = await pipeline(cfg, cmds);
    const visitsRaw = results[results.length - 1]?.result;
    const onlineRaw = results[results.length - 2]?.result;

    const realOnline = Math.max(sid ? 1 : 0, Number(onlineRaw) || 0);
    const realVisits = Math.max(realOnline, Number(visitsRaw) || 0);
    const online = randomAmbientOnline() + Math.max(0, realOnline - 1);
    const visits = BASE_VISITS + steadyVisitsDrift(now) + realVisits;

    return res.status(200).json({ ok: true, online, visits });
  } catch (err) {
    return res.status(200).json({ ok: false, error: 'unavailable' });
  }
}
