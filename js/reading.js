// Gói Đọc: 30 bài đọc soạn sẵn A2 → B2 (data/reading/*.json), không cần nhập.
// Bài chỉ được ghi vào kho `texts` khi người học nộp bài (giữ điểm tốt nhất, ngày nhận thưởng); nội dung luôn lấy từ gói.
// Dạng câu: mcq (chọn đáp án), tfng (True/False/Not Given), short (trả lời ngắn, gõ chữ), match (đoạn nào chứa thông tin).
const LEVELS = ['A2', 'B1', 'B2'];
const FILES = LEVELS.map((l) => `./data/reading/${l.toLowerCase()}.json`);
let PACK = null;

export async function readingPack() {
  if (PACK) return PACK;
  const out = [];
  for (const f of FILES) {
    try {
      const d = await (await fetch(f)).json();
      for (const p of d.passages) out.push({ ...p, kind: 'reading', level: d.level, lesson: `Gói Đọc · ${d.level}`, pack: true });
    } catch { /* thiếu tệp (offline lần đầu): bỏ qua */ }
  }
  return (PACK = out);
}

// Ghép tiến độ đã lưu (điểm tốt nhất, lần làm cuối) vào bài trong gói
export const withProgress = (p, saved) => (saved ? { ...p, best: saved.best, lastScore: saved.lastScore, lastDone: saved.lastDone, rewardDay: saved.rewardDay } : p);

// Bài tiếp theo nên đọc: bài đầu tiên chưa làm, theo thứ tự A2 → B2
export async function readingNext(texts) {
  const done = new Set(texts.filter((t) => t.best != null).map((t) => t.id));
  return (await readingPack()).find((p) => !done.has(p.id)) || null;
}

export const Q_TYPE = { mcq: 'Chọn đáp án', tfng: 'True / False / Not Given', short: 'Trả lời ngắn', match: 'Đoạn nào?' };
