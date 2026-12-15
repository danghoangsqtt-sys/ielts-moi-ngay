// Vercel Serverless Cron: Bắn tín hiệu Web Push đánh thức đúng giờ (4–6 lần/ngày, 07:00–22:00 giờ địa phương).
// Được gọi bởi Vercel Cron hoặc dịch vụ cron miễn phí (vd: cron-job.org mỗi 30 phút):
//   GET /api/push-cron?secret=<CRON_SECRET>  (hoặc Header: Authorization: Bearer <CRON_SECRET>)
//   Bắt buộc đặt CRON_SECRET trên Vercel; thiếu thì endpoint trả 503.
const { getConfig, redisCmd, sendWakePush, SUBS_KEY } = require('./push.js');

const EXTRA_VOCAB_SLOTS = ['10:30', '15:30', '21:15'];
const WINDOW_MIN = 35; // khớp trong cửa sổ ±35 phút kể từ mốc giờ hẹn (hợp cron chạy mỗi 30 phút)

function parseMin(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function localNow(tzOffsetMin) {
  const d = new Date(Date.now() + tzOffsetMin * 60_000);
  const ymd = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  const mins = d.getUTCHours() * 60 + d.getUTCMinutes();
  return { ymd, mins, hour: d.getUTCHours() };
}

function dueSlotFor(rec) {
  const { ymd, mins, hour } = localNow(rec.tzOffset ?? 420);
  if (hour < 7 || hour > 22) return null;
  const allSlots = [...(rec.times || ['08:00', '13:00', '20:00']), ...(rec.extraVocab !== false ? EXTRA_VOCAB_SLOTS : [])];
  for (const s of allSlots) {
    const diff = mins - parseMin(s);
    if (diff >= 0 && diff <= WINDOW_MIN) {
      return `${ymd}@${s}`;
    }
  }
  return null;
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const cfg = getConfig();
  if (!cfg) return res.status(200).json({ ok: false, configured: false });

  // Bắt buộc CRON_SECRET (v3.2.1 · ENH-16): thiếu biến môi trường thì từ chối hẳn, không mở công khai.
  const secret = (process.env.CRON_SECRET || '').trim();
  if (!secret) return res.status(503).json({ ok: false, error: 'cron_secret_not_configured' });
  const auth = req.headers.authorization || '';
  const qSecret = new URL(req.url, 'https://local').searchParams.get('secret') || '';
  if (auth !== `Bearer ${secret}` && qSecret !== secret) {
    return res.status(401).json({ ok: false, error: 'unauthorized' });
  }

  try {
    const raw = await redisCmd(cfg, ['HGETALL', SUBS_KEY]);
    if (!Array.isArray(raw) || !raw.length) {
      return res.status(200).json({ ok: true, checked: 0, sent: 0, removed: 0 });
    }

    let checked = 0;
    let sent = 0;
    let removed = 0;

    for (let i = 0; i < raw.length; i += 2) {
      const id = raw[i];
      let rec = null;
      try { rec = JSON.parse(raw[i + 1]); } catch { continue; }
      if (!rec?.endpoint) continue;
      checked++;

      const slotKey = dueSlotFor(rec);
      if (!slotKey) continue;

      // Chống bắn lặp cùng 1 khung giờ trong ngày (TTL 18 giờ)
      const dedupeKey = `ielts:push:sent:${id}:${slotKey}`;
      const claimed = await redisCmd(cfg, ['SET', dedupeKey, '1', 'EX', '64800', 'NX']);
      if (claimed !== 'OK') continue;

      const r = await sendWakePush(cfg, rec.endpoint);
      if (r.ok) {
        sent++;
      } else if (r.status === 404 || r.status === 410) {
        await redisCmd(cfg, ['HDEL', SUBS_KEY, id]);
        removed++;
      }
    }

    return res.status(200).json({ ok: true, checked, sent, removed });
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'cron_failed' });
  }
};
