// v3.17.0: Bộ chiêu Q/W/E/R của Lữ khách Starglade cho chế độ "Chơi giải trí" của Thế giới 3D.
// Tên và kiểu chiêu lấy từ bộ Lữ khách của Starglade (tác giả kevintngo, cùng nhóm tác giả với app).
// Chiêu tốn ⚡ Năng lượng, mà Năng lượng chỉ có khi trả lời đúng câu từ vựng: không có nút tự cộng điểm.
//
// kind:
//   bolt   gây sát thương, quái chậm lại (đòn phản công kế tiếp yếu 40%)
//   zone   vòng phép gây sát thương nhẹ, quái chậm lại
//   heal   vòng hồi máu cho mình
//   shield khiên chặn trọn một đòn phản công, nổ trả 50% sát thương khi vỡ
//   vault  lướt qua: né đòn phản công kế tiếp, câu đúng tiếp theo chắc chắn chí mạng
//   beam   (R) tia lớn, sát thương mạnh nhiều nhịp
//   circle (R) đập vòng lớn, sát thương mạnh, quái choáng (bỏ lượt phản công)
//   leap   (R) nhảy bổ xuống, sát thương mạnh, quái choáng
//   bloom  (R) hồi 35% máu và đánh vào quái

export const EN_MAX = 5;     // Năng lượng tối đa
export const ULT_NEED = 4;   // số câu đúng trong trận để mở chiêu R

// cost: Năng lượng, cd: giây hồi chiêu (R không tốn Năng lượng mà cần ULT_NEED câu đúng)
const K = (key, name, en, em, kind, cost, cd, desc) => ({ key, name, en, em, kind, cost, cd, desc });

// Bộ chiêu thật của từng Lữ khách trong Starglade (formation.js), icon cắt từ art/start/moves.webp
// và flight.webp → assets/sg/skills/<id>.webp (dải 4 ô Q W E R). Lữ khách "tavi" trong app là nhân vật "pip" (Tavi) của Starglade.
export const PILOT_KITS = {
  sola: { color: '#ffd36e', kit: [
    K('Q', 'Tia Lumen', 'Lumen Bolt', '☀️', 'bolt', 1, 3, 'Phóng tia sáng xuyên qua lính, quái chậm lại.'),
    K('W', 'Mặt Đồng Hồ Trưa', 'Noon Dial', '🌞', 'zone', 2, 7, 'Vẽ vòng nắng, sau một nhịp bùng lên và làm chậm quái.'),
    K('E', 'Lướt Sáng', 'Glide', '💨', 'vault', 2, 9, 'Lướt né đòn kế tiếp, câu đúng sau đó chắc chắn chí mạng.'),
    K('R', 'Giáo Bình Minh', 'Dawn Lance', '🔆', 'beam', 0, 0, 'Giữ một tia sáng lớn thiêu đốt cả đường thẳng.'),
  ] },
  kiri: { color: '#7fd6ff', kit: [
    K('Q', 'Lưỡi Gió', 'Wind Shear', '🌪️', 'bolt', 1, 3, 'Tung lưỡi gió hình trăng khuyết, nảy qua tường rồi chém quái.'),
    K('W', 'Gió Ngược', 'Crosswind', '🛡️', 'shield', 2, 8, 'Khiên gió chặn trọn đòn phản công kế tiếp.'),
    K('E', 'Vượt Sườn Núi', 'Ridge Vault', '🤸', 'vault', 2, 8, 'Vượt tường thấp, né đòn, câu đúng sau đó chí mạng.'),
    K('R', 'Phá Bão', 'Stormbreak', '⚡', 'leap', 0, 0, 'Cưỡi cơn bão lao tới, sóng chấn động làm quái choáng.'),
  ] },
  tavi: { color: '#ff9a3c', kit: [
    K('Q', 'Pháo Hiệu', 'Signal Flare', '🎆', 'bolt', 1, 3, 'Bắn pháo sáng nổ vào quái đầu tiên.'),
    K('W', 'Bẫy Lò Xo', 'Spring Snare', '🌀', 'zone', 2, 7, 'Cuộn lò xo dưới đường, quái giẫm phải bị chậm lại.'),
    K('E', 'Lăn Áp Suất', 'Pressure Roll', '⚙️', 'vault', 2, 9, 'Lăn tới né đòn kế tiếp, xả một luồng áp suất.'),
    K('R', 'Mưa Pháo Sáng', 'Flare Barrage', '🔥', 'beam', 0, 0, 'Ba quả pháo sáng nổ dọc một đường, thiêu đốt quái.'),
  ] },
  vela: { color: '#b48cff', kit: [
    K('Q', 'Vòng Hồi', 'Return Arc', '💫', 'bolt', 1, 3, 'Ném chiếc vòng bay đi rồi quay về, trúng quái hai lần.'),
    K('W', 'Nút Quỹ Đạo', 'Orbit Knot', '🪐', 'zone', 2, 7, 'Thắt hai dải lụa quanh một điểm, kéo quái vào và làm chậm.'),
    K('E', 'Bước Lụa', 'Ribbon Step', '🎀', 'vault', 2, 9, 'Lộn qua tường thấp, né đòn kế tiếp.'),
    K('R', 'Xoắn Kép', 'Double Helix', '🌌', 'beam', 0, 0, 'Tháo cả hai dải lụa thành xoắn trọng lực, sát thương nhiều nhịp.'),
  ] },
  luma: { color: '#ff7a8a', kit: [
    K('Q', 'Phi Tiêu Giấy', 'Folded Dart', '🎯', 'bolt', 1, 3, 'Phóng phi tiêu giấy thẳng tới, quái chậm lại.'),
    K('W', 'Ấn Từ Bi', 'Mercy Seal', '📜', 'heal', 2, 8, 'Mở ấn giấy, hồi máu cho mình trong vòng tròn.'),
    K('E', 'Bẫy Tơ', 'Silk Snare', '🕸️', 'zone', 2, 7, 'Kéo căng sợi tơ trên mặt đất, quái bị giữ chân.'),
    K('R', 'Cánh Én Về Nhà', 'Homeward Flight', '🕊️', 'bloom', 0, 0, 'Thả đàn én giấy: hồi nhiều máu và đánh mạnh vào quái.'),
  ] },
  tarn: { color: '#f08a4b', kit: [
    K('Q', 'Vệt Đỏ', 'Red Trail', '🍂', 'bolt', 1, 3, 'Chiếc lá tuyết tùng găm vào quái, làm chậm.'),
    K('W', 'Da Vỏ Cây', 'Barkskin', '🪵', 'shield', 2, 8, 'Khiên vỏ cây chặn trọn đòn phản công kế tiếp.'),
    K('E', 'Rẽ Ngoặt', 'Switchback', '↪️', 'vault', 2, 8, 'Nhảy qua tường nhỏ, né đòn, câu đúng sau đó chí mạng.'),
    K('R', 'Rơi Từ Tán Rừng', 'Canopy Drop', '🌲', 'leap', 0, 0, 'Nhảy bổ xuống, ghim quái tại chỗ và làm choáng.'),
  ] },
  brin: { color: '#3fd0c0', kit: [
    K('Q', 'Dòng Xoáy Ngầm', 'Rip Current', '🌊', 'bolt', 1, 3, 'Dòng nước đặc cắt qua quái, làm chậm.'),
    K('W', 'Hố Sụt', 'Sinkhole', '🌀', 'zone', 2, 7, 'Mở xoáy nước kéo quái vào giữa.'),
    K('E', 'Lặn Sâu', 'Deep Dive', '🤿', 'vault', 2, 9, 'Lặn qua tường thấp, câu đúng sau đó chí mạng.'),
    K('R', 'Giải Áp', 'Decompression', '💥', 'circle', 0, 0, 'Dồn sức rồi xả sóng áp suất quanh mình, quái choáng.'),
  ] },
  orro: { color: '#6ea8ff', kit: [
    K('Q', 'Ba Mũi Lông Vũ', 'Flight of Three', '🪶', 'bolt', 1, 3, 'Bắn ba chiếc lông vũ xoè quạt vào quái.'),
    K('W', 'Chuông Trời', 'Sky Bell', '🔔', 'zone', 2, 7, 'Đánh dấu một khoảng trời, chiếc chuông rơi xuống làm chậm quái.'),
    K('E', 'Cánh Chuông', 'Bellwing', '🦉', 'vault', 2, 9, 'Dang cánh sà qua tường, né đòn kế tiếp.'),
    K('R', 'Đại Hồng Chung', 'Grand Chime', '🛎️', 'circle', 0, 0, 'Ngân tiếng chuông lớn, sóng âm làm quái choáng.'),
  ] },
};

// Icon chiêu: ô thứ i (0 Q, 1 W, 2 E, 3 R) trong dải assets/sg/skills/<id>.webp
export const skillIconStyle = (pilot, i) => `background-image:url(./assets/sg/skills/${PILOT_KITS[pilot] ? pilot : 'sola'}.webp);background-position:${i * 100 / 3}% 0;background-size:400% 100%`;

export const kitOf = (pilot) => { const id = PILOT_KITS[pilot] ? pilot : 'sola'; return { id, name: id[0].toUpperCase() + id.slice(1), ...PILOT_KITS[id] }; };

// Hệ số sát thương so với một đòn đánh thường (vẫn bị giới hạn % máu quái mỗi đòn)
export const SKILL_DMG = { bolt: 0.7, zone: 0.55, heal: 0, shield: 0.3, vault: 0.4, beam: 2.2, circle: 2, leap: 2, bloom: 1.5 };
export const SKILL_CAP = { bolt: 0.28, zone: 0.22, heal: 0, shield: 0.15, vault: 0.18, beam: 0.5, circle: 0.45, leap: 0.45, bloom: 0.35 };
