// =========================================================================
// PHASE 57 ENGINE: 2K GONGBI & SUMI-E PAINTERLY ART PACK REGISTRY
// Replaces primitive geometric SVG faces with real 2K painterly portraits,
// vertical ink-wash unit cards, circular bronze medallions & ink-cloud mask
// =========================================================================

const TW3KArtPackV57 = (function createArtPackV57() {
  const PORTRAIT_BASE = './assets/portraits/';
  const UNIT_BASE = './assets/units/';
  const ANC_BASE = './assets/ancillaries/';
  const UI_BASE = './assets/ui/';

  const EXACT_HERO_ART = {
    tu_phuong_nien:       'xu_fengnian',
    tu_long_tuong:        'xu_fengnian',
    ly_thuan_cuong:       'li_chungang',
    lao_hoang:            'li_chungang',
    dang_thai_a:          'li_chungang',
    vuong_tien_chi:       'wang_xianzhi',
    co_kiem_duong:        'wang_xianzhi',
    khuong_ne:            'jiang_ni',
    tu_vi_hung:           'jiang_ni',
    nam_cung_pho_xa:      'jiang_ni',
    thanh_dieu:           'jiang_ni',
    tu_kieu:              'tu_kieu',
    tu_kieu_tre:          'tu_kieu',
    tran_chi_bao:         'cavalry_warlord',
    vien_ta_tong:         'cavalry_warlord',
    tru_loc_son:          'cavalry_warlord',
    tao_truong_khanh:     'cao_changqing',
    ly_nghia_son:         'cao_changqing',
    thac_bat_bo_tat:      'tuoba_bodhisattva',
    hong_tay_tuong:       'hong_xixiang',
    te_huyen_trinh:       'hong_xixiang',
    on_hoa:               'hong_xixiang',
  };

  const WX_CREST = { fire: '火', wood: '木', water: '水', earth: '土', metal: '金' };
  const WX_FILTER = {
    fire:  'contrast(1.06) saturate(1.12)',
    wood:  'contrast(1.04) hue-rotate(-6deg)',
    water: 'contrast(1.04) saturate(1.05)',
    earth: 'contrast(1.05) sepia(0.08)',
    metal: 'contrast(1.08) saturate(0.95)',
  };

  function resolvePortraitKey(genId) {
    if (EXACT_HERO_ART[genId]) return EXACT_HERO_ART[genId];
    const g = (typeof GENERALS !== 'undefined' && GENERALS[genId]) ? GENERALS[genId] : null;
    const name = g?.name || '';
    if (/nê|hùng|điểu|phó|nữ|công chúa|yên|tiểu|tỷ|phi|nương/i.test(name)) return 'jiang_ni';
    const cluster = g?.cluster || '';
    if (cluster === 'beimang') return 'tuoba_bodhisattva';
    if (cluster === 'taoist' || cluster === 'buddhist') return 'hong_xixiang';
    if (cluster === 'scholar' || cluster === 'lyduong') return 'cao_changqing';
    if (cluster === 'sword' || cluster === 'assassin') return 'li_chungang';
    if (cluster === 'wudicheng') return 'wang_xianzhi';
    const wx = g?.wxClass || 'earth';
    if (wx === 'fire') return 'cavalry_warlord';
    if (wx === 'wood') return 'wang_xianzhi';
    if (wx === 'water') return 'cao_changqing';
    if (wx === 'metal') return 'li_chungang';
    return 'xu_fengnian';
  }

  function getPortraitPath(genId, variant = 'bust') {
    if (genId === 'tu_kieu_tre' && variant === 'full') {
      return `${PORTRAIT_BASE}tu_kieu_tre_full.webp`;
    }
    const key = resolvePortraitKey(genId);
    return `${PORTRAIT_BASE}${key}_${variant === 'full' ? 'full' : 'bust'}.webp`;
  }

  function getUnitCardPath(unitId) {
    const u = (typeof ELITE_UNITS_24 !== 'undefined' && ELITE_UNITS_24[unitId]) ? ELITE_UNITS_24[unitId] : null;
    const wx = u?.wx || 'earth';
    return `${UNIT_BASE}unit_${wx}.webp`;
  }

  const ANC_SLOT_MAP = {
    weapon:    'relic_wep_bac_luong_dao.webp',
    armour:    'relic_arm_bac_luong_bao.webp',
    mount:     'relic_mnt_han_huyet_cau.webp',
    follower:  'relic_fol_ngo_gia_kiem_ty.webp',
    accessory: 'relic_acc_bac_luong_ho_phu.webp',
  };

  function getAncillarySlotPath(slot) {
    const file = ANC_SLOT_MAP[slot] || ANC_SLOT_MAP.weapon;
    return `${ANC_BASE}${file}`;
  }

  const UI_TEXTURES = {
    seasonalWheel: `${UI_BASE}seasonal_wheel_5.png`,
    inkCloudMask:  `${UI_BASE}ink_cloud_mask.png`,
  };

  function renderPortraitHtml(genId, size = 56, variant = 'bust') {
    const g = (typeof GENERALS !== 'undefined' && GENERALS[genId]) ? GENERALS[genId] : { id: genId || 'none', name: 'Vô Danh', wxClass: 'earth' };
    const wx = g.wxClass || 'earth';
    const src = getPortraitPath(genId, variant);
    const h = Math.round(size * (variant === 'full' ? 1.33 : 1.15));
    const crest = WX_CREST[wx] || '土';
    const filt = WX_FILTER[wx] || '';
    return `<div class="tw3k-art-2k-wrap tw3k-portrait-svg" data-gen-id="${g.id}" style="width:${size}px;height:${h}px">
      <img src="${src}" alt="${g.name}" class="tw3k-art-2k-img" style="filter:${filt}" loading="lazy" />
      <span class="tw3k-art-2k-crest">${crest}</span>
    </div>`;
  }

  return {
    EXACT_HERO_ART,
    UI_TEXTURES,
    resolvePortraitKey,
    getPortraitPath,
    getUnitCardPath,
    getAncillarySlotPath,
    renderPortraitHtml,
  };
})();

// Upgrade TW3KPortraitStudio seamlessly so all v54-v56 UI immediately displays 2K painterly art!
if (typeof TW3KPortraitStudio !== 'undefined') {
  TW3KPortraitStudio._legacyGenerateSVG = TW3KPortraitStudio.generatePortraitSVG;
  TW3KPortraitStudio.generatePortraitSVG = function(genId, size = 56) {
    return TW3KArtPackV57.renderPortraitHtml(genId, size, size >= 110 ? 'full' : 'bust');
  };
}
