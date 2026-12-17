// v3.17.0: Bộ chiêu Q/W/E/R của Lữ khách Starglade cho chế độ "Chơi giải trí" của Thế giới 3D.
// Tên và kiểu chiêu lấy từ bộ Lữ khách của Starglade (tác giả kevintngo, cùng nhóm tác giả với app).
// v3.19.0: mỗi câu trả lời đúng tự tung một chiêu ngẫu nhiên (Q/W/E), đủ ◆ thì tung R. Không có nút bấm chiêu, không tự cộng điểm.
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
//   land   nhảy tới, đáp xuống làm quái choáng một nhịp
//   barrage (R) ba quả pháo nổ dọc đường

// cd: giây hồi chiêu trong Thế giới 3D (≈ một nửa hồi chiêu cấp 1 của Starglade); p: thông số hiệu ứng lấy từ effect của Starglade
// (radius = bán kính/50 ra mét, delay giây, ticks số nhịp, fan số đạn, pierce xuyên, stun, draw kéo vào, air nhảy lên)
const K = (key, name, en, em, kind, cost, cd, desc, p = {}) => ({ key, name, en, em, kind, cost, cd, desc, p });

// Bộ chiêu thật của từng Lữ khách trong Starglade (formation.js), icon cắt từ art/start/moves.webp
// và flight.webp → assets/sg/skills/<id>.webp (dải 4 ô Q W E R). Lữ khách "tavi" trong app là nhân vật "pip" (Tavi) của Starglade.
export const PILOT_KITS = {
  sola: { color: '#ffd36e', kit: [
    K('Q', 'Tia Lumen', 'Lumen Bolt', '☀️', 'bolt', 1, 3, 'Phóng tia sáng xuyên qua lính, quái chậm lại.', { width: 1.2 }),
    K('W', 'Mặt Đồng Hồ Trưa', 'Noon Dial', '🌞', 'zone', 2, 7, 'Vẽ vòng nắng, sau một nhịp bùng lên và làm chậm quái.', { radius: 3.4, delay: 0.6 }),
    K('E', 'Lướt Sáng', 'Glide', '💨', 'vault', 2, 9, 'Lướt né đòn kế tiếp, câu đúng sau đó chắc chắn chí mạng.', { dist: 7.6 }),
    K('R', 'Giáo Bình Minh', 'Dawn Lance', '🔆', 'beam', 0, 0, 'Giữ một tia sáng lớn thiêu đốt cả đường thẳng.', { ticks: 6, width: 3 }),
  ] },
  kiri: { color: '#7fd6ff', kit: [
    K('Q', 'Lưỡi Gió', 'Wind Shear', '🌪️', 'bolt', 1, 3, 'Tung lưỡi gió hình trăng khuyết, nảy qua tường rồi chém quái.', { width: 1.4, bounce: true }),
    K('W', 'Gió Ngược', 'Crosswind', '🛡️', 'shield', 2, 8, 'Khiên gió chặn trọn đòn phản công kế tiếp.', { burst: true }),
    K('E', 'Vượt Sườn Núi', 'Ridge Vault', '🤸', 'vault', 2, 8, 'Vượt tường thấp, né đòn, câu đúng sau đó chí mạng.', { dist: 6.4 }),
    K('R', 'Phá Bão', 'Stormbreak', '⚡', 'leap', 0, 0, 'Cưỡi cơn bão lao tới, sóng chấn động làm quái choáng.', { air: 0.48, radius: 3.5 }),
  ] },
  tavi: { color: '#ff9a3c', kit: [
    K('Q', 'Pháo Hiệu', 'Signal Flare', '🎆', 'bolt', 1, 3, 'Bắn pháo sáng nổ vào quái đầu tiên.', { width: 1.2, blast: true }),
    K('W', 'Bẫy Lò Xo', 'Spring Snare', '🌀', 'zone', 2, 7, 'Cuộn lò xo dưới đường, quái giẫm phải bị chậm lại.', { radius: 2, delay: 0.45 }),
    K('E', 'Lăn Áp Suất', 'Pressure Roll', '⚙️', 'land', 2, 9, 'Lăn tới và xả luồng áp suất, quái choáng một nhịp.', { air: 0.34, radius: 2.2 }),
    K('R', 'Mưa Pháo Sáng', 'Flare Barrage', '🔥', 'barrage', 0, 0, 'Ba quả pháo sáng nổ dọc một đường, thiêu đốt quái.', { ticks: 3, radius: 3 }),
  ] },
  vela: { color: '#b48cff', kit: [
    K('Q', 'Vòng Hồi', 'Return Arc', '💫', 'bolt', 1, 3, 'Ném chiếc vòng bay đi rồi quay về, trúng quái hai lần.', { width: 1.4, pierce: true, ret: true }),
    K('W', 'Nút Quỹ Đạo', 'Orbit Knot', '🪐', 'zone', 2, 7, 'Thắt hai dải lụa quanh một điểm, kéo quái vào và làm chậm.', { radius: 3.3, delay: 0.42, draw: true }),
    K('E', 'Bước Lụa', 'Ribbon Step', '🎀', 'land', 2, 9, 'Lộn qua tường thấp, tia lửa nổ khi đáp làm quái choáng.', { air: 0.32, radius: 2.4 }),
    K('R', 'Xoắn Kép', 'Double Helix', '🌌', 'beam', 0, 0, 'Tháo cả hai dải lụa thành xoắn trọng lực, sát thương nhiều nhịp.', { ticks: 5, width: 3.8, spiral: true }),
  ] },
  luma: { color: '#ff7a8a', kit: [
    K('Q', 'Phi Tiêu Giấy', 'Folded Dart', '🎯', 'bolt', 1, 3, 'Phóng phi tiêu giấy thẳng tới, quái chậm lại.', { width: 1.4 }),
    K('W', 'Ấn Từ Bi', 'Mercy Seal', '📜', 'heal', 2, 8, 'Mở ấn giấy, hồi máu cho mình trong vòng tròn.', { radius: 3.3, delay: 0.18 }),
    K('E', 'Bẫy Tơ', 'Silk Snare', '🕸️', 'zone', 2, 7, 'Kéo căng sợi tơ trên mặt đất, quái bị giữ chân.', { radius: 2.5, delay: 0.3, root: true }),
    K('R', 'Cánh Én Về Nhà', 'Homeward Flight', '🕊️', 'bloom', 0, 0, 'Thả đàn én giấy: hồi nhiều máu và đánh mạnh vào quái.', { radius: 6, birds: 8 }),
  ] },
  tarn: { color: '#f08a4b', kit: [
    K('Q', 'Vệt Đỏ', 'Red Trail', '🍂', 'bolt', 1, 3, 'Chiếc lá tuyết tùng găm vào quái, làm chậm.', { width: 1.5 }),
    K('W', 'Da Vỏ Cây', 'Barkskin', '🪵', 'shield', 2, 8, 'Khiên vỏ cây chặn trọn đòn phản công kế tiếp.', { burst: true }),
    K('E', 'Rẽ Ngoặt', 'Switchback', '↪️', 'vault', 2, 8, 'Nhảy qua tường nhỏ, né đòn, câu đúng sau đó chí mạng.', { dist: 6.7 }),
    K('R', 'Rơi Từ Tán Rừng', 'Canopy Drop', '🌲', 'leap', 0, 0, 'Nhảy bổ xuống, ghim quái tại chỗ và làm choáng.', { air: 0.46, radius: 3.5 }),
  ] },
  brin: { color: '#3fd0c0', kit: [
    K('Q', 'Dòng Xoáy Ngầm', 'Rip Current', '🌊', 'bolt', 1, 3, 'Dòng nước đặc cắt qua quái, làm chậm.', { width: 1.5, pierce: true }),
    K('W', 'Hố Sụt', 'Sinkhole', '🌀', 'zone', 2, 7, 'Mở xoáy nước kéo quái vào giữa.', { radius: 3.3, delay: 0.52, draw: true }),
    K('E', 'Lặn Sâu', 'Deep Dive', '🤿', 'vault', 2, 9, 'Lặn qua tường thấp, câu đúng sau đó chí mạng.', { dist: 6.5 }),
    K('R', 'Giải Áp', 'Decompression', '💥', 'circle', 0, 0, 'Dồn sức rồi xả sóng áp suất quanh mình, quái choáng.', { radius: 5.5 }),
  ] },
  orro: { color: '#6ea8ff', kit: [
    K('Q', 'Ba Mũi Lông Vũ', 'Flight of Three', '🪶', 'bolt', 1, 3, 'Bắn ba chiếc lông vũ xoè quạt vào quái.', { width: 1.1, fan: 3 }),
    K('W', 'Chuông Trời', 'Sky Bell', '🔔', 'zone', 2, 7, 'Đánh dấu một khoảng trời, chiếc chuông rơi xuống làm chậm quái.', { radius: 2.8, delay: 0.48, bell: true }),
    K('E', 'Cánh Chuông', 'Bellwing', '🦉', 'vault', 2, 9, 'Dang cánh sà qua tường, né đòn kế tiếp.', { dist: 7 }),
    K('R', 'Đại Hồng Chung', 'Grand Chime', '🛎️', 'circle', 0, 0, 'Ngân tiếng chuông lớn, sóng âm làm quái choáng.', { radius: 5.8, rings: 3 }),
  ] },
};

// Icon chiêu: ô thứ i (0 Q, 1 W, 2 E, 3 R) trong dải assets/sg/skills/<id>.webp
export const skillIconStyle = (pilot, i) => `background-image:url(./assets/sg/skills/${PILOT_KITS[pilot] ? pilot : 'sola'}.webp);background-position:${i * 100 / 3}% 0;background-size:400% 100%`;

export const kitOf = (pilot) => { const id = PILOT_KITS[pilot] ? pilot : 'sola'; return { id, name: id[0].toUpperCase() + id.slice(1), ...PILOT_KITS[id] }; };

// v3.20.0: đòn đánh thường của từng Lữ khách theo chỉ số Starglade (base.range, base.attackSpeed, attack.windup).
// range ≤ 150 trong Starglade là cận chiến; Sola đâm thương tầm trung; Tavi, Vela, Luma bắn xa.
// reach: khoảng cách đứng đánh trong Thế giới 3D (mét), as: số đòn mỗi giây (Starglade), windup: giây trước khi trúng.
export const BASIC = {
  sola: { kind: 'lance', name: 'Đâm thương ánh sáng', range: 184, reach: 2.6, as: 0.697, windup: 0.26 },
  kiri: { kind: 'slash', name: 'Chém gió', range: 128, reach: 1.8, as: 0.76, windup: 0.21 },
  tavi: { kind: 'shot', name: 'Bắn pháo hiệu', range: 319, reach: 5.2, as: 0.762, windup: 0.21 },
  vela: { kind: 'orb', name: 'Ném vòng trăng', range: 232, reach: 3.8, as: 0.672, windup: 0.21 },
  luma: { kind: 'dart', name: 'Phóng phi tiêu giấy', range: 263, reach: 4.3, as: 0.66, windup: 0.23 },
  tarn: { kind: 'slash', name: 'Chém lá tuyết tùng', range: 121, reach: 1.8, as: 0.75, windup: 0.21 },
  brin: { kind: 'smash', name: 'Nện neo trục vớt', range: 145, reach: 2.0, as: 0.64, windup: 0.21 },
  orro: { kind: 'smash', name: 'Gõ chuông', range: 149, reach: 2.0, as: 0.65, windup: 0.21 },
};
export const basicOf = (pilot) => BASIC[pilot] || BASIC.sola;
