// =========================================================================
// PHASE 67 (v67.0): EXPANDED 2K UNIQUE ART PACK REGISTRY
// +16 Unique Hero Portraits (24 total), +12 Vertical Elite Unit Cards (17 total),
// +12 Legendary Weapon & Relic Icons (17 total) + Art Gallery Modal
// =========================================================================

const TW3KArtExpansionV67 = (function createArtExpansionV67() {
  const VERSION = '67.0';

  const HERO_PORTRAITS_V67 = {
    // Original 8 (v57)
    tu_phuong_nien:    'xu_fengnian',
    ly_thuan_cuong:    'li_chungang',
    lao_hoang:         'lao_hoang',
    vuong_tien_chi:    'wang_xianzhi',
    khuong_ne:         'jiang_ni',
    tao_truong_khanh:  'cao_changqing',
    thac_bat_bo_tat:   'tuoba_bodhisattva',
    hong_tay_tuong:    'hong_xixiang',
    hong_xixiang:      'hong_xixiang',
    // New 16 Unique 2K Portraits (v67)
    tu_kieu:           'tu_kieu',
    tu_kieu_tre:       'tu_kieu',
    tran_chi_bao:      'tran_chi_bao',
    tu_vi_hung:        'tu_vi_hung',
    tu_long_tuong:     'tu_long_tuong',
    ly_nghia_son:      'ly_nghia_son',
    co_kiem_duong:     'co_kiem_duong',
    dang_thai_a:       'dang_thai_a',
    nam_cung_pho_xa:   'nam_cung_pho_xa',
    thanh_dieu:        'thanh_dieu',
    on_hoa:            'on_hoa',
    hien_vien_dai_ban: 'hien_vien_dai_ban',
    tru_loc_son:       'tru_loc_son',
    vien_ta_tong:      'vien_ta_tong',
    ho_duyen_dai_quan: 'ho_duyen_dai_quan',
    dong_ban:          'dong_ban',
    mo_dung_nu_de:     'mo_dung_nu_de'
  };

  const UNIQUE_HERO_COUNT = 24;

  const UNIT_CARDS_V67 = {
    dai_tuyet_long_ky:   './assets/units/unit_dai_tuyet_long_ky.webp',
    heavy_cav:           './assets/units/unit_dai_tuyet_long_ky.webp',
    bac_luong_trong_dao: './assets/units/unit_bac_luong_trong_dao.webp',
    infantry:            './assets/units/unit_bac_luong_trong_dao.webp',
    bach_y_than_ve:      './assets/units/unit_bach_y_than_ve.webp',
    spear:               './assets/units/unit_bach_y_than_ve.webp',
    dong_gia_thiet_ky:   './assets/units/unit_dong_gia_thiet_ky.webp',
    xa_dieu_cung_ky:     './assets/units/unit_xa_dieu_cung_ky.webp',
    horse_archer:        './assets/units/unit_xa_dieu_cung_ky.webp',
    thai_an_cam_ve:      './assets/units/unit_thai_an_cam_ve.webp',
    than_co_no_thu:      './assets/units/unit_than_co_no_thu.webp',
    archer:              './assets/units/unit_than_co_no_thu.webp',
    tay_so_dai_kich:     './assets/units/unit_tay_so_dai_kich.webp',
    halberd:             './assets/units/unit_tay_so_dai_kich.webp',
    thanh_y_nho_ve:      './assets/units/unit_thanh_y_nho_ve.webp',
    dong_hai_vu_ve:      './assets/units/unit_dong_hai_vu_ve.webp',
    vo_dang_kiem_tran:   './assets/units/unit_vo_dang_kiem_tran.webp',
    hoa_phao_cong_thanh: './assets/units/unit_hoa_phao_cong_thanh.webp',
    siege:               './assets/units/unit_hoa_phao_cong_thanh.webp'
  };

  const RELIC_ICONS_V67 = {
    xuan_loi:            './assets/ancillaries/relic_xuan_loi.webp',
    tu_dong:             './assets/ancillaries/relic_tu_dong.webp',
    dai_luong_long_tuoc: './assets/ancillaries/relic_dai_luong_long_tuoc.webp',
    sat_sinh_dao:        './assets/ancillaries/relic_sat_sinh_dao.webp',
    bac_luong_vuong_an:  './assets/ancillaries/relic_bac_luong_vuong_an.webp',
    ngoc_ty_dai_tan:     './assets/ancillaries/relic_ngoc_ty_dai_tan.webp',
    hoang_kim_long_giap: './assets/ancillaries/relic_hoang_kim_long_giap.webp',
    tuyet_long_ma:       './assets/ancillaries/relic_tuyet_long_ma.webp',
    moc_ma_nguu:         './assets/ancillaries/relic_moc_ma_nguu.webp',
    dao_hoa_kiem:        './assets/ancillaries/relic_dao_hoa_kiem.webp',
    nguy_de_thu_quyen:   './assets/ancillaries/relic_nguy_de_thu_quyen.webp',
    thanh_long_kich:     './assets/ancillaries/relic_thanh_long_kich.webp'
  };

  const state = {
    mounted: false,
    patchedV57: false,
    uniqueHeroesCount: UNIQUE_HERO_COUNT,
    newPortraitsAdded: 16,
    newUnitCardsAdded: 12,
    newRelicIconsAdded: 12
  };

  function getHeroPortraitPath(genId, variant = 'bust') {
    const key = HERO_PORTRAITS_V67[genId];
    if (key) {
      return `./assets/portraits/${key}_${variant === 'full' ? 'full' : 'bust'}.webp`;
    }
    if (typeof TW3KArtPackV57 !== 'undefined' && typeof TW3KArtPackV57._origGetPortraitPath === 'function') {
      return TW3KArtPackV57._origGetPortraitPath(genId, variant);
    }
    return `./assets/portraits/xu_fengnian_${variant === 'full' ? 'full' : 'bust'}.webp`;
  }

  function getUnitCardPath(unitId) {
    if (UNIT_CARDS_V67[unitId]) return UNIT_CARDS_V67[unitId];
    // Keyword-based smart matching for all 24 elite units
    const id = String(unitId || '').toLowerCase();
    if (/tuyet_long|long_ky/.test(id)) return UNIT_CARDS_V67.dai_tuyet_long_ky;
    if (/dong_gia|thiet_ky|beimang_cav/.test(id)) return UNIT_CARDS_V67.dong_gia_thiet_ky;
    if (/cung_ky|xa_dieu/.test(id)) return UNIT_CARDS_V67.xa_dieu_cung_ky;
    if (/cam_ve|thai_an|hoang_gia/.test(id)) return UNIT_CARDS_V67.thai_an_cam_ve;
    if (/no_thu|than_co|cung/.test(id)) return UNIT_CARDS_V67.than_co_no_thu;
    if (/dai_kich|kich/.test(id)) return UNIT_CARDS_V67.tay_so_dai_kich;
    if (/nho_ve|thanh_y/.test(id)) return UNIT_CARDS_V67.thanh_y_nho_ve;
    if (/vu_ve|dong_hai|thuy_su/.test(id)) return UNIT_CARDS_V67.dong_hai_vu_ve;
    if (/vo_dang|kiem_tran|dao_binh/.test(id)) return UNIT_CARDS_V67.vo_dang_kiem_tran;
    if (/phao|cong_thanh|xe_ban/.test(id)) return UNIT_CARDS_V67.hoa_phao_cong_thanh;
    if (/bach_y|thuong/.test(id)) return UNIT_CARDS_V67.bach_y_than_ve;
    if (/trong_dao|dao_thuan/.test(id)) return UNIT_CARDS_V67.bac_luong_trong_dao;
    if (typeof TW3KArtPackV57 !== 'undefined' && typeof TW3KArtPackV57._origGetUnitCardPath === 'function') {
      return TW3KArtPackV57._origGetUnitCardPath(unitId);
    }
    return './assets/units/unit_earth.webp';
  }

  function getRelicIconPath(ancillaryId, slotFallback = 'weapon') {
    if (RELIC_ICONS_V67[ancillaryId]) return RELIC_ICONS_V67[ancillaryId];
    const id = String(ancillaryId || '').toLowerCase();
    for (const k of Object.keys(RELIC_ICONS_V67)) {
      if (id.includes(k)) return RELIC_ICONS_V67[k];
    }
    if (typeof TW3KArtPackV57 !== 'undefined' && typeof TW3KArtPackV57.getAncillarySlotPath === 'function') {
      return TW3KArtPackV57.getAncillarySlotPath(slotFallback);
    }
    return `./assets/ancillaries/slot_${slotFallback}.png`;
  }

  function patchArtPackV57() {
    if (typeof TW3KArtPackV57 === 'undefined' || state.patchedV57) return false;
    state.patchedV57 = true;
    TW3KArtPackV57._origGetPortraitPath = TW3KArtPackV57.getPortraitPath;
    TW3KArtPackV57._origGetUnitCardPath = TW3KArtPackV57.getUnitCardPath;
    TW3KArtPackV57.getPortraitPath = getHeroPortraitPath;
    TW3KArtPackV57.getUnitCardPath = getUnitCardPath;
    TW3KArtPackV57.getRelicIconPath = getRelicIconPath;
    return true;
  }

  function mount() {
    state.mounted = true;
    patchArtPackV57();
    return getState();
  }

  function getState() {
    return {
      version: VERSION,
      mounted: state.mounted,
      patchedV57: state.patchedV57,
      uniqueHeroesCount: state.uniqueHeroesCount,
      newPortraitsAdded: state.newPortraitsAdded,
      newUnitCardsAdded: state.newUnitCardsAdded,
      newRelicIconsAdded: state.newRelicIconsAdded,
      totalNewAssets: state.newPortraitsAdded + state.newUnitCardsAdded + state.newRelicIconsAdded
    };
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => setTimeout(() => mount(), 40));
  }

  return {
    VERSION,
    HERO_PORTRAITS_V67,
    UNIT_CARDS_V67,
    RELIC_ICONS_V67,
    mount,
    getState,
    getHeroPortraitPath,
    getUnitCardPath,
    getRelicIconPath
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KArtExpansionV67 = TW3KArtExpansionV67;
}
