// Gói bài soạn sẵn cho Luyện tập (không cần nhập):
// - Gói Đọc (v1.32): 30 bài A2 → B2 trong data/reading/*.json
// - Gói Nghe (v1.34): 30 bài hội thoại / bài nói A2 → B2 trong data/listening/*.json, đọc bằng giọng máy, có chép chính tả
// Bài chỉ được ghi vào kho `texts` khi người học nộp bài (giữ điểm tốt nhất, ngày nhận thưởng); nội dung luôn lấy từ gói.
// Dạng câu: mcq (chọn đáp án), tfng (True/False/Not Given), short (trả lời ngắn, gõ chữ), match (đoạn nào), dict (nghe một câu rồi chép lại).
const LEVELS = ['A2', 'B1', 'B2'];
export const PACK_NAME = { reading: 'Gói Đọc', listening: 'Gói Nghe' };
const PACKS = {};

export async function textPack(kind = 'reading') {
  if (PACKS[kind]) return PACKS[kind];
  const out = [];
  for (const lv of LEVELS) {
    try {
      const d = await (await fetch(`./data/${kind}/${lv.toLowerCase()}.json`)).json();
      for (const p of d.passages) out.push({ ...p, text: p.text ?? (p.lines || []).join('\n'), kind, level: d.level, lesson: `${PACK_NAME[kind]} · ${d.level}`, pack: true });
    } catch { /* thiếu tệp (offline lần đầu): bỏ qua */ }
  }
  return (PACKS[kind] = out);
}
export const readingPack = () => textPack('reading');

// Ghép tiến độ đã lưu (điểm tốt nhất, lần làm cuối) vào bài trong gói
export const withProgress = (p, saved) => (saved ? { ...p, best: saved.best, lastScore: saved.lastScore, lastDone: saved.lastDone, rewardDay: saved.rewardDay } : p);

// Bài tiếp theo nên làm: bài đầu tiên chưa làm, theo thứ tự A2 → B2
export async function packNext(kind, texts) {
  const done = new Set(texts.filter((t) => t.best != null).map((t) => t.id));
  return (await textPack(kind)).find((p) => !done.has(p.id)) || null;
}
export const readingNext = (texts) => packNext('reading', texts);

// Lời hội thoại "Tên: câu nói" → [{ who, text, g }] (g: giọng nữ/nam theo speakers)
export function dialogLines(t) {
  return String(t.text || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = l.match(/^([A-Z][\w .'-]{0,24}):\s+(.*)$/);
    return m ? { who: m[1], text: m[2], g: t.speakers?.[m[1]] || 'f' } : { who: '', text: l, g: 'f' };
  });
}

export const Q_TYPE = { mcq: 'Chọn đáp án', tfng: 'True / False / Not Given', short: 'Trả lời ngắn', match: 'Đoạn nào?', dict: 'Chép chính tả' };
