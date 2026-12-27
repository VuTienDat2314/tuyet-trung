/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 86 (v86.0)
 * Heroic 1-of-1 Portrait Pack (+20 Canon Heroic Generals -> 74/201 1-of-1)
 * & Complete 24/24 Dedicated Elite Unit Cards (+4 replacing generic Wuxing)
 * Hard Rule: MICRO_ALLOWED = false
 * ============================================================================ */

const TW3KHeroicPortraitsUnitsV86 = (() => {
  'use strict';

  const VERSION = '86.5';
  const MICRO_ALLOWED = false;

  const HEROIC_PORTRAITS_V86 = {
    tu_chi_ho:             'assets/portraits/tu_chi_ho_bust.webp',
    tu_bac_chi:            'assets/portraits/tu_bac_chi_bust.webp',
    hong_thu:              'assets/portraits/hong_thu_bust.webp',
    ngu_au_vi:             'assets/portraits/ngu_au_vi_bust.webp',
    ninh_nga_mi:           'assets/portraits/ninh_nga_mi_bust.webp',
    te_duong_quoc:         'assets/portraits/te_duong_quoc_bust.webp',
    dien_hung:             'assets/portraits/dien_hung_bust.webp',
    so_cuong_no:           'assets/portraits/so_cuong_no_bust.webp',
    thu_tu:                'assets/portraits/thu_tu_bust.webp',
    trieu_trien:           'assets/portraits/trieu_trien_bust.webp',
    nguyen_ban_khe:        'assets/portraits/nguyen_ban_khe_bust.webp',
    lu_bach_khiet:         'assets/portraits/lu_bach_khiet_bust.webp',
    trieu_hanh:            'assets/portraits/trieu_hanh_bust.webp',
    ho_lac_khoi:           'assets/portraits/ho_lac_khoi_bust.webp',
    nhung_khuong:          'assets/portraits/nhung_khuong_bust.webp',
    da_luat_dong_can:      'assets/portraits/da_luat_dong_can_bust.webp',
    hien_vien_thanh_phong: 'assets/portraits/hien_vien_thanh_phong_bust.webp',
    tong_niem_khanh:       'assets/portraits/tong_niem_khanh_bust.webp',
    ngo_nam_bac:           'assets/portraits/ngo_nam_bac_bust.webp',
    te_huyen_trinh:        'assets/portraits/te_huyen_trinh_bust.webp',
    co_dai_to:             'assets/portraits/co_dai_to_bust.webp',
    dong_viet_tuong:       'assets/portraits/dong_viet_tuong_bust.webp',
    bac_han_vuong:         'assets/portraits/bac_han_vuong_bust.webp',
    dai_nguy_tuong:        'assets/portraits/dai_nguy_tuong_bust.webp',
    hau_tong_tuong:        'assets/portraits/hau_tong_tuong_bust.webp',
    trieu_tuan:            'assets/portraits/trieu_tuan_bust.webp',
    lu_thang_tuong:        'assets/portraits/lu_thang_tuong_bust.webp',
    nguy_thuc_duong:       'assets/portraits/nguy_thuc_duong_bust.webp',
    luu_ni_khanh:          'assets/portraits/luu_ni_khanh_bust.webp',
    tuong_co:              'assets/portraits/tuong_co_bust.webp',
    bac_mang_quoc_su:      'assets/portraits/bac_mang_quoc_su_bust.webp',
    bm_orig_04:            'assets/portraits/bm_orig_04_bust.webp',
    ly_mat_bat:            'assets/portraits/ly_mat_bat_bust.webp',
    ta_quan_ung:           'assets/portraits/ta_quan_ung_bust.webp',
    tran_vong:             'assets/portraits/tran_vong_bust.webp',
    luu_tung_dao:          'assets/portraits/luu_tung_dao_bust.webp',
    tuy_chau_cong_chua:    'assets/portraits/tuy_chau_cong_chua_bust.webp',
    lu_van_truong:         'assets/portraits/lu_van_truong_bust.webp',
    vuong_tieu_binh:       'assets/portraits/vuong_tieu_binh_bust.webp',
    sw_orig_02:            'assets/portraits/sw_orig_02_bust.webp',
    nhi_doa:               'assets/portraits/nhi_doa_bust.webp',
    quy_dien_thich_khach:  'assets/portraits/quy_dien_thich_khach_bust.webp',
    as_orig_02:            'assets/portraits/as_orig_02_bust.webp',
    lau_hoang:             'assets/portraits/lau_hoang_bust.webp',
    ta_tay_lau:            'assets/portraits/ta_tay_lau_bust.webp',
    dong_hai_kiem_tri_chu: 'assets/portraits/dong_hai_kiem_tri_chu_bust.webp',
    trieu_dan_binh:        'assets/portraits/trieu_dan_binh_bust.webp',
    trieu_dan_ha:          'assets/portraits/trieu_dan_ha_bust.webp',
    trieu_ngoc_dai:        'assets/portraits/trieu_ngoc_dai_bust.webp',
    kho_hanh_tang:         'assets/portraits/kho_hanh_tang_bust.webp',
    vo_danh_than_tang:     'assets/portraits/vo_danh_than_tang_bust.webp',
    ly_cong_bat:           'assets/portraits/ly_cong_bat_bust.webp',
    tran_tich:             'assets/portraits/tran_tich_bust.webp'
  };

  const UNIT_CARDS_4_V86 = {
    u_huong_dung_truc_thuong: 'assets/units/unit_huong_dung_truc_thuong.webp',
    u_bac_luong_truong_cung:  'assets/units/unit_bac_luong_truong_cung.webp',
    u_tho_ty_ho_ve:           'assets/units/unit_tho_ty_ho_ve.webp',
    u_vo_de_thanh_thiet_giap: 'assets/units/unit_vo_de_thanh_thiet_giap.webp'
  };

  let _mounted = false;
  let _portraitsBound = 0;
  let _unitsBound = 0;

  function bindAllV86() {
    let pBound = 0;
    let uBound = 0;

    // 1. Register into v81 UNIQUE_PORTRAITS_V81 so subsequent v81 re-binds keep v86 portraits
    if (typeof TW3KPortraits201CompleteV81 !== 'undefined' && TW3KPortraits201CompleteV81.UNIQUE_PORTRAITS_V81) {
      Object.assign(TW3KPortraits201CompleteV81.UNIQUE_PORTRAITS_V81, HEROIC_PORTRAITS_V86);
    }

    // 2. Bind directly onto GENERALS
    if (typeof GENERALS !== 'undefined' && GENERALS) {
      for (const [gid, path] of Object.entries(HEROIC_PORTRAITS_V86)) {
        if (GENERALS[gid]) {
          GENERALS[gid].portrait = path;
          GENERALS[gid].portrait2k = path;
          GENERALS[gid].portraitTier = 'heroic_1to1_v86';
          pBound++;
        }
      }
    }

    // 3. Register into v82 UNIT_CARDS_24_V82 & bind directly onto ELITE_UNITS_24
    if (typeof TW3KAssetsCompleteV82 !== 'undefined' && TW3KAssetsCompleteV82.UNIT_CARDS_24_V82) {
      Object.assign(TW3KAssetsCompleteV82.UNIT_CARDS_24_V82, UNIT_CARDS_4_V86);
    }

    if (typeof ELITE_UNITS_24 !== 'undefined' && ELITE_UNITS_24) {
      for (const [uid, cardPath] of Object.entries(UNIT_CARDS_4_V86)) {
        if (ELITE_UNITS_24[uid]) {
          ELITE_UNITS_24[uid].card = cardPath;
          ELITE_UNITS_24[uid].icon = cardPath;
          uBound++;
        }
      }
    }

    _portraitsBound = pBound;
    _unitsBound = uBound;
    return {
      ok: true,
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      portraitsBound: pBound,
      unitsBound: uBound
    };
  }

  function getCoverageReport() {
    const genList = (typeof GENERALS !== 'undefined' && GENERALS) ? Object.values(GENERALS) : [];
    const oneToOnePortraits = genList.filter(g => g.portrait && !String(g.portrait).includes('/archetypes/')).length;
    const archetypePortraits = genList.filter(g => g.portrait && String(g.portrait).includes('/archetypes/')).length;

    const unitList = (typeof ELITE_UNITS_24 !== 'undefined' && ELITE_UNITS_24) ? Object.values(ELITE_UNITS_24) : [];
    const genericUnitsRemaining = unitList.filter(u => /unit_(wood|water|earth|metal|fire)\.webp$/.test(String(u.card || ''))).length;

    return {
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      newHeroicPortraits: Object.keys(HEROIC_PORTRAITS_V86).length,
      newUnitCards: Object.keys(UNIT_CARDS_4_V86).length,
      portraitsBound: _portraitsBound,
      unitsBound: _unitsBound,
      totalGenerals: genList.length,
      totalOneToOnePortraits: oneToOnePortraits,
      totalArchetypePortraits: archetypePortraits,
      eliteUnitsTotal: unitList.length,
      dedicatedEliteUnits: unitList.length - genericUnitsRemaining,
      genericUnitsRemaining
    };
  }

  function mount() {
    if (_mounted) return;
    _mounted = true;
    bindAllV86();
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
      try { mount(); } catch (_) {}
    });
  }

  return {
    version: VERSION,
    MICRO_ALLOWED,
    HEROIC_PORTRAITS_V86,
    UNIT_CARDS_4_V86,
    bindAllV86,
    getCoverageReport,
    getTelemetry: getCoverageReport,
    mount
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KHeroicPortraitsUnitsV86 = TW3KHeroicPortraitsUnitsV86;
}
