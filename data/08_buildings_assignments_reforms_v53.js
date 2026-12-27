// =========================================================================
// PHASE 53 DATA: 36 COMMANDERY BUILDINGS, 15 WU XING ASSIGNMENTS,
// & 40-NODE PLUM-BLOSSOM REFORM TREE
// =========================================================================

// 36 Commandery Buildings (6 Chains x 6 Buildings)
const COMMANDERY_BUILDINGS_36 = {
  // 1. WOOD — Nông Nghiệp & Quân Lương (6)
  b_wood_1: { id: 'b_wood_1', name: 'Đồn Điền Sơ Khai',       chain: 'agriculture', wx: 'wood', tier: 1, prereq: null,       reformReq: null,      cost: 120, upkeep: 5,  effects: { food: 4, po: 1, supply: 0.04 } },
  b_wood_2: { id: 'b_wood_2', name: 'Kho Lương Quận Huyện',   chain: 'agriculture', wx: 'wood', tier: 2, prereq: 'b_wood_1', reformReq: null,      cost: 200, upkeep: 8,  effects: { food: 7, po: 2, supply: 0.08 } },
  b_wood_3: { id: 'b_wood_3', name: 'Thủy Lợi Kênh Mương',    chain: 'agriculture', wx: 'wood', tier: 3, prereq: 'b_wood_2', reformReq: 'rf_w_2',  cost: 300, upkeep: 12, effects: { food: 11, po: 3, supply: 0.12 } },
  b_wood_4: { id: 'b_wood_4', name: 'Đại Nông Trang',         chain: 'agriculture', wx: 'wood', tier: 4, prereq: 'b_wood_3', reformReq: 'rf_w_4',  cost: 420, upkeep: 16, effects: { food: 15, po: 4, supply: 0.16 } },
  b_wood_5: { id: 'b_wood_5', name: 'Thương Khố Bắc Lương',   chain: 'agriculture', wx: 'wood', tier: 5, prereq: 'b_wood_4', reformReq: 'rf_w_6',  cost: 560, upkeep: 20, effects: { food: 20, po: 5, supply: 0.22 } },
  b_wood_6: { id: 'b_wood_6', name: 'Thiên Phủ Chi Quốc',     chain: 'agriculture', wx: 'wood', tier: 5, prereq: 'b_wood_5', reformReq: 'rf_w_8',  cost: 720, upkeep: 25, effects: { food: 28, po: 8, supply: 0.30 } },

  // 2. WATER — Thương Mại & Quan Thuế (6)
  b_water_1: { id: 'b_water_1', name: 'Chợ Phiên Biên Ải',    chain: 'commerce', wx: 'water', tier: 1, prereq: null,        reformReq: null,       cost: 140, upkeep: 6,  effects: { commerce: 60, taxPct: 0.05 } },
  b_water_2: { id: 'b_water_2', name: 'Thương Hội Thanh Châu',chain: 'commerce', wx: 'water', tier: 2, prereq: 'b_water_1', reformReq: null,       cost: 220, upkeep: 10, effects: { commerce: 110, taxPct: 0.09 } },
  b_water_3: { id: 'b_water_3', name: 'Hải Cảng Giao Thương', chain: 'commerce', wx: 'water', tier: 3, prereq: 'b_water_2', reformReq: 'rf_wa_2',  cost: 340, upkeep: 14, effects: { commerce: 170, taxPct: 0.14 } },
  b_water_4: { id: 'b_water_4', name: 'Ngân Phiếu Lầu',       chain: 'commerce', wx: 'water', tier: 4, prereq: 'b_water_3', reformReq: 'rf_wa_4',  cost: 460, upkeep: 18, effects: { commerce: 240, taxPct: 0.19, corruptionMod: -0.04 } },
  b_water_5: { id: 'b_water_5', name: 'Thiên Hạ Thương Lộ',   chain: 'commerce', wx: 'water', tier: 5, prereq: 'b_water_4', reformReq: 'rf_wa_6',  cost: 600, upkeep: 22, effects: { commerce: 320, taxPct: 0.25 } },
  b_water_6: { id: 'b_water_6', name: 'Đông Hải Đệ Nhất Cảng',chain: 'commerce', wx: 'water', tier: 5, prereq: 'b_water_5', reformReq: 'rf_wa_8',  cost: 780, upkeep: 28, effects: { commerce: 440, taxPct: 0.34 } },

  // 3. METAL — Công Nghiệp & Rèn Đúc (6)
  b_metal_1: { id: 'b_metal_1', name: 'Lò Rèn Quân Khí',      chain: 'industry', wx: 'metal', tier: 1, prereq: null,        reformReq: null,      cost: 150, upkeep: 8,  effects: { industry: 70, recruitCostMod: -0.04 } },
  b_metal_2: { id: 'b_metal_2', name: 'Xưởng Đúc Thiết Giáp', chain: 'industry', wx: 'metal', tier: 2, prereq: 'b_metal_1', reformReq: null,      cost: 240, upkeep: 12, effects: { industry: 125, recruitCostMod: -0.08, garrisonAtk: 4 } },
  b_metal_3: { id: 'b_metal_3', name: 'Mỏ Quặng Tinh Thiết',  chain: 'industry', wx: 'metal', tier: 3, prereq: 'b_metal_2', reformReq: 'rf_m_2',  cost: 350, upkeep: 15, effects: { industry: 190, recruitCostMod: -0.12, garrisonAtk: 7 } },
  b_metal_4: { id: 'b_metal_4', name: 'Vũ Khố Xuân Thu',      chain: 'industry', wx: 'metal', tier: 4, prereq: 'b_metal_3', reformReq: 'rf_m_4',  cost: 480, upkeep: 20, effects: { industry: 260, recruitCostMod: -0.16, garrisonAtk: 10 } },
  b_metal_5: { id: 'b_metal_5', name: 'Thần Binh Xưởng',      chain: 'industry', wx: 'metal', tier: 5, prereq: 'b_metal_4', reformReq: 'rf_m_6',  cost: 620, upkeep: 24, effects: { industry: 340, recruitCostMod: -0.20, garrisonAtk: 14 } },
  b_metal_6: { id: 'b_metal_6', name: 'Đại Tông Sư Đúc Kiếm Đài', chain: 'industry', wx: 'metal', tier: 5, prereq: 'b_metal_5', reformReq: 'rf_m_8', cost: 800, upkeep: 30, effects: { industry: 460, recruitCostMod: -0.25, garrisonAtk: 20 } },

  // 4. FIRE — Quân Sự & Huấn Luyện (6)
  b_fire_1: { id: 'b_fire_1', name: 'Doanh Trại Tuyển Binh',  chain: 'military', wx: 'fire', tier: 1, prereq: null,       reformReq: null,      cost: 140, upkeep: 10, effects: { garrisonAtk: 6, recruitCostMod: -0.05 } },
  b_fire_2: { id: 'b_fire_2', name: 'Mã Trường Chiến Mã',     chain: 'military', wx: 'fire', tier: 2, prereq: 'b_fire_1', reformReq: null,      cost: 240, upkeep: 14, effects: { garrisonAtk: 10, recruitCostMod: -0.09, supply: 0.05 } },
  b_fire_3: { id: 'b_fire_3', name: 'Giáo Trường Tinh Binh',  chain: 'military', wx: 'fire', tier: 3, prereq: 'b_fire_2', reformReq: 'rf_f_2',  cost: 360, upkeep: 18, effects: { garrisonAtk: 15, recruitCostMod: -0.13, po: 2 } },
  b_fire_4: { id: 'b_fire_4', name: 'Thiết Kỵ Phủ',           chain: 'military', wx: 'fire', tier: 4, prereq: 'b_fire_3', reformReq: 'rf_f_4',  cost: 490, upkeep: 24, effects: { garrisonAtk: 20, recruitCostMod: -0.16, supply: 0.10 } },
  b_fire_5: { id: 'b_fire_5', name: 'Đại Tuyết Long Kỵ Doanh',chain: 'military', wx: 'fire', tier: 5, prereq: 'b_fire_4', reformReq: 'rf_f_6',  cost: 650, upkeep: 30, effects: { garrisonAtk: 28, recruitCostMod: -0.20, po: 4 } },
  b_fire_6: { id: 'b_fire_6', name: 'Trấn Bắc Quân Đô Phủ',   chain: 'military', wx: 'fire', tier: 5, prereq: 'b_fire_5', reformReq: 'rf_f_8',  cost: 840, upkeep: 36, effects: { garrisonAtk: 38, recruitCostMod: -0.25, po: 6 } },

  // 5. EARTH — Hành Chính & Trật Tự (6)
  b_earth_1: { id: 'b_earth_1', name: 'Nha Môn Quận Huyện',   chain: 'admin', wx: 'earth', tier: 1, prereq: null,        reformReq: null,      cost: 130, upkeep: 6,  effects: { po: 4, corruptionMod: -0.05, taxPct: 0.04 } },
  b_earth_2: { id: 'b_earth_2', name: 'Khổng Miếu Học Đường', chain: 'admin', wx: 'earth', tier: 2, prereq: 'b_earth_1', reformReq: null,      cost: 220, upkeep: 10, effects: { po: 7, corruptionMod: -0.08, taxPct: 0.07 } },
  b_earth_3: { id: 'b_earth_3', name: 'Thính Triều Các Phân Viện', chain: 'admin', wx: 'earth', tier: 3, prereq: 'b_earth_2', reformReq: 'rf_e_2', cost: 340, upkeep: 14, effects: { po: 10, corruptionMod: -0.12, taxPct: 0.10 } },
  b_earth_4: { id: 'b_earth_4', name: 'Tuần Phủ Công Đường',  chain: 'admin', wx: 'earth', tier: 4, prereq: 'b_earth_3', reformReq: 'rf_e_4',  cost: 460, upkeep: 18, effects: { po: 14, corruptionMod: -0.16, taxPct: 0.14 } },
  b_earth_5: { id: 'b_earth_5', name: 'Thượng Âm Học Cung',   chain: 'admin', wx: 'earth', tier: 5, prereq: 'b_earth_4', reformReq: 'rf_e_6',  cost: 620, upkeep: 22, effects: { po: 18, corruptionMod: -0.20, taxPct: 0.18 } },
  b_earth_6: { id: 'b_earth_6', name: 'Thái An Đế Đô Phủ',    chain: 'admin', wx: 'earth', tier: 5, prereq: 'b_earth_5', reformReq: 'rf_e_8',  cost: 820, upkeep: 28, effects: { po: 24, corruptionMod: -0.26, taxPct: 0.24 } },

  // 6. FRONTIER & SECTS — Biên Phòng & Tam Giáo (6)
  b_sect_1: { id: 'b_sect_1', name: 'Phong Hỏa Đài',          chain: 'frontier', wx: 'fire',  tier: 1, prereq: null,       reformReq: null,     cost: 120, upkeep: 6,  effects: { garrisonAtk: 5, po: 2 } },
  b_sect_2: { id: 'b_sect_2', name: 'Thành Quách Kiên Cố',    chain: 'frontier', wx: 'metal', tier: 2, prereq: 'b_sect_1', reformReq: null,     cost: 230, upkeep: 10, effects: { garrisonAtk: 10, po: 4 } },
  b_sect_3: { id: 'b_sect_3', name: 'Đạo Quán Long Hổ',       chain: 'frontier', wx: 'water', tier: 3, prereq: 'b_sect_2', reformReq: null,     cost: 320, upkeep: 12, effects: { po: 8, corruptionMod: -0.08, commerce: 60 } },
  b_sect_4: { id: 'b_sect_4', name: 'Phật Tự Lạn Đà',         chain: 'frontier', wx: 'wood',  tier: 4, prereq: 'b_sect_3', reformReq: null,     cost: 420, upkeep: 14, effects: { po: 12, food: 6, corruptionMod: -0.10 } },
  b_sect_5: { id: 'b_sect_5', name: 'Ám Thám Ty',             chain: 'frontier', wx: 'water', tier: 5, prereq: 'b_sect_4', reformReq: 'rf_wa_5',cost: 540, upkeep: 18, effects: { po: 14, corruptionMod: -0.15, garrisonAtk: 14 } },
  b_sect_6: { id: 'b_sect_6', name: 'Võ Đế Thành Phòng Tuyến',chain: 'frontier', wx: 'metal', tier: 5, prereq: 'b_sect_5', reformReq: 'rf_m_7', cost: 740, upkeep: 24, effects: { garrisonAtk: 30, po: 16, corruptionMod: -0.18 } },
};

// 15 Wu Xing Character Assignments (3 per Wu Xing element)
const WU_XING_ASSIGNMENTS_15 = {
  // FIRE (3)
  asg_fire_1: { id: 'asg_fire_1', name: 'Đốc Thúc Tập Kết',   wx: 'fire',  duration: 4, satBonus: 6,  desc: '-15% Chi phí chiêu mộ & +10 Công thủ thành.',      effects: { recruitCostMod: -0.15, garrisonAtk: 10 } },
  asg_fire_2: { id: 'asg_fire_2', name: 'Tuần Tra Biên Cương', wx: 'fire',  duration: 4, satBonus: 6,  desc: '+8 Trật tự & +12 Công thủ thành.',                 effects: { po: 8, garrisonAtk: 12 } },
  asg_fire_3: { id: 'asg_fire_3', name: 'Cổ Vũ Quân Tâm',     wx: 'fire',  duration: 3, satBonus: 8,  desc: '+15% Quân lương & -10% Chi phí chiêu mộ.',         effects: { supply: 0.15, recruitCostMod: -0.10 } },
  // WOOD (3)
  asg_wood_1: { id: 'asg_wood_1', name: 'Khuyến Nông Khai Khẩn',wx: 'wood', duration: 5, satBonus: 6,  desc: '+10 Lương thực & +5 Trật tự.',                     effects: { food: 10, po: 5 } },
  asg_wood_2: { id: 'asg_wood_2', name: 'Cứu Tế Bách Tính',   wx: 'wood',  duration: 4, satBonus: 8,  desc: '+14 Trật tự & +6 Lương thực.',                     effects: { po: 14, food: 6 } },
  asg_wood_3: { id: 'asg_wood_3', name: 'Tích Trữ Quân Lương', wx: 'wood',  duration: 4, satBonus: 5,  desc: '+8 Lương thực & +20% Quân lương.',                 effects: { food: 8, supply: 0.20 } },
  // WATER (3)
  asg_water_1:{ id: 'asg_water_1',name: 'Thúc Đẩy Thương Mại', wx: 'water', duration: 5, satBonus: 6,  desc: '+140 Thương mại & +12% Thuế.',                     effects: { commerce: 140, taxPct: 0.12 } },
  asg_water_2:{ id: 'asg_water_2',name: 'Giám Sát Điệp Báo',   wx: 'water', duration: 4, satBonus: 7,  desc: '-12% Tham nhũng & +6 Trật tự.',                    effects: { corruptionMod: -0.12, po: 6 } },
  asg_water_3:{ id: 'asg_water_3',name: 'Khai Thông Thủy Đạo', wx: 'water', duration: 5, satBonus: 6,  desc: '+110 Thương mại & +12% Quân lương.',               effects: { commerce: 110, supply: 0.12 } },
  // EARTH (3)
  asg_earth_1:{ id: 'asg_earth_1',name: 'Chỉnh Đốn Thuế Khóa', wx: 'earth', duration: 5, satBonus: 6,  desc: '+18% Thuế quận & -8% Tham nhũng.',                 effects: { taxPct: 0.18, corruptionMod: -0.08 } },
  asg_earth_2:{ id: 'asg_earth_2',name: 'Thanh Tra Tham Nhũng',wx: 'earth', duration: 5, satBonus: 7,  desc: '-22% Tham nhũng & +8 Trật tự.',                    effects: { corruptionMod: -0.22, po: 8 } },
  asg_earth_3:{ id: 'asg_earth_3',name: 'Chiêu Hiền Đãi Sĩ',   wx: 'earth', duration: 4, satBonus: 10, desc: '+10 Trật tự & +10% Thuế.',                         effects: { po: 10, taxPct: 0.10 } },
  // METAL (3)
  asg_metal_1:{ id: 'asg_metal_1',name: 'Đốc Công Khai Mỏ',    wx: 'metal', duration: 5, satBonus: 6,  desc: '+150 Công nghiệp & -10% Chi phí chiêu mộ.',        effects: { industry: 150, recruitCostMod: -0.10 } },
  asg_metal_2:{ id: 'asg_metal_2',name: 'Rèn Đúc Tinh Giáp',   wx: 'metal', duration: 4, satBonus: 7,  desc: '+100 Công nghiệp & +14 Công thủ thành.',           effects: { industry: 100, garrisonAtk: 14 } },
  asg_metal_3:{ id: 'asg_metal_3',name: 'Cải Tiến Quân Giới',  wx: 'metal', duration: 4, satBonus: 6,  desc: '-18% Chi phí chiêu mộ & +80 Công nghiệp.',         effects: { recruitCostMod: -0.18, industry: 80 } },
};

// 40-Node Plum-Blossom Reform Tree (5 Wu Xing Branches x 8 Nodes)
const PLUM_REFORMS_40 = [
  // === FIRE (8 — Quân Sự) ===
  { id: 'rf_f_1', wx: 'fire',  tier: 1, prereq: null,     cost: 1, name: 'Bắc Lương Binh Pháp',     desc: '+5% Công kích toàn quân.',              effects: { atkPct: 0.05 } },
  { id: 'rf_f_2', wx: 'fire',  tier: 2, prereq: 'rf_f_1', cost: 1, name: 'Chế Độ Giáo Trường',      desc: 'Mở khóa Giáo Trường Tinh Binh & -5% Duy trì.', effects: { upkeepMod: -0.05 } },
  { id: 'rf_f_3', wx: 'fire',  tier: 2, prereq: 'rf_f_1', cost: 1, name: 'Tốc Hành Quân Kỷ',        desc: '+8% Quân lương & +4 Công thủ thành.',   effects: { supply: 0.08, garrisonAtk: 4 } },
  { id: 'rf_f_4', wx: 'fire',  tier: 3, prereq: 'rf_f_2', cost: 1, name: 'Thiết Kỵ Biên Chế',       desc: 'Mở khóa Thiết Kỵ Phủ & +8% Công kích.', effects: { atkPct: 0.08 } },
  { id: 'rf_f_5', wx: 'fire',  tier: 3, prereq: 'rf_f_3', cost: 1, name: 'Chiến Mã Quốc Hữu',       desc: '-10% Chi phí chiêu mộ toàn quốc.',      effects: { recruitCostMod: -0.10 } },
  { id: 'rf_f_6', wx: 'fire',  tier: 4, prereq: 'rf_f_4', cost: 2, name: 'Đại Tuyết Long Kỵ Lệnh',  desc: 'Mở khóa Đại Tuyết Long Kỵ Doanh & +10% Công.', effects: { atkPct: 0.10 } },
  { id: 'rf_f_7', wx: 'fire',  tier: 4, prereq: 'rf_f_5', cost: 2, name: 'Tam Quân Hổ Phù',         desc: '+1 Slot Công Vụ Ngũ Hành & -8% Duy trì.',effects: { assignmentSlots: 1, upkeepMod: -0.08 } },
  { id: 'rf_f_8', wx: 'fire',  tier: 4, prereq: 'rf_f_6', cost: 2, name: 'Trấn Bắc Đại Đô Đốc Chế', desc: 'Mở khóa Trấn Bắc Quân Đô Phủ & +12% Công.', effects: { atkPct: 0.12, garrisonAtk: 10 } },

  // === WOOD (8 — Nông Nghiệp) ===
  { id: 'rf_w_1', wx: 'wood',  tier: 1, prereq: null,     cost: 1, name: 'Khuyến Nông Chiếu',       desc: '+4 Lương thực mỗi quận.',               effects: { food: 4 } },
  { id: 'rf_w_2', wx: 'wood',  tier: 2, prereq: 'rf_w_1', cost: 1, name: 'Trị Thủy Khai Kênh',      desc: 'Mở khóa Thủy Lợi Kênh Mương & +5 Lương.',effects: { food: 5 } },
  { id: 'rf_w_3', wx: 'wood',  tier: 2, prereq: 'rf_w_1', cost: 1, name: 'Nghĩa Thương Dự Trữ',     desc: '+4 Trật tự & +8% Quân lương.',          effects: { po: 4, supply: 0.08 } },
  { id: 'rf_w_4', wx: 'wood',  tier: 3, prereq: 'rf_w_2', cost: 1, name: 'Quân Điền Đại Pháp',      desc: 'Mở khóa Đại Nông Trang & +8 Lương.',    effects: { food: 8 } },
  { id: 'rf_w_5', wx: 'wood',  tier: 3, prereq: 'rf_w_3', cost: 1, name: 'Y Quán Cứu Tế',           desc: '+6 Trật tự & +6% Thủ toàn quân.',       effects: { po: 6, defPct: 0.06 } },
  { id: 'rf_w_6', wx: 'wood',  tier: 4, prereq: 'rf_w_4', cost: 2, name: 'Bắc Lương Đại Thương',    desc: 'Mở khóa Thương Khố Bắc Lương & +10 Lương.',effects: { food: 10, supply: 0.12 } },
  { id: 'rf_w_7', wx: 'wood',  tier: 4, prereq: 'rf_w_5', cost: 2, name: 'An Dân Tụ Chúng',         desc: '+1 Slot Công Vụ & +8 Trật tự.',         effects: { assignmentSlots: 1, po: 8 } },
  { id: 'rf_w_8', wx: 'wood',  tier: 4, prereq: 'rf_w_6', cost: 2, name: 'Thiên Phủ Đại Điển',      desc: 'Mở khóa Thiên Phủ Chi Quốc & +14 Lương.',effects: { food: 14, po: 6 } },

  // === WATER (8 — Thương Mại & Mưu Lược) ===
  { id: 'rf_wa_1',wx: 'water', tier: 1, prereq: null,      cost: 1, name: 'Thông Thương Biên Giới', desc: '+6% Thuế & +40 Thương mại.',            effects: { taxPct: 0.06, commerce: 40 } },
  { id: 'rf_wa_2',wx: 'water', tier: 2, prereq: 'rf_wa_1', cost: 1, name: 'Hải Vận Thanh Châu',     desc: 'Mở khóa Hải Cảng Giao Thương & +80 TM.',effects: { commerce: 80 } },
  { id: 'rf_wa_3',wx: 'water', tier: 2, prereq: 'rf_wa_1', cost: 1, name: 'Thính Triều Điệp Võng',  desc: '-6% Tham nhũng & +4 Trật tự.',          effects: { corruptionMod: -0.06, po: 4 } },
  { id: 'rf_wa_4',wx: 'water', tier: 3, prereq: 'rf_wa_2', cost: 1, name: 'Giao Tử Ngân Phiếu',     desc: 'Mở khóa Ngân Phiếu Lầu & +10% Thuế.',   effects: { taxPct: 0.10 } },
  { id: 'rf_wa_5',wx: 'water', tier: 3, prereq: 'rf_wa_3', cost: 1, name: 'Ám Thám Thiên Hạ',       desc: 'Mở khóa Ám Thám Ty & -10% Tham nhũng.', effects: { corruptionMod: -0.10 } },
  { id: 'rf_wa_6',wx: 'water', tier: 4, prereq: 'rf_wa_4', cost: 2, name: 'Vạn Lý Thương Đạo',      desc: 'Mở khóa Thiên Hạ Thương Lộ & +150 TM.', effects: { commerce: 150, taxPct: 0.12 } },
  { id: 'rf_wa_7',wx: 'water', tier: 4, prereq: 'rf_wa_5', cost: 2, name: 'Kỳ Môn Thủy Sư',         desc: '+1 Slot Công Vụ & +10% Thủ toàn quân.', effects: { assignmentSlots: 1, defPct: 0.10 } },
  { id: 'rf_wa_8',wx: 'water', tier: 4, prereq: 'rf_wa_6', cost: 2, name: 'Đông Hải Bá Nghiệp',     desc: 'Mở khóa Đông Hải Đệ Nhất Cảng & +200 TM.', effects: { commerce: 200, taxPct: 0.15 } },

  // === EARTH (8 — Hành Chính & Hoàng Quyền) ===
  { id: 'rf_e_1', wx: 'earth', tier: 1, prereq: null,     cost: 1, name: 'Quận Huyện Pháp Độ',      desc: '+4 Trật tự & -5% Tham nhũng.',          effects: { po: 4, corruptionMod: -0.05 } },
  { id: 'rf_e_2', wx: 'earth', tier: 2, prereq: 'rf_e_1', cost: 1, name: 'Thính Triều Tàng Thư',    desc: 'Mở khóa Thính Triều Các Phân Viện.',    effects: { po: 5, taxPct: 0.06 } },
  { id: 'rf_e_3', wx: 'earth', tier: 2, prereq: 'rf_e_1', cost: 1, name: 'Khoa Cử Tuyển Hiền',      desc: '+1 Slot Công Vụ & -6% Tham nhũng.',     effects: { assignmentSlots: 1, corruptionMod: -0.06 } },
  { id: 'rf_e_4', wx: 'earth', tier: 3, prereq: 'rf_e_2', cost: 1, name: 'Tuần Phủ Giám Sát',       desc: 'Mở khóa Tuần Phủ Công Đường & -10% TN.',effects: { corruptionMod: -0.10, po: 6 } },
  { id: 'rf_e_5', wx: 'earth', tier: 3, prereq: 'rf_e_3', cost: 1, name: 'Hoàng Quyền Tập Trung',   desc: '+10% Thuế toàn quốc & -5% Duy trì.',    effects: { taxPct: 0.10, upkeepMod: -0.05 } },
  { id: 'rf_e_6', wx: 'earth', tier: 4, prereq: 'rf_e_4', cost: 2, name: 'Thượng Âm Quốc Học',      desc: 'Mở khóa Thượng Âm Học Cung & +10 PO.',  effects: { po: 10, corruptionMod: -0.12 } },
  { id: 'rf_e_7', wx: 'earth', tier: 4, prereq: 'rf_e_5', cost: 2, name: 'Cửu Khanh Tam Công',      desc: '+1 Slot Công Vụ & +12% Thuế.',          effects: { assignmentSlots: 1, taxPct: 0.12 } },
  { id: 'rf_e_8', wx: 'earth', tier: 4, prereq: 'rf_e_6', cost: 2, name: 'Thái An Đế Chế Luật',     desc: 'Mở khóa Thái An Đế Đô Phủ & -18% TN.',  effects: { corruptionMod: -0.18, taxPct: 0.16 } },

  // === METAL (8 — Công Nghiệp & Võ Đạo) ===
  { id: 'rf_m_1', wx: 'metal', tier: 1, prereq: null,     cost: 1, name: 'Luyện Thiết Thành Cương', desc: '+50 Công nghiệp & +4% Thủ toàn quân.',  effects: { industry: 50, defPct: 0.04 } },
  { id: 'rf_m_2', wx: 'metal', tier: 2, prereq: 'rf_m_1', cost: 1, name: 'Khai Khoáng Xuân Thu',    desc: 'Mở khóa Mỏ Quặng Tinh Thiết & +80 CN.', effects: { industry: 80 } },
  { id: 'rf_m_3', wx: 'metal', tier: 2, prereq: 'rf_m_1', cost: 1, name: 'Bách Luyện Quân Khí',     desc: '-8% Chi phí chiêu mộ & +5% Công kích.', effects: { recruitCostMod: -0.08, atkPct: 0.05 } },
  { id: 'rf_m_4', wx: 'metal', tier: 3, prereq: 'rf_m_2', cost: 1, name: 'Vũ Khố Tiêu Chuẩn',       desc: 'Mở khóa Vũ Khố Xuân Thu & +120 CN.',    effects: { industry: 120, defPct: 0.08 } },
  { id: 'rf_m_5', wx: 'metal', tier: 3, prereq: 'rf_m_3', cost: 1, name: 'Kiếm Đạo Tông Môn',       desc: '+10% Công kích & +6 Công thủ thành.',   effects: { atkPct: 0.10, garrisonAtk: 6 } },
  { id: 'rf_m_6', wx: 'metal', tier: 4, prereq: 'rf_m_4', cost: 2, name: 'Thần Binh Luyện Kim',     desc: 'Mở khóa Thần Binh Xưởng & +160 CN.',    effects: { industry: 160, recruitCostMod: -0.12 } },
  { id: 'rf_m_7', wx: 'metal', tier: 4, prereq: 'rf_m_5', cost: 2, name: 'Võ Đế Thành Thiết Bích',  desc: 'Mở khóa Võ Đế Thành Phòng Tuyến.',      effects: { defPct: 0.12, garrisonAtk: 14 } },
  { id: 'rf_m_8', wx: 'metal', tier: 4, prereq: 'rf_m_6', cost: 2, name: 'Thiên Hạ Đệ Nhất Lò Rèn', desc: 'Mở khóa Đại Tông Sư Đúc Kiếm Đài.',     effects: { industry: 220, atkPct: 0.12 } },
];
