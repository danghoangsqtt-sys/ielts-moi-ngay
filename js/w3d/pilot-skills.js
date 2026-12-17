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

export const EN_MAX = 5;     // Năng lượng tối đa
export const ULT_NEED = 4;   // số câu đúng trong trận để mở chiêu R

// cost: Năng lượng, cd: giây hồi chiêu (R không tốn Năng lượng mà cần ULT_NEED câu đúng)
const K = (key, name, en, em, kind, cost, cd, desc) => ({ key, name, en, em, kind, cost, cd, desc });

export const PILOT_KITS = {
  sola: { color: '#ffd36e', kit: [
    K('Q', 'Tia Lumen', 'Lumen Bolt', '☀️', 'bolt', 1, 3, 'Phóng tia sáng xuyên qua, quái chậm lại.'),
    K('W', 'Mặt Trời Ban Trưa', 'Noon Dial', '🌞', 'zone', 2, 7, 'Vẽ vòng nắng, sau một nhịp thì bùng lên và làm chậm quái.'),
    K('E', 'Lướt Sáng', 'Glide', '💨', 'vault', 2, 9, 'Lướt né đòn kế tiếp, câu đúng sau đó chắc chắn chí mạng.'),
    K('R', 'Giáo Bình Minh', 'Dawn Lance', '🔆', 'beam', 0, 0, 'Giữ một tia sáng lớn thiêu đốt cả đường thẳng.'),
  ] },
  kiri: { color: '#f59c61', kit: [
    K('Q', 'Lá Tuyết Tùng', 'Red Trail', '🍂', 'bolt', 1, 3, 'Chiếc lá tuyết tùng găm vào quái, làm chậm.'),
    K('W', 'Da Vỏ Cây', 'Barkskin', '🪵', 'shield', 2, 8, 'Khiên vỏ cây chặn trọn đòn phản công kế tiếp.'),
    K('E', 'Rẽ Ngoặt', 'Switchback', '🌀', 'vault', 2, 8, 'Nhảy qua tường thấp, né đòn, câu đúng sau đó chí mạng.'),
    K('R', 'Rơi Từ Tán Rừng', 'Canopy Drop', '🌲', 'leap', 0, 0, 'Nhảy bổ xuống, ghim quái tại chỗ và làm choáng.'),
  ] },
  tavi: { color: '#ff8a4c', kit: [
    K('Q', 'Rạch Lò Nung', 'Kiln Seam', '🔥', 'bolt', 1, 3, 'Xẻ mặt đất thành vệt lửa, làm chậm quái.'),
    K('W', 'Giáp Than Hồng', 'Cinder Guard', '🛡️', 'shield', 2, 8, 'Khiên than hồng chặn một đòn rồi nổ trả.'),
    K('E', 'Nhảy Lò Rèn', 'Forge Leap', '⚙️', 'vault', 2, 9, 'Bật nhảy qua tường, né đòn kế tiếp.'),
    K('R', 'Phán Quyết Nóng Chảy', 'Molten Verdict', '🔨', 'circle', 0, 0, 'Giáng búa xuống: vòng lửa lớn làm choáng quái.'),
  ] },
  vela: { color: '#ffb098', kit: [
    K('Q', 'Lưỡi Giấy Gấp', 'Folded Edge', '🪁', 'bolt', 1, 3, 'Cánh diều giấy cắt qua quái, làm chậm.'),
    K('W', 'Rối Dây Diều', 'Tangle', '🕸️', 'zone', 2, 7, 'Giăng dây diều thành vòng, siết lại giữ chân quái.'),
    K('E', 'Dây Chùng', 'Slack Line', '🌬️', 'vault', 2, 9, 'Cưỡi gió lướt qua, né đòn kế tiếp.'),
    K('R', 'Dải Lụa Dài', 'Long Ribbon', '🎀', 'beam', 0, 0, 'Kéo dải lụa dài qua chiến trường, năm nhịp sát thương.'),
  ] },
  luma: { color: '#ffac91', kit: [
    K('Q', 'Bào Tử Nấm', 'Puffball', '🍄', 'bolt', 1, 3, 'Bào tử trôi tới đánh trúng quái, làm chậm.'),
    K('W', 'Vườn Ươm', 'Nursery', '🌿', 'heal', 2, 8, 'Thảm rêu hồi máu sau một nhịp.'),
    K('E', 'Sợi Nấm', 'Mycelium', '🧶', 'zone', 2, 7, 'Sợi nấm trồi lên dưới chân quái, làm chậm mạnh.'),
    K('R', 'Mùa Bào Tử', 'Spore Bloom', '🌸', 'circle', 0, 0, 'Cả vùng nở bào tử, quái choáng váng.'),
  ] },
  tarn: { color: '#9ccf6b', kit: [
    K('Q', 'Tách Đá Vụn', 'Scree Split', '🪨', 'bolt', 1, 3, 'Tách một đường đá ngắn, làm chậm quái.'),
    K('W', 'Áo Choàng Nỉ', 'Felt Mantle', '🧥', 'shield', 2, 8, 'Thủ thế chặn một đòn, mảnh vụn nổ ra khi vỡ.'),
    K('E', 'Leo Dốc', 'Scramble', '🧗', 'vault', 2, 9, 'Bật qua tường thấp, né đòn kế tiếp.'),
    K('R', 'Lở Núi', 'Avalanche', '🏔️', 'circle', 0, 0, 'Sạt cả sườn dốc phía trước, quái choáng.'),
  ] },
  brin: { color: '#69e0d4', kit: [
    K('Q', 'Dòng Xoáy Ngầm', 'Rip Current', '🌊', 'bolt', 1, 3, 'Dòng nước đặc cắt qua quái, làm chậm.'),
    K('W', 'Hố Sụt', 'Sinkhole', '🌀', 'zone', 2, 7, 'Mở xoáy nước kéo quái vào giữa.'),
    K('E', 'Lặn Sâu', 'Deep Dive', '🤿', 'vault', 2, 9, 'Lặn qua tường thấp, câu đúng sau đó chí mạng.'),
    K('R', 'Sóng Thần', 'Tidal Surge', '🐋', 'leap', 0, 0, 'Cưỡi con sóng lớn đập xuống, quái choáng.'),
  ] },
  orro: { color: '#b48cff', kit: [
    K('Q', 'Cộng Hưởng', 'Resonance', '🎵', 'bolt', 1, 3, 'Một nốt nhạc trong veo xuyên qua quái.'),
    K('W', 'Âm Trầm', 'Undertone', '🎶', 'zone', 2, 7, 'Hợp âm trầm làm chậm quái.'),
    K('E', 'Lướt Phím', 'Glissando', '🪶', 'vault', 2, 9, 'Lướt qua tường, né đòn kế tiếp.'),
    K('R', 'Dạ Khúc', 'Night Chorus', '🌙', 'beam', 0, 0, 'Bản dạ khúc thành tia sáng tím quét qua.'),
  ] },
};

export const kitOf = (pilot) => { const id = PILOT_KITS[pilot] ? pilot : 'sola'; return { id, name: id[0].toUpperCase() + id.slice(1), ...PILOT_KITS[id] }; };

// Hệ số sát thương so với một đòn đánh thường (vẫn bị giới hạn % máu quái mỗi đòn)
export const SKILL_DMG = { bolt: 0.7, zone: 0.55, heal: 0, shield: 0.3, vault: 0.4, beam: 2.2, circle: 2, leap: 2 };
export const SKILL_CAP = { bolt: 0.28, zone: 0.22, heal: 0, shield: 0.15, vault: 0.18, beam: 0.5, circle: 0.45, leap: 0.45 };
