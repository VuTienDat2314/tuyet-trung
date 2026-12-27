// =========================================================================
// PHASE 51 DATA: 3x5 WU XING SKILL GRID (75 NODES), 45 DYNAMIC TRAITS,
// 18 COURT TITLES & 32 CANONICAL TUYẾT TRUNG GUANXI RELATIONSHIPS
// =========================================================================

const XP_LEVEL_THRESHOLDS_V51 = [0, 100, 250, 450, 700, 1000, 1350, 1750, 2200, 2700];

const SKILL_GRID_3X5 = {
  fire: [
    // Row 0 (Tầng Sơ Khởi)
    { id: 'f_0_0', row: 0, col: 0, wx: 'fire', name: 'Xung Phong Hỏa Kỵ', desc: '+10% Sát thương xung kích kỵ binh.', stats: { charge: 0.10, atk: 4 } },
    { id: 'f_0_1', row: 0, col: 1, wx: 'fire', name: 'Thiết Huyết Chi Nộ', desc: '+6 Công kích bản thân & +4 Sĩ khí.', stats: { atk: 6, morale: 4 } },
    { id: 'f_0_2', row: 0, col: 2, wx: 'fire', name: 'Liệt Hỏa Hành Quân', desc: '+8% Tốc độ di chuyển chiến trường.', stats: { speed: 0.08, charge: 0.05 } },
    { id: 'f_0_3', row: 0, col: 3, wx: 'fire', name: 'Phá Trận Tiên Phong', desc: '+8% Sát thương phá khiên.', stats: { atk: 5, charge: 0.08 } },
    { id: 'f_0_4', row: 0, col: 4, wx: 'fire', name: 'Chiến Cổ Chấn Thiên', desc: '+8 Sĩ khí toàn đội khi khai chiến.', stats: { morale: 8 } },
    // Row 1 (Tầng Tinh Thông)
    { id: 'f_1_0', row: 1, col: 0, wx: 'fire', name: 'Thiết Kỵ Đạp Tuyết', desc: '+14% Xung kích & +6% Tốc độ.', stats: { charge: 0.14, speed: 0.06 } },
    { id: 'f_1_1', row: 1, col: 1, wx: 'fire', name: 'Đao Khí Tung Hoành', desc: '+10 Công kích & -8% Hồi chiêu kỹ năng.', stats: { atk: 10, cdReduce: 0.08 } },
    { id: 'f_1_2', row: 1, col: 2, wx: 'fire', name: 'Hỏa Công Phần Doanh', desc: '+12% Uy lực kỹ năng diện rộng.', stats: { atk: 8, morale: 6 } },
    { id: 'f_1_3', row: 1, col: 3, wx: 'fire', name: 'Bất Khuất Chiến Hồn', desc: '+80 Sinh lực & +10 Sĩ khí.', stats: { hp: 80, morale: 10 } },
    { id: 'f_1_4', row: 1, col: 4, wx: 'fire', name: 'Truy Kích Tàn Binh', desc: '+10% Tốc độ & +6 Công kích.', stats: { speed: 0.10, atk: 6 } },
    // Row 2 (Tầng Đại Tông Sư)
    { id: 'f_2_0', row: 2, col: 0, wx: 'fire', name: 'Đại Tuyết Long Kỵ Hồn', desc: '+20% Xung kích, +12 Công kích.', stats: { charge: 0.20, atk: 12 } },
    { id: 'f_2_1', row: 2, col: 1, wx: 'fire', name: 'Nhất Đao Đoạn Giang', desc: '+18 Công kích & -12% Hồi chiêu.', stats: { atk: 18, cdReduce: 0.12 } },
    { id: 'f_2_2', row: 2, col: 2, wx: 'fire', name: 'Vô Song Chiến Thần', desc: '+14 Công kích, +100 Sinh lực, +12 Sĩ khí.', stats: { atk: 14, hp: 100, morale: 12 } },
    { id: 'f_2_3', row: 2, col: 3, wx: 'fire', name: 'Huyết Chiến Bất Thoái', desc: '+140 Sinh lực & +8 Thủ.', stats: { hp: 140, def: 8 } },
    { id: 'f_2_4', row: 2, col: 4, wx: 'fire', name: 'Lôi Đình Vạn Quân', desc: '+15% Tốc độ & +15% Xung kích.', stats: { speed: 0.15, charge: 0.15 } },
  ],
  wood: [
    // Row 0
    { id: 'w_0_0', row: 0, col: 0, wx: 'wood', name: 'Kiên Cố Bản Tâm', desc: '+90 Sinh lực & +4 Thủ.', stats: { hp: 90, def: 4 } },
    { id: 'w_0_1', row: 0, col: 1, wx: 'wood', name: 'Trường Thương Phá Kỵ', desc: '+6 Công kích & +6 Thủ cận chiến.', stats: { atk: 6, def: 6 } },
    { id: 'w_0_2', row: 0, col: 2, wx: 'wood', name: 'Sinh Cơ Bất Tuyệt', desc: '+110 Sinh lực & +5% Quân lương.', stats: { hp: 110, supply: 0.05 } },
    { id: 'w_0_3', row: 0, col: 3, wx: 'wood', name: 'Hộ Thể Chân Khí', desc: '+7 Thủ & +5 Sĩ khí.', stats: { def: 7, morale: 5 } },
    { id: 'w_0_4', row: 0, col: 4, wx: 'wood', name: 'Trấn Thủ Sơn Hà', desc: '+4 Trật tự địa phương & +50 Sinh lực.', stats: { po: 4, hp: 50 } },
    // Row 1
    { id: 'w_1_0', row: 1, col: 0, wx: 'wood', name: 'Bất Động Như Sơn', desc: '+130 Sinh lực & +8 Thủ.', stats: { hp: 130, def: 8 } },
    { id: 'w_1_1', row: 1, col: 1, wx: 'wood', name: 'Đơn Đấu Tông Sư', desc: '+12 Công kích & +80 Sinh lực.', stats: { atk: 12, hp: 80 } },
    { id: 'w_1_2', row: 1, col: 2, wx: 'wood', name: 'Đồn Điền Dưỡng Binh', desc: '+10% Quân lương & -6% Phí duy trì.', stats: { supply: 0.10, upkeepMod: -0.06 } },
    { id: 'w_1_3', row: 1, col: 3, wx: 'wood', name: 'Kim Cương Bất Hoại', desc: '+12 Thủ & +100 Sinh lực.', stats: { def: 12, hp: 100 } },
    { id: 'w_1_4', row: 1, col: 4, wx: 'wood', name: 'Khí Phách Hào Hùng', desc: '+10 Sĩ khí & +8 Công kích.', stats: { morale: 10, atk: 8 } },
    // Row 2
    { id: 'w_2_0', row: 2, col: 0, wx: 'wood', name: 'Đại Kim Cương Cảnh', desc: '+220 Sinh lực & +14 Thủ.', stats: { hp: 220, def: 14 } },
    { id: 'w_2_1', row: 2, col: 1, wx: 'wood', name: 'Thiên Hạ Đệ Nhất Lực', desc: '+18 Công kích & +150 Sinh lực.', stats: { atk: 18, hp: 150 } },
    { id: 'w_2_2', row: 2, col: 2, wx: 'wood', name: 'Vạn Cổ Trường Thanh', desc: '+180 Sinh lực, +10% Quân lương, -10% Duy trì.', stats: { hp: 180, supply: 0.10, upkeepMod: -0.10 } },
    { id: 'w_2_3', row: 2, col: 3, wx: 'wood', name: 'Thương Đạo Thông Thần', desc: '+15 Công kích & +12 Thủ.', stats: { atk: 15, def: 12 } },
    { id: 'w_2_4', row: 2, col: 4, wx: 'wood', name: 'Trụ Quốc Chi Tài', desc: '+8 Trật tự & +12 Sĩ khí toàn quân.', stats: { po: 8, morale: 12 } },
  ],
  water: [
    // Row 0
    { id: 'wa_0_0', row: 0, col: 0, wx: 'water', name: 'Quân Sư Bố Trận', desc: '+12% Đạn dược cung/nỏ & -6% Hồi chiêu.', stats: { ammo: 0.12, cdReduce: 0.06 } },
    { id: 'wa_0_1', row: 0, col: 1, wx: 'water', name: 'Dạ Tập Kỳ Mưu', desc: '+8% Tốc độ & +6 Sĩ khí.', stats: { speed: 0.08, morale: 6 } },
    { id: 'wa_0_2', row: 0, col: 2, wx: 'water', name: 'Thủy Hỏa Tương Tế', desc: '-10% Hồi chiêu kỹ năng tướng.', stats: { cdReduce: 0.10 } },
    { id: 'wa_0_3', row: 0, col: 3, wx: 'water', name: 'Lương Thảo Tiên Hành', desc: '+10% Quân lương & -5% Phí duy trì.', stats: { supply: 0.10, upkeepMod: -0.05 } },
    { id: 'wa_0_4', row: 0, col: 4, wx: 'water', name: 'Thiên Cơ Suy Diễn', desc: '+6% Thuế thương mại & +4 Sĩ khí.', stats: { adminTax: 0.06, morale: 4 } },
    // Row 1
    { id: 'wa_1_0', row: 1, col: 0, wx: 'water', name: 'Vạn Tiễn Tề Phát', desc: '+22% Đạn dược & +6 Công kích.', stats: { ammo: 0.22, atk: 6 } },
    { id: 'wa_1_1', row: 1, col: 1, wx: 'water', name: 'Hư Thực Nan Phân', desc: '-12% Hồi chiêu & +8 Thủ.', stats: { cdReduce: 0.12, def: 8 } },
    { id: 'wa_1_2', row: 1, col: 2, wx: 'water', name: 'Quốc Sĩ Vô Song', desc: '+10% Thuế địa phương & +8 Sĩ khí.', stats: { adminTax: 0.10, morale: 8 } },
    { id: 'wa_1_3', row: 1, col: 3, wx: 'water', name: 'Thiên Lý Vận Lương', desc: '+15% Quân lương & -8% Phí duy trì.', stats: { supply: 0.15, upkeepMod: -0.08 } },
    { id: 'wa_1_4', row: 1, col: 4, wx: 'water', name: 'Bát Quái Kỳ Môn', desc: '+10 Thủ & -10% Hồi chiêu.', stats: { def: 10, cdReduce: 0.10 } },
    // Row 2
    { id: 'wa_2_0', row: 2, col: 0, wx: 'water', name: 'Bắc Lương Độc Sĩ Mưu', desc: '+30% Đạn dược & -15% Hồi chiêu.', stats: { ammo: 0.30, cdReduce: 0.15 } },
    { id: 'wa_2_1', row: 2, col: 1, wx: 'water', name: 'Kỳ Môn Độn Giáp', desc: '-18% Hồi chiêu & +12% Tốc độ.', stats: { cdReduce: 0.18, speed: 0.12 } },
    { id: 'wa_2_2', row: 2, col: 2, wx: 'water', name: 'Thiên Hạ Đại Kế', desc: '+15% Thuế, +12 Sĩ khí, -10% Duy trì.', stats: { adminTax: 0.15, morale: 12, upkeepMod: -0.10 } },
    { id: 'wa_2_3', row: 2, col: 3, wx: 'water', name: 'Thần Cơ Diệu Toán', desc: '+20% Đạn dược & +14 Công kích.', stats: { ammo: 0.20, atk: 14 } },
    { id: 'wa_2_4', row: 2, col: 4, wx: 'water', name: 'Lục Địa Thần Tiên Trí', desc: '-20% Hồi chiêu & +100 Sinh lực.', stats: { cdReduce: 0.20, hp: 100 } },
  ],
  earth: [
    // Row 0
    { id: 'e_0_0', row: 0, col: 0, wx: 'earth', name: 'Vương Giả Phong Phạm', desc: '+10 Sĩ khí toàn quân.', stats: { morale: 10 } },
    { id: 'e_0_1', row: 0, col: 1, wx: 'earth', name: 'An Dân Trị Quốc', desc: '+5 Trật tự & +6% Thuế.', stats: { po: 5, adminTax: 0.06 } },
    { id: 'e_0_2', row: 0, col: 2, wx: 'earth', name: 'Tướng Sĩ Đồng Tâm', desc: '+70 Sinh lực & +6 Sĩ khí.', stats: { hp: 70, morale: 6 } },
    { id: 'e_0_3', row: 0, col: 3, wx: 'earth', name: 'Nghiêm Minh Quân Kỷ', desc: '+6 Thủ & -6% Phí duy trì.', stats: { def: 6, upkeepMod: -0.06 } },
    { id: 'e_0_4', row: 0, col: 4, wx: 'earth', name: 'Thân Chinh Cổ Vũ', desc: '+5 Công kích & +8 Sĩ khí.', stats: { atk: 5, morale: 8 } },
    // Row 1
    { id: 'e_1_0', row: 1, col: 0, wx: 'earth', name: 'Thiên Uy Chấn Nhiếp', desc: '+14 Sĩ khí & +6 Thủ.', stats: { morale: 14, def: 6 } },
    { id: 'e_1_1', row: 1, col: 1, wx: 'earth', name: 'Thái Thú Hiền Minh', desc: '+8 Trật tự & +10% Thuế.', stats: { po: 8, adminTax: 0.10 } },
    { id: 'e_1_2', row: 1, col: 2, wx: 'earth', name: 'Kỵ Binh Hộ Giá', desc: '+10% Xung kích & +90 Sinh lực.', stats: { charge: 0.10, hp: 90 } },
    { id: 'e_1_3', row: 1, col: 3, wx: 'earth', name: 'Ân Uy Tịnh Thi', desc: '-10% Phí duy trì & +10 Sĩ khí.', stats: { upkeepMod: -0.10, morale: 10 } },
    { id: 'e_1_4', row: 1, col: 4, wx: 'earth', name: 'Hiệu Lệnh Tam Quân', desc: '+10 Công kích & +10 Thủ.', stats: { atk: 10, def: 10 } },
    // Row 2
    { id: 'e_2_0', row: 2, col: 0, wx: 'earth', name: 'Bắc Lương Vương Ấn', desc: '+20 Sĩ khí, +12 Thủ, +100 Sinh lực.', stats: { morale: 20, def: 12, hp: 100 } },
    { id: 'e_2_1', row: 2, col: 1, wx: 'earth', name: 'Đế Vương Chi Đạo', desc: '+12 Trật tự & +16% Thuế toàn quận.', stats: { po: 12, adminTax: 0.16 } },
    { id: 'e_2_2', row: 2, col: 2, wx: 'earth', name: 'Nhất Thống Sơn Hà', desc: '+14 Công kích, +14 Thủ, +16 Sĩ khí.', stats: { atk: 14, def: 14, morale: 16 } },
    { id: 'e_2_3', row: 2, col: 3, wx: 'earth', name: 'Thiên Hạ Quy Tâm', desc: '-15% Phí duy trì & +15% Quân lương.', stats: { upkeepMod: -0.15, supply: 0.15 } },
    { id: 'e_2_4', row: 2, col: 4, wx: 'earth', name: 'Chấn Cổ Thước Kim', desc: '+16 Sĩ khí & -12% Hồi chiêu.', stats: { morale: 16, cdReduce: 0.12 } },
  ],
  metal: [
    // Row 0
    { id: 'm_0_0', row: 0, col: 0, wx: 'metal', name: 'Kiếm Ý Sơ Khai', desc: '+8 Công kích & +5 Thủ.', stats: { atk: 8, def: 5 } },
    { id: 'm_0_1', row: 0, col: 1, wx: 'metal', name: 'Bách Luyện Thành Cương', desc: '+9 Thủ & +50 Sinh lực.', stats: { def: 9, hp: 50 } },
    { id: 'm_0_2', row: 0, col: 2, wx: 'metal', name: 'Tấn Công Như Phong', desc: '+8% Tốc độ & +6 Công kích.', stats: { speed: 0.08, atk: 6 } },
    { id: 'm_0_3', row: 0, col: 3, wx: 'metal', name: 'Cung Tượng Tinh Xảo', desc: '+8% Thuế công nghiệp & +5 Thủ.', stats: { adminTax: 0.08, def: 5 } },
    { id: 'm_0_4', row: 0, col: 4, wx: 'metal', name: 'Đao Kiếm Vô Nhãn', desc: '+7 Công kích & -6% Hồi chiêu.', stats: { atk: 7, cdReduce: 0.06 } },
    // Row 1
    { id: 'm_1_0', row: 1, col: 0, wx: 'metal', name: 'Lưỡng Tụ Thanh Xà', desc: '+14 Công kích & -10% Hồi chiêu.', stats: { atk: 14, cdReduce: 0.10 } },
    { id: 'm_1_1', row: 1, col: 1, wx: 'metal', name: 'Thiết Bích Đồng Tường', desc: '+14 Thủ & +90 Sinh lực.', stats: { def: 14, hp: 90 } },
    { id: 'm_1_2', row: 1, col: 2, wx: 'metal', name: 'Kiếm Khí Lăng Tiêu', desc: '+12 Công kích & +10% Tốc độ.', stats: { atk: 12, speed: 0.10 } },
    { id: 'm_1_3', row: 1, col: 3, wx: 'metal', name: 'Vũ Khố Tinh Binh', desc: '+12% Thuế công nghiệp & -8% Duy trì.', stats: { adminTax: 0.12, upkeepMod: -0.08 } },
    { id: 'm_1_4', row: 1, col: 4, wx: 'metal', name: 'Hàn Quang Đoạt Phách', desc: '+11 Công kích & +9 Thủ.', stats: { atk: 11, def: 9 } },
    // Row 2
    { id: 'm_2_0', row: 2, col: 0, wx: 'metal', name: 'Nhất Kiếm Khai Thiên Môn', desc: '+22 Công kích & -15% Hồi chiêu.', stats: { atk: 22, cdReduce: 0.15 } },
    { id: 'm_2_1', row: 2, col: 1, wx: 'metal', name: 'Thiên Nhân Hợp Nhất', desc: '+18 Thủ, +140 Sinh lực, +10 Sĩ khí.', stats: { def: 18, hp: 140, morale: 10 } },
    { id: 'm_2_2', row: 2, col: 2, wx: 'metal', name: 'Kiếm Thần Tái Thế', desc: '+20 Công kích & +14% Tốc độ.', stats: { atk: 20, speed: 0.14 } },
    { id: 'm_2_3', row: 2, col: 3, wx: 'metal', name: 'Đúc Kiếm Tông Sư', desc: '+16% Thuế & +14 Thủ toàn quân.', stats: { adminTax: 0.16, def: 14 } },
    { id: 'm_2_4', row: 2, col: 4, wx: 'metal', name: 'Bất Bại Chi Phong', desc: '+16 Công kích & +16 Thủ.', stats: { atk: 16, def: 16 } },
  ],
};

// 45 Dynamic Personality Traits (9 per Wu Xing element)
const PERSONALITY_TRAITS_45 = {
  // FIRE (9)
  tr_brash:        { id: 'tr_brash',        name: 'Hùng Hổ',          wx: 'fire',  polarity: 'neutral',  desc: '+8 Công kích, -3 Hài lòng khi nhàn rỗi.', stats: { atk: 8, satisfaction: -3 }, conflictsWith: ['tr_cautious', 'tr_serene'], synergizesWith: ['tr_fearless', 'tr_fiery'] },
  tr_fearless:     { id: 'tr_fearless',     name: 'Vô Úy',            wx: 'fire',  polarity: 'positive', desc: '+10 Sĩ khí & +8% Xung kích.', stats: { morale: 10, charge: 0.08 }, conflictsWith: ['tr_cowardly'], synergizesWith: ['tr_brash', 'tr_heroic'] },
  tr_fiery:        { id: 'tr_fiery',        name: 'Liệt Tính',        wx: 'fire',  polarity: 'neutral',  desc: '+10% Xung kích, dễ xung đột với người thận trọng.', stats: { charge: 0.10, atk: 4 }, conflictsWith: ['tr_patient', 'tr_cautious'], synergizesWith: ['tr_brash', 'tr_wrathful'] },
  tr_wrathful:     { id: 'tr_wrathful',     name: 'Bạo Nộ',           wx: 'fire',  polarity: 'negative', desc: '+12 Công kích nhưng -6 Thủ & -5 Hài lòng.', stats: { atk: 12, def: -6, satisfaction: -5 }, conflictsWith: ['tr_merciful', 'tr_serene'], synergizesWith: ['tr_fiery', 'tr_cruel'] },
  tr_vanguard:     { id: 'tr_vanguard',     name: 'Tiên Phong',       wx: 'fire',  polarity: 'positive', desc: '+12% Xung kích & +6% Tốc độ.', stats: { charge: 0.12, speed: 0.06 }, conflictsWith: ['tr_slothful'], synergizesWith: ['tr_fearless', 'tr_swift'] },
  tr_cruel:        { id: 'tr_cruel',        name: 'Tàn Nhẫn',         wx: 'fire',  polarity: 'negative', desc: '+8 Công kích, -4 Trật tự địa phương.', stats: { atk: 8, po: -4 }, conflictsWith: ['tr_benevolent', 'tr_merciful'], synergizesWith: ['tr_wrathful', 'tr_ruthless'] },
  tr_reckless:     { id: 'tr_reckless',     name: 'Khinh Địch',       wx: 'fire',  polarity: 'negative', desc: '+8% Tốc độ nhưng -5 Thủ.', stats: { speed: 0.08, def: -5 }, conflictsWith: ['tr_disciplined', 'tr_cautious'], synergizesWith: ['tr_brash'] },
  tr_swift:        { id: 'tr_swift',        name: 'Tật Phong',        wx: 'fire',  polarity: 'positive', desc: '+10% Tốc độ di chuyển.', stats: { speed: 0.10 }, conflictsWith: ['tr_slothful'], synergizesWith: ['tr_vanguard', 'tr_agile'] },
  tr_bloodthirsty: { id: 'tr_bloodthirsty', name: 'Sát Phạt',         wx: 'fire',  polarity: 'neutral',  desc: '+10 Công kích & +6 Sĩ khí khi giao chiến.', stats: { atk: 10, morale: 6 }, conflictsWith: ['tr_merciful', 'tr_pacifist'], synergizesWith: ['tr_fearless', 'tr_cruel'] },

  // WOOD (9)
  tr_steadfast:    { id: 'tr_steadfast',    name: 'Kiên Định',        wx: 'wood',  polarity: 'positive', desc: '+90 Sinh lực & +6 Thủ.', stats: { hp: 90, def: 6 }, conflictsWith: ['tr_fickle'], synergizesWith: ['tr_loyal', 'tr_stalwart'] },
  tr_loyal:        { id: 'tr_loyal',        name: 'Trung Nghĩa',      wx: 'wood',  polarity: 'positive', desc: '+12 Hài lòng & +6 Sĩ khí.', stats: { satisfaction: 12, morale: 6 }, conflictsWith: ['tr_treacherous', 'tr_ambitious'], synergizesWith: ['tr_steadfast', 'tr_honorable'] },
  tr_patient:      { id: 'tr_patient',      name: 'Trầm Tĩnh',        wx: 'wood',  polarity: 'positive', desc: '+8 Thủ & +5% Quân lương.', stats: { def: 8, supply: 0.05 }, conflictsWith: ['tr_fiery', 'tr_reckless'], synergizesWith: ['tr_cautious', 'tr_serene'] },
  tr_stalwart:     { id: 'tr_stalwart',     name: 'Thiết Hán',        wx: 'wood',  polarity: 'positive', desc: '+120 Sinh lực.', stats: { hp: 120 }, conflictsWith: ['tr_frail'], synergizesWith: ['tr_steadfast', 'tr_heroic'] },
  tr_stubborn:     { id: 'tr_stubborn',     name: 'Cố Chấp',          wx: 'wood',  polarity: 'neutral',  desc: '+8 Thủ, -4 Hài lòng nếu không có tước vị.', stats: { def: 8, satisfaction: -4 }, conflictsWith: ['tr_adaptable'], synergizesWith: ['tr_steadfast'] },
  tr_frugal:       { id: 'tr_frugal',       name: 'Cần Kiệm',         wx: 'wood',  polarity: 'positive', desc: '-8% Phí duy trì quân đội.', stats: { upkeepMod: -0.08 }, conflictsWith: ['tr_extravagant'], synergizesWith: ['tr_honest', 'tr_patient'] },
  tr_frail:        { id: 'tr_frail',        name: 'Thương Tật Cũ',    wx: 'wood',  polarity: 'negative', desc: '-60 Sinh lực nhưng +6 Sĩ khí kiên cường.', stats: { hp: -60, morale: 6 }, conflictsWith: ['tr_stalwart'], synergizesWith: ['tr_scholarly'] },
  tr_slothful:     { id: 'tr_slothful',     name: 'Lười Biếng',       wx: 'wood',  polarity: 'negative', desc: '-6% Tốc độ & +5% Phí duy trì.', stats: { speed: -0.06, upkeepMod: 0.05 }, conflictsWith: ['tr_vanguard', 'tr_swift', 'tr_diligent'], synergizesWith: ['tr_extravagant'] },
  tr_merciful:     { id: 'tr_merciful',     name: 'Nhân Từ',          wx: 'wood',  polarity: 'positive', desc: '+5 Trật tự & +5 Hài lòng.', stats: { po: 5, satisfaction: 5 }, conflictsWith: ['tr_cruel', 'tr_wrathful', 'tr_bloodthirsty'], synergizesWith: ['tr_benevolent', 'tr_pacifist'] },

  // WATER (9)
  tr_cunning:      { id: 'tr_cunning',      name: 'Mưu Lược',         wx: 'water', polarity: 'positive', desc: '-10% Hồi chiêu & +10% Đạn dược.', stats: { cdReduce: 0.10, ammo: 0.10 }, conflictsWith: ['tr_naive'], synergizesWith: ['tr_scholarly', 'tr_schemer'] },
  tr_cautious:     { id: 'tr_cautious',     name: 'Thận Trọng',       wx: 'water', polarity: 'positive', desc: '+7 Thủ & +8% Quân lương.', stats: { def: 7, supply: 0.08 }, conflictsWith: ['tr_brash', 'tr_fiery', 'tr_reckless'], synergizesWith: ['tr_patient', 'tr_disciplined'] },
  tr_scholarly:    { id: 'tr_scholarly',    name: 'Bác Học',          wx: 'water', polarity: 'positive', desc: '+8% Thuế & -8% Hồi chiêu.', stats: { adminTax: 0.08, cdReduce: 0.08 }, conflictsWith: ['tr_naive'], synergizesWith: ['tr_cunning', 'tr_serene'] },
  tr_schemer:      { id: 'tr_schemer',      name: 'Thâm Trầm',        wx: 'water', polarity: 'neutral',  desc: '-12% Hồi chiêu, -4 Hài lòng.', stats: { cdReduce: 0.12, satisfaction: -4 }, conflictsWith: ['tr_honest', 'tr_naive'], synergizesWith: ['tr_cunning', 'tr_ruthless'] },
  tr_adaptable:    { id: 'tr_adaptable',    name: 'Linh Hoạt',        wx: 'water', polarity: 'positive', desc: '+6% Tốc độ & +6% Quân lương.', stats: { speed: 0.06, supply: 0.06 }, conflictsWith: ['tr_stubborn'], synergizesWith: ['tr_cunning', 'tr_agile'] },
  tr_serene:       { id: 'tr_serene',       name: 'Điềm Đạm',         wx: 'water', polarity: 'positive', desc: '+8 Hài lòng & -6% Hồi chiêu.', stats: { satisfaction: 8, cdReduce: 0.06 }, conflictsWith: ['tr_brash', 'tr_wrathful'], synergizesWith: ['tr_patient', 'tr_scholarly'] },
  tr_suspicious:   { id: 'tr_suspicious',   name: 'Đa Nghi',          wx: 'water', polarity: 'negative', desc: '+6 Thủ nhưng -8 Hài lòng.', stats: { def: 6, satisfaction: -8 }, conflictsWith: ['tr_trusting'], synergizesWith: ['tr_schemer', 'tr_ruthless'] },
  tr_naive:        { id: 'tr_naive',        name: 'Đơn Thuần',        wx: 'water', polarity: 'negative', desc: '+6 Hài lòng nhưng -5% Đạn dược.', stats: { satisfaction: 6, ammo: -0.05 }, conflictsWith: ['tr_cunning', 'tr_schemer', 'tr_scholarly'], synergizesWith: ['tr_honest', 'tr_trusting'] },
  tr_pacifist:     { id: 'tr_pacifist',     name: 'Hiếu Hòa',         wx: 'water', polarity: 'neutral',  desc: '+6 Trật tự, -4 Công kích.', stats: { po: 6, atk: -4 }, conflictsWith: ['tr_bloodthirsty'], synergizesWith: ['tr_merciful', 'tr_benevolent'] },

  // EARTH (9)
  tr_benevolent:   { id: 'tr_benevolent',   name: 'Nhân Đức',         wx: 'earth', polarity: 'positive', desc: '+6 Trật tự & +8 Sĩ khí.', stats: { po: 6, morale: 8 }, conflictsWith: ['tr_cruel', 'tr_ruthless'], synergizesWith: ['tr_merciful', 'tr_charismatic'] },
  tr_charismatic:  { id: 'tr_charismatic',  name: 'Uy Vọng',          wx: 'earth', polarity: 'positive', desc: '+12 Sĩ khí & +6% Thuế.', stats: { morale: 12, adminTax: 0.06 }, conflictsWith: ['tr_arrogant'], synergizesWith: ['tr_benevolent', 'tr_heroic'] },
  tr_ambitious:    { id: 'tr_ambitious',    name: 'Dã Tâm',           wx: 'earth', polarity: 'neutral',  desc: '+8 Công kích, +8% Thuế, -8 Hài lòng.', stats: { atk: 8, adminTax: 0.08, satisfaction: -8 }, conflictsWith: ['tr_loyal', 'tr_humble'], synergizesWith: ['tr_ruthless', 'tr_arrogant'] },
  tr_honorable:    { id: 'tr_honorable',    name: 'Chính Trực',       wx: 'earth', polarity: 'positive', desc: '+8 Sĩ khí & +8 Hài lòng.', stats: { morale: 8, satisfaction: 8 }, conflictsWith: ['tr_treacherous'], synergizesWith: ['tr_loyal', 'tr_honest'] },
  tr_treacherous:  { id: 'tr_treacherous',  name: 'Phản Trắc',        wx: 'earth', polarity: 'negative', desc: '+8% Tốc độ nhưng -12 Hài lòng.', stats: { speed: 0.08, satisfaction: -12 }, conflictsWith: ['tr_loyal', 'tr_honorable'], synergizesWith: ['tr_schemer', 'tr_ambitious'] },
  tr_trusting:     { id: 'tr_trusting',     name: 'Tín Nhiệm',        wx: 'earth', polarity: 'positive', desc: '+10 Hài lòng.', stats: { satisfaction: 10 }, conflictsWith: ['tr_suspicious'], synergizesWith: ['tr_naive', 'tr_honest'] },
  tr_extravagant:  { id: 'tr_extravagant',  name: 'Xa Hoa',           wx: 'earth', polarity: 'negative', desc: '+6 Sĩ khí nhưng +8% Phí duy trì.', stats: { morale: 6, upkeepMod: 0.08 }, conflictsWith: ['tr_frugal'], synergizesWith: ['tr_slothful', 'tr_arrogant'] },
  tr_humble:       { id: 'tr_humble',       name: 'Khiêm Cung',       wx: 'earth', polarity: 'positive', desc: '+10 Hài lòng & -5% Phí duy trì.', stats: { satisfaction: 10, upkeepMod: -0.05 }, conflictsWith: ['tr_ambitious', 'tr_arrogant'], synergizesWith: ['tr_honest', 'tr_diligent'] },
  tr_ruthless:     { id: 'tr_ruthless',     name: 'Quyết Đoán',       wx: 'earth', polarity: 'neutral',  desc: '+8 Công kích & +6% Thuế, -3 Trật tự.', stats: { atk: 8, adminTax: 0.06, po: -3 }, conflictsWith: ['tr_benevolent'], synergizesWith: ['tr_cruel', 'tr_ambitious'] },

  // METAL (9)
  tr_disciplined:  { id: 'tr_disciplined',  name: 'Kỷ Luật',          wx: 'metal', polarity: 'positive', desc: '+9 Thủ & +6 Sĩ khí.', stats: { def: 9, morale: 6 }, conflictsWith: ['tr_reckless', 'tr_fickle'], synergizesWith: ['tr_cautious', 'tr_diligent'] },
  tr_sword_heart:  { id: 'tr_sword_heart',  name: 'Kiếm Tâm Thông Minh', wx: 'metal', polarity: 'positive', desc: '+12 Công kích & +6 Thủ.', stats: { atk: 12, def: 6 }, conflictsWith: ['tr_cowardly'], synergizesWith: ['tr_heroic', 'tr_agile'] },
  tr_diligent:     { id: 'tr_diligent',     name: 'Cần Mẫn',          wx: 'metal', polarity: 'positive', desc: '+10% Thuế & -5% Phí duy trì.', stats: { adminTax: 0.10, upkeepMod: -0.05 }, conflictsWith: ['tr_slothful'], synergizesWith: ['tr_disciplined', 'tr_humble'] },
  tr_honest:       { id: 'tr_honest',       name: 'Thẳng Thắn',       wx: 'metal', polarity: 'positive', desc: '+6 Hài lòng & +4 Trật tự.', stats: { satisfaction: 6, po: 4 }, conflictsWith: ['tr_schemer'], synergizesWith: ['tr_honorable', 'tr_frugal'] },
  tr_arrogant:     { id: 'tr_arrogant',     name: 'Kiêu Ngạo',        wx: 'metal', polarity: 'negative', desc: '+8 Công kích nhưng -8 Hài lòng.', stats: { atk: 8, satisfaction: -8 }, conflictsWith: ['tr_humble', 'tr_charismatic'], synergizesWith: ['tr_ambitious', 'tr_extravagant'] },
  tr_agile:        { id: 'tr_agile',        name: 'Khinh Công Tuyệt Thế', wx: 'metal', polarity: 'positive', desc: '+10% Tốc độ & +5 Thủ.', stats: { speed: 0.10, def: 5 }, conflictsWith: ['tr_slothful'], synergizesWith: ['tr_swift', 'tr_sword_heart'] },
  tr_heroic:       { id: 'tr_heroic',       name: 'Hào Hiệp',         wx: 'metal', polarity: 'positive', desc: '+8 Công kích & +10 Sĩ khí.', stats: { atk: 8, morale: 10 }, conflictsWith: ['tr_cowardly'], synergizesWith: ['tr_fearless', 'tr_sword_heart'] },
  tr_fickle:       { id: 'tr_fickle',       name: 'Thất Thường',      wx: 'metal', polarity: 'negative', desc: '-6 Hài lòng & -4 Thủ.', stats: { satisfaction: -6, def: -4 }, conflictsWith: ['tr_steadfast', 'tr_disciplined'], synergizesWith: ['tr_treacherous'] },
  tr_cowardly:     { id: 'tr_cowardly',     name: 'Nhút Nhát',        wx: 'metal', polarity: 'negative', desc: '-10 Sĩ khí nhưng +6% Tốc độ rút lui.', stats: { morale: -10, speed: 0.06 }, conflictsWith: ['tr_fearless', 'tr_heroic', 'tr_sword_heart'], synergizesWith: ['tr_fickle'] },
};

// 18 Court Titles (Tước Vị Triều Đình & Giang Hồ)
const COURT_TITLES_V51 = {
  // Imperial Tier (6 — Unique, maxHolders: 1)
  title_beiliang_heir:   { id: 'title_beiliang_heir',   name: 'Bắc Lương Thế Tử',       rank: 'imperial',   cost: 280, salary: 35, maxHolders: 1, satisfaction: 25, desc: '+12 Công kích, +14 Sĩ khí, +10% Thuế.', stats: { atk: 12, morale: 14, adminTax: 0.10 } },
  title_grand_general:   { id: 'title_grand_general',   name: 'Đại Tướng Quân',         rank: 'imperial',   cost: 300, salary: 40, maxHolders: 1, satisfaction: 24, desc: '+15 Công kích, +10% Xung kích, +12 Sĩ khí.', stats: { atk: 15, charge: 0.10, morale: 12 } },
  title_left_chancellor: { id: 'title_left_chancellor', name: 'Tả Thừa Tướng',          rank: 'imperial',   cost: 280, salary: 35, maxHolders: 1, satisfaction: 22, desc: '+16% Thuế, +8 Trật tự, -10% Duy trì.', stats: { adminTax: 0.16, po: 8, upkeepMod: -0.10 } },
  title_right_chancellor:{ id: 'title_right_chancellor',name: 'Hữu Thừa Tướng',         rank: 'imperial',   cost: 280, salary: 35, maxHolders: 1, satisfaction: 22, desc: '+15% Quân lương, -12% Hồi chiêu, +10 Sĩ khí.', stats: { supply: 0.15, cdReduce: 0.12, morale: 10 } },
  title_state_preceptor: { id: 'title_state_preceptor', name: 'Hộ Quốc Quốc Sư',        rank: 'imperial',   cost: 260, salary: 30, maxHolders: 1, satisfaction: 22, desc: '-15% Hồi chiêu, +18% Đạn dược, +8 Trật tự.', stats: { cdReduce: 0.15, ammo: 0.18, po: 8 } },
  title_supreme_pillar:  { id: 'title_supreme_pillar',  name: 'Thượng Trụ Quốc',        rank: 'imperial',   cost: 300, salary: 38, maxHolders: 1, satisfaction: 25, desc: '+120 Sinh lực, +14 Thủ, +12 Sĩ khí.', stats: { hp: 120, def: 14, morale: 12 } },

  // Grand Tier (6 — maxHolders: 2)
  title_north_marshal:   { id: 'title_north_marshal',   name: 'Trấn Bắc Đại Đô Đốc',    rank: 'grand',      cost: 180, salary: 22, maxHolders: 2, satisfaction: 18, desc: '+10 Công kích, +8% Xung kích.', stats: { atk: 10, charge: 0.08 } },
  title_west_prince:     { id: 'title_west_prince',     name: 'Bình Tây Quận Vương',    rank: 'grand',      cost: 200, salary: 25, maxHolders: 2, satisfaction: 20, desc: '+80 Sinh lực, +10 Sĩ khí, +8% Thuế.', stats: { hp: 80, morale: 10, adminTax: 0.08 } },
  title_grand_commandant:{ id: 'title_grand_commandant',name: 'Thái Úy',                rank: 'grand',      cost: 190, salary: 24, maxHolders: 2, satisfaction: 18, desc: '+10 Thủ, +10 Sĩ khí, -8% Duy trì.', stats: { def: 10, morale: 10, upkeepMod: -0.08 } },
  title_sword_sovereign: { id: 'title_sword_sovereign', name: 'Thiên Hạ Kiếm Thủ',      rank: 'grand',      cost: 190, salary: 22, maxHolders: 2, satisfaction: 19, desc: '+14 Công kích, +8% Tốc độ.', stats: { atk: 14, speed: 0.08 } },
  title_censor_chief:    { id: 'title_censor_chief',    name: 'Ngự Sử Đại Phu',         rank: 'grand',      cost: 170, salary: 20, maxHolders: 2, satisfaction: 16, desc: '+10 Trật tự, +10% Thuế.', stats: { po: 10, adminTax: 0.10 } },
  title_dharma_king:     { id: 'title_dharma_king',     name: 'Hộ Quốc Pháp Vương',     rank: 'grand',      cost: 180, salary: 22, maxHolders: 2, satisfaction: 18, desc: '+110 Sinh lực, +8 Thủ, +6 Trật tự.', stats: { hp: 110, def: 8, po: 6 } },

  // Provincial Tier (6 — maxHolders: 3)
  title_brocade_cmdr:    { id: 'title_brocade_cmdr',    name: 'Cẩm Y Đô Chỉ Huy Sứ',    rank: 'provincial', cost: 110, salary: 12, maxHolders: 3, satisfaction: 14, desc: '+6 Công kích, +6% Tốc độ, +4 Trật tự.', stats: { atk: 6, speed: 0.06, po: 4 } },
  title_azure_seal:      { id: 'title_azure_seal',      name: 'Thanh Long Chưởng Ấn',   rank: 'provincial', cost: 110, salary: 12, maxHolders: 3, satisfaction: 14, desc: '-8% Hồi chiêu, +10% Đạn dược.', stats: { cdReduce: 0.08, ammo: 0.10 } },
  title_pacifier:        { id: 'title_pacifier',        name: 'Kinh Lược Sứ',           rank: 'provincial', cost: 100, salary: 10, maxHolders: 3, satisfaction: 12, desc: '+8% Quân lương, +6% Thuế.', stats: { supply: 0.08, adminTax: 0.06 } },
  title_admiral:         { id: 'title_admiral',         name: 'Đề Đốc Thủy Sư',         rank: 'provincial', cost: 110, salary: 12, maxHolders: 3, satisfaction: 13, desc: '+8 Thủ, +10% Đạn dược.', stats: { def: 8, ammo: 0.10 } },
  title_grand_tutor:     { id: 'title_grand_tutor',     name: 'Thái Phó',               rank: 'provincial', cost: 120, salary: 14, maxHolders: 3, satisfaction: 15, desc: '+8 Sĩ khí, +6 Trật tự.', stats: { morale: 8, po: 6 } },
  title_minister_edu:    { id: 'title_minister_edu',    name: 'Tư Đồ',                  rank: 'provincial', cost: 100, salary: 10, maxHolders: 3, satisfaction: 12, desc: '+8% Thuế, -6% Duy trì.', stats: { adminTax: 0.08, upkeepMod: -0.06 } },
};

// 32 Iconic Tuyết Trung Canonical Guanxi Relationships
const CANON_GUANXI_SEED_V51 = [
  { a: 'tu_phuong_nien', b: 'tu_kieu_tre',       score: 85, reason: 'Phụ tử Bắc Lương Vương phủ' },
  { a: 'tu_phuong_nien', b: 'khuong_ne',         score: 90, reason: 'Tri kỷ uyên ương sinh tử tương tùy' },
  { a: 'tu_phuong_nien', b: 'ly_thuan_cuong',    score: 82, reason: 'Sư đồ truyền thụ Nhất Kiếm Khai Thiên Môn' },
  { a: 'tu_phuong_nien', b: 'on_hoa',            score: 86, reason: 'Kết nghĩa Kim Lan, cùng nhau du lịch giang hồ' },
  { a: 'tu_phuong_nien', b: 'tu_vi_hung',        score: 80, reason: 'Tỷ đệ đồng tâm hộ giữ Bắc Lương' },
  { a: 'tu_phuong_nien', b: 'dang_thai_a',       score: 78, reason: 'Cậu cháu hộ đạo, tặng mười hai thanh phi kiếm' },
  { a: 'tu_phuong_nien', b: 'ly_nghia_son',      score: 84, reason: 'Sư đồ mưu lược, đặt nền tảng Bắc Lương' },
  { a: 'tu_phuong_nien', b: 'nam_cung_pho_xa',   score: 68, reason: 'Hiệp đồng tại Thính Triều Đình' },
  { a: 'tu_phuong_nien', b: 'tru_loc_son',       score: 76, reason: 'Tâm phúc trung thành tuyệt đối' },
  { a: 'tu_phuong_nien', b: 'tran_chi_bao',      score: -70, reason: 'Ân oán kế vị & thâm thù sát mẫu nghi vấn' },
  { a: 'tu_phuong_nien', b: 'vuong_tien_chi',    score: -55, reason: 'Đỉnh phong quyết chiến Đông Hải Võ Đế Thành' },
  { a: 'tu_phuong_nien', b: 'thac_bat_bo_tat',   score: -65, reason: 'Tử chiến biên ải Bắc Lương — Bắc Mãng' },
  { a: 'tu_kieu_tre',    b: 'tran_chi_bao',      score: -28, reason: 'Nghĩa phụ — nghĩa tử nhưng ẩn tàng nghi kỵ' },
  { a: 'tu_kieu_tre',    b: 'ly_nghia_son',      score: 88, reason: 'Tri kỷ nửa đời mưu định Bắc Lương' },
  { a: 'tu_kieu_tre',    b: 'tru_loc_son',       score: 75, reason: 'Nghĩa tử trung tâm nhất của Bắc Lương Vương' },
  { a: 'tu_kieu_tre',    b: 'vien_ta_tong',      score: 72, reason: 'Cánh tay phải thống lĩnh thiết kỵ' },
  { a: 'ly_thuan_cuong', b: 'vuong_tien_chi',    score: -60, reason: 'Túc địch hai đời Kiếm Thần — Võ Đế' },
  { a: 'ly_thuan_cuong', b: 'dang_thai_a',       score: 52, reason: 'Tương tích giữa hai đại tông sư kiếm đạo' },
  { a: 'tao_truong_khanh', b: 'khuong_ne',       score: 92, reason: 'Đại Sở trung thần hộ chủ phục quốc' },
  { a: 'tao_truong_khanh', b: 'tu_phuong_nien',  score: 25, reason: 'Nửa địch nửa bạn vì Khương Nê' },
  { a: 'hien_vien_kinh_thanh', b: 'hien_vien_dai_ban', score: -85, reason: 'Huyết thù gia tộc Huy Chương Sơn' },
  { a: 'hien_vien_kinh_thanh', b: 'tu_phuong_nien', score: 50, reason: 'Tri âm ngộ đạo trước khi gọi thiên lôi' },
  { a: 'thac_bat_bo_tat', b: 'vuong_tien_chi',   score: -48, reason: 'Tranh đoạt ngôi vị thiên hạ đệ nhất võ phu' },
  { a: 'hong_tay_tuong', b: 'tu_long_tuong',         score: 95, reason: 'Tình duyên ba kiếp Võ Đang — Bắc Lương' },
  { a: 'tu_long_tuong',      b: 'tu_phuong_nien',    score: 88, reason: 'Đại tỷ thương yêu đệ đệ hết mực' },
  { a: 'luu_ni_khanh',  b: 'tu_phuong_nien',    score: -45, reason: 'Xung đột giữa Bắc Lương và triều đình Ly Dương' },
  { a: 'han_dieu_tu',    b: 'tu_phuong_nien',    score: -75, reason: 'Thù sát mẫu không đội trời chung' },
  { a: 'co_kiem_duong',  b: 'tu_kieu_tre',       score: -30, reason: 'Đối trọng quân quyền Ly Dương — Bắc Lương' },
  { a: 'te_huyen_trinh', b: 'hong_tay_tuong',    score: 80, reason: 'Chưởng giáo truyền thừa Võ Đang Sơn' },
  { a: 'thanh_dieu',  b: 'tu_phuong_nien',    score: 65, reason: 'Ngũ sắc kiếm khách hộ giá' },
  { a: 'lao_hoang',      b: 'tu_phuong_nien',    score: 92, reason: 'Cửu Kiếm Kiếm Hoàng đồng hành ba năm sáu ngàn dặm' },
  { a: 'lao_hoang',      b: 'vuong_tien_chi',    score: -50, reason: 'Trận chiến Võ Đế Thành lưu danh thiên cổ' },
];
