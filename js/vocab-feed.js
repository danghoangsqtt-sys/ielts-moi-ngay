// Kho từ tự động (data/vocab, tạo bởi tools/vocab/build.mjs).
import { VB_START } from './balance.js';
import { all, getMeta, setMeta, settings } from './db.js';
import { cardId, importLesson, updateBadge } from './srs.js';
import { toast } from './utils.js';

let VB = null;
let feeding = false;

export async function vbIndex() {
  if (!VB) { const r = await fetch('./data/vocab/index.json'); if (!r.ok) throw new Error(r.status); VB = await r.json(); }
  return VB;
}
export const vbStartFor = (tier) => (VB_START.find(([, t]) => tier >= t) || ['A1'])[0];
export async function feedState(tier = 0) { return (await getMeta('feed', null)) || { start: vbStartFor(tier), chunk: -1 }; }

export async function autoFeed(quiet = true, tier = 0) {
  if (feeding) return 0; feeding = true;
  try {
    const s = await settings(); if (!s.newPerDay) return 0;
    const cards = await all('cards'); const unseen = cards.filter((c) => !c.seen).length;
    if (unseen >= s.newPerDay) return 0;
    const idx = await vbIndex(); const have = new Set(cards.map((c) => c.id)); const st = await feedState(tier);
    let i = st.chunk >= 0 ? st.chunk : Math.max(0, idx.chunks.findIndex((c) => c.lv === st.start));
    let need = s.newPerDay - unseen; let added = 0;
    while (need > 0 && i < idx.chunks.length) {
      const ch = idx.chunks[i]; const r = await fetch(ch.file); if (!r.ok) break;
      const vocab = []; const collocations = [];
      for (const [w, pos, ipa, vi, ex, exvi, img, col] of await r.json()) {
        if (need <= 0) break;
        const vid = cardId('vocab', w);
        const collocs = col ? [{ phrase: col[0], vi: col[1] || '', ex: col[2] || '' }] : [];
        if (!have.has(vid)) { have.add(vid); vocab.push({ word: w, pos, ipa, meaning: vi, level: ch.lv, example: ex, example_vi: exvi, collocs, img }); need--; }
        const cid = col ? cardId('colloc', col[0]) : '';
        if (col && need > 0 && !have.has(cid)) { have.add(cid); collocations.push({ phrase: col[0], meaning: col[1], level: ch.lv, example: col[2], img }); need--; }
      }
      if (vocab.length || collocations.length) added += (await importLesson({ lesson: `Kho từ ${ch.lv} · phần ${ch.part}`, vocab, collocations })).cards;
      if (need > 0) i++;
    }
    await setMeta('feed', { ...st, chunk: i });
    if (added) { updateBadge(); if (!quiet) toast(`Đã thêm ${added} thẻ mới từ Kho từ`); }
    return added;
  } catch (e) { console.warn('Chưa tải được Kho từ', e); return 0; } finally { feeding = false; }
}

export async function feedInfo(tier = 0) {
  try {
    const idx = await vbIndex(); const st = await feedState(tier);
    const i = st.chunk >= 0 ? Math.min(st.chunk, idx.chunks.length - 1) : Math.max(0, idx.chunks.findIndex((c) => c.lv === st.start));
    const ch = idx.chunks[i]; const ofLv = idx.chunks.filter((c) => c.lv === ch.lv).length;
    return { idx, st, ch, ofLv, done: st.chunk >= idx.chunks.length };
  } catch { return null; }
}
