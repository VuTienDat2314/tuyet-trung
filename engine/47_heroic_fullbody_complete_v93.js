/* ============================================================================
   TUYẾT TRUNG HÃN ĐAO HÀNH — v93.0 (HOÀN PHỦ 37 CHÂN DUNG TOÀN THÂN 2K HEROIC)
   Hoàn thiện 58/58 (100%) Heroic + 48/48 (100%) Unique = 106 chân dung toàn thân 2K.
   Bất biến cứng: MICRO_ALLOWED = false (Grand Strategy + Tactical Auto-Battler).
   ============================================================================ */

const TW3KHeroicFullBodyCompleteV93 = (() => {
  const VERSION = '93.0.0';
  const MICRO_ALLOWED = false;

  const HEROIC_FULLBODY_37_V93 = {
    'hau_tong_tuong': './assets/portraits/hau_tong_tuong_full.webp',
    'te_duong_quoc': './assets/portraits/te_duong_quoc_full.webp',
    'tu_bac_chi': './assets/portraits/tu_bac_chi_full.webp',
    'tu_chi_ho': './assets/portraits/tu_chi_ho_full.webp',
    'hong_thu': './assets/portraits/hong_thu_full.webp',
    'ngu_au_vi': './assets/portraits/ngu_au_vi_full.webp',
    'dien_hung': './assets/portraits/dien_hung_full.webp',
    'trieu_trien': './assets/portraits/trieu_trien_full.webp',
    'nguyen_ban_khe': './assets/portraits/nguyen_ban_khe_full.webp',
    'trieu_hanh': './assets/portraits/trieu_hanh_full.webp',
    'trieu_tuan': './assets/portraits/trieu_tuan_full.webp',
    'lu_thang_tuong': './assets/portraits/lu_thang_tuong_full.webp',
    'nguy_thuc_duong': './assets/portraits/nguy_thuc_duong_full.webp',
    'luu_ni_khanh': './assets/portraits/luu_ni_khanh_full.webp',
    'tuong_co': './assets/portraits/tuong_co_full.webp',
    'bac_mang_quoc_su': './assets/portraits/bac_mang_quoc_su_full.webp',
    'bm_orig_04': './assets/portraits/bm_orig_04_full.webp',
    'ly_mat_bat': './assets/portraits/ly_mat_bat_full.webp',
    'tran_vong': './assets/portraits/tran_vong_full.webp',
    'tong_niem_khanh': './assets/portraits/tong_niem_khanh_full.webp',
    'hien_vien_thanh_phong': './assets/portraits/hien_vien_thanh_phong_full.webp',
    'luu_tung_dao': './assets/portraits/luu_tung_dao_full.webp',
    'ngo_nam_bac': './assets/portraits/ngo_nam_bac_full.webp',
    'tuy_chau_cong_chua': './assets/portraits/tuy_chau_cong_chua_full.webp',
    'lu_van_truong': './assets/portraits/lu_van_truong_full.webp',
    'vuong_tieu_binh': './assets/portraits/vuong_tieu_binh_full.webp',
    'so_cuong_no': './assets/portraits/so_cuong_no_full.webp',
    'sw_orig_02': './assets/portraits/sw_orig_02_full.webp',
    'thu_tu': './assets/portraits/thu_tu_full.webp',
    'nhi_doa': './assets/portraits/nhi_doa_full.webp',
    'quy_dien_thich_khach': './assets/portraits/quy_dien_thich_khach_full.webp',
    'as_orig_02': './assets/portraits/as_orig_02_full.webp',
    'ta_tay_lau': './assets/portraits/ta_tay_lau_full.webp',
    'trieu_ngoc_dai': './assets/portraits/trieu_ngoc_dai_full.webp',
    'kho_hanh_tang': './assets/portraits/kho_hanh_tang_full.webp',
    'ly_cong_bat': './assets/portraits/ly_cong_bat_full.webp',
    'tran_tich': './assets/portraits/tran_tich_full.webp'
  };

  let _boundCount = 0;
  let _mounted = false;

  function getFullBodyPath(genId) {
    if (!genId) return null;
    if (HEROIC_FULLBODY_37_V93[genId]) return HEROIC_FULLBODY_37_V93[genId];
    if (typeof TW3KHeroicFullBodyV92 !== 'undefined' && TW3KHeroicFullBodyV92.getFullBodyPath) {
      const p92 = TW3KHeroicFullBodyV92.getFullBodyPath(genId);
      if (p92) return p92;
    }
    if (typeof TW3KUniqueFullBodyExceptionalV87 !== 'undefined' && TW3KUniqueFullBodyExceptionalV87.getFullBodyPath) {
      return TW3KUniqueFullBodyExceptionalV87.getFullBodyPath(genId);
    }
    return null;
  }

  function bindAllV93() {
    let count = 0;

    if (typeof TW3KArtPackV57 !== 'undefined' && TW3KArtPackV57 && TW3KArtPackV57.HERO_FULLBODY) {
      Object.assign(TW3KArtPackV57.HERO_FULLBODY, HEROIC_FULLBODY_37_V93);
    }

    if (typeof GENERALS !== 'undefined' && GENERALS) {
      for (const [gid, relPath] of Object.entries(HEROIC_FULLBODY_37_V93)) {
        if (GENERALS[gid]) {
          GENERALS[gid].portraitFull = relPath;
          GENERALS[gid].fullPortrait = relPath;
          GENERALS[gid].fullPortraitTier = 'heroic_full_2k_v93';
          count++;
        }
      }
    }

    _boundCount = count;
    return {
      ok: true,
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      boundCountV93: count,
      targetCountV93: Object.keys(HEROIC_FULLBODY_37_V93).length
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
      targetCountV93: Object.keys(HEROIC_FULLBODY_37_V93).length,
      boundCountV93: _boundCount,
      uniqueWithFull,
      uniqueTotal: uniqueGens.length,
      heroicWithFull,
      heroicTotal: heroicGens.length,
      heroicCoveragePct: heroicGens.length ? Math.round((heroicWithFull / heroicGens.length) * 100) : 0,
      totalFullBodyPortraits: uniqueWithFull + heroicWithFull
    };
  }

  function getTelemetry() {
    const rep = getCoverageReport();
    return {
      version: VERSION,
      mounted: _mounted,
      microAllowed: MICRO_ALLOWED,
      boundCountV93: _boundCount,
      heroicWithFull: rep.heroicWithFull,
      heroicTotal: rep.heroicTotal,
      heroicCoveragePct: rep.heroicCoveragePct,
      totalFullBodyPortraits: rep.totalFullBodyPortraits
    };
  }

  function mount() {
    const res = bindAllV93();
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
    HEROIC_FULLBODY_37_V93,
    getFullBodyPath,
    bindAllV93,
    getCoverageReport,
    getTelemetry,
    mount
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KHeroicFullBodyCompleteV93 = TW3KHeroicFullBodyCompleteV93;
}
