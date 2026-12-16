// 3 mức chất lượng tự động dùng chung cho 3 thế giới game: 'low' | 'mid' | 'high'.
// Đoán theo máy lúc mở, rồi tự hạ 1 mức khi trung bình dưới 30 khung/giây trong 3 giây (không tự nâng lại trong phiên).
const ORDER = ['low', 'mid', 'high'];

export function guessQuality() {
  const mem = navigator.deviceMemory || 4;
  const cores = navigator.hardwareConcurrency || 4;
  const phone = Math.min(screen.width, screen.height) < 600;
  if (mem <= 3 || cores <= 4) return 'low';
  if (phone && (mem <= 6 || cores <= 6)) return 'mid';
  return 'high';
}

// pref: 'auto' hoặc một mức cố định (cài đặt cũ 'low' / 'high' vẫn dùng được)
export function startQuality(pref = 'auto') {
  return ORDER.includes(pref) ? pref : guessQuality();
}

export class FpsGuard {
  constructor(level, onDrop, { min = 30, window = 3000 } = {}) {
    this.level = level; this.onDrop = onDrop; this.min = min; this.win = window;
    this.t0 = 0; this.frames = 0; this.grace = 2500; // bỏ qua lúc mới nạp cảnh
  }
  tick(now) {
    if (!this.t0) { this.t0 = now; return; }
    this.frames++;
    const el = now - this.t0;
    if (el < this.win) return;
    const fps = (this.frames * 1000) / el;
    this.t0 = now; this.frames = 0;
    if (this.grace > 0) { this.grace -= el; return; }
    const i = ORDER.indexOf(this.level);
    if (fps < this.min && i > 0) { this.level = ORDER[i - 1]; this.onDrop?.(this.level, fps); }
  }
}

export const DPR_OF = { low: 1, mid: 1.25, high: 1.5 };
