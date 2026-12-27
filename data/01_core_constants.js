
    // =========================================================================
    // 1. DATA DEFINITIONS (DATA-DRIVEN CORE)
    // =========================================================================

    const UNIT_TYPES = {
      heavy_cav: {
        id: 'heavy_cav',
        name: 'Thiết Kỵ',
        short: 'KỴ',
        maxHp: 1200,
        atk: 34,
        def: 22,
        speed: 62,
        range: 24,
        chargeBonus: 26,
        morale: 95,
        counters: { archer: 1.55, infantry: 1.25, spear: 0.62, heavy_cav: 1.0, siege: 1.60 }
      },
      spear: {
        id: 'spear',
        name: 'Trường Thương',
        short: 'THƯƠNG',
        maxHp: 1350,
        atk: 22,
        def: 28,
        speed: 34,
        range: 24,
        chargeBonus: 8,
        morale: 90,
        counters: { heavy_cav: 1.55, infantry: 0.85, archer: 1.15, spear: 1.0 }
      },
      infantry: {
        id: 'infantry',
        name: 'Đao Thuẫn Bộ',
        short: 'BỘ',
        maxHp: 1450,
        atk: 26,
        def: 30,
        speed: 38,
        range: 22,
        chargeBonus: 12,
        morale: 92,
        counters: { spear: 1.25, archer: 1.35, heavy_cav: 0.85, infantry: 1.0 }
      },
      archer: {
        id: 'archer',
        name: 'Cung Nỏ',
        short: 'CUNG',
        maxHp: 850,
        atk: 20,
        def: 10,
        speed: 36,
        range: 185,
        chargeBonus: 0,
        morale: 75,
        counters: { spear: 1.2, infantry: 1.1, heavy_cav: 0.7, archer: 1.0, siege: 1.1 }
      },
      siege: {
        id: 'siege',
        name: 'Xe Bắn Đá',
        short: 'PHÁO',
        maxHp: 780,
        atk: 38,
        def: 12,
        speed: 20,
        range: 330,
        chargeBonus: 0,
        morale: 85,
        counters: { infantry: 1.35, spear: 1.35, archer: 1.25, heavy_cav: 0.70, siege: 1.15 }
      }
    };

    const ENEMY_BASE_FORM = { flankMult: 1.0, chargeMult: 1.0, defMult: 0.94, speedMult: 1.06, moraleBonus: 0 };

    const FORMATIONS = {
      nhanhanh: {
        id: 'nhanhanh',
        name: 'Nhạn Hành Trận',
        flankMult: 1.24,
        chargeMult: 1.10,
        defMult: 0.98,
        speedMult: 1.10,
        moraleBonus: 8
      },
      ngulan: {
        id: 'ngulan',
        name: 'Ngư Lân Trận',
        flankMult: 1.02,
        chargeMult: 1.26,
        defMult: 1.05,
        speedMult: 1.04,
        moraleBonus: 4
      },
      phuongvien: {
        id: 'phuongvien',
        name: 'Phương Viên Trận',
        flankMult: 0.90,
        chargeMult: 0.85,
        defMult: 1.10,
        speedMult: 0.88,
        moraleBonus: 6
      },
      truongxa: {
        id: 'truongxa',
        name: 'Trường Xà Trận',
        flankMult: 1.20,
        chargeMult: 1.16,
        defMult: 1.00,
        speedMult: 1.14,
        moraleBonus: 10
      }
    };

    const WUXING_ELEMENTS = {
      fire:  { id: 'fire',  name: 'Hỏa (Tiên Phong)', color: '#dc2626', badge: 'bg-red-100 text-red-900 border-red-300',     perk: '+12% tốc độ & +18% xung kích kỵ binh' },
      wood:  { id: 'wood',  name: 'Mộc (Chiến Tướng)', color: '#15803d', badge: 'bg-emerald-100 text-emerald-900 border-emerald-300', perk: '+12% quân số/HP & đấu đơn mạnh' },
      metal: { id: 'metal', name: 'Kim (Vệ Tướng)',   color: '#a16207', badge: 'bg-amber-100 text-amber-900 border-amber-300', perk: '+16% phòng thủ & bền giáp tuyến đầu' },
      water: { id: 'water', name: 'Thủy (Quân Sư)',   color: '#0284c7', badge: 'bg-sky-100 text-sky-900 border-sky-300',     perk: '+15% sát thương Cung Nỏ & Khí Tài' },
      earth: { id: 'earth', name: 'Thổ (Thống Soái)', color: '#7c3aed', badge: 'bg-purple-100 text-purple-900 border-purple-300', perk: '+12 Sĩ Khí & giảm -25% Quân Sát' }
    };

    const GENERAL_ELEMENTS = {
      tu_phuong_nien: 'earth', tran_chi_bao: 'wood', vien_ta_tong: 'fire', tru_loc_son: 'metal', te_duong_quoc: 'metal',
      thac_bat_bo_tat: 'wood', dong_trac: 'metal', ho_lac_khoi: 'fire',
      co_kiem_duong: 'earth', han_dieu_tu: 'fire', tao_truong_khanh: 'water', khuong_ne: 'water',
      ly_thuan_cuong: 'wood', nam_cung_pho_xa: 'fire', vuong_tien_chi: 'metal',
      tu_kieu_tre: 'earth', diep_bach_quy: 'wood', co_dai_to: 'metal', tay_thuc_kiem_hoang: 'wood',
      dong_viet_tuong: 'fire', bac_han_vuong: 'fire', dai_nguy_tuong: 'metal', hau_tong_tuong: 'water'
    };

    function getGeneralElement(genId) {
      const key = GENERAL_ELEMENTS[genId] || 'earth';
      return WUXING_ELEMENTS[key];
    }

    // Vòng tương khắc Ngũ Hành khi Đấu Tướng (Giai đoạn 17): Kim -> Mộc -> Thổ -> Thủy -> Hỏa -> Kim
    const WUXING_COUNTERS = {
      metal: 'wood',
      wood: 'earth',
      earth: 'water',
      water: 'fire',
      fire: 'metal'
    };

    function getWuxingDuelMult(attGenId, defGenId) {
      const e1 = getGeneralElement(attGenId);
      const e2 = getGeneralElement(defGenId);
      if (WUXING_COUNTERS[e1.id] === e2.id) {
        return { mult: 1.18, relation: 'counter', label: `${e1.name.split(' ')[0]} khắc ${e2.name.split(' ')[0]} (+18%)` };
      }
      if (WUXING_COUNTERS[e2.id] === e1.id) {
        return { mult: 0.90, relation: 'countered', label: '' };
      }
      return { mult: 1.0, relation: 'neutral', label: '' };
    }

    // Tuổi khởi đầu các danh tướng (mốc Cự Lộc Độ Năm 1; Xuân Thu -30 tự động điều chỉnh) (Giai đoạn 18)
    const GENERAL_BASE_AGES = {
      tu_phuong_nien: 22, tran_chi_bao: 34, tru_loc_son: 38, vien_ta_tong: 41, te_duong_quoc: 36,
      tu_yen_son: 29, thac_bat_bo_tat: 48, ho_loi: 42, hong_kinh_tuong: 46, mo_dung_bao_dinh: 35,
      co_kiem_duong: 54, han_dieu_tu: 58, tao_truong_khanh: 44, khuong_ne: 19,
      ly_thuan_cuong: 62, nam_cung_pho_xa: 25, vuong_tien_chi: 65,
      tu_kieu_tre: 30, diep_bach_quy: 32, co_dai_to: 35, tay_thuc_kiem_hoang: 40,
      dong_viet_tuong: 34, bac_han_vuong: 37, dai_nguy_tuong: 36, hau_tong_tuong: 33
    };

    const GAMBITS = {
      charge: { id: 'charge', name: 'Xung Phong Trực Diện', desc: 'Tiến thẳng vào đạo quân gần nhất, tận dụng lực xung kích.' },
      flank: { id: 'flank', name: 'Bọc Hậu Cánh Địch', desc: 'Vòng rộng ra biên trên/dưới để đánh vào sườn hoặc lưng địch (+55% sát thương & sốc sĩ khí).' },
      hold: { id: 'hold', name: 'Giữ Trận Đánh Chặn', desc: 'Đứng vững đội hình (+25% phòng thủ chống kỵ), chỉ phản kích khi địch vào tầm.' },
      hunt_ranged: { id: 'hunt_ranged', name: 'Đột Kích Cung Thủ', desc: 'Ưu tiên xuyên phá nhắm thẳng vào các đạo cung nỏ hậu phương địch.' },
      duel_seek: { id: 'duel_seek', name: 'Trảm Tướng Lập Uy', desc: 'Chủ động tìm đạo quân có Tướng chỉ huy địch để kích hoạt Đấu Đơn.' },
      ambush: { id: 'ambush', name: 'Phục Kích Trong Rừng', desc: 'Ẩn mình bất động trong rừng rậm chờ địch áp sát rồi bất ngờ tập kích (+45% sát thương, -16 sĩ khí).' }
    };

    const GENERALS = {
      none: {
        id: 'none', name: 'Không có Tướng', title: 'Hiệu Úy thường', faction: 'any', cmd: 60, martial: 50, realm: 'Tam phẩm', trait: 'Tiêu chuẩn',
        skillDesc: 'Không có tuyệt kỹ chủ động.',
        activeSkill: null
      },
      tu_kieu_tre: {
        id: 'tu_kieu_tre', name: 'Từ Kiêu (Nhân Đồ)', title: 'Ly Dương Đại Tướng Quân', faction: 'LD', cmd: 99, martial: 95, realm: 'Xuân Thu Tam Đại Ma Đầu', trait: 'Sát Phạt',
        skillDesc: 'Nội tại: +22% xung kích. Chủ động — Đại Tuyết Long Kỵ Phá Trận (14s): Quét 180 sát thương & -18 sĩ khí địch xung quanh.',
        activeSkill: { name: 'Đại Tuyết Long Kỵ Phá Trận', cooldown: 14, color: '#991b1b', triggerDesc: 'Tự kích hoạt khi giao tranh cận chiến.' }
      },
      diep_bach_quy: {
        id: 'diep_bach_quy', name: 'Diệp Bạch Quỳ', title: 'Tây Sở Binh Giáp', faction: 'TS', cmd: 97, martial: 94, realm: 'Xuân Thu Binh Giáp', trait: 'Binh Tiên',
        skillDesc: 'Nội tại: +18% công Đại Kích Quân. Chủ động — Đại Kích Phá Thiên (14s): +26% công & hồi +18 sĩ khí cho toàn tuyến Sở quân.',
        activeSkill: { name: 'Đại Kích Phá Thiên', cooldown: 14, color: '#7e22ce', triggerDesc: 'Tự kích hoạt khi giao tranh.' }
      },
      co_dai_to: {
        id: 'co_dai_to', name: 'Cố Đại Tổ', title: 'Nam Đường Danh Tướng', faction: 'ND', cmd: 93, martial: 88, realm: 'Đại Tông Sư', trait: 'Kiên Thủ',
        skillDesc: 'Nội tại: +18% thủ quốc môn. Chủ động — Nam Đường Thiết Bích (15s): Tăng +28% giáp & hồi +14 sĩ khí trong 6s.',
        activeSkill: { name: 'Nam Đường Thiết Bích', cooldown: 15, color: '#0369a1', triggerDesc: 'Tự kích hoạt khi thủ tuyến.' }
      },
      tay_thuc_kiem_hoang: {
        id: 'tay_thuc_kiem_hoang', name: 'Tô Mậu (Kiếm Hoàng)', title: 'Tây Thục Hoàng Thúc • Kiếm Hoàng', faction: 'TT', cmd: 90, martial: 97, realm: 'Lục Địa Kiếm Tiên', trait: 'Kiếm Ý',
        skillDesc: 'Nội tại: +16% thủ địa hình. Chủ động — Nhất Kiếm Thủ Quốc Đô (14s): Kiếm khí quét 175 sát thương diện rộng.',
        activeSkill: { name: 'Nhất Kiếm Thủ Quốc Đô', cooldown: 14, color: '#15803d', triggerDesc: 'Tự kích hoạt khi cận chiến.' }
      },
      dong_viet_tuong: {
        id: 'dong_viet_tuong', name: 'Ngô Vĩ', title: 'Đông Việt Kiếm Trì Chủ', faction: 'DV', cmd: 91, martial: 92, realm: 'Đại Tông Sư', trait: 'Kiếm Trì',
        skillDesc: 'Nội tại: +15% tốc & bọc hậu. Chủ động — Kiếm Trì Cuồng Triều (15s): +26% tốc độ & xuyên giáp trong 5s.',
        activeSkill: { name: 'Kiếm Trì Cuồng Triều', cooldown: 15, color: '#0f766e', triggerDesc: 'Tự kích hoạt khi áp sát địch.' }
      },
      bac_han_vuong: {
        id: 'bac_han_vuong', name: 'Lưu Sùng Uy', title: 'Bắc Hán Thiết Kỵ Thống Lĩnh', faction: 'BH', cmd: 89, martial: 86, realm: 'Nhất Phẩm', trait: 'Bền Bỉ',
        skillDesc: 'Nội tại: +15% thủ kỵ binh. Chủ động — Bắc Hán Liên Doanh (16s): Tăng +22% thủ & bền sĩ khí trong 6s.',
        activeSkill: { name: 'Bắc Hán Liên Doanh', cooldown: 16, color: '#b45309', triggerDesc: 'Tự kích hoạt khi phòng thủ.' }
      },
      dai_nguy_tuong: {
        id: 'dai_nguy_tuong', name: 'Hứa Chử Kiên', title: 'Đại Ngụy Trọng Giáp Nguyên Soái', faction: 'DN', cmd: 92, martial: 90, realm: 'Nhất Phẩm', trait: 'Thiết Bích',
        skillDesc: 'Nội tại: +18% giáp Trọng Bộ. Chủ động — Ngụy Vũ Thiết Bích (15s): Hồi +16 sĩ khí & tăng +30% phòng thủ tuyến đầu.',
        activeSkill: { name: 'Ngụy Vũ Thiết Bích', cooldown: 15, color: '#475569', triggerDesc: 'Tự kích hoạt khi giao tranh chính diện.' }
      },
      hau_tong_tuong: {
        id: 'hau_tong_tuong', name: 'Triệu Văn Khanh', title: 'Hậu Tống – Hậu Tùy Khâm Sai', faction: 'HS', cmd: 88, martial: 80, realm: 'Nhị Phẩm', trait: 'Tung Hoành',
        skillDesc: 'Nội tại: +14% tầm bắn Cung Nỏ. Chủ động — Tung Hoành Liên Hoàn (16s): Tăng +24% sát thương cung nỏ & giảm -12 sĩ khí địch.',
        activeSkill: { name: 'Tung Hoành Liên Hoàn', cooldown: 16, color: '#be185d', triggerDesc: 'Tự kích hoạt khi giao chiến.' }
      },
      tran_chi_bao: {
        id: 'tran_chi_bao', name: 'Trần Chi Báo', title: 'Bạch Y Binh Tiên', faction: 'BL', cmd: 98, martial: 94, realm: 'Đại Tông Sư', trait: 'Trầm Ổn',
        skillDesc: 'Nội tại: +15% công. Chủ động — Hàn Thương Phá Trận (14s): Quét 160 sát thương & -14 sĩ khí địch bán kính 105px.',
        activeSkill: { name: 'Hàn Thương Phá Trận', cooldown: 14, color: '#0284c7', triggerDesc: 'Tự kích hoạt khi giao tranh cận chiến.' }
      },
      vien_ta_tong: {
        id: 'vien_ta_tong', name: 'Viên Tả Tông', title: 'Thiết Kỵ Đệ Nhất', faction: 'BL', cmd: 90, martial: 86, realm: 'Chỉ Huyền', trait: 'Hiếu Chiến',
        skillDesc: 'Nội tại: +25% xung kích. Chủ động — Thiết Kỵ Xung Trận (15s): +35% tốc, +30% công & hồi đòn xung kích trong 5s.',
        activeSkill: { name: 'Thiết Kỵ Xung Trận', cooldown: 15, color: '#dc2626', triggerDesc: 'Tự kích hoạt khi áp sát địch (<145px).' }
      },
      tru_loc_son: {
        id: 'tru_loc_son', name: 'Trử Lộc Sơn', title: 'Bắc Lương Hổ Tướng', faction: 'BL', cmd: 86, martial: 76, realm: 'Nhị phẩm', trait: 'Thâm Hiểm',
        skillDesc: 'Nội tại: Bền sĩ khí, +12% bọc hậu. Chủ động — Ám Sát Phá Giáp (16s): Phá -30% giáp địch & -12 sĩ khí trong 6s.',
        activeSkill: { name: 'Ám Sát Phá Giáp', cooldown: 16, color: '#7c3aed', triggerDesc: 'Tự kích hoạt khi giao tranh hoặc bọc hậu.' }
      },
      tu_phuong_nien: {
        id: 'tu_phuong_nien', name: 'Từ Phượng Niên', title: 'Bắc Lương Thế Tử', faction: 'BL', cmd: 84, martial: 96, realm: 'Lục Địa Thần Tiên', trait: 'Biến Hóa',
        skillDesc: 'Nội tại: Hào quang sĩ khí. Chủ động — Đại Tuyết Hiệu Lệnh (16s): Hồi +16 sĩ khí & +20% công đồng minh bán kính 220px.',
        activeSkill: { name: 'Đại Tuyết Hiệu Lệnh', cooldown: 16, color: '#d97706', triggerDesc: 'Tự kích hoạt khi đồng minh giảm sĩ khí hoặc giao tranh.' }
      },
      te_duong_quoc: {
        id: 'te_duong_quoc', name: 'Tề Đương Quốc', title: 'Thiết Bích Tướng Quân', faction: 'BL', cmd: 87, martial: 82, realm: 'Kim Cương', trait: 'Thủ Vững',
        skillDesc: 'Nội tại: +25% giáp. Chủ động — Thiết Bích Bất Động (15s): +50% giáp, miễn sốc sĩ khí 6s & hồi +10 sĩ khí.',
        activeSkill: { name: 'Thiết Bích Bất Động', cooldown: 15, color: '#475569', triggerDesc: 'Tự kích hoạt khi quân số < 88% hoặc bị kỵ lao tới.' }
      },
      thac_bat_bo_tat: {
        id: 'thac_bat_bo_tat', name: 'Thác Bạt Bồ Tát', title: 'Bắc Mãng Quân Thần', faction: 'BM', cmd: 96, martial: 99, realm: 'Lục Địa Thần Tiên', trait: 'Bá Đạo',
        skillDesc: 'Nội tại: Đấu đơn tuyệt đỉnh. Chủ động — Quân Thần Uy Áp (15s): Gây 190 sát thương & -16 sĩ khí quanh 115px (chịu Quân Sát).',
        activeSkill: { name: 'Quân Thần Uy Áp', cooldown: 15, color: '#1d4ed8', triggerDesc: 'Tự kích hoạt khi có địch trong tầm 115px.' }
      },
      dong_trac: {
        id: 'dong_trac', name: 'Đổng Trác', title: 'Bắc Mãng Nguyên Soái', faction: 'BM', cmd: 92, martial: 84, realm: 'Chỉ Huyền', trait: 'Cẩn Trọng',
        skillDesc: 'Nội tại: +15% giáp. Chủ động — Thiết Giáp Liên Doanh (16s): +25% giáp & +10 sĩ khí đồng minh Bắc Mãng quanh 180px.',
        activeSkill: { name: 'Thiết Giáp Liên Doanh', cooldown: 16, color: '#0f766e', triggerDesc: 'Tự kích hoạt khi tuyến đầu giao tranh.' }
      },
      ho_lac_khoi: {
        id: 'ho_lac_khoi', name: 'Hồ Lạc Khôi', title: 'Kỵ Tướng Thảo Nguyên', faction: 'BM', cmd: 85, martial: 87, realm: 'Chỉ Huyền', trait: 'Hiếu Chiến',
        skillDesc: 'Nội tại: +15% tốc. Chủ động — Lang Kỵ Đột Tập (14s): +40% tốc độ & +25% sát thương bọc hậu trong 5s.',
        activeSkill: { name: 'Lang Kỵ Đột Tập', cooldown: 14, color: '#2563eb', triggerDesc: 'Tự kích hoạt khi vòng bọc hậu hoặc đuổi địch.' }
      },
      // Khách Khanh Giang Hồ (Giai đoạn 4)
      ly_thuan_cuong: {
        id: 'ly_thuan_cuong', name: 'Lý Thuần Cương', title: 'Thanh Sam Kiếm Thần', faction: 'BL', guest: true, cost: 360, cmd: 78, martial: 99, realm: 'Lục Địa Kiếm Tiên', trait: 'Ngạo Thế',
        skillDesc: 'Khách khanh Giang Hồ. Chủ động — Nhất Kiếm Khai Thiên Môn (16s): Chém 220 sát thương & -20 sĩ khí địch bán kính 130px.',
        activeSkill: { name: 'Nhất Kiếm Khai Thiên Môn', cooldown: 16, color: '#0ea5e9', triggerDesc: 'Tự kích hoạt khi có địch trong tầm 125px.' }
      },
      dang_thai_a: {
        id: 'dang_thai_a', name: 'Đặng Thái A', title: 'Đào Hoa Kiếm Thần', faction: 'BL', guest: true, cost: 340, cmd: 80, martial: 98, realm: 'Lục Địa Kiếm Tiên', trait: 'Tiêu Dao',
        skillDesc: 'Khách khanh Giang Hồ. Chủ động — Thập Nhị Phi Kiếm (15s): Phóng phi kiếm gây 195 sát thương & phá -30% giáp mục tiêu.',
        activeSkill: { name: 'Thập Nhị Phi Kiếm', cooldown: 15, color: '#ec4899', triggerDesc: 'Tự kích hoạt khi có địch trong tầm 160px.' }
      },
      tu_yen_binh: {
        id: 'tu_yen_binh', name: 'Từ Yển Binh', title: 'Bắc Lương Thương Tiên', faction: 'BL', guest: true, cost: 300, cmd: 82, martial: 96, realm: 'Đại Tông Sư', trait: 'Trung Nghĩa',
        skillDesc: 'Khách khanh Giang Hồ. Chủ động — Nhất Thương Phá Giáp (14s): +45% giáp, +25% công & đẩy lùi kỵ binh trong 6s.',
        activeSkill: { name: 'Nhất Thương Phá Giáp', cooldown: 14, color: '#b45309', triggerDesc: 'Tự kích hoạt khi giao tranh cận chiến.' }
      },
      // Ly Dương Vương Triều (DLC)
      co_kiem_duong: {
        id: 'co_kiem_duong', name: 'Cố Kiếm Đường', title: 'Ly Dương Binh Thánh', faction: 'LD', cmd: 97, martial: 92, realm: 'Đại Tông Sư', trait: 'Trầm Ổn',
        skillDesc: 'Ly Dương Binh Thánh. Chủ động — Binh Thánh Điều Độ (15s): +25% công & +25% giáp cho đồng minh bán kính 200px trong 6s.',
        activeSkill: { name: 'Binh Thánh Điều Độ', cooldown: 15, color: '#b45309', triggerDesc: 'Tự kích hoạt khi giao tranh.' }
      },
      han_dieu_tu: {
        id: 'han_dieu_tu', name: 'Hàn Điêu Tự', title: 'Nhân Miêu Đại Thái Giám', faction: 'LD', cmd: 84, martial: 97, realm: 'Lục Địa Thần Tiên', trait: 'Thâm Hiểm',
        skillDesc: 'Nhân Miêu. Chủ động — Nhân Miêu Chỉ Huyền Sát (14s): Gây 210 sát thương, phá -35% giáp & -18 sĩ khí mục tiêu.',
        activeSkill: { name: 'Nhân Miêu Chỉ Huyền Sát', cooldown: 14, color: '#a16207', triggerDesc: 'Tự kích hoạt khi có địch trong tầm 95px.' }
      },
      // Tây Sở Phục Quốc (DLC)
      tao_truong_khanh: {
        id: 'tao_truong_khanh', name: 'Tào Trường Khanh', title: 'Thanh Y Nho Thánh', faction: 'TS', cmd: 95, martial: 99, realm: 'Nho Đạo Thánh Nhân', trait: 'Ngạo Thế',
        skillDesc: 'Tây Sở Nho Thánh. Chủ động — Nhất Khí Phá Cửu Châu (15s): Gây 215 sát thương diện rộng 120px & hồi +15 sĩ khí đồng minh.',
        activeSkill: { name: 'Nhất Khí Phá Cửu Châu', cooldown: 15, color: '#7e22ce', triggerDesc: 'Tự kích hoạt khi có địch trong tầm 120px.' }
      },
      khuong_ne: {
        id: 'khuong_ne', name: 'Khương Nê', title: 'Tây Sở Công Chúa', faction: 'TS', cmd: 83, martial: 93, realm: 'Lục Địa Kiếm Tiên', trait: 'Kiên Định',
        skillDesc: 'Đại Lương Long Tước. Chủ động — Thần Phù Kiếm Ý (15s): Hồi +18 sĩ khí & +22% công cho đồng minh bán kính 210px.',
        activeSkill: { name: 'Thần Phù Kiếm Ý', cooldown: 15, color: '#9333ea', triggerDesc: 'Tự kích hoạt khi giao tranh.' }
      }
    };

    const GUANXI_BONDS = [
      { id: 'luc_nghia_tu', name: 'Lục Nghĩa Tử Đồng Tâm', pair: ['tran_chi_bao', 'tru_loc_son', 'vien_ta_tong', 'te_duong_quoc'], type: 'ally', desc: 'Khi 2 Nghĩa Tử Bắc Lương đứng trong 190px trên Sa Bàn: +12% Công & +10% Giáp.' },
      { id: 'su_do_kiem', name: 'Nhất Kiếm Tiên Nhân Quỳ (Sư Đồ)', pair: ['tu_phuong_nien', 'ly_thuan_cuong'], type: 'ally', desc: 'Từ Phượng Niên & Lý Thuần Cương cùng chiến tuyến (220px): +20% Công & +12 sĩ khí.' },
      { id: 'huyet_thu', name: 'Huyết Hải Thâm Thù', pair: ['tu_phuong_nien', 'thac_bat_bo_tat'], type: 'rival', desc: 'Chạm trán Thác Bạt Bồ Tát: +25% sát thương Cuồng Nộ Huyết Chiến.' },
      { id: 'bach_y_nghi_ky', name: 'Nghi Kỵ Bạch Y', pair: ['tran_chi_bao', 'tu_phuong_nien'], type: 'tension', desc: 'Hồi chiêu chậm 20% nếu đứng gần nhau — có thể hóa giải qua Sự Kiện Cốt Truyện Lượt 6.' }
    ];

    const STORY_EVENTS = [
      // === BẮC LƯƠNG VƯƠNG PHỦ (BL) ===
      {
        faction: 'BL', turn: 2,
        title: 'Sứ Giả Thái An Thành Đòi Cắt Giảm Quân Phí',
        desc: 'Triều đình Ly Dương e ngại 30 vạn thiết kỵ Bắc Lương, sai sứ giả mang thánh chỉ yêu cầu nộp thuế chiến tranh ngay giữa lúc Bắc Mãng áp sát biên ải.',
        choices: [
          { label: 'Nhượng bộ cống nạp (-200 Bạc, +15 Triều Đình)', effect: (c) => { c.gold = Math.max(0, c.gold - 200); c.courtTrust = Math.min(100, c.courtTrust + 15); c.log('Bắc Lương nhượng bộ cống nạp, triều đình Ly Dương tạm yên lòng (+15 Triều Đình).', 'info'); } },
          { label: 'Kháng chỉ giữ quân lương (-15 Triều Đình, +260 Lương)', effect: (c) => { c.courtTrust = Math.max(0, c.courtTrust - 15); c.food += 260; c.log('Từ Kiêu kháng chỉ giữ lương cho biên ải (+260 Lương, -15 Triều Đình).', 'bl'); } }
        ]
      },
      {
        faction: 'BL', turn: 4,
        title: 'Thanh Sam Kiếm Thần Lý Thuần Cương Ghé Lăng Châu',
        desc: 'Lão kiếm thần một tay mặc áo cừu rách bước qua cổng thành Lăng Châu, vừa uống rượu vừa nhìn về hướng bắc. Nếu trọng lễ mời xuất sơn, Bắc Lương sẽ có thêm một vị Lục Địa Kiếm Tiên.',
        choices: [
          { label: 'Trọng lễ mời xuất sơn (-180 Bạc, chiêu mộ ngay Lý Thuần Cương!)', effect: (c) => { c.gold = Math.max(0, c.gold - 180); if (!c.recruitedGuests.includes('ly_thuan_cuong')) c.recruitedGuests.push('ly_thuan_cuong'); c.log('Kiếm Thần Lý Thuần Cương nhận lời trợ trận Bắc Lương! Hãy gán ông vào quân đoàn!', 'bl'); } },
          { label: 'Tặng rượu ngon tiễn khách (+160 Bạc, +10 Triều Đình)', effect: (c) => { c.gold += 160; c.courtTrust = Math.min(100, c.courtTrust + 10); c.log('Tặng rượu tiễn Lý Thuần Cương đi tiếp giang hồ (+160 Bạc).', 'info'); } }
        ]
      },
      {
        faction: 'BL', turn: 6,
        title: 'Nghi Kỵ Giữa Bạch Y Binh Tiên Và Thế Tử',
        desc: 'Trong doanh trại rộ tin đồn Trần Chi Báo có dã tâm riêng. Quyết định của bạn sẽ định đoạt mối quan hệ giữa Bạch Y Binh Tiên và Từ Phượng Niên trên chiến trường.',
        choices: [
          { label: 'Giao binh phù tin tưởng tuyệt đối (Hóa giải Nghi Kỵ Bạch Y, +15% Hiệp Đồng)', effect: (c) => { c.resolvedBachY = true; c.log('Trần Chi Báo và Từ Phượng Niên hóa giải hiềm khích! Hiệu ứng Nghi Kỵ Bạch Y biến mất.', 'bl'); } },
          { label: 'Cài mật thám giám sát (+12 Triều Đình, +140 Bạc)', effect: (c) => { c.courtTrust = Math.min(100, c.courtTrust + 12); c.gold += 140; c.log('Triều đình hài lòng khi Bắc Lương tự kiềm chế Trần Chi Báo (+12 Triều Đình).', 'info'); } }
        ]
      },
      {
        faction: 'BL', turn: 8,
        title: 'Đại Hàn Tuyết Phủ — Bách Tính Biên Ải Cầu Cứu',
        desc: 'Trận bão tuyết lớn nhất thập kỷ tràn qua U Châu và Cự Lộc, dân biên ải thiếu lương nghiêm trọng. Mở kho cứu tế sẽ làm hao quân lương nhưng thu phục lòng dân.',
        choices: [
          { label: 'Mở kho phát lương (-240 Lương, +15 Triều Đình, hồi đầy toàn quân)', effect: (c) => { c.food = Math.max(0, c.food - 240); c.courtTrust = Math.min(100, c.courtTrust + 15); c.armies.filter(a => a.faction === c.playerFaction).forEach(a => a.squads.forEach(sq => sq.currentHp = Math.round(UNIT_TYPES[sq.type].maxHp * (sq.countScale || 1)))); c.log('Bách tính cảm kích, nghĩa dũng đầu quân giúp toàn bộ quân đoàn Bắc Lương đầy đủ quân số!', 'bl'); } },
          { label: 'Giữ chặt kho lương cho chiến trận (+140 Lương, -10 Triều Đình)', effect: (c) => { c.food += 140; c.courtTrust = Math.max(0, c.courtTrust - 10); c.log('Ưu tiên quân lương cho thiết kỵ tiền tuyến (+140 Lương).', 'info'); } }
        ]
      },

      // === BẮC MÃNG VƯƠNG ĐÌNH (BM) ===
      {
        faction: 'BM', turn: 2,
        title: 'Đổng Trác Tranh Công Với Hồ Lạc Khôi',
        desc: 'Hai đại tướng Bắc Mãng bất hòa ngay trước cửa Hồ Lô Khẩu: Đổng Trác muốn đánh vỗ mặt bằng trọng bộ, còn Hồ Lạc Khôi đòi dẫn Lang Kỵ vòng hậu cướp lương Bắc Lương.',
        choices: [
          { label: 'Giao tiên phong cho Lang Kỵ Hồ Lạc Khôi (+240 Lương, kích hoạt Tình Báo trận tới)', effect: (c) => { c.food += 240; c.spyActiveForNextBattle = true; c.log('Hồ Lạc Khôi dẫn Lang Kỵ tập kích kho lương tiền tiêu (+240 Lương, địch -12 sĩ khí trận tới)!', 'bl'); } },
          { label: 'Dùng uy nghiêm Quân Thần chấn chỉnh quân kỷ (+15 Uy Tín, +200 Bạc)', effect: (c) => { c.courtTrust = Math.min(100, c.courtTrust + 15); c.gold += 200; c.log('Thác Bạt Bồ Tát chấn chỉnh kỷ luật ba quân, các bộ lạc quy phục (+15 Uy Tín, +200 Bạc).', 'info'); } }
        ]
      },
      {
        faction: 'BM', turn: 4,
        title: 'Mộ Dung Nữ Đế Triệu Hội Vương Đình',
        desc: 'Nữ Đế Bắc Mãng hạ chiếu thúc giục Nam hạ trước mùa đông, hứa ban thưởng trọng hậu nếu Thác Bạt Bồ Tát lập quân lệnh trạng thề đánh hạ Lăng Châu.',
        choices: [
          { label: 'Lập quân lệnh trạng nam tiến (+320 Bạc, +150 Lương, -10 Uy Tín)', effect: (c) => { c.gold += 320; c.food += 150; c.courtTrust = Math.max(0, c.courtTrust - 10); c.log('Vương Đình cấp gấp quân phí nam tiến (+320 Bạc, +150 Lương).', 'bl'); } },
          { label: 'Tâu xin hoãn binh dưỡng mã (+15 Uy Tín, hồi đầy toàn bộ quân đoàn Bắc Mãng)', effect: (c) => { c.courtTrust = Math.min(100, c.courtTrust + 15); c.armies.filter(a => a.faction === 'BM').forEach(a => a.squads.forEach(sq => sq.currentHp = Math.round(UNIT_TYPES[sq.type].maxHp * (sq.countScale || 1)))); c.log('Chiến mã thảo nguyên được nghỉ dưỡng sung mãn, toàn quân Bắc Mãng hồi đầy quân số!', 'bl'); } }
        ]
      },
      {
        faction: 'BM', turn: 6,
        title: 'Đào Hoa Kiếm Thần Ngang Qua Đại Mạc',
        desc: 'Đặng Thái A cưỡi lừa mang cành đào ngang qua biên ải Bắc Mãng, trong khi các bộ lạc thảo nguyên cũng dâng hàng ngàn chiến mã thiện chiến lên Vương Đình.',
        choices: [
          { label: 'Trọng kim mời Đặng Thái A thử kiếm (-200 Bạc, chiêu mộ ngay Đặng Thái A!)', effect: (c) => { c.gold = Math.max(0, c.gold - 200); if (!c.recruitedGuests.includes('dang_thai_a')) c.recruitedGuests.push('dang_thai_a'); c.log('Đào Hoa Kiếm Thần Đặng Thái A đồng ý góp mặt trên sa bàn Bắc Mãng! Hãy gán vào quân đoàn!', 'bl'); } },
          { label: 'Thu nạp chiến mã các bộ lạc Đại Mạc (+280 Lương, +180 Bạc)', effect: (c) => { c.food += 280; c.gold += 180; c.log('Các bộ lạc thảo nguyên cống nạp lương thảo và chiến mã (+280 Lương, +180 Bạc).', 'info'); } }
        ]
      },
      {
        faction: 'BM', turn: 8,
        title: 'Bão Tuyết Đại Mạc — Sói Hoang Vây Thành',
        desc: 'Đại Hàn tràn qua Thảo Nguyên khiến nguồn cỏ khô khan hiếm, nhưng tuyết dày lại là lợi thế sở trường của Thiết Kỵ Bắc Mãng khi đột kích biên ải.',
        choices: [
          { label: 'Phát lương cứu tế bộ lạc (-220 Lương, +15 Uy Tín, hồi đầy toàn quân)', effect: (c) => { c.food = Math.max(0, c.food - 220); c.courtTrust = Math.min(100, c.courtTrust + 15); c.armies.filter(a => a.faction === 'BM').forEach(a => a.squads.forEach(sq => sq.currentHp = Math.round(UNIT_TYPES[sq.type].maxHp * (sq.countScale || 1)))); c.log('Các bộ lạc cảm kích ân đức Vương Đình, tráng đinh đầu quân hồi đầy toàn bộ binh lực!', 'bl'); } },
          { label: 'Thừa tuyết ép quân nam tiến cướp lương (+240 Lương, +120 Bạc, -10 Uy Tín)', effect: (c) => { c.food += 240; c.gold += 120; c.courtTrust = Math.max(0, c.courtTrust - 10); c.log('Kỵ binh Bắc Mãng cướp phá biên thùy trong bão tuyết (+240 Lương, +120 Bạc).', 'info'); } }
        ]
      },

      // === LY DƯƠNG VƯƠNG TRIỀU (LD) ===
      {
        faction: 'LD', turn: 2,
        title: 'Hàn Điêu Tự Xin Tước Phiên Bắc Lương',
        desc: 'Nhân Miêu Hàn Điêu Tự dâng mật tấu lên Thái An Thành, đề nghị cắt hẳn quân phí Bắc Lương để ép Từ Kiêu khuất phục, trong khi Binh Thánh Cố Kiếm Đường cảnh báo Bắc Mãng đang rình rập.',
        choices: [
          { label: 'Nghe Hàn Điêu Tự siết chặt quốc khố (+300 Bạc, +15 Uy Tín Triều Đình)', effect: (c) => { c.gold += 300; c.courtTrust = Math.min(100, c.courtTrust + 15); c.log('Thái An Thành thu hồi thuế phiên trấn, quốc khố sung túc (+300 Bạc, +15 Uy Tín).', 'bl'); } },
          { label: 'Nghe Cố Kiếm Đường tích lương & phái mật thám (+260 Lương, Tình Báo trận tới)', effect: (c) => { c.food += 260; c.spyActiveForNextBattle = true; c.log('Cố Kiếm Đường chuẩn bị lương thảo và mạng lưới tình báo (+260 Lương, địch -12 sĩ khí trận tới).', 'bl'); } }
        ]
      },
      {
        faction: 'LD', turn: 4,
        title: 'Tranh Chấp Văn Võ Tại Thái An Thành',
        desc: 'Phái văn quan Trương Cự Lộc muốn dồn ngân sách mở rộng nông điền Đông Việt, còn võ tướng đòi chiêu nạp cao thủ giang hồ trợ chiến cho Cấm Vệ Quân.',
        choices: [
          { label: 'Phái mật sứ mời Từ Yển Binh xuất sơn (-180 Bạc, chiêu mộ ngay Từ Yển Binh!)', effect: (c) => { c.gold = Math.max(0, c.gold - 180); if (!c.recruitedGuests.includes('tu_yen_binh')) c.recruitedGuests.push('tu_yen_binh'); c.log('Thương Tiên Từ Yển Binh nhận lời hộ giá Ly Dương! Hãy gán ông vào quân đoàn!', 'bl'); } },
          { label: 'Cấp ngân lượng mở rộng nông điền (+240 Lương, +180 Bạc, +10 Uy Tín)', effect: (c) => { c.food += 240; c.gold += 180; c.courtTrust = Math.min(100, c.courtTrust + 10); c.log('Nông điền Đông Việt được mùa lớn (+240 Lương, +180 Bạc, +10 Uy Tín).', 'info'); } }
        ]
      },
      {
        faction: 'LD', turn: 6,
        title: 'Tây Sở Cố Nhân Khởi Nghĩa Phía Tây Nam',
        desc: 'Tàn dư Tây Sở rục rịch quanh Tây Thục Ải. Binh Thánh Cố Kiếm Đường đề nghị cân nhắc giữa việc trấn áp thẳng tay hay tạm thời chiêu an để tránh lưỡng đầu thọ địch.',
        choices: [
          { label: 'Điều Cấm Vệ trấn áp thẳng tay (+220 Bạc, hồi đầy quân Ly Dương, khai chiến Tây Sở)', effect: (c) => { c.gold += 220; c.diplo.TS = 'war'; c.armies.filter(a => a.faction === 'LD').forEach(a => a.squads.forEach(sq => sq.currentHp = Math.round(UNIT_TYPES[sq.type].maxHp * (sq.countScale || 1)))); c.log('Cấm Vệ Ly Dương chấn chỉnh hàng ngũ sẵn sàng thảo phạt Tây Sở (+220 Bạc, hồi đầy quân)!', 'bl'); } },
          { label: 'Sai sứ giả tạm thời chiêu an (+15 Uy Tín, +200 Lương)', effect: (c) => { c.courtTrust = Math.min(100, c.courtTrust + 15); c.food += 200; c.log('Sứ giả Thái An tạm ổn định mặt trận Tây Nam (+15 Uy Tín, +200 Lương).', 'info'); } }
        ]
      },
      {
        faction: 'LD', turn: 8,
        title: 'Thiên Tử Ngự Giá Thân Chinh',
        desc: 'Tin chiến sự từ tiền tuyến dồn về Thái An Thành. Triều đình đứng trước lựa chọn mở quốc khố khao quân đại cử Bắc phạt hay thu thuế chiến thời củng cố thành lũy.',
        choices: [
          { label: 'Mở quốc khố đại khao ba quân (-240 Bạc, +15 Uy Tín, hồi đầy quân & Tình Báo)', effect: (c) => { c.gold = Math.max(0, c.gold - 240); c.courtTrust = Math.min(100, c.courtTrust + 15); c.spyActiveForNextBattle = true; c.armies.filter(a => a.faction === 'LD').forEach(a => a.squads.forEach(sq => sq.currentHp = Math.round(UNIT_TYPES[sq.type].maxHp * (sq.countScale || 1)))); c.log('Sĩ khí Cấm Vệ Ly Dương lên tới đỉnh điểm! Toàn quân hồi đầy & nắm rõ bố phòng địch!', 'bl'); } },
          { label: 'Thu thuế chiến thời củng cố thành lũy (+280 Bạc, +180 Lương, -10 Uy Tín)', effect: (c) => { c.gold += 280; c.food += 180; c.courtTrust = Math.max(0, c.courtTrust - 10); c.log('Quốc khố và kho lương Thái An đầy ắp cho cuộc chiến trường kỳ (+280 Bạc, +180 Lương).', 'info'); } }
        ]
      },

      // === TÂY SỞ PHỤC QUỐC (TS) ===
      {
        faction: 'TS', turn: 2,
        title: 'Tào Trường Khanh Thuyết Phục Cựu Thần Tây Sở',
        desc: 'Thanh Y Nho Thánh một mình đi khắp Tây Thục kêu gọi cựu thần phục quốc. Nhiều gia tộc giàu có vẫn do dự trước uy thế của Thái An Thành.',
        choices: [
          { label: 'Lấy đại nghĩa Tây Sở cảm hóa hào phú (+280 Bạc, +15 Uy Tín)', effect: (c) => { c.gold += 280; c.courtTrust = Math.min(100, c.courtTrust + 15); c.log('Cựu thần Tây Sở cảm động trước khí tiết Tào Trường Khanh, quyên góp quân phí (+280 Bạc, +15 Uy Tín).', 'bl'); } },
          { label: 'Mở kho chiêu mộ nghĩa binh Tây Thục (+260 Lương, hồi đầy quân Tây Sở)', effect: (c) => { c.food += 260; c.armies.filter(a => a.faction === 'TS').forEach(a => a.squads.forEach(sq => sq.currentHp = Math.round(UNIT_TYPES[sq.type].maxHp * (sq.countScale || 1)))); c.log('Nghĩa binh Tây Thục kéo về Tây Sở Cố Đô nườm nượp (+260 Lương, hồi đầy quân)!', 'bl'); } }
        ]
      },
      {
        faction: 'TS', turn: 4,
        title: 'Công Chúa Khương Nê Đăng Đàn Tế Cờ',
        desc: 'Khương Nê cầm kiếm Đại Lương Long Tước đứng trên tường thành Tây Sở Cố Đô tế cờ phục quốc. Tin tức lan khắp giang hồ khiến cao thủ khắp nơi tìm tới.',
        choices: [
          { label: 'Trọng lễ mời Đặng Thái A trợ trận (-180 Bạc, chiêu mộ ngay Đặng Thái A!)', effect: (c) => { c.gold = Math.max(0, c.gold - 180); if (!c.recruitedGuests.includes('dang_thai_a')) c.recruitedGuests.push('dang_thai_a'); c.log('Đào Hoa Kiếm Thần Đặng Thái A nhận lời bảo hộ Công chúa Khương Nê! Hãy gán vào quân đoàn!', 'bl'); } },
          { label: 'Gửi mật thư kết hiếu Bắc Lương (+220 Lương, +12 Uy Tín)', effect: (c) => { c.food += 220; c.courtTrust = Math.min(100, c.courtTrust + 12); c.log('Bắc Lương ngầm chi viện lương thảo cho Tây Sở (+220 Lương, +12 Uy Tín).', 'info'); } }
        ]
      },
      {
        faction: 'TS', turn: 6,
        title: 'Nhất Khí Bát Đẩu — Chuyển Nho Nhập Bá',
        desc: 'Trước vòng vây của Ly Dương, Tào Trường Khanh đứng trước ngã rẽ: giữ phong cốt Nho đạo thu phục lòng người hay chuyển sang Bá đạo đánh thẳng Thái An Thành.',
        choices: [
          { label: 'Chuyển Nho Nhập Bá — toàn lực Bắc phạt (+260 Bạc, Tình Báo & hồi đầy quân)', effect: (c) => { c.gold += 260; c.spyActiveForNextBattle = true; c.armies.filter(a => a.faction === 'TS').forEach(a => a.squads.forEach(sq => sq.currentHp = Math.round(UNIT_TYPES[sq.type].maxHp * (sq.countScale || 1)))); c.log('Tào Trường Khanh chuyển Nho nhập Bá! Thanh Y Nho Quân sĩ khí ngút trời (+260 Bạc, Tình Báo)!', 'bl'); } },
          { label: 'Giữ vững Nho đạo, tích lương trường kỳ (+300 Lương, +15 Uy Tín)', effect: (c) => { c.food += 300; c.courtTrust = Math.min(100, c.courtTrust + 15); c.log('Tây Sở được lòng bách tính, lương thảo dồi dào (+300 Lương, +15 Uy Tín).', 'info'); } }
        ]
      },
      {
        faction: 'TS', turn: 8,
        title: 'Chiến Thư Gửi Thái An Thành',
        desc: 'Cờ Tây Sở đã tung bay khắp Tây Nam. Cựu bộ Tây Sở đồng loạt xin xuất kích quyết chiến một trận với Cấm Vệ Ly Dương để phục hưng cố quốc.',
        choices: [
          { label: 'Tổng động viên nghĩa quân (-200 Bạc, +220 Lương, hồi đầy toàn quân Tây Sở)', effect: (c) => { c.gold = Math.max(0, c.gold - 200); c.food += 220; c.armies.filter(a => a.faction === 'TS').forEach(a => a.squads.forEach(sq => sq.currentHp = Math.round(UNIT_TYPES[sq.type].maxHp * (sq.countScale || 1)))); c.log('Nghĩa quân Tây Sở đồng lòng xuất kích, binh lực sung mãn (+220 Lương, hồi đầy quân)!', 'bl'); } },
          { label: 'Phái mật thám ly gián Thái An Thành (+180 Bạc, +15 Uy Tín, Tình Báo trận tới)', effect: (c) => { c.gold += 180; c.courtTrust = Math.min(100, c.courtTrust + 15); c.spyActiveForNextBattle = true; c.log('Mật thám Tây Sở gây nhiễu loạn phòng tuyến Ly Dương (+180 Bạc, địch -12 sĩ khí trận tới)!', 'bl'); } }
        ]
      }
    ];

    const SCENARIOS = {
      congthanh: {
        name: 'Công Phá Thủ Đô (Tường Thành & Cửa Ải)',
        enemyFactionName: 'THỦ ĐÔ CẤM VỆ',
        terrains: [
          { type: 'wall', name: 'Tường Thành Bắc', x: 565, y: 118, w: 46, h: 205 },
          { type: 'gate', name: 'Cửa Ải Chính', x: 565, y: 300, w: 72, h: 136 },
          { type: 'wall', name: 'Tường Thành Nam', x: 565, y: 482, w: 46, h: 205 },
          { type: 'hill', name: 'Đồi Công Thành', x: 190, y: 300, rx: 78, ry: 72 },
          { type: 'hill', name: 'Vọng Lâu Nội Thành', x: 760, y: 300, rx: 74, ry: 68 }
        ],
        blSquads: [
          { id: 'bl1', name: 'Xung Phong Trọng Bộ', type: 'infantry', general: 'te_duong_quoc', gambit: 'charge', rx: 0.28, ry: 0.44, countScale: 1.05 },
          { id: 'bl2', name: 'Bạch Y Trường Thương', type: 'spear', general: 'tran_chi_bao', gambit: 'charge', rx: 0.28, ry: 0.58, countScale: 1.05 },
          { id: 'bl3', name: 'Đại Tuyết Long Kỵ', type: 'heavy_cav', general: 'vien_ta_tong', gambit: 'charge', rx: 0.19, ry: 0.30, countScale: 1.0 },
          { id: 'bl4', name: 'Thế Tử Thân Vệ', type: 'heavy_cav', general: 'tu_phuong_nien', gambit: 'duel_seek', rx: 0.19, ry: 0.70, countScale: 1.0 },
          { id: 'bl5', name: 'U Yên Nỏ Thủ', type: 'archer', general: 'none', gambit: 'hold', rx: 0.16, ry: 0.50, countScale: 1.05 },
          { id: 'bl6', name: 'Thần Cơ Xe Bắn Đá', type: 'siege', general: 'none', gambit: 'hold', rx: 0.10, ry: 0.36, countScale: 1.0 }
        ],
        bmSquads: [
          { id: 'bm1', name: 'Cấm Vệ Thủ Cửa Ải', type: 'infantry', general: 'co_kiem_duong', gambit: 'hold', rx: 0.62, ry: 0.46, countScale: 1.1 },
          { id: 'bm2', name: 'Trường Thương Cửa Ải', type: 'spear', general: 'none', gambit: 'hold', rx: 0.62, ry: 0.56, countScale: 1.1 },
          { id: 'bm3', name: 'Nhân Miêu Kỵ Binh', type: 'heavy_cav', general: 'han_dieu_tu', gambit: 'duel_seek', rx: 0.74, ry: 0.32, countScale: 1.05 },
          { id: 'bm4', name: 'Nỏ Thủ Mặt Thành Bắc', type: 'archer', general: 'none', gambit: 'hold', rx: 0.60, ry: 0.22, countScale: 1.05 },
          { id: 'bm5', name: 'Nỏ Thủ Vọng Lâu', type: 'archer', general: 'none', gambit: 'hold', rx: 0.80, ry: 0.50, countScale: 1.05 }
        ]
      },
      culocdo: {
        name: 'Cự Lộc Độ',
        terrains: [
          { type: 'hill', name: 'Đồi Tuyết Tây', x: 195, y: 318, rx: 86, ry: 74 },
          { type: 'forest', name: 'Mật Lâm Bắc', x: 285, y: 135, rx: 94, ry: 64 },
          { type: 'hill', name: 'Cao Điểm Đông', x: 695, y: 295, rx: 84, ry: 70 },
          { type: 'forest', name: 'Rừng Thông Nam', x: 540, y: 485, rx: 92, ry: 62 }
        ],
        blSquads: [
          { id: 'bl1', name: 'Đại Tuyết Long Kỵ (Tả)', type: 'heavy_cav', general: 'vien_ta_tong', gambit: 'flank', rx: 0.16, ry: 0.22, countScale: 1.0 },
          { id: 'bl2', name: 'Bắc Lương Trọng Bộ', type: 'infantry', general: 'te_duong_quoc', gambit: 'hold', rx: 0.26, ry: 0.44, countScale: 1.0 },
          { id: 'bl3', name: 'Bắc Lương Trường Thương', type: 'spear', general: 'tran_chi_bao', gambit: 'hold', rx: 0.26, ry: 0.62, countScale: 1.0 },
          { id: 'bl4', name: 'U Yên Nỏ Thủ', type: 'archer', general: 'none', gambit: 'hold', rx: 0.13, ry: 0.53, countScale: 1.0 },
          { id: 'bl5', name: 'Thiết Kỵ Cánh Hữu', type: 'heavy_cav', general: 'tru_loc_son', gambit: 'hunt_ranged', rx: 0.16, ry: 0.80, countScale: 1.0 }
        ],
        bmSquads: [
          { id: 'bm1', name: 'Bắc Mãng Thiết Kỵ (Tả)', type: 'heavy_cav', general: 'ho_lac_khoi', gambit: 'flank', rx: 0.82, ry: 0.22, countScale: 1.05 },
          { id: 'bm2', name: 'Bắc Mãng Đao Thủ', type: 'infantry', general: 'dong_trac', gambit: 'charge', rx: 0.74, ry: 0.45, countScale: 1.05 },
          { id: 'bm3', name: 'Bắc Mãng Trường Mâu', type: 'spear', general: 'none', gambit: 'charge', rx: 0.74, ry: 0.63, countScale: 1.05 },
          { id: 'bm4', name: 'Kỵ Cung Thảo Nguyên', type: 'archer', general: 'none', gambit: 'hold', rx: 0.86, ry: 0.54, countScale: 1.0 },
          { id: 'bm5', name: 'Hồng Đề Khinh Kỵ', type: 'heavy_cav', general: 'none', gambit: 'flank', rx: 0.82, ry: 0.80, countScale: 1.0 }
        ]
      },
      tuyetnguyen: {
        name: 'Tuyết Nguyên Phục Kích',
        terrains: [
          { type: 'hill', name: 'Gò Cao Bắc Lương', x: 180, y: 310, rx: 82, ry: 72 },
          { type: 'forest', name: 'Rừng Phục Kích Bắc', x: 285, y: 130, rx: 102, ry: 68 },
          { type: 'forest', name: 'Rừng Phục Kích Nam', x: 285, y: 470, rx: 102, ry: 68 },
          { type: 'forest', name: 'Lâm Trận Giữa', x: 550, y: 300, rx: 78, ry: 66 }
        ],
        blSquads: [
          { id: 'bl1', name: 'Đại Tuyết Long Kỵ', type: 'heavy_cav', general: 'tran_chi_bao', gambit: 'ambush', rx: 0.28, ry: 0.22, countScale: 1.0 },
          { id: 'bl2', name: 'Thiết Bích Trọng Bộ', type: 'infantry', general: 'te_duong_quoc', gambit: 'hold', rx: 0.27, ry: 0.50, countScale: 1.0 },
          { id: 'bl3', name: 'Trường Thương Cự Mã', type: 'spear', general: 'tru_loc_son', gambit: 'hold', rx: 0.25, ry: 0.70, countScale: 1.0 },
          { id: 'bl4', name: 'Thần Tý Cung Thủ', type: 'archer', general: 'none', gambit: 'hold', rx: 0.13, ry: 0.52, countScale: 1.0 }
        ],
        bmSquads: [
          { id: 'bm1', name: 'Lang Kỵ Tiên Phong', type: 'heavy_cav', general: 'ho_lac_khoi', gambit: 'charge', rx: 0.78, ry: 0.20, countScale: 1.15 },
          { id: 'bm2', name: 'Lang Kỵ Cánh Hữu', type: 'heavy_cav', general: 'none', gambit: 'flank', rx: 0.80, ry: 0.80, countScale: 1.15 },
          { id: 'bm3', name: 'Bộ Binh Thiết Giáp', type: 'infantry', general: 'dong_trac', gambit: 'charge', rx: 0.73, ry: 0.42, countScale: 1.2 },
          { id: 'bm4', name: 'Mâu Binh Bắc Mãng', type: 'spear', general: 'none', gambit: 'charge', rx: 0.73, ry: 0.62, countScale: 1.2 },
          { id: 'bm5', name: 'Cung Thủ Tuyết Nguyên', type: 'archer', general: 'none', gambit: 'hold', rx: 0.87, ry: 0.52, countScale: 1.1 }
        ]
      },
      longtuong: {
        name: 'Đối Đầu Thác Bạt Bồ Tát',
        terrains: [
          { type: 'hill', name: 'Đỉnh Tuyết Tây', x: 175, y: 312, rx: 86, ry: 78 },
          { type: 'forest', name: 'Rừng Tùng Nam', x: 295, y: 465, rx: 96, ry: 66 },
          { type: 'forest', name: 'Rừng Hoang Bắc', x: 645, y: 145, rx: 92, ry: 64 },
          { type: 'hill', name: 'Gò Quân Thần', x: 755, y: 300, rx: 82, ry: 68 }
        ],
        blSquads: [
          { id: 'bl1', name: 'Đại Tuyết Long Kỵ (Thế Tử)', type: 'heavy_cav', general: 'tu_phuong_nien', gambit: 'duel_seek', rx: 0.19, ry: 0.34, countScale: 1.1 },
          { id: 'bl2', name: 'Bạch Y Thân Vệ', type: 'spear', general: 'tran_chi_bao', gambit: 'hold', rx: 0.27, ry: 0.52, countScale: 1.1 },
          { id: 'bl3', name: 'Thiết Kỵ Viên Tả Tông', type: 'heavy_cav', general: 'vien_ta_tong', gambit: 'flank', rx: 0.17, ry: 0.74, countScale: 1.05 },
          { id: 'bl4', name: 'Trọng Bộ Bắc Lương', type: 'infantry', general: 'te_duong_quoc', gambit: 'hold', rx: 0.26, ry: 0.24, countScale: 1.0 },
          { id: 'bl5', name: 'Liên Nỏ Hậu Quân', type: 'archer', general: 'none', gambit: 'hold', rx: 0.12, ry: 0.52, countScale: 1.0 }
        ],
        bmSquads: [
          { id: 'bm1', name: 'Hồng Đề Long Tượng Quân', type: 'heavy_cav', general: 'thac_bat_bo_tat', gambit: 'duel_seek', rx: 0.76, ry: 0.48, countScale: 1.25 },
          { id: 'bm2', name: 'Thiết Kỵ Đổng Trác', type: 'heavy_cav', general: 'dong_trac', gambit: 'flank', rx: 0.82, ry: 0.24, countScale: 1.1 },
          { id: 'bm3', name: 'Thiết Kỵ Hồ Lạc Khôi', type: 'heavy_cav', general: 'ho_lac_khoi', gambit: 'flank', rx: 0.82, ry: 0.76, countScale: 1.1 },
          { id: 'bm4', name: 'Trọng Bộ Bắc Mãng', type: 'infantry', general: 'none', gambit: 'charge', rx: 0.72, ry: 0.64, countScale: 1.15 },
          { id: 'bm5', name: 'Cung Thủ Hoàng Gia', type: 'archer', general: 'none', gambit: 'hold', rx: 0.87, ry: 0.48, countScale: 1.0 }
        ]
      },
      lyduong: {
        name: 'Thái An Thành — Ly Dương Binh Thánh',
        enemyFactionName: 'LY DƯƠNG',
        terrains: [
          { type: 'hill', name: 'Đồi Thái An Tây', x: 205, y: 300, rx: 86, ry: 74 },
          { type: 'forest', name: 'Rừng Trúc Bắc', x: 300, y: 125, rx: 90, ry: 60 },
          { type: 'hill', name: 'Thành Lũy Ly Dương', x: 740, y: 300, rx: 88, ry: 76 }
        ],
        blSquads: [
          { id: 'bl1', name: 'Đại Tuyết Long Kỵ', type: 'heavy_cav', general: 'tu_phuong_nien', gambit: 'duel_seek', rx: 0.18, ry: 0.30, countScale: 1.1 },
          { id: 'bl2', name: 'Bạch Y Trường Thương', type: 'spear', general: 'tran_chi_bao', gambit: 'hold', rx: 0.27, ry: 0.50, countScale: 1.1 },
          { id: 'bl3', name: 'Thiết Kỵ Viên Tả Tông', type: 'heavy_cav', general: 'vien_ta_tong', gambit: 'flank', rx: 0.17, ry: 0.74, countScale: 1.05 },
          { id: 'bl4', name: 'Thiết Bích Trọng Bộ', type: 'infantry', general: 'te_duong_quoc', gambit: 'hold', rx: 0.26, ry: 0.24, countScale: 1.0 },
          { id: 'bl5', name: 'U Yên Nỏ Thủ', type: 'archer', general: 'none', gambit: 'hold', rx: 0.13, ry: 0.50, countScale: 1.0 }
        ],
        bmSquads: [
          { id: 'bm1', name: 'Kinh Thành Cấm Vệ (Cố Kiếm Đường)', type: 'infantry', general: 'co_kiem_duong', gambit: 'hold', rx: 0.74, ry: 0.46, countScale: 1.2 },
          { id: 'bm2', name: 'Nội Đình Huyền Giáp (Hàn Điêu Tự)', type: 'heavy_cav', general: 'han_dieu_tu', gambit: 'duel_seek', rx: 0.78, ry: 0.25, countScale: 1.15 },
          { id: 'bm3', name: 'Ly Dương Trường Thương', type: 'spear', general: 'none', gambit: 'hold', rx: 0.73, ry: 0.65, countScale: 1.15 },
          { id: 'bm4', name: 'Thần Cơ Nỏ Thủ Ly Dương', type: 'archer', general: 'none', gambit: 'hold', rx: 0.87, ry: 0.50, countScale: 1.1 },
          { id: 'bm5', name: 'Thiết Kỵ Đông Việt', type: 'heavy_cav', general: 'none', gambit: 'flank', rx: 0.82, ry: 0.78, countScale: 1.05 }
        ]
      },
      tayso: {
        name: 'Tây Sở Phục Quốc — Thanh Y Nho Thánh',
        enemyFactionName: 'TÂY SỞ',
        terrains: [
          { type: 'forest', name: 'Rừng Trúc Tây Thục Bắc', x: 280, y: 135, rx: 96, ry: 64 },
          { type: 'hill', name: 'Gò Cao Giữa', x: 190, y: 310, rx: 82, ry: 70 },
          { type: 'forest', name: 'Mật Lâm Nam', x: 640, y: 465, rx: 92, ry: 64 }
        ],
        blSquads: [
          { id: 'bl1', name: 'Đại Tuyết Long Kỵ', type: 'heavy_cav', general: 'tu_phuong_nien', gambit: 'duel_seek', rx: 0.18, ry: 0.34, countScale: 1.05 },
          { id: 'bl2', name: 'Bắc Lương Trường Thương', type: 'spear', general: 'tran_chi_bao', gambit: 'hold', rx: 0.27, ry: 0.52, countScale: 1.05 },
          { id: 'bl3', name: 'Thiết Kỵ Trử Lộc Sơn', type: 'heavy_cav', general: 'tru_loc_son', gambit: 'flank', rx: 0.17, ry: 0.76, countScale: 1.0 },
          { id: 'bl4', name: 'U Yên Nỏ Thủ', type: 'archer', general: 'none', gambit: 'hold', rx: 0.13, ry: 0.52, countScale: 1.0 }
        ],
        bmSquads: [
          { id: 'bm1', name: 'Tây Sở Nho Quân (Tào Trường Khanh)', type: 'infantry', general: 'tao_truong_khanh', gambit: 'duel_seek', rx: 0.74, ry: 0.44, countScale: 1.2 },
          { id: 'bm2', name: 'Long Tước Kiếm Vệ (Khương Nê)', type: 'heavy_cav', general: 'khuong_ne', gambit: 'flank', rx: 0.80, ry: 0.24, countScale: 1.15 },
          { id: 'bm3', name: 'Tây Sở Trường Mâu', type: 'spear', general: 'none', gambit: 'hold', rx: 0.74, ry: 0.64, countScale: 1.1 },
          { id: 'bm4', name: 'Tây Sở Cung Thủ', type: 'archer', general: 'none', gambit: 'hold', rx: 0.87, ry: 0.50, countScale: 1.05 }
        ]
      }
    };

    // =========================================================================
    // 2. DETERMINISTIC PRNG & AUDIO SYNTHESIS
    // =========================================================================

    function createPRNG(seed) {
      let s = (seed >>> 0) || 1;
      return function() {
        s = (s + 0x6D2B79F5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    // Phase 41: TW:3K Lacquer, Xuan-Paper & Wu Xing Theme Controller
    const TW3KTheme = {
      STORAGE_KEY: 'tuyet_trung_tw3k_theme_v41',
      mode: 'parchment',
      WU_XING_TOKENS: {
        fire:  { id: 'fire',  name: 'Hỏa',  hex: '#c53024', bright: '#ff8577', soft: '#fdebe8', cls: 'wx-badge-fire' },
        wood:  { id: 'wood',  name: 'Mộc',  hex: '#23704b', bright: '#6ee7b7', soft: '#e6f4ec', cls: 'wx-badge-wood' },
        water: { id: 'water', name: 'Thủy', hex: '#1d4ed8', bright: '#7dd3fc', soft: '#e8f0fe', cls: 'wx-badge-water' },
        earth: { id: 'earth', name: 'Thổ',  hex: '#b47b09', bright: '#facc15', soft: '#fbf3dc', cls: 'wx-badge-earth' },
        metal: { id: 'metal', name: 'Kim',  hex: '#6b21a8', bright: '#d8b4fe', soft: '#f3e8ff', cls: 'wx-badge-metal' }
      },
      init() {
        try {
          const saved = localStorage.getItem(this.STORAGE_KEY);
          if (saved === 'obsidian' || saved === 'parchment') this.mode = saved;
        } catch (e) {}
        this.apply(this.mode);
        const btn = document.getElementById('tw3kThemeToggleBtn');
        if (btn) btn.addEventListener('click', () => this.toggle());
      },
      apply(mode) {
        this.mode = mode === 'obsidian' ? 'obsidian' : 'parchment';
        if (document.documentElement && document.documentElement.setAttribute) {
          document.documentElement.setAttribute('data-tw3k-theme', this.mode);
        }
        try { localStorage.setItem(this.STORAGE_KEY, this.mode); } catch (e) {}
        const btn = document.getElementById('tw3kThemeToggleBtn');
        if (btn) {
          btn.textContent = this.mode === 'obsidian' ? '📜 Giấy Tuyên' : '🏮 Sơn Mài Tối';
        }
        if (typeof Campaign !== 'undefined' && Campaign.cities && Campaign.cities.length) {
          Campaign._mapBackdropCache = null;
          if (typeof Campaign.renderMap === 'function') Campaign.renderMap();
        }
        return this.mode;
      },
      toggle() {
        const next = this.mode === 'obsidian' ? 'parchment' : 'obsidian';
        this.apply(next);
        const btn = document.getElementById('tw3kThemeToggleBtn');
        if (btn) this.triggerSealFeedback(btn);
        if (typeof SoundFX !== 'undefined' && SoundFX.playUiClick) SoundFX.playUiClick();
        return next;
      },
      triggerSealFeedback(el) {
        if (!el || !el.classList) return;
        el.classList.remove('tw3k-seal-pulse');
        if (typeof el.offsetWidth === 'number') { void el.offsetWidth; }
        el.classList.add('tw3k-seal-pulse');
      }
    };

