// =========================================================================
// PHASE 49: 120 TW:3K 5-SLOT ANCILLARIES (36 Weapons, 24 Armours, 20 Mounts,
//           20 Followers, 20 Accessories) & 20 LEGENDARY ANCILLARY SETS
// =========================================================================

const ANCILLARY_SLOTS = {
  weapon:    { id: 'weapon',    name: 'Vũ Khí',    icon: '⚔', wx: 'fire'  },
  armour:    { id: 'armour',    name: 'Chiến Giáp', icon: '🛡', wx: 'metal' },
  mount:     { id: 'mount',     name: 'Chiến Mã',  icon: '🐎', wx: 'wood'  },
  follower:  { id: 'follower',  name: 'Tùy Tùng',  icon: '⚑', wx: 'earth' },
  accessory: { id: 'accessory', name: 'Bảo Vật',   icon: '📜', wx: 'water' }
};

const ANCILLARY_RARITIES = {
  common:      { id: 'common',      name: 'Phàm Phẩm',     color: '#6b7280', forgeCost: 110, tradeVal: 8  },
  refined:     { id: 'refined',     name: 'Tinh Phẩm',     color: '#2563eb', forgeCost: 220, tradeVal: 14 },
  exceptional: { id: 'exceptional', name: 'Cực Phẩm',      color: '#7e22ce', forgeCost: 380, tradeVal: 22 },
  unique:      { id: 'unique',      name: 'Truyền Thuyết', color: '#d97706', forgeCost: 0,   tradeVal: 36 }
};

// Upgrade the 8 existing v48 ancillaries with rarity & lore tags, then add 112 new items => EXACTLY 120!
(function registerAncillaries120() {
  const existingUpgrades = {
    tu_dong:             { rarity: 'unique', wx: 'fire',  lore: 'Song đao danh trấn thiên hạ của Nam Cung Phó Xạ.' },
    xuan_loi:            { rarity: 'unique', wx: 'wood',  lore: 'Trường đao xuất vỏ như sấm xuân của Nam Cung Phó Xạ.' },
    dai_luong_long_tuoc: { rarity: 'unique', wx: 'earth', lore: 'Bội đao biểu tượng của Bắc Lương Vương Phủ.' },
    moc_ma_nguu:         { rarity: 'unique', wx: 'metal', lore: 'Thần kiếm từng theo Kiếm Thần Lý Thuần Cương phá giáp.' },
    mai_tu_tuu:          { rarity: 'unique', wx: 'fire',  lore: 'Thần thương Bạch Y Binh Tiên Trần Chi Báo.' },
    sat_sinh_dao:        { rarity: 'unique', wx: 'fire',  lore: 'Hàn đao sát phạt không lưu tình trên biên ải.' },
    tuyet_long_ma:       { rarity: 'unique', wx: 'earth', lore: 'Tuấn mã đầu đàn của Đại Tuyết Long Kỵ.' },
    bach_ho_ky:          { rarity: 'unique', wx: 'water', lore: 'Chiến mã quen đạp tuyết băng ở bắc địa.' }
  };
  Object.entries(existingUpgrades).forEach(([id, meta]) => {
    if (ANCILLARIES[id]) Object.assign(ANCILLARIES[id], meta);
  });

  const EXTRA_112 = [
    // --- 30 ADDITIONAL WEAPONS (total 36 weapons: 12 unique, 12 exceptional, 6 refined, 6 common) ---
    // 6 more Unique Weapons
    { id: 'wep_thai_a', slot: 'weapon', rarity: 'unique', wx: 'metal', name: 'Kiếm Thái A', cost: 340, martial: 15, cmd: 5, atkMult: 1.12, desc: '+15 Vũ Lực, +5 Thống Soái, +12% Công (Đào Hoa Kiếm Thần Đặng Thái A)' },
    { id: 'wep_sat_na', slot: 'weapon', rarity: 'unique', wx: 'wood', name: 'Sát Na Thương', cost: 290, martial: 13, cmd: 3, vsCavMult: 1.18, desc: '+13 Vũ Lực, +18% chống Kỵ (Thanh Điểu — Bính Tử Sĩ)' },
    { id: 'wep_dai_suong', slot: 'weapon', rarity: 'unique', wx: 'fire', name: 'Trường Đao Đại Sương', cost: 280, martial: 12, cmd: 4, chargeMult: 1.14, desc: '+12 Vũ Lực, +14% Xung Kích (Thần binh Võ Đế Thành)' },
    { id: 'wep_bac_luong_dao', slot: 'weapon', rarity: 'unique', wx: 'earth', name: 'Bắc Lương Hãn Đao', cost: 310, martial: 13, cmd: 8, morale: 6, desc: '+13 Vũ Lực, +8 Thống Soái, +6 Sĩ Khí (Vương đao Từ Kiêu)' },
    { id: 'wep_hong_tu_dao', slot: 'weapon', rarity: 'unique', wx: 'water', name: 'Hồng Tụ Đao', cost: 270, martial: 11, cmd: 6, cdMult: 0.82, desc: '+11 Vũ Lực, -18% hồi chiêu tuyệt kỹ' },
    { id: 'wep_thuc_son_kiem', slot: 'weapon', rarity: 'unique', wx: 'metal', name: 'Thần Phù Cổ Kiếm', cost: 320, martial: 14, cmd: 6, atkMult: 1.10, desc: '+14 Vũ Lực, +10% Xuyên Giáp (Tây Sở Cổ Kiếm)' },
    // 12 Exceptional Weapons
    { id: 'wep_ex_han_tuyet', slot: 'weapon', rarity: 'exceptional', wx: 'water', name: 'Hàn Tuyết Kiếm', cost: 220, martial: 9, cmd: 3, atkMult: 1.06, desc: '+9 Vũ Lực, +6% Công' },
    { id: 'wep_ex_long_tuyen', slot: 'weapon', rarity: 'exceptional', wx: 'metal', name: 'Long Tuyền Bảo Kiếm', cost: 230, martial: 10, cmd: 2, desc: '+10 Vũ Lực, +2 Thống Soái' },
    { id: 'wep_ex_pha_giap', slot: 'weapon', rarity: 'exceptional', wx: 'fire', name: 'Phá Giáp Trọng Mâu', cost: 210, martial: 9, cmd: 2, vsCavMult: 1.12, desc: '+9 Vũ Lực, +12% chống Kỵ' },
    { id: 'wep_ex_huyet_lang', slot: 'weapon', rarity: 'exceptional', wx: 'fire', name: 'Huyết Lang Loan Đao', cost: 215, martial: 10, cmd: 1, chargeMult: 1.10, desc: '+10 Vũ Lực, +10% Xung Kích (Bắc Mãng)' },
    { id: 'wep_ex_thanh_suong', slot: 'weapon', rarity: 'exceptional', wx: 'wood', name: 'Thanh Sương Trường Kích', cost: 225, martial: 9, cmd: 4, desc: '+9 Vũ Lực, +4 Thống Soái' },
    { id: 'wep_ex_tram_ma', slot: 'weapon', rarity: 'exceptional', wx: 'earth', name: 'Trảm Ma Trọng Đao', cost: 235, martial: 11, cmd: 2, moraleShock: 2.5, desc: '+11 Vũ Lực, -2.5 Sĩ Khí địch' },
    { id: 'wep_ex_cuu_hoan', slot: 'weapon', rarity: 'exceptional', wx: 'metal', name: 'Cửu Hoàn Kim Đao', cost: 205, martial: 8, cmd: 4, desc: '+8 Vũ Lực, +4 Thống Soái' },
    { id: 'wep_ex_ngoc_tieu', slot: 'weapon', rarity: 'exceptional', wx: 'water', name: 'Ngọc Tiêu Kiếm Trượng', cost: 210, martial: 7, cmd: 7, cdMult: 0.90, desc: '+7 Vũ Lực, +7 Thống Soái, -10% hồi chiêu' },
    { id: 'wep_ex_kim_cang_xu', slot: 'weapon', rarity: 'exceptional', wx: 'earth', name: 'Kim Cang Hàng Ma Xử', cost: 230, martial: 10, cmd: 3, def: 4, desc: '+10 Vũ Lực, +4 Phòng Thủ (Lạn Đà Sơn)' },
    { id: 'wep_ex_phuong_thien', slot: 'weapon', rarity: 'exceptional', wx: 'fire', name: 'Phương Thiên Họa Kích', cost: 240, martial: 11, cmd: 3, chargeMult: 1.09, desc: '+11 Vũ Lực, +9% Xung Kích' },
    { id: 'wep_ex_bach_vu_cung', slot: 'weapon', rarity: 'exceptional', wx: 'wood', name: 'Bạch Vũ Thần Cung', cost: 215, martial: 8, cmd: 5, atkMult: 1.06, desc: '+8 Vũ Lực, +5 Thống Soái, +6% Công' },
    { id: 'wep_ex_o_kim_thuong', slot: 'weapon', rarity: 'exceptional', wx: 'metal', name: 'Ô Kim Hổ Đầu Thương', cost: 220, martial: 10, cmd: 2, vsCavMult: 1.10, desc: '+10 Vũ Lực, +10% chống Kỵ' },
    // 6 Refined Weapons
    { id: 'wep_ref_tinh_cuong', slot: 'weapon', rarity: 'refined', wx: 'metal', name: 'Tinh Cương Chiến Đao', cost: 130, martial: 6, cmd: 1, desc: '+6 Vũ Lực, +1 Thống Soái' },
    { id: 'wep_ref_truong_kiem', slot: 'weapon', rarity: 'refined', wx: 'water', name: 'Thất Tinh Trường Kiếm', cost: 135, martial: 6, cmd: 2, desc: '+6 Vũ Lực, +2 Thống Soái' },
    { id: 'wep_ref_ky_thuong', slot: 'weapon', rarity: 'refined', wx: 'fire', name: 'Thiết Kỵ Trường Thương', cost: 130, martial: 6, cmd: 1, chargeMult: 1.05, desc: '+6 Vũ Lực, +5% Xung Kích' },
    { id: 'wep_ref_phu_viet', slot: 'weapon', rarity: 'refined', wx: 'wood', name: 'Chiến Phủ Bắc Cương', cost: 140, martial: 7, cmd: 0, desc: '+7 Vũ Lực' },
    { id: 'wep_ref_cung_sat', slot: 'weapon', rarity: 'refined', wx: 'water', name: 'Cường Cung Thiết Thai', cost: 125, martial: 5, cmd: 3, desc: '+5 Vũ Lực, +3 Thống Soái' },
    { id: 'wep_ref_thiet_gian', slot: 'weapon', rarity: 'refined', wx: 'earth', name: 'Ô Thiết Giản', cost: 135, martial: 6, cmd: 2, def: 2, desc: '+6 Vũ Lực, +2 Phòng Thủ' },
    // 6 Common Weapons
    { id: 'wep_com_dao', slot: 'weapon', rarity: 'common', wx: 'fire', name: 'Chế Thức Hoành Đao', cost: 70, martial: 3, cmd: 0, desc: '+3 Vũ Lực' },
    { id: 'wep_com_kiem', slot: 'weapon', rarity: 'common', wx: 'metal', name: 'Thanh Đồng Cổ Kiếm', cost: 70, martial: 3, cmd: 1, desc: '+3 Vũ Lực, +1 Thống Soái' },
    { id: 'wep_com_thuong', slot: 'weapon', rarity: 'common', wx: 'wood', name: 'Hồng Anh Trường Thương', cost: 65, martial: 3, cmd: 0, desc: '+3 Vũ Lực' },
    { id: 'wep_com_loan', slot: 'weapon', rarity: 'common', wx: 'fire', name: 'Thảo Nguyên Loan Đao', cost: 65, martial: 3, cmd: 0, desc: '+3 Vũ Lực (Bắc Mãng)' },
    { id: 'wep_com_cung', slot: 'weapon', rarity: 'common', wx: 'water', name: 'Săn Bắn Mộc Cung', cost: 60, martial: 2, cmd: 1, desc: '+2 Vũ Lực, +1 Thống Soái' },
    { id: 'wep_com_truong', slot: 'weapon', rarity: 'common', wx: 'earth', name: 'Tề Mi Thiết Côn', cost: 60, martial: 2, cmd: 1, def: 1, desc: '+2 Vũ Lực, +1 Phòng Thủ' },

    // --- 24 ARMOURS (6 unique, 8 exceptional, 6 refined, 4 common) ---
    { id: 'arm_minh_quang', slot: 'armour', rarity: 'unique', wx: 'metal', name: 'Đại Tuyết Long Kỵ Minh Quang Khải', cost: 320, def: 18, cmd: 8, morale: 8, desc: '+18 Giáp, +8 Thống Soái, +8 Sĩ Khí (Tinh nhuệ Bắc Lương)' },
    { id: 'arm_bach_hung', slot: 'armour', rarity: 'unique', wx: 'earth', name: 'Bạch Hùng Chiến Giáp', cost: 310, def: 17, martial: 5, morale: 6, desc: '+17 Giáp, +5 Vũ Lực, +6 Sĩ Khí (Trần Chi Báo)' },
    { id: 'arm_bac_luong_bao', slot: 'armour', rarity: 'unique', wx: 'earth', name: 'Bắc Lương Vương Bào', cost: 300, def: 12, cmd: 14, morale: 10, desc: '+12 Giáp, +14 Thống Soái, +10 Sĩ Khí (Từ Kiêu / Từ Phượng Niên)' },
    { id: 'arm_thien_su_bao', slot: 'armour', rarity: 'unique', wx: 'water', name: 'Long Hổ Thiên Sư Đạo Bào', cost: 290, def: 11, cmd: 12, cdMult: 0.88, desc: '+11 Giáp, +12 Thống Soái, -12% hồi chiêu' },
    { id: 'arm_kim_cang_casa', slot: 'armour', rarity: 'unique', wx: 'wood', name: 'Lạn Đà Kim Cương Cà Sa', cost: 300, def: 16, martial: 6, morale: 8, desc: '+16 Giáp, +6 Vũ Lực, +8 Sĩ Khí (Phật Môn)' },
    { id: 'arm_hac_thiet_mang', slot: 'armour', rarity: 'unique', wx: 'fire', name: 'Bắc Mãng Hắc Thiết Trọng Giáp', cost: 315, def: 19, martial: 6, desc: '+19 Giáp, +6 Vũ Lực (Thác Bạt Bồ Tát)' },
    // 8 Exceptional Armours
    { id: 'arm_ex_son_van', slot: 'armour', rarity: 'exceptional', wx: 'metal', name: 'Sơn Văn Liên Hoàn Giáp', cost: 210, def: 13, cmd: 3, desc: '+13 Giáp, +3 Thống Soái' },
    { id: 'arm_ex_nguy_vu', slot: 'armour', rarity: 'exceptional', wx: 'earth', name: 'Ngụy Võ Trọng Khải', cost: 220, def: 14, morale: 4, desc: '+14 Giáp, +4 Sĩ Khí' },
    { id: 'arm_ex_thanh_y', slot: 'armour', rarity: 'exceptional', wx: 'water', name: 'Thượng Âm Nho Sĩ Bào', cost: 195, def: 8, cmd: 9, desc: '+8 Giáp, +9 Thống Soái' },
    { id: 'arm_ex_phuong_vu', slot: 'armour', rarity: 'exceptional', wx: 'fire', name: 'Phượng Vũ Hồng Giáp', cost: 215, def: 12, martial: 4, morale: 4, desc: '+12 Giáp, +4 Vũ Lực, +4 Sĩ Khí' },
    { id: 'arm_ex_huyen_giap', slot: 'armour', rarity: 'exceptional', wx: 'metal', name: 'Huyền Giáp Thiết Phù Đồ', cost: 230, def: 15, martial: 3, desc: '+15 Giáp, +3 Vũ Lực' },
    { id: 'arm_ex_bach_ho_bi', slot: 'armour', rarity: 'exceptional', wx: 'wood', name: 'Bạch Hổ Bì Nhung Giáp', cost: 205, def: 11, martial: 5, desc: '+11 Giáp, +5 Vũ Lực' },
    { id: 'arm_ex_tay_so_bao', slot: 'armour', rarity: 'exceptional', wx: 'earth', name: 'Tây Sở Cẩm Chiến Bào', cost: 210, def: 10, cmd: 7, morale: 5, desc: '+10 Giáp, +7 Thống Soái, +5 Sĩ Khí' },
    { id: 'arm_ex_vo_dang_bao', slot: 'armour', rarity: 'exceptional', wx: 'water', name: 'Võ Đang Thái Cực Đạo Bào', cost: 200, def: 10, cmd: 6, cdMult: 0.92, desc: '+10 Giáp, +6 Thống Soái, -8% hồi chiêu' },
    // 6 Refined Armours
    { id: 'arm_ref_linh_giap', slot: 'armour', rarity: 'refined', wx: 'metal', name: 'Tinh Thiết Lân Giáp', cost: 130, def: 9, cmd: 1, desc: '+9 Giáp, +1 Thống Soái' },
    { id: 'arm_ref_ky_giap', slot: 'armour', rarity: 'refined', wx: 'fire', name: 'Khinh Kỵ Minh Giáp', cost: 125, def: 8, martial: 2, desc: '+8 Giáp, +2 Vũ Lực' },
    { id: 'arm_ref_quan_bao', slot: 'armour', rarity: 'refined', wx: 'earth', name: 'Đô Đốc Chiến Bào', cost: 130, def: 7, cmd: 4, desc: '+7 Giáp, +4 Thống Soái' },
    { id: 'arm_ref_da_giap', slot: 'armour', rarity: 'refined', wx: 'wood', name: 'Tê Ngưu Bì Giáp', cost: 120, def: 8, morale: 2, desc: '+8 Giáp, +2 Sĩ Khí' },
    { id: 'arm_ref_muu_si', slot: 'armour', rarity: 'refined', wx: 'water', name: 'Thanh Sam Mưu Sĩ', cost: 120, def: 5, cmd: 5, desc: '+5 Giáp, +5 Thống Soái' },
    { id: 'arm_ref_bac_mang', slot: 'armour', rarity: 'refined', wx: 'fire', name: 'Bắc Mãng Lang Bì Giáp', cost: 125, def: 8, martial: 2, desc: '+8 Giáp, +2 Vũ Lực' },
    // 4 Common Armours
    { id: 'arm_com_thiet', slot: 'armour', rarity: 'common', wx: 'metal', name: 'Thiết Phiến Chế Giáp', cost: 65, def: 5, desc: '+5 Giáp' },
    { id: 'arm_com_bi', slot: 'armour', rarity: 'common', wx: 'wood', name: 'Ngưu Bì Khinh Giáp', cost: 60, def: 4, morale: 1, desc: '+4 Giáp, +1 Sĩ Khí' },
    { id: 'arm_com_vai', slot: 'armour', rarity: 'common', wx: 'water', name: 'Bố Y Văn Sĩ', cost: 55, def: 2, cmd: 3, desc: '+2 Giáp, +3 Thống Soái' },
    { id: 'arm_com_dong', slot: 'armour', rarity: 'common', wx: 'earth', name: 'Đồng Hộ Tâm Kính', cost: 65, def: 5, desc: '+5 Giáp' },

    // --- 18 ADDITIONAL MOUNTS (total 20 mounts: 6 unique, 6 exceptional, 4 refined, 4 common) ---
    { id: 'mnt_tuyet_ly_hoa', slot: 'mount', rarity: 'unique', wx: 'wood', name: 'Tuyết Lý Tàng Hoa', cost: 280, martial: 4, cmd: 8, speedMult: 1.16, desc: '+16% tốc độ, +8 Thống Soái, +4 Vũ Lực' },
    { id: 'mnt_o_van_tuyet', slot: 'mount', rarity: 'unique', wx: 'fire', name: 'Ô Vân Đạp Tuyết', cost: 270, martial: 5, cmd: 6, speedMult: 1.15, chargeMult: 1.10, desc: '+15% tốc độ, +10% Xung Kích' },
    { id: 'mnt_han_huyet_cau', slot: 'mount', rarity: 'unique', wx: 'fire', name: 'Bắc Mãng Hãn Huyết Bảo Câu', cost: 290, martial: 6, cmd: 5, speedMult: 1.17, desc: '+17% tốc độ, +6 Vũ Lực (Tuấn mã thảo nguyên)' },
    { id: 'mnt_bach_loc_vd', slot: 'mount', rarity: 'unique', wx: 'water', name: 'Bạch Lộc Võ Đang', cost: 260, cmd: 10, morale: 6, speedMult: 1.12, desc: '+12% tốc độ, +10 Thống Soái, +6 Sĩ Khí' },
    // 6 Exceptional Mounts
    { id: 'mnt_ex_dai_uyen', slot: 'mount', rarity: 'exceptional', wx: 'fire', name: 'Tây Vực Đại Uyển Mã', cost: 185, martial: 3, cmd: 4, speedMult: 1.12, desc: '+12% tốc độ, +4 Thống Soái' },
    { id: 'mnt_ex_luong_chau', slot: 'mount', rarity: 'exceptional', wx: 'earth', name: 'Lương Châu Thiết Kỵ Mã', cost: 180, def: 4, cmd: 4, speedMult: 1.10, desc: '+10% tốc độ, +4 Giáp, +4 Thống Soái' },
    { id: 'mnt_ex_thanh_thong', slot: 'mount', rarity: 'exceptional', wx: 'wood', name: 'Thanh Thông Chiến Mã', cost: 175, martial: 3, speedMult: 1.11, chargeMult: 1.06, desc: '+11% tốc độ, +6% Xung Kích' },
    { id: 'mnt_ex_hoang_phieu', slot: 'mount', rarity: 'exceptional', wx: 'earth', name: 'Hoàng Phiêu Tuấn Mã', cost: 175, cmd: 5, morale: 4, speedMult: 1.10, desc: '+10% tốc độ, +5 Thống Soái, +4 Sĩ Khí' },
    { id: 'mnt_ex_hac_phong', slot: 'mount', rarity: 'exceptional', wx: 'metal', name: 'Hắc Phong Thảo Nguyên Mã', cost: 180, martial: 4, speedMult: 1.12, desc: '+12% tốc độ, +4 Vũ Lực' },
    { id: 'mnt_ex_chien_xa', slot: 'mount', rarity: 'exceptional', wx: 'metal', name: 'Bọc Sắt Chiến Xa', cost: 195, def: 7, martial: 4, speedMult: 1.06, desc: '+7 Giáp, +4 Vũ Lực, +6% tốc độ' },
    // 4 Refined Mounts
    { id: 'mnt_ref_bac_ma', slot: 'mount', rarity: 'refined', wx: 'fire', name: 'Bắc Địa Chiến Mã', cost: 115, martial: 2, speedMult: 1.08, desc: '+8% tốc độ, +2 Vũ Lực' },
    { id: 'mnt_ref_quan_ma', slot: 'mount', rarity: 'refined', wx: 'earth', name: 'Quân Trấn Tuấn Mã', cost: 115, cmd: 3, speedMult: 1.08, desc: '+8% tốc độ, +3 Thống Soái' },
    { id: 'mnt_ref_bach_ma', slot: 'mount', rarity: 'refined', wx: 'water', name: 'Bạch Long Câu', cost: 110, morale: 3, speedMult: 1.07, desc: '+7% tốc độ, +3 Sĩ Khí' },
    { id: 'mnt_ref_hong_ma', slot: 'mount', rarity: 'refined', wx: 'wood', name: 'Xích Thố Hậu Duệ', cost: 120, martial: 2, cmd: 2, speedMult: 1.08, desc: '+8% tốc độ, +2 Vũ Lực, +2 Thống Soái' },
    // 4 Common Mounts
    { id: 'mnt_com_ky', slot: 'mount', rarity: 'common', wx: 'wood', name: 'Quân Mã Thường', cost: 60, speedMult: 1.04, desc: '+4% tốc độ' },
    { id: 'mnt_com_la', slot: 'mount', rarity: 'common', wx: 'earth', name: 'Thổ Địa Chiến Mã', cost: 60, def: 1, speedMult: 1.04, desc: '+4% tốc độ, +1 Giáp' },
    { id: 'mnt_com_thao', slot: 'mount', rarity: 'common', wx: 'fire', name: 'Thảo Nguyên Khinh Mã', cost: 60, speedMult: 1.05, desc: '+5% tốc độ' },
    { id: 'mnt_com_xe', slot: 'mount', rarity: 'common', wx: 'water', name: 'Mộc Xa Hành Quân', cost: 55, cmd: 2, speedMult: 1.02, desc: '+2 Thống Soái' },

    // --- 20 FOLLOWERS (6 unique, 6 exceptional, 4 refined, 4 common) ---
    { id: 'fol_tu_si_thien_can', slot: 'follower', rarity: 'unique', wx: 'fire', name: 'Tử Sĩ Thiên Can', cost: 280, martial: 8, def: 6, morale: 8, desc: '+8 Vũ Lực, +6 Giáp, +8 Sĩ Khí (Ám vệ Bắc Lương)' },
    { id: 'fol_ngo_gia_kiem_ty', slot: 'follower', rarity: 'unique', wx: 'metal', name: 'Ngô Gia Kiếm Tỳ', cost: 270, martial: 10, cmd: 4, atkMult: 1.07, desc: '+10 Vũ Lực, +7% Công (Kiếm Trủng)' },
    { id: 'fol_thinh_trieu_hoa_su', slot: 'follower', rarity: 'unique', wx: 'water', name: 'Họa Sư Thính Triều Đình', cost: 260, cmd: 12, goldBonus: 45, desc: '+12 Thống Soái, +45 Bạc/lượt' },
    { id: 'fol_bac_luong_mat_tham', slot: 'follower', rarity: 'unique', wx: 'water', name: 'Thủ Lĩnh Mật Thám Bắc Lương', cost: 265, cmd: 10, supplyBonus: 40, desc: '+10 Thống Soái, +40 Quân Lương/lượt' },
    { id: 'fol_lao_hoang_tuu', slot: 'follower', rarity: 'unique', wx: 'wood', name: 'Lão Hoàng Dâng Rượu', cost: 290, martial: 9, morale: 12, desc: '+9 Vũ Lực, +12 Sĩ Khí (Kiếm Cửu Hoàng)' },
    { id: 'fol_nho_sinh_thuong_am', slot: 'follower', rarity: 'unique', wx: 'earth', name: 'Học Sĩ Thượng Âm Học Cung', cost: 275, cmd: 13, goldBonus: 55, desc: '+13 Thống Soái, +55 Bạc/lượt' },
    // 6 Exceptional Followers
    { id: 'fol_ex_quan_y', slot: 'follower', rarity: 'exceptional', wx: 'wood', name: 'Thần Y Đại Doanh', cost: 180, def: 5, morale: 6, supplyBonus: 25, desc: '+5 Giáp, +6 Sĩ Khí, +25 Lương/lượt' },
    { id: 'fol_ex_tuong_cong', slot: 'follower', rarity: 'exceptional', wx: 'metal', name: 'Đại Tượng Công Thành', cost: 185, martial: 5, cmd: 5, goldBonus: 25, desc: '+5 Vũ Lực, +5 Thống Soái, +25 Bạc/lượt' },
    { id: 'fol_ex_dao_dong', slot: 'follower', rarity: 'exceptional', wx: 'water', name: 'Đạo Đồng Long Hổ Sơn', cost: 175, cmd: 8, morale: 4, desc: '+8 Thống Soái, +4 Sĩ Khí' },
    { id: 'fol_ex_tang_binh', slot: 'follower', rarity: 'exceptional', wx: 'earth', name: 'Hộ Pháp Tăng Lạn Đà', cost: 185, def: 7, morale: 6, desc: '+7 Giáp, +6 Sĩ Khí' },
    { id: 'fol_ex_tham_quan', slot: 'follower', rarity: 'exceptional', wx: 'water', name: 'Hành Quân Tham Mưu', cost: 180, cmd: 9, supplyBonus: 20, desc: '+9 Thống Soái, +20 Lương/lượt' },
    { id: 'fol_ex_ky_hieu', slot: 'follower', rarity: 'exceptional', wx: 'fire', name: 'Kỳ Hiệu Tiền Phong', cost: 175, martial: 6, morale: 6, desc: '+6 Vũ Lực, +6 Sĩ Khí' },
    // 4 Refined Followers
    { id: 'fol_ref_thu_dong', slot: 'follower', rarity: 'refined', wx: 'water', name: 'Thư Đồng Tùy Tùng', cost: 110, cmd: 5, goldBonus: 15, desc: '+5 Thống Soái, +15 Bạc/lượt' },
    { id: 'fol_ref_than_ve', slot: 'follower', rarity: 'refined', wx: 'metal', name: 'Thân Vệ Giáp Sĩ', cost: 115, def: 5, martial: 2, desc: '+5 Giáp, +2 Vũ Lực' },
    { id: 'fol_ref_trinh_sat', slot: 'follower', rarity: 'refined', wx: 'wood', name: 'Thám Mã Biên Ải', cost: 110, cmd: 4, speedMult: 1.04, desc: '+4 Thống Soái, +4% tốc độ' },
    { id: 'fol_ref_tai_chinh', slot: 'follower', rarity: 'refined', wx: 'earth', name: 'Chủ Bạ Quân Lương', cost: 115, goldBonus: 25, supplyBonus: 15, desc: '+25 Bạc/lượt, +15 Lương/lượt' },
    // 4 Common Followers
    { id: 'fol_com_linh_hieu', slot: 'follower', rarity: 'common', wx: 'fire', name: 'Truyền Lệnh Binh', cost: 55, cmd: 2, desc: '+2 Thống Soái' },
    { id: 'fol_com_tho_ren', slot: 'follower', rarity: 'common', wx: 'metal', name: 'Thợ Rèn Hành Quân', cost: 60, def: 2, desc: '+2 Giáp' },
    { id: 'fol_com_thao_duoc', slot: 'follower', rarity: 'common', wx: 'wood', name: 'Y Công Tập Sự', cost: 55, morale: 2, desc: '+2 Sĩ Khí' },
    { id: 'fol_com_thu_lai', slot: 'follower', rarity: 'common', wx: 'earth', name: 'Thư Lại Phủ Nha', cost: 60, goldBonus: 12, desc: '+12 Bạc/lượt' },

    // --- 20 ACCESSORIES (8 unique, 6 exceptional, 4 refined, 2 common) ---
    { id: 'acc_bac_luong_ho_phu', slot: 'accessory', rarity: 'unique', wx: 'earth', name: 'Bắc Lương Hổ Phù', cost: 340, cmd: 15, morale: 10, goldBonus: 50, desc: '+15 Thống Soái, +10 Sĩ Khí, +50 Bạc/lượt (Binh quyền ba mươi vạn thiết kỵ)' },
    { id: 'acc_bach_de_bao_phac', slot: 'accessory', rarity: 'unique', wx: 'water', name: 'Bạch Đế Bão Phác Quyết', cost: 310, martial: 11, def: 8, cdMult: 0.85, desc: '+11 Vũ Lực, +8 Giáp, -15% hồi chiêu (Bí kíp Thính Triều)' },
    { id: 'acc_dai_hoang_dinh', slot: 'accessory', rarity: 'unique', wx: 'wood', name: 'Đại Hoàng Đình Tâm Pháp', cost: 320, martial: 10, def: 10, morale: 8, desc: '+10 Vũ Lực, +10 Giáp, +8 Sĩ Khí (Võ Đang bí truyền)' },
    { id: 'acc_luong_tu_thanh_xa', slot: 'accessory', rarity: 'unique', wx: 'metal', name: 'Lưỡng Tụ Thanh Xà Kiếm Phổ', cost: 330, martial: 14, atkMult: 1.10, desc: '+14 Vũ Lực, +10% Công (Tuyệt học Lý Thuần Cương)' },
    { id: 'acc_an_truyen_quoc', slot: 'accessory', rarity: 'unique', wx: 'earth', name: 'Ấn Truyền Quốc Ly Dương', cost: 350, cmd: 16, morale: 12, goldBonus: 65, desc: '+16 Thống Soái, +12 Sĩ Khí, +65 Bạc/lượt' },
    { id: 'acc_tay_so_bich_ngoc', slot: 'accessory', rarity: 'unique', wx: 'water', name: 'Tây Sở Bích Ngọc Ấn', cost: 300, cmd: 12, morale: 8, goldBonus: 45, desc: '+12 Thống Soái, +8 Sĩ Khí, +45 Bạc/lượt (Khương Nê)' },
    { id: 'acc_thai_binh_yeu_thuat', slot: 'accessory', rarity: 'unique', wx: 'fire', name: 'Thái Bình Binh Thư', cost: 310, cmd: 13, chargeMult: 1.10, moraleShock: 3.0, desc: '+13 Thống Soái, +10% Xung Kích, -3 Sĩ Khí địch' },
    { id: 'acc_luc_chau_dia_do', slot: 'accessory', rarity: 'unique', wx: 'wood', name: 'Cửu Châu Sơn Hà Đồ', cost: 295, cmd: 11, speedMult: 1.08, supplyBonus: 55, desc: '+11 Thống Soái, +8% tốc độ, +55 Lương/lượt' },
    // 6 Exceptional Accessories
    { id: 'acc_ex_binh_phap_ton', slot: 'accessory', rarity: 'exceptional', wx: 'water', name: 'Xuân Thu Binh Pháp Lược', cost: 200, cmd: 9, morale: 4, desc: '+9 Thống Soái, +4 Sĩ Khí' },
    { id: 'acc_ex_ngoc_boi_long', slot: 'accessory', rarity: 'exceptional', wx: 'earth', name: 'Bàn Long Ngọc Bội', cost: 195, cmd: 7, goldBonus: 35, desc: '+7 Thống Soái, +35 Bạc/lượt' },
    { id: 'acc_ex_kim_cang_kinh', slot: 'accessory', rarity: 'exceptional', wx: 'wood', name: 'Kim Cang Bất Hoại Kinh', cost: 205, def: 9, morale: 5, desc: '+9 Giáp, +5 Sĩ Khí' },
    { id: 'acc_ex_kiem_tam_thach', slot: 'accessory', rarity: 'exceptional', wx: 'metal', name: 'Kiếm Tâm Ma Thạch', cost: 210, martial: 8, atkMult: 1.05, desc: '+8 Vũ Lực, +5% Công' },
    { id: 'acc_ex_hoa_cong_do', slot: 'accessory', rarity: 'exceptional', wx: 'fire', name: 'Hỏa Công Trận Đồ', cost: 200, martial: 6, cmd: 6, moraleShock: 2.0, desc: '+6 Vũ Lực, +6 Thống Soái, -2 Sĩ Khí địch' },
    { id: 'acc_ex_lang_vuong_lenh', slot: 'accessory', rarity: 'exceptional', wx: 'fire', name: 'Lang Vương Kim Lệnh', cost: 205, martial: 7, chargeMult: 1.08, desc: '+7 Vũ Lực, +8% Xung Kích (Bắc Mãng)' },
    // 4 Refined Accessories
    { id: 'acc_ref_ngoc_an', slot: 'accessory', rarity: 'refined', wx: 'earth', name: 'Thanh Ngọc Quan Ấn', cost: 120, cmd: 5, goldBonus: 18, desc: '+5 Thống Soái, +18 Bạc/lượt' },
    { id: 'acc_ref_sa_ban_do', slot: 'accessory', rarity: 'refined', wx: 'water', name: 'Biên Ải Địa Hình Đồ', cost: 115, cmd: 5, supplyBonus: 18, desc: '+5 Thống Soái, +18 Lương/lượt' },
    { id: 'acc_ref_ho_tam_phu', slot: 'accessory', rarity: 'refined', wx: 'wood', name: 'Long Hổ Hộ Thân Phù', cost: 115, def: 4, morale: 4, desc: '+4 Giáp, +4 Sĩ Khí' },
    { id: 'acc_ref_tuu_ho_lo', slot: 'accessory', rarity: 'refined', wx: 'fire', name: 'Liệt Tửu Hồ Lô', cost: 110, martial: 4, morale: 4, desc: '+4 Vũ Lực, +4 Sĩ Khí' },
    // 2 Common Accessories
    { id: 'acc_com_dong_kinh', slot: 'accessory', rarity: 'common', wx: 'metal', name: 'Cổ Đồng Giám', cost: 60, cmd: 2, def: 1, desc: '+2 Thống Soái, +1 Giáp' },
    { id: 'acc_com_truc_gian', slot: 'accessory', rarity: 'common', wx: 'water', name: 'Binh Thư Trúc Giản', cost: 60, cmd: 3, desc: '+3 Thống Soái' }
  ];

  EXTRA_112.forEach(item => {
    ANCILLARIES[item.id] = item;
  });

  // Expand ANCILLARY_SETS from 4 -> EXACTLY 20 Legendary Sets (preserving original 4 sets!)
  const EXTRA_16_SETS = [
    { id: 'set_bac_luong_the_tu', name: 'Bộ Bắc Lương Thế Tử', items: ['dai_luong_long_tuoc', 'arm_bac_luong_bao', 'acc_bac_luong_ho_phu'], atkMult: 1.15, def: 10, cmd: 12, morale: 10, desc: 'Đại Lương Long Tước + Bắc Lương Vương Bào + Hổ Phù: +15% Công, +10 Giáp, +12 Thống Soái' },
    { id: 'set_kiem_than_quy_lai', name: 'Bộ Kiếm Thần Quy Lai', items: ['moc_ma_nguu', 'acc_luong_tu_thanh_xa'], atkMult: 1.18, martial: 10, desc: 'Mộc Mã Ngưu + Lưỡng Tụ Thanh Xà: +18% Công, +10 Vũ Lực' },
    { id: 'set_bach_y_binh_tien', name: 'Bộ Bạch Y Binh Tiên', items: ['mai_tu_tuu', 'arm_bach_hung'], atkMult: 1.14, def: 10, morale: 8, desc: 'Mai Tử Tửu + Bạch Hùng Giáp: +14% Công, +10 Giáp, +8 Sĩ Khí' },
    { id: 'set_dao_quan_bao_tuyet', name: 'Bộ Thập Cửu Đình Bạch Hồ', items: ['tu_dong', 'acc_bach_de_bao_phac'], atkMult: 1.15, chargeMult: 1.14, desc: 'Tú Đông Đao + Bạch Đế Bão Phác Quyết: +15% Công, +14% Xung Kích' },
    { id: 'set_xuan_loi_kiet_tac', name: 'Bộ Xuân Lôi Phá Trận', items: ['xuan_loi', 'mnt_tuyet_ly_hoa'], atkMult: 1.12, speedMult: 1.10, desc: 'Xuân Lôi Đao + Tuyết Lý Tàng Hoa: +12% Công, +10% Tốc Độ' },
    { id: 'set_dai_tuyet_long_ky', name: 'Bộ Đại Tuyết Long Kỵ Thống Lĩnh', items: ['wep_bac_luong_dao', 'arm_minh_quang', 'tuyet_long_ma'], atkMult: 1.16, def: 12, chargeMult: 1.15, desc: 'Bắc Lương Hãn Đao + Minh Quang Khải + Tuyết Long Mã: +16% Công, +12 Giáp, +15% Xung Kích' },
    { id: 'set_dao_hoa_kiem_than', name: 'Bộ Đào Hoa Kiếm Thần', items: ['wep_thai_a', 'fol_ngo_gia_kiem_ty'], atkMult: 1.16, martial: 8, desc: 'Kiếm Thái A + Ngô Gia Kiếm Tỳ: +16% Công, +8 Vũ Lực' },
    { id: 'set_thanh_dieu_sat_na', name: 'Bộ Bính Tử Sĩ Sát Na', items: ['wep_sat_na', 'fol_tu_si_thien_can'], atkMult: 1.13, def: 8, morale: 6, desc: 'Sát Na Thương + Tử Sĩ Thiên Can: +13% Công, +8 Giáp' },
    { id: 'set_vo_de_thanh_truyen', name: 'Bộ Võ Đế Thành Truyền Thừa', items: ['wep_dai_suong', 'mnt_o_van_tuyet'], atkMult: 1.14, chargeMult: 1.12, desc: 'Đại Sương + Ô Vân Đạp Tuyết: +14% Công, +12% Xung Kích' },
    { id: 'set_bac_mang_vo_than', name: 'Bộ Bắc Mãng Quân Thần', items: ['arm_hac_thiet_mang', 'mnt_han_huyet_cau', 'acc_ex_lang_vuong_lenh'], atkMult: 1.15, def: 12, chargeMult: 1.15, desc: 'Hắc Thiết Trọng Giáp + Hãn Huyết Câu + Lang Vương Lệnh: +15% Công, +12 Giáp' },
    { id: 'set_long_ho_thien_su', name: 'Bộ Long Hổ Thiên Sư', items: ['arm_thien_su_bao', 'fol_ex_dao_dong'], cmd: 12, morale: 10, desc: 'Thiên Sư Đạo Bào + Đạo Đồng Long Hổ: +12 Thống Soái, +10 Sĩ Khí' },
    { id: 'set_vo_dang_chan_nhan', name: 'Bộ Võ Đang Đại Hoàng Đình', items: ['mnt_bach_loc_vd', 'acc_dai_hoang_dinh'], def: 10, cmd: 10, morale: 10, desc: 'Bạch Lộc Võ Đang + Đại Hoàng Đình: +10 Giáp, +10 Thống Soái, +10 Sĩ Khí' },
    { id: 'set_lan_da_phat_ton', name: 'Bộ Lạn Đà Kim Cang', items: ['wep_ex_kim_cang_xu', 'arm_kim_cang_casa'], def: 14, morale: 10, desc: 'Kim Cang Hàng Ma Xử + Kim Cang Cà Sa: +14 Giáp, +10 Sĩ Khí' },
    { id: 'set_tay_so_phuc_quoc', name: 'Bộ Tây Sở Phục Quốc', items: ['wep_thuc_son_kiem', 'acc_tay_so_bich_ngoc'], atkMult: 1.12, cmd: 12, morale: 8, desc: 'Thần Phù Cổ Kiếm + Tây Sở Bích Ngọc Ấn: +12% Công, +12 Thống Soái' },
    { id: 'set_ly_duong_de_vuong', name: 'Bộ Ly Dương Hoàng Quyền', items: ['acc_an_truyen_quoc', 'fol_nho_sinh_thuong_am'], cmd: 15, morale: 10, goldBonus: 60, desc: 'Ấn Truyền Quốc + Học Sĩ Thượng Âm: +15 Thống Soái, +60 Bạc/lượt' },
    { id: 'set_thinh_trieu_co_nhan', name: 'Bộ Cố Nhân Dâng Rượu', items: ['fol_lao_hoang_tuu', 'fol_thinh_trieu_hoa_su'], cmd: 10, morale: 12, goldBonus: 40, desc: 'Lão Hoàng Dâng Rượu + Họa Sư Thính Triều: +10 Thống Soái, +12 Sĩ Khí' }
  ];

  // Normalize original 4 sets to also have `items` array for unified evaluator
  ANCILLARY_SETS.forEach(st => {
    if (!st.items) {
      st.items = [st.weapon, st.armour, st.mount, st.follower, st.accessory].filter(Boolean);
    }
  });
  EXTRA_16_SETS.forEach(st => {
    if (!ANCILLARY_SETS.some(x => x.id === st.id)) ANCILLARY_SETS.push(st);
  });
})();

function getActiveAncillarySets(gearObj) {
  if (!gearObj) return [];
  const equipped = new Set(Object.values(gearObj).filter(Boolean));
  return ANCILLARY_SETS.filter(st => {
    const req = st.items || [st.weapon, st.mount].filter(Boolean);
    return req.length > 0 && req.every(id => equipped.has(id));
  });
}
