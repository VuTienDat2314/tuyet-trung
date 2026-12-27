// =========================================================================
// PHASE 52 DATA: 24 ELITE TUYẾT TRUNG UNIT TYPES & 6 PRE-BATTLE FORMATIONS
// =========================================================================

const ELITE_UNITS_24 = {
  // === HỎA (FIRE — 5 Cavalry & Shock Units) ===
  u_dai_tuyet_long_ky: {
    id: 'u_dai_tuyet_long_ky', name: 'Đại Tuyết Long Kỵ', short: 'LONG KỴ',
    baseType: 'heavy_cav', wx: 'fire', tier: 'imperial_guard', factionLock: ['BL'], minGenLevel: 4,
    cost: 280, upkeep: 45, maxHp: 1650, atk: 48, def: 30, speed: 68, range: 26, chargeBonus: 42, morale: 115,
    desc: 'Tinh nhuệ thiên hạ đệ nhất thiết kỵ Bắc Lương, xung kích nghiền nát bộ binh.'
  },
  u_thiet_phu_do: {
    id: 'u_thiet_phu_do', name: 'Thiết Phù Đồ Bắc Mãng', short: 'PHÙ ĐỒ',
    baseType: 'heavy_cav', wx: 'fire', tier: 'imperial_guard', factionLock: ['BM'], minGenLevel: 4,
    cost: 270, upkeep: 44, maxHp: 1750, atk: 46, def: 34, speed: 58, range: 24, chargeBonus: 38, morale: 112,
    desc: 'Trọng giáp thiết kỵ Bắc Mãng bọc thép cả người lẫn ngựa, sức chịu đòn khủng khiếp.'
  },
  u_bach_hung_ky: {
    id: 'u_bach_hung_ky', name: 'Bạch Hùng Trọng Kỵ', short: 'HÙNG KỴ',
    baseType: 'heavy_cav', wx: 'fire', tier: 'elite', factionLock: null, minGenLevel: 3,
    cost: 210, upkeep: 34, maxHp: 1480, atk: 40, def: 26, speed: 62, range: 24, chargeBonus: 32, morale: 102,
    desc: 'Kỵ binh hạng nặng biên ải, chuyên đột phá trung quân địch.'
  },
  u_khinh_ky_dot_kich: {
    id: 'u_khinh_ky_dot_kich', name: 'Khinh Kỵ Đột Kích', short: 'KHINH KỴ',
    baseType: 'heavy_cav', wx: 'fire', tier: 'regular', factionLock: null, minGenLevel: 1,
    cost: 130, upkeep: 20, maxHp: 1120, atk: 32, def: 16, speed: 78, range: 22, chargeBonus: 28, morale: 90,
    desc: 'Kỵ binh cơ động cao, chuyên bọc hậu truy sát cung thủ và pháo binh.'
  },
  u_hoa_tien_xung_ky: {
    id: 'u_hoa_tien_xung_ky', name: 'Xích Diễm Xung Phong Kỵ', short: 'DIỄM KỴ',
    baseType: 'heavy_cav', wx: 'fire', tier: 'militia', factionLock: null, minGenLevel: 1,
    cost: 95, upkeep: 14, maxHp: 980, atk: 27, def: 14, speed: 72, range: 22, chargeBonus: 22, morale: 82,
    desc: 'Kỵ binh xung phong phổ thông, chi phí thấp, dễ chiêu mộ.'
  },

  // === MỘC (WOOD — 5 Spear, Halberd & Polearm Units) ===
  u_bac_luong_trong_thuong: {
    id: 'u_bac_luong_trong_thuong', name: 'Bắc Lương Trọng Thương', short: 'TRỌNG THƯƠNG',
    baseType: 'spear', wx: 'wood', tier: 'elite', factionLock: null, minGenLevel: 3,
    cost: 190, upkeep: 30, maxHp: 1620, atk: 34, def: 32, speed: 40, range: 26, chargeBonus: 12, morale: 104,
    desc: 'Đội hình trường thương bọc giáp nặng, khắc tinh tuyệt đối của kỵ binh.'
  },
  u_bach_vu_truong_kich: {
    id: 'u_bach_vu_truong_kich', name: 'Bạch Vũ Trường Kích', short: 'TRƯỜNG KÍCH',
    baseType: 'spear', wx: 'wood', tier: 'imperial_guard', factionLock: null, minGenLevel: 5,
    cost: 245, upkeep: 38, maxHp: 1700, atk: 42, def: 34, speed: 42, range: 28, chargeBonus: 16, morale: 112,
    desc: 'Cấm vệ trường kích công thủ toàn diện, xuyên giáp cực mạnh.'
  },
  u_thanh_chau_ho_ve: {
    id: 'u_thanh_chau_ho_ve', name: 'Thanh Châu Hộ Vệ', short: 'HỘ VỆ',
    baseType: 'spear', wx: 'wood', tier: 'regular', factionLock: null, minGenLevel: 1,
    cost: 125, upkeep: 18, maxHp: 1380, atk: 28, def: 26, speed: 42, range: 24, chargeBonus: 10, morale: 92,
    desc: 'Bộ binh thương thuẫn kỷ luật, giữ vững tuyến đầu.'
  },
  u_thao_nguyen_pha_giap: {
    id: 'u_thao_nguyen_pha_giap', name: 'Thảo Nguyên Phá Giáp Thương', short: 'PHÁ GIÁP',
    baseType: 'spear', wx: 'wood', tier: 'elite', factionLock: null, minGenLevel: 3,
    cost: 185, upkeep: 28, maxHp: 1450, atk: 38, def: 24, speed: 46, range: 26, chargeBonus: 15, morale: 98,
    desc: 'Trường thương xuyên giáp chuyên trị trọng bộ và thiết kỵ.'
  },
  u_huong_dung_truc_thuong: {
    id: 'u_huong_dung_truc_thuong', name: 'Hương Dũng Trúc Thương', short: 'DŨNG THƯƠNG',
    baseType: 'spear', wx: 'wood', tier: 'militia', factionLock: null, minGenLevel: 1,
    cost: 75, upkeep: 10, maxHp: 1120, atk: 22, def: 18, speed: 44, range: 24, chargeBonus: 8, morale: 76,
    desc: 'Dân binh cầm thương phổ thông, dùng lập tường thương giá rẻ.'
  },

  // === THỦY (WATER — 5 Ranged, Crossbow & Siege Units) ===
  u_than_co_lien_no: {
    id: 'u_than_co_lien_no', name: 'Thần Cơ Liên Nỏ', short: 'LIÊN NỎ',
    baseType: 'archer', wx: 'water', tier: 'imperial_guard', factionLock: null, minGenLevel: 4,
    cost: 240, upkeep: 38, maxHp: 1020, atk: 46, def: 18, speed: 42, range: 170, chargeBonus: 4, morale: 105,
    desc: 'Liên nỏ tốc xạ xuyên giáp, dội mưa tên dày đặc vào đội hình địch.'
  },
  u_bac_luong_truong_cung: {
    id: 'u_bac_luong_truong_cung', name: 'Bắc Lương Trường Cung', short: 'TRƯỜNG CUNG',
    baseType: 'archer', wx: 'water', tier: 'elite', factionLock: null, minGenLevel: 2,
    cost: 175, upkeep: 26, maxHp: 960, atk: 38, def: 16, speed: 44, range: 185, chargeBonus: 4, morale: 96,
    desc: 'Cung thủ tầm bắn siêu xa, áp chế hỏa lực trước khi giáp lá cà.'
  },
  u_bac_mang_lang_ky_cung: {
    id: 'u_bac_mang_lang_ky_cung', name: 'Bắc Mãng Lang Kỵ Cung', short: 'KỴ CUNG',
    baseType: 'archer', wx: 'water', tier: 'elite', factionLock: null, minGenLevel: 3,
    cost: 205, upkeep: 32, maxHp: 1100, atk: 36, def: 18, speed: 70, range: 145, chargeBonus: 14, morale: 98,
    desc: 'Kỵ xạ thảo nguyên cơ động, vừa di chuyển vừa bắn tỉa liên hoàn.'
  },
  u_hoi_hoi_phao_xa: {
    id: 'u_hoi_hoi_phao_xa', name: 'Hồi Hồi Pháo Xa', short: 'PHÁO XA',
    baseType: 'siege', wx: 'water', tier: 'elite', factionLock: null, minGenLevel: 3,
    cost: 260, upkeep: 42, maxHp: 880, atk: 62, def: 12, speed: 24, range: 260, chargeBonus: 0, morale: 88,
    desc: 'Máy bắn đá hạng nặng phá thành và gây sát thương diện rộng cực lớn.'
  },
  u_thuy_su_hoa_tien_no: {
    id: 'u_thuy_su_hoa_tien_no', name: 'Thủy Sư Hỏa Tiễn Nỏ', short: 'HỎA NỎ',
    baseType: 'archer', wx: 'water', tier: 'militia', factionLock: null, minGenLevel: 1,
    cost: 90, upkeep: 12, maxHp: 840, atk: 26, def: 12, speed: 44, range: 150, chargeBonus: 2, morale: 78,
    desc: 'Cung nỏ phổ thông bắn tên lửa làm giảm sĩ khí đối phương.'
  },

  // === THỔ (EARTH — 4 Imperial Command & Guard Units) ===
  u_vuong_phu_than_ve: {
    id: 'u_vuong_phu_than_ve', name: 'Bắc Lương Vương Phủ Thân Vệ', short: 'THÂN VỆ',
    baseType: 'infantry', wx: 'earth', tier: 'imperial_guard', factionLock: ['BL'], minGenLevel: 4,
    cost: 265, upkeep: 42, maxHp: 1820, atk: 44, def: 36, speed: 46, range: 24, chargeBonus: 18, morale: 120,
    desc: 'Thân binh trung thành tuyệt đối của Vương phủ, không bao giờ vỡ trận.'
  },
  u_ly_duong_kim_ngo_ve: {
    id: 'u_ly_duong_kim_ngo_ve', name: 'Ly Dương Kim Ngô Vệ', short: 'KIM NGÔ',
    baseType: 'infantry', wx: 'earth', tier: 'imperial_guard', factionLock: ['LD'], minGenLevel: 4,
    cost: 260, upkeep: 40, maxHp: 1760, atk: 42, def: 38, speed: 44, range: 24, chargeBonus: 16, morale: 116,
    desc: 'Cấm quân kinh thành Thái An, giáp vàng sáng lòa, phòng thủ kiên cố.'
  },
  u_dai_so_cam_quan: {
    id: 'u_dai_so_cam_quan', name: 'Đại Sở Phục Quốc Cấm Quân', short: 'SỞ CẤM',
    baseType: 'infantry', wx: 'earth', tier: 'elite', factionLock: null, minGenLevel: 3,
    cost: 200, upkeep: 32, maxHp: 1560, atk: 38, def: 30, speed: 48, range: 24, chargeBonus: 16, morale: 108,
    desc: 'Cựu binh Tây Sở ý chí phục quốc sục sôi, sĩ khí cực cao.'
  },
  u_tho_ty_ho_ve: {
    id: 'u_tho_ty_ho_ve', name: 'Thổ Ty Hộ Vệ Quân', short: 'THỔ TY',
    baseType: 'infantry', wx: 'earth', tier: 'militia', factionLock: null, minGenLevel: 1,
    cost: 85, upkeep: 12, maxHp: 1180, atk: 24, def: 22, speed: 46, range: 22, chargeBonus: 10, morale: 84,
    desc: 'Bộ binh địa phương chắc chắn, dễ bổ sung quân số.'
  },

  // === KIM (METAL — 5 Heavy Sword, Shield & Martial Sect Units) ===
  u_bach_y_trong_dao: {
    id: 'u_bach_y_trong_dao', name: 'Bạch Y Trọng Đao Binh', short: 'TRỌNG ĐAO',
    baseType: 'infantry', wx: 'metal', tier: 'elite', factionLock: null, minGenLevel: 3,
    cost: 205, upkeep: 32, maxHp: 1520, atk: 44, def: 28, speed: 48, range: 24, chargeBonus: 20, morale: 104,
    desc: 'Bộ binh trọng đao chém phá đội hình bộ binh và thương binh địch.'
  },
  u_vo_de_thanh_thiet_giap: {
    id: 'u_vo_de_thanh_thiet_giap', name: 'Võ Đế Thành Thiết Giáp', short: 'VÕ ĐẾ GIÁP',
    baseType: 'infantry', wx: 'metal', tier: 'elite', factionLock: null, minGenLevel: 3,
    cost: 215, upkeep: 34, maxHp: 1680, atk: 40, def: 36, speed: 42, range: 24, chargeBonus: 14, morale: 108,
    desc: 'Võ sĩ thiết giáp Đông Hải chịu ảnh hưởng từ Vương Tiên Chi, công thủ siêu phàm.'
  },
  u_xuan_thu_kiem_ve: {
    id: 'u_xuan_thu_kiem_ve', name: 'Xuân Thu Kiếm Vệ', short: 'KIẾM VỆ',
    baseType: 'infantry', wx: 'metal', tier: 'imperial_guard', factionLock: null, minGenLevel: 5,
    cost: 255, upkeep: 40, maxHp: 1580, atk: 50, def: 32, speed: 54, range: 26, chargeBonus: 22, morale: 114,
    desc: 'Kiếm khách tinh anh hội tụ kiếm ý Xuân Thu, sát thương cận chiến bậc nhất.'
  },
  u_cam_y_am_ve: {
    id: 'u_cam_y_am_ve', name: 'Cẩm Y Ám Vệ', short: 'ÁM VỆ',
    baseType: 'infantry', wx: 'metal', tier: 'regular', factionLock: null, minGenLevel: 2,
    cost: 150, upkeep: 22, maxHp: 1260, atk: 36, def: 24, speed: 56, range: 24, chargeBonus: 18, morale: 96,
    desc: 'Sát thủ tinh nhuệ tốc độ cao, chuyên đánh tạt sườn.'
  },
  u_huyen_giap_thuan_binh: {
    id: 'u_huyen_giap_thuan_binh', name: 'Huyền Giáp Thuẫn Binh', short: 'THUẪN BINH',
    baseType: 'infantry', wx: 'metal', tier: 'militia', factionLock: null, minGenLevel: 1,
    cost: 85, upkeep: 12, maxHp: 1240, atk: 22, def: 26, speed: 40, range: 22, chargeBonus: 6, morale: 82,
    desc: 'Bộ binh khiên nặng chống tên tốt, bảo vệ tuyến sau.'
  },
};

// 6 Pre-Battle Tactical Auto-Battler Formations (Zero real-time micro)
const RETINUE_FORMATIONS_V52 = {
  wedge_charge:    { id: 'wedge_charge',    name: 'Trận Mũi Tên Thiết Kỵ',   desc: '+22% Xung kích & +10% Tốc độ cho Kỵ binh.',           mods: { chargePct: 0.22, speedPct: 0.10, defPct: -0.05 } },
  turtle_shield:   { id: 'turtle_shield',   name: 'Trận Quy Giáp Thiết Bích',desc: '+24% Phòng thủ toàn quân, -10% Tốc độ.',              mods: { defPct: 0.24, speedPct: -0.10, moraleFlat: 6 } },
  spear_wall:      { id: 'spear_wall',      name: 'Trận Bát Quái Trường Thương', desc: '+18% Công kích chống kỵ & +12 Sĩ khí.',          mods: { atkPct: 0.14, defPct: 0.12, moraleFlat: 12 } },
  crane_wing:      { id: 'crane_wing',      name: 'Trận Hạc Dực Vạn Tiễn',   desc: '+18% Hỏa lực tầm xa & +10% Tầm bắn.',                 mods: { atkPct: 0.16, speedPct: 0.04, moraleFlat: 4 } },
  hollow_square:   { id: 'hollow_square',   name: 'Trận Phương Trận Hộ Tướng',desc: '+16% Phòng thủ & +16 Sĩ khí toàn quân.',             mods: { defPct: 0.16, moraleFlat: 16 } },
  ambush_crescent: { id: 'ambush_crescent', name: 'Trận Nguyệt Nha Phục Kích',desc: '+15% Công kích & +12% Tốc độ đánh úp.',              mods: { atkPct: 0.15, speedPct: 0.12, chargePct: 0.10 } },
};
