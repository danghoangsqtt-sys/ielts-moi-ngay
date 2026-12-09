// Cốt truyện Thế giới 3D (v1.37): chuỗi chương do Trưởng làng giao, tự soạn.
// Tiến độ chỉ tăng khi người học làm việc thật (thắng trận, thu phục, mở hòm bằng câu đố, nói chuyện đúng, rèn đồ).
// Thưởng chương là vàng, Linh Cầu, đá cường hoá; không cộng EXP hay chỉ số (EXP chỉ đến từ trận đánh, bài học).
// Lưu trong meta.rpg.story = { ch, prog, done: [id...] } (trường mới, máy cũ chưa có thì coi như chương 0).

export const STORY = [
  { id: 's1', em: '🌿', title: 'Tiếng gọi từ Đồng Cỏ', goal: 'Thắng 3 trận ở Đồng Cỏ',
    en: 'Slimes are eating our crops. Could you clear the meadow for us?', vi: 'Lũ slime đang ăn hết hoa màu. Cháu dọn giúp đồng cỏ được không?',
    ev: 'kill', zone: 'meadow', need: 3, reward: { gold: 40, orbs: 1 } },
  { id: 's2', em: '🗣️', title: 'Làm quen dân làng', goal: 'Hiểu đúng câu nói của 3 dân làng',
    en: 'A good explorer listens to people before anything else.', vi: 'Nhà thám hiểm giỏi luôn lắng nghe mọi người trước tiên.',
    ev: 'talk', need: 3, reward: { gold: 40, stones: 1 } },
  { id: 's3', em: '🔮', title: 'Người bạn đồng hành', goal: 'Thu phục 1 Linh thú',
    en: 'Nobody should travel alone. Find a creature that trusts you.', vi: 'Đừng đi một mình. Hãy tìm một sinh vật tin tưởng cháu.',
    ev: 'catch', need: 1, reward: { gold: 50, orbs: 2 } },
  { id: 's4', em: '🌲', title: 'Bóng ma trong rừng', goal: 'Thắng 3 trận ở Rừng Trúc Sương',
    en: 'Strange voices come from the misty forest at night.', vi: 'Ban đêm có tiếng lạ vọng ra từ khu rừng sương.',
    ev: 'kill', zone: 'mistforest', need: 3, reward: { gold: 60, orbs: 1, stones: 1 } },
  { id: 's5', em: '📦', title: 'Kho báu thất lạc', goal: 'Giải đố mở 2 hòm đồ',
    en: 'Old travellers hid their treasure behind riddles.', vi: 'Những lữ khách xưa giấu kho báu sau các câu đố.',
    ev: 'chest', need: 2, reward: { gold: 60, stones: 2 } },
  { id: 's6', em: '⚒️', title: 'Thép tốt cho đường xa', goal: 'Cường hoá thành công 1 món đồ',
    en: 'The castle walls are dangerous. Ask the blacksmith to sharpen your weapon.', vi: 'Tường thành rất nguy hiểm. Nhờ thợ rèn mài sắc vũ khí đi.',
    ev: 'forge', need: 1, reward: { gold: 70, orbs: 1 } },
  { id: 's7', em: '🏰', title: 'Thành Cổ đổ nát', goal: 'Thắng 4 trận ở Thành Cổ',
    en: 'Beyond the forest stands an ancient castle. Its guards never sleep.', vi: 'Sau khu rừng là toà thành cổ. Lính gác ở đó không bao giờ ngủ.',
    ev: 'kill', zone: 'oldcastle', need: 4, reward: { gold: 90, orbs: 2, stones: 2 } },
  { id: 's8', em: '🕯️', title: 'Ngọn lửa tím', goal: 'Thắng 3 trận ở Đền Bóng Tối',
    en: 'Purple fire burns in the temple. Something old is waking up.', vi: 'Lửa tím cháy trong đền. Một thứ cổ xưa đang thức dậy.',
    ev: 'kill', zone: 'darktemple', need: 3, reward: { gold: 110, orbs: 2, stones: 2 } },
  { id: 's9', em: '🐍', title: 'Xà Vương Ba Đầu', goal: 'Hạ Xà Vương Ba Đầu ở đấu trường Đền Bóng Tối',
    en: 'Only words spoken with courage can calm the Serpent King.', vi: 'Chỉ lời nói dũng cảm mới làm Xà Vương dịu lại.',
    ev: 'kill', mob: 'boss-naga', need: 1, reward: { gold: 200, orbs: 3, stones: 4 } },
];

export const storyOf = (r) => ({ ch: 0, prog: 0, done: [], ...(r.story || {}) });
export const curChapter = (r) => STORY[storyOf(r).ch] || null;

// Sự kiện từ trận đánh, hòm đồ, dân làng, thợ rèn. Trả về true nếu chương hiện tại vừa có tiến độ.
export function storyHit(r, ev, data = {}) {
  const s = storyOf(r), c = STORY[s.ch];
  if (!c || s.prog >= c.need || c.ev !== ev) return false;
  if (ev === 'kill' && c.zone && data.zone !== c.zone) return false;
  if (ev === 'kill' && c.mob && data.mob !== c.mob) return false;
  r.story = { ...s, prog: s.prog + 1 };
  return true;
}

export const rewardText = (w) => [w.gold && `+${w.gold} 🪙`, w.orbs && `+${w.orbs} 🔮`, w.stones && `+${w.stones} 💠`].filter(Boolean).join(' · ');
