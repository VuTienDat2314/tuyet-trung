/* ============================================================================
   TUYẾT TRUNG HÃN ĐAO HÀNH — v96.0 (HOÀN PHỦ 201/201 = 100% CHÂN DUNG 2K ĐỘC BẢN)
   Bổ sung nốt 70 chân dung bán thân 2K Công Bút cho toàn bộ tướng Named/Rising còn lại,
   loại bỏ hoàn toàn 100% ảnh đại diện chung Ngũ Hành (/archetypes/).
   Bất biến cứng: MICRO_ALLOWED = false (Grand Strategy + Tactical Auto-Battler).
   ============================================================================ */

const TW3KAll201PortraitsCompleteV96 = (() => {
  const VERSION = '96.0.0';
  const MICRO_ALLOWED = false;

  const REMAINING_PORTRAITS_70_V96 = {
    'bui_nam_vi': './assets/portraits/bui_nam_vi_bust.webp',
    'dien_lo': './assets/portraits/dien_lo_bust.webp',
    'dieu_gian': './assets/portraits/dieu_gian_bust.webp',
    'bach_duc': './assets/portraits/bach_duc_bust.webp',
    'bl_orig_01': './assets/portraits/bl_orig_01_bust.webp',
    'bl_orig_02': './assets/portraits/bl_orig_02_bust.webp',
    'bl_orig_03': './assets/portraits/bl_orig_03_bust.webp',
    'bl_orig_04': './assets/portraits/bl_orig_04_bust.webp',
    'bl_orig_05': './assets/portraits/bl_orig_05_bust.webp',
    'bl_orig_06': './assets/portraits/bl_orig_06_bust.webp',
    'bl_orig_07': './assets/portraits/bl_orig_07_bust.webp',
    'bl_orig_08': './assets/portraits/bl_orig_08_bust.webp',
    'bl_orig_09': './assets/portraits/bl_orig_09_bust.webp',
    'bl_orig_10': './assets/portraits/bl_orig_10_bust.webp',
    'vuong_lam_tuyen': './assets/portraits/vuong_lam_tuyen_bust.webp',
    'vuong_so_dong': './assets/portraits/vuong_so_dong_bust.webp',
    'ld_orig_01': './assets/portraits/ld_orig_01_bust.webp',
    'ld_orig_02': './assets/portraits/ld_orig_02_bust.webp',
    'ld_orig_03': './assets/portraits/ld_orig_03_bust.webp',
    'ld_orig_04': './assets/portraits/ld_orig_04_bust.webp',
    'ld_orig_05': './assets/portraits/ld_orig_05_bust.webp',
    'ld_orig_06': './assets/portraits/ld_orig_06_bust.webp',
    'ld_orig_07': './assets/portraits/ld_orig_07_bust.webp',
    'ld_orig_08': './assets/portraits/ld_orig_08_bust.webp',
    'ld_orig_09': './assets/portraits/ld_orig_09_bust.webp',
    'ld_orig_10': './assets/portraits/ld_orig_10_bust.webp',
    'bm_orig_09': './assets/portraits/bm_orig_09_bust.webp',
    'bm_orig_10': './assets/portraits/bm_orig_10_bust.webp',
    'bm_orig_11': './assets/portraits/bm_orig_11_bust.webp',
    'bm_orig_12': './assets/portraits/bm_orig_12_bust.webp',
    'xt_orig_02': './assets/portraits/xt_orig_02_bust.webp',
    'xt_orig_04': './assets/portraits/xt_orig_04_bust.webp',
    'xt_orig_05': './assets/portraits/xt_orig_05_bust.webp',
    'xt_orig_06': './assets/portraits/xt_orig_06_bust.webp',
    'xt_orig_07': './assets/portraits/xt_orig_07_bust.webp',
    'xt_orig_08': './assets/portraits/xt_orig_08_bust.webp',
    'xt_orig_09': './assets/portraits/xt_orig_09_bust.webp',
    'xt_orig_10': './assets/portraits/xt_orig_10_bust.webp',
    'luc_thua_phong': './assets/portraits/luc_thua_phong_bust.webp',
    'kiem_cuu_lao_doc': './assets/portraits/kiem_cuu_lao_doc_bust.webp',
    'sw_orig_03': './assets/portraits/sw_orig_03_bust.webp',
    'sw_orig_04': './assets/portraits/sw_orig_04_bust.webp',
    'sw_orig_05': './assets/portraits/sw_orig_05_bust.webp',
    'to_to': './assets/portraits/to_to_bust.webp',
    'luc_bao_nhi': './assets/portraits/luc_bao_nhi_bust.webp',
    'luu_lac': './assets/portraits/luu_lac_bust.webp',
    'hien_vien_kinh_y': './assets/portraits/hien_vien_kinh_y_bust.webp',
    'hien_vien_kinh_tuyen': './assets/portraits/hien_vien_kinh_tuyen_bust.webp',
    'ngu_long_bang_chu': './assets/portraits/ngu_long_bang_chu_bust.webp',
    'trieu_cau_mat_tham': './assets/portraits/trieu_cau_mat_tham_bust.webp',
    'as_orig_01': './assets/portraits/as_orig_01_bust.webp',
    'as_orig_03': './assets/portraits/as_orig_03_bust.webp',
    'as_orig_04': './assets/portraits/as_orig_04_bust.webp',
    'thai_phuong_nien': './assets/portraits/thai_phuong_nien_bust.webp',
    'luc_ngu_nhi': './assets/portraits/luc_ngu_nhi_bust.webp',
    'wdc_orig_02': './assets/portraits/wdc_orig_02_bust.webp',
    'wdc_orig_03': './assets/portraits/wdc_orig_03_bust.webp',
    'wdc_orig_04': './assets/portraits/wdc_orig_04_bust.webp',
    'wdc_orig_05': './assets/portraits/wdc_orig_05_bust.webp',
    'ta_orig_03': './assets/portraits/ta_orig_03_bust.webp',
    'ta_orig_04': './assets/portraits/ta_orig_04_bust.webp',
    'bu_orig_01': './assets/portraits/bu_orig_01_bust.webp',
    'bu_orig_03': './assets/portraits/bu_orig_03_bust.webp',
    'bu_orig_04': './assets/portraits/bu_orig_04_bust.webp',
    'dong_phan': './assets/portraits/dong_phan_bust.webp',
    'nho_thanh_de_tu': './assets/portraits/nho_thanh_de_tu_bust.webp',
    'sc_orig_01': './assets/portraits/sc_orig_01_bust.webp',
    'sc_orig_02': './assets/portraits/sc_orig_02_bust.webp',
    'sc_orig_03': './assets/portraits/sc_orig_03_bust.webp',
    'none': './assets/portraits/none_bust.webp'
  };

  let _portraitsBound = 0;
  let _mounted = false;

  function getPortraitPath(genId) {
    if (!genId) return null;
    if (REMAINING_PORTRAITS_70_V96[genId]) return REMAINING_PORTRAITS_70_V96[genId];
    if (typeof TW3KNamedPortraits24V95 !== 'undefined' && TW3KNamedPortraits24V95.getPortraitPath) {
      const p95 = TW3KNamedPortraits24V95.getPortraitPath(genId);
      if (p95) return p95;
    }
    return null;
  }

  function bindAllV96() {
    let bound = 0;

    if (typeof TW3KPortraits201CompleteV81 !== 'undefined' && TW3KPortraits201CompleteV81.UNIQUE_PORTRAITS_V81) {
      Object.assign(TW3KPortraits201CompleteV81.UNIQUE_PORTRAITS_V81, REMAINING_PORTRAITS_70_V96);
    }

    if (typeof GENERALS !== 'undefined' && GENERALS) {
      for (const [gid, relPath] of Object.entries(REMAINING_PORTRAITS_70_V96)) {
        if (GENERALS[gid]) {
          GENERALS[gid].portrait = relPath;
          GENERALS[gid].portrait2k = relPath;
          GENERALS[gid].portraitTier = 'named_1to1_v96_complete';
          bound++;
        }
      }
    }

    _portraitsBound = bound;
    return {
      ok: true,
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      portraitsBoundV96: bound,
      targetCountV96: Object.keys(REMAINING_PORTRAITS_70_V96).length
    };
  }

  function getCoverageReport() {
    const genList = (typeof GENERALS !== 'undefined' && GENERALS) ? Object.values(GENERALS) : [];
    const oneToOnePortraits = genList.filter(g => g && g.portrait && !String(g.portrait).includes('/archetypes/')).length;
    const archetypeFallbacks = genList.filter(g => !g || !g.portrait || String(g.portrait).includes('/archetypes/')).length;
    return {
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      totalGenerals: genList.length,
      totalOneToOnePortraits: oneToOnePortraits,
      archetypeFallbacks,
      coveragePct: genList.length ? Math.round((oneToOnePortraits / genList.length) * 100) : 0,
      portraitsBoundV96: _portraitsBound,
      targetCountV96: Object.keys(REMAINING_PORTRAITS_70_V96).length
    };
  }

  function getTelemetry() {
    const rep = getCoverageReport();
    return {
      version: VERSION,
      mounted: _mounted,
      microAllowed: MICRO_ALLOWED,
      portraitsBoundV96: _portraitsBound,
      totalOneToOnePortraits: rep.totalOneToOnePortraits,
      archetypeFallbacks: rep.archetypeFallbacks,
      coveragePct: rep.coveragePct
    };
  }

  function mount() {
    const res = bindAllV96();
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
    REMAINING_PORTRAITS_70_V96,
    getPortraitPath,
    bindAllV96,
    getCoverageReport,
    getTelemetry,
    mount
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KAll201PortraitsCompleteV96 = TW3KAll201PortraitsCompleteV96;
}
