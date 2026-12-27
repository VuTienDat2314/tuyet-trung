/* ============================================================================
   TUYẾT TRUNG HÃN ĐAO HÀNH — v95.0 (24 CHÂN DUNG BÁN THÂN 2K TƯỚNG NAMED)
   Nâng tổng số chân dung 2K độc bản 1-1 lên 131/201 tướng (48 Unique + 58 Heroic + 25 Named).
   Bất biến cứng: MICRO_ALLOWED = false (Grand Strategy + Tactical Auto-Battler).
   ============================================================================ */

const TW3KNamedPortraits24V95 = (() => {
  const VERSION = '95.0.0';
  const MICRO_ALLOWED = false;

  const NAMED_PORTRAITS_24_V95 = {
    'thuong_hai_khach': './assets/portraits/thuong_hai_khach_bust.webp',
    'vo_de_thu_mon': './assets/portraits/vo_de_thu_mon_bust.webp',
    'mat_tong_kim_cuong': './assets/portraits/mat_tong_kim_cuong_bust.webp',
    'lan_da_ho_phap': './assets/portraits/lan_da_ho_phap_bust.webp',
    'bm_orig_02': './assets/portraits/bm_orig_02_bust.webp',
    'moc_kiem_on': './assets/portraits/moc_kiem_on_bust.webp',
    'tan_can': './assets/portraits/tan_can_bust.webp',
    'bm_orig_03': './assets/portraits/bm_orig_03_bust.webp',
    'xt_orig_03': './assets/portraits/xt_orig_03_bust.webp',
    'ta_orig_01': './assets/portraits/ta_orig_01_bust.webp',
    'uong_thuc': './assets/portraits/uong_thuc_bust.webp',
    'bm_orig_01': './assets/portraits/bm_orig_01_bust.webp',
    'bm_orig_07': './assets/portraits/bm_orig_07_bust.webp',
    'ta_orig_02': './assets/portraits/ta_orig_02_bust.webp',
    'bu_orig_02': './assets/portraits/bu_orig_02_bust.webp',
    'bm_orig_05': './assets/portraits/bm_orig_05_bust.webp',
    'bm_orig_08': './assets/portraits/bm_orig_08_bust.webp',
    'tao_dac_y': './assets/portraits/tao_dac_y_bust.webp',
    'wdc_orig_01': './assets/portraits/wdc_orig_01_bust.webp',
    'chu_khang': './assets/portraits/chu_khang_bust.webp',
    'hua_dung': './assets/portraits/hua_dung_bust.webp',
    'bm_orig_06': './assets/portraits/bm_orig_06_bust.webp',
    'xt_orig_01': './assets/portraits/xt_orig_01_bust.webp',
    'sw_orig_01': './assets/portraits/sw_orig_01_bust.webp'
  };

  let _portraitsBound = 0;
  let _mounted = false;

  function getPortraitPath(genId) {
    if (!genId) return null;
    if (NAMED_PORTRAITS_24_V95[genId]) return NAMED_PORTRAITS_24_V95[genId];
    return null;
  }

  function bindAllV95() {
    let bound = 0;

    if (typeof TW3KPortraits201CompleteV81 !== 'undefined' && TW3KPortraits201CompleteV81.UNIQUE_PORTRAITS_V81) {
      Object.assign(TW3KPortraits201CompleteV81.UNIQUE_PORTRAITS_V81, NAMED_PORTRAITS_24_V95);
    }

    if (typeof GENERALS !== 'undefined' && GENERALS) {
      for (const [gid, relPath] of Object.entries(NAMED_PORTRAITS_24_V95)) {
        if (GENERALS[gid]) {
          GENERALS[gid].portrait = relPath;
          GENERALS[gid].portrait2k = relPath;
          GENERALS[gid].portraitTier = 'named_1to1_v95';
          bound++;
        }
      }
    }

    _portraitsBound = bound;
    return {
      ok: true,
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      portraitsBoundV95: bound,
      targetCountV95: Object.keys(NAMED_PORTRAITS_24_V95).length
    };
  }

  function getCoverageReport() {
    const genList = (typeof GENERALS !== 'undefined' && GENERALS) ? Object.values(GENERALS) : [];
    const oneToOnePortraits = genList.filter(g => g && g.portrait && !String(g.portrait).includes('/archetypes/')).length;
    const namedList = genList.filter(g => g && g.tier !== 'unique' && g.tier !== 'heroic');
    const namedOneToOne = namedList.filter(g => g.portrait && !String(g.portrait).includes('/archetypes/')).length;
    return {
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      totalGenerals: genList.length,
      totalOneToOnePortraits: oneToOnePortraits,
      namedOneToOne,
      namedTotal: namedList.length,
      portraitsBoundV95: _portraitsBound,
      targetCountV95: Object.keys(NAMED_PORTRAITS_24_V95).length
    };
  }

  function getTelemetry() {
    const rep = getCoverageReport();
    return {
      version: VERSION,
      mounted: _mounted,
      microAllowed: MICRO_ALLOWED,
      portraitsBoundV95: _portraitsBound,
      totalOneToOnePortraits: rep.totalOneToOnePortraits,
      namedOneToOne: rep.namedOneToOne
    };
  }

  function mount() {
    const res = bindAllV95();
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
    NAMED_PORTRAITS_24_V95,
    getPortraitPath,
    bindAllV95,
    getCoverageReport,
    getTelemetry,
    mount
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KNamedPortraits24V95 = TW3KNamedPortraits24V95;
}
