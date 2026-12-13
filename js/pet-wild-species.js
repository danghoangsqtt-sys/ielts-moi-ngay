// v1.83.0: Linh Thú hoang dã — 30 loài mới chỉ gặp ở 3 Bãi Cỏ, ngoài 20 loài nuôi được.
// Mỗi loài mượn dáng của 1 loài gốc (ảnh sẵn có trong assets/pets) rồi đổi màu bằng hue-rotate,
// có tên, hệ, độ hiếm, chỉ số và bộ chiêu riêng. Không thêm ảnh mới, không dùng hình có bản quyền.
// Loài hoang dã chỉ để đánh Solo (thắng nhận EXP + hạt giống), không bắt về nuôi (quyết định D2).

// Bộ chiêu theo hệ: mở dần theo cấp như Linh Thú nhà
export const WILD_ELEM_SKILLS = Object.freeze({
  fire: [
    { id: 'wf1', name: 'Lửa Than Hồng', unlockLv: 1, power: 1.0, em: '🔥' },
    { id: 'wf2', name: 'Vòng Lửa Cháy', unlockLv: 12, power: 1.22, effect: 'burn', em: '🌋' },
    { id: 'wf3', name: 'Hỏa Long Quyển', unlockLv: 35, power: 1.6, effect: 'crit', em: '☄️' },
  ],
  water: [
    { id: 'ww1', name: 'Tia Nước', unlockLv: 1, power: 1.0, em: '💧' },
    { id: 'ww2', name: 'Sóng Vỗ Bờ', unlockLv: 12, power: 1.2, effect: 'shield', em: '🌊' },
    { id: 'ww3', name: 'Xoáy Nước Sâu', unlockLv: 35, power: 1.58, effect: 'pierce', em: '🌀' },
  ],
  grass: [
    { id: 'wg1', name: 'Lá Bay', unlockLv: 1, power: 1.0, em: '🍃' },
    { id: 'wg2', name: 'Dây Leo Trói', unlockLv: 12, power: 1.2, effect: 'guard', em: '🌿' },
    { id: 'wg3', name: 'Rừng Gai Nổi Giận', unlockLv: 35, power: 1.58, effect: 'crit', em: '🌵' },
  ],
  thunder: [
    { id: 'wt1', name: 'Tia Điện Nhỏ', unlockLv: 1, power: 1.02, em: '⚡' },
    { id: 'wt2', name: 'Lưới Sấm', unlockLv: 12, power: 1.22, effect: 'pierce', em: '🌩️' },
    { id: 'wt3', name: 'Cuồng Lôi', unlockLv: 35, power: 1.62, effect: 'crit', em: '⛈️' },
  ],
  light: [
    { id: 'wl1', name: 'Tia Sáng', unlockLv: 1, power: 1.0, em: '✨' },
    { id: 'wl2', name: 'Khiên Ánh Dương', unlockLv: 12, power: 1.18, effect: 'shield', em: '🛡️' },
    { id: 'wl3', name: 'Thánh Quang', unlockLv: 35, power: 1.6, effect: 'pierce', em: '🌟' },
  ],
  earth: [
    { id: 'we1', name: 'Ném Đá', unlockLv: 1, power: 1.0, em: '🪨' },
    { id: 'we2', name: 'Giáp Đất', unlockLv: 12, power: 1.18, effect: 'shield', em: '🧱' },
    { id: 'we3', name: 'Lở Núi', unlockLv: 35, power: 1.62, effect: 'pierce', em: '⛰️' },
  ],
  shadow: [
    { id: 'ws1', name: 'Vuốt Bóng Đêm', unlockLv: 1, power: 1.02, em: '🌙' },
    { id: 'ws2', name: 'Màn Sương Ảo', unlockLv: 12, power: 1.2, effect: 'guard', em: '🌫️' },
    { id: 'ws3', name: 'Nhật Thực', unlockLv: 35, power: 1.62, effect: 'crit', em: '🌑' },
  ],
});

// base: loài gốc để mượn dáng · hue: độ xoay màu · hp: hệ số máu · zones: bãi cỏ xuất hiện
const W = (id, name, em, elem, base, hue, rarity, zones, hp = 1) => ({ id, name, em, elem, base, hue, rarity, zones, hp });
export const WILD_SPECIES = Object.freeze([
  // Thảo Nguyên Xanh (dễ)
  W('tho_co', 'Thỏ Cỏ Non', '🐇', 'grass', 'nguyet_tho', 110, 'common', ['meadow']),
  W('meo_hoa_dai', 'Mèo Hoa Dại', '🐈', 'grass', 'moc_mieu', 300, 'common', ['meadow']),
  W('ong_vang', 'Ong Vàng Nhỏ', '🐝', 'thunder', 'ong_mat', 40, 'common', ['meadow']),
  W('soc_hat_de', 'Sóc Hạt Dẻ', '🐿️', 'earth', 'phong_thu', 200, 'common', ['meadow']),
  W('cua_suoi', 'Cua Suối Trong', '🦀', 'water', 'ngoc_cua', 160, 'common', ['meadow']),
  W('nam_dao', 'Nấm Đào Hồng', '🍄', 'light', 'nam_lun', 280, 'common', ['meadow']),
  W('cun_bong', 'Cún Bông Gòn', '🐕', 'light', 'quang_khuyen', 180, 'common', ['meadow']),
  W('rua_reu', 'Rùa Rêu Xanh', '🐢', 'grass', 'nham_quy', 120, 'common', ['meadow'], 1.08),
  W('chim_sao', 'Chim Sáo Sậy', '🐦', 'thunder', 'phuong_tieu', 90, 'rare', ['meadow', 'forest']),
  W('hai_cau_be', 'Hải Cẩu Bé Bỏng', '🦭', 'water', 'bang_hai_cau', 320, 'common', ['meadow']),
  // Rừng Sương Mù (vừa)
  W('cao_suong', 'Cáo Sương Bạc', '🦊', 'water', 'hoa_ho', 190, 'rare', ['forest']),
  W('nai_dom', 'Nai Đốm Trăng', '🦌', 'shadow', 'loc_rung', 230, 'rare', ['forest']),
  W('gau_mat_ong', 'Gấu Mật Ong', '🐻', 'grass', 'thach_gau', 60, 'rare', ['forest'], 1.1),
  W('cu_rung', 'Cú Rừng Rậm', '🦉', 'grass', 'tinh_linh_cu', 110, 'rare', ['forest']),
  W('nhim_gai_tim', 'Nhím Gai Tím', '🦔', 'shadow', 'dien_thach', 220, 'rare', ['forest']),
  W('ca_voi_may', 'Cá Voi Mây', '🐳', 'light', 'hai_tinh', 150, 'rare', ['forest']),
  W('su_tu_la', 'Sư Tử Lá Phong', '🦁', 'earth', 'hoa_su', 40, 'epic', ['forest', 'storm'], 1.08),
  W('dai_bang_xam', 'Đại Bàng Xám', '🦅', 'earth', 'loi_ung', 160, 'rare', ['forest']),
  W('bo_cau_la', 'Bồ Câu Lá Xanh', '🕊️', 'grass', 'van_dieu', 100, 'rare', ['forest']),
  W('rong_dam_lay', 'Rồng Đầm Lầy', '🐉', 'grass', 'thuy_long', 260, 'epic', ['forest']),
  // Đỉnh Bão Tố (khó)
  W('cao_bao', 'Cáo Bão Điện', '🦊', 'thunder', 'hoa_ho', 50, 'epic', ['storm']),
  W('rong_set', 'Rồng Sét Tím', '🐉', 'thunder', 'thuy_long', 80, 'epic', ['storm'], 1.1),
  W('phuong_bang', 'Phượng Băng', '🐦', 'water', 'phuong_tieu', 180, 'epic', ['storm']),
  W('su_tu_dem', 'Sư Tử Bóng Đêm', '🦁', 'shadow', 'hoa_su', 250, 'epic', ['storm'], 1.1),
  W('gau_nui_lua', 'Gấu Núi Lửa', '🐻', 'fire', 'thach_gau', 330, 'epic', ['storm'], 1.15),
  W('ung_hoang_kim', 'Ưng Hoàng Kim', '🦅', 'light', 'loi_ung', 300, 'epic', ['storm']),
  W('tho_tinh_van', 'Thỏ Tinh Vân', '🐇', 'light', 'nguyet_tho', 60, 'epic', ['storm']),
  W('rua_dung_nham', 'Rùa Dung Nham', '🐢', 'fire', 'nham_quy', 20, 'epic', ['storm'], 1.18),
  W('cu_hu_khong', 'Cú Hư Không', '🦉', 'shadow', 'tinh_linh_cu', 200, 'legendary', ['storm'], 1.12),
  W('long_ma_lua', 'Lân Thần Lửa', '🦌', 'fire', 'loc_rung', 330, 'legendary', ['storm'], 1.12),
]);

export function wildSpeciesById(id) {
  return WILD_SPECIES.find((w) => w.id === id) || null;
}

export function wildSpeciesForZone(zoneId) {
  return WILD_SPECIES.filter((w) => w.zones.includes(zoneId));
}

export function wildSkillsAt(elem, lv) {
  const list = WILD_ELEM_SKILLS[elem] || WILD_ELEM_SKILLS.light;
  const open = list.filter((s) => s.unlockLv <= lv);
  return open.length ? open : [list[0]];
}

// Bộ lọc CSS đổi màu dùng chung cho mọi chỗ hiển thị ảnh loài hoang dã
export function wildImgFilter(w) {
  return w ? `hue-rotate(${w.hue}deg) saturate(1.15)` : '';
}
