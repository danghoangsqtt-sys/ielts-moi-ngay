// Dân làng ở Thế giới 3D: mỗi người nói một câu tiếng Anh mỗi ngày (câu tự soạn).
// Người học chọn đúng nghĩa (hoặc nói lại câu) thì nhận chút vàng + 1 EXP Nghe, mỗi người 1 lần/ngày.
// path: các điểm đi dạo; không có path thì đứng yên. idle: hoạt ảnh khi đứng.
export const TALKERS = [
  {
    id: 'guard', name: 'Lính gác Minh', em: '🛡️', cls: 'knight', x: 2.6, z: -8.6, keep: ['1H_Sword', 'Round_Shield'], idle: 'Block',
    lines: [
      { en: 'Stay on the path, and keep your eyes open.', vi: 'Đi đúng đường và luôn để ý xung quanh nhé.' },
      { en: 'The meadow is calm in the morning.', vi: 'Đồng cỏ yên bình vào buổi sáng.' },
      { en: 'Could you show me your pass, please?', vi: 'Bạn cho tôi xem giấy thông hành được không?' },
      { en: "It's getting dark, so be careful out there.", vi: 'Trời sắp tối rồi, ngoài đó cẩn thận nhé.' },
    ],
  },
  {
    id: 'lan', name: 'Cô Lan', em: '🧺', cls: 'rogue', x: -1.2, z: -1.0, keep: [], path: [[-1.2, -1.0], [1.6, -6.4], [-2.4, -7.4], [0.8, 4.6]],
    lines: [
      { en: 'I usually go to the market on Sunday mornings.', vi: 'Tôi thường đi chợ vào sáng Chủ nhật.' },
      { en: 'Would you like a cup of tea?', vi: 'Bạn có muốn một tách trà không?' },
      { en: 'My brother is studying to become a doctor.', vi: 'Anh trai tôi đang học để trở thành bác sĩ.' },
      { en: "I'm looking forward to the festival next week.", vi: 'Tôi đang mong tới lễ hội tuần sau.' },
    ],
  },
  {
    id: 'farmer', name: 'Bác Tư', em: '🌾', cls: 'barbarian', x: 10.2, z: -24.6, keep: [], path: [[10.2, -24.6], [9.4, -27.8], [11.6, -26.8]],
    lines: [
      { en: 'The rain came just in time for the rice fields.', vi: 'Mưa đến vừa kịp cho ruộng lúa.' },
      { en: 'Hard work pays off in the end.', vi: 'Chăm chỉ thì cuối cùng sẽ được đền đáp.' },
      { en: 'We harvest the wheat at the end of summer.', vi: 'Chúng tôi gặt lúa mì vào cuối mùa hè.' },
      { en: 'Could you give me a hand with these logs?', vi: 'Bạn giúp tôi một tay với mấy khúc gỗ này được không?' },
    ],
  },
  {
    id: 'bard', name: 'Nhạc công An', em: '🎵', cls: 'mage', x: -8.4, z: -16.8, keep: ['Spellbook_open'], idle: 'Cheer', idleSpeed: 0.55,
    lines: [
      { en: 'Music helps me remember new words.', vi: 'Âm nhạc giúp tôi nhớ từ mới.' },
      { en: 'Every song tells a different story.', vi: 'Mỗi bài hát kể một câu chuyện khác nhau.' },
      { en: 'Practise a little every day, and you will improve.', vi: 'Luyện một chút mỗi ngày là bạn sẽ tiến bộ.' },
      { en: 'Speak slowly and clearly, and people will listen.', vi: 'Nói chậm và rõ, mọi người sẽ lắng nghe.' },
    ],
  },
  {
    id: 'ranger', name: 'Thợ săn Vy', em: '🏹', cls: 'rogue_hooded', x: 3.2, z: -44.2, keep: ['1H_Crossbow'],
    lines: [
      { en: 'The forest is beautiful, but it can be dangerous.', vi: 'Khu rừng rất đẹp nhưng có thể nguy hiểm.' },
      { en: 'Spiders hide in the mist, so watch your step.', vi: 'Nhện trốn trong sương, nên coi chừng bước chân.' },
      { en: 'I have lived near these woods for ten years.', vi: 'Tôi đã sống gần khu rừng này mười năm.' },
      { en: 'If you get lost, follow the stream back to the village.', vi: 'Nếu lạc đường, hãy theo con suối về làng.' },
    ],
  },
];

// Câu hôm nay của một người (đổi mỗi ngày)
export function lineOf(t, date = new Date()) {
  const day = Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 86400000);
  return t.lines[day % t.lines.length];
}
