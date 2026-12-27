/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 92 (v92.0)
 * 20 Dedicated Full-Body 2K Portraits (*_full.webp) for Top 20 Canon Heroic Generals
 * Total Full-Body 2K Portraits: 48/48 Unique + 21/58 Heroic = 69 Full-Body Generals
 * Hard Rule: MICRO_ALLOWED = false
 * ============================================================================ */

const TW3KHeroicFullBodyV92 = (() => {
  'use strict';

  const VERSION = '92.0';
  const MICRO_ALLOWED = false;

  const HEROIC_FULLBODY_20_V92 = {
    dong_viet_tuong:       'assets/portraits/dong_viet_tuong_full.webp',
    dai_nguy_tuong:        'assets/portraits/dai_nguy_tuong_full.webp',
    co_dai_to:             'assets/portraits/co_dai_to_full.webp',
    bac_han_vuong:         'assets/portraits/bac_han_vuong_full.webp',
    te_huyen_trinh:        'assets/portraits/te_huyen_trinh_full.webp',
    trieu_dan_binh:        'assets/portraits/trieu_dan_binh_full.webp',
    trieu_dan_ha:          'assets/portraits/trieu_dan_ha_full.webp',
    dong_hai_kiem_tri_chu: 'assets/portraits/dong_hai_kiem_tri_chu_full.webp',
    nhung_khuong:          'assets/portraits/nhung_khuong_full.webp',
    tay_vuc_phap_vuong:    'assets/portraits/tay_vuc_phap_vuong_full.webp',
    da_luat_dong_can:      'assets/portraits/da_luat_dong_can_full.webp',
    ho_lac_khoi:           'assets/portraits/ho_lac_khoi_full.webp',
    vo_danh_than_tang:     'assets/portraits/vo_danh_than_tang_full.webp',
    bach_y_tang:           'assets/portraits/bach_y_tang_full.webp',
    vu_tan_lang:           'assets/portraits/vu_tan_lang_full.webp',
    lau_hoang:             'assets/portraits/lau_hoang_full.webp',
    lu_bach_khiet:         'assets/portraits/lu_bach_khiet_full.webp',
    ta_quan_ung:           'assets/portraits/ta_quan_ung_full.webp',
    ly_ngoc_phu:           'assets/portraits/ly_ngoc_phu_full.webp',
    ninh_nga_mi:           'assets/portraits/ninh_nga_mi_full.webp'
  };

  let _mounted = false;
  let _boundCount = 0;

  function getFullBodyPath(genId) {
    return HEROIC_FULLBODY_20_V92[genId] || null;
  }

  function bindAllV92() {
    let count = 0;

    if (typeof TW3KArtPackV57 !== 'undefined' && TW3KArtPackV57 && TW3KArtPackV57.HERO_FULLBODY) {
      Object.assign(TW3KArtPackV57.HERO_FULLBODY, HEROIC_FULLBODY_20_V92);
    }

    if (typeof GENERALS !== 'undefined' && GENERALS) {
      for (const [gid, relPath] of Object.entries(HEROIC_FULLBODY_20_V92)) {
        if (GENERALS[gid]) {
          GENERALS[gid].portraitFull = relPath;
          GENERALS[gid].fullPortrait = relPath;
          GENERALS[gid].fullPortraitTier = 'heroic_full_2k_v92';
          count++;
        }
      }
    }

    _boundCount = count;
    return {
      ok: true,
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      heroicFullBodyBound: count
    };
  }

  function getCoverageReport() {
    const genEntries = (typeof GENERALS !== 'undefined' && GENERALS) ? Object.entries(GENERALS) : [];
    const uniqueGens = genEntries.filter(([, g]) => g && g.tier === 'unique');
    const heroicGens = genEntries.filter(([, g]) => g && g.tier === 'heroic');

    const uniqueWithFull = uniqueGens.filter(([, g]) => !!(g.portraitFull || g.fullPortrait)).length;
    const heroicWithFull = heroicGens.filter(([, g]) => !!(g.portraitFull || g.fullPortrait)).length;

    return {
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      newHeroicFullBodiesV92: Object.keys(HEROIC_FULLBODY_20_V92).length,
      boundCountV92: _boundCount,
      uniqueWithFull,
      uniqueTotal: uniqueGens.length,
      heroicWithFull,
      heroicTotal: heroicGens.length,
      totalFullBodyPortraits: uniqueWithFull + heroicWithFull
    };
  }

  function getTelemetry() {
    const rep = getCoverageReport();
    return {
      version: VERSION,
      mounted: _mounted,
      microAllowed: MICRO_ALLOWED,
      boundCountV92: _boundCount,
      heroicWithFull: rep.heroicWithFull,
      totalFullBodyPortraits: rep.totalFullBodyPortraits
    };
  }

  function mount() {
    const res = bindAllV92();
    _mounted = true;
    return res;
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => { try { mount(); } catch (_) {} });
    } else {
      try { mount(); } catch (_) {}
    }
  }

  return {
    version: VERSION,
    MICRO_ALLOWED,
    HEROIC_FULLBODY_20_V92,
    getFullBodyPath,
    bindAllV92,
    getCoverageReport,
    getTelemetry,
    mount
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KHeroicFullBodyV92 = TW3KHeroicFullBodyV92;
}
