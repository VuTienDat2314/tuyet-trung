/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 89 (v89.0)
 * Complete 24/24 (100%) Refined Ancillary 2K Icons (6 Wep / 6 Arm / 4 Mnt / 4 Fol / 4 Acc)
 * Total 1-of-1 Dedicated Ancillary Icons:
 *   38/38 Unique + 38/38 Exceptional + 24/24 Refined = 100/120 (83.3%)
 * Hard Rule: MICRO_ALLOWED = false
 * ============================================================================ */

const TW3KRefinedCompleteV89 = (() => {
  'use strict';

  const VERSION = '89.0';
  const MICRO_ALLOWED = false;

  // All 24 Dedicated 2K Refined Ancillary Icons
  const REFINED_ICONS_24_V89 = {
    // 6 Weapons
    wep_ref_tinh_cuong:  'assets/ancillaries/ref_wep_ref_tinh_cuong.webp',
    wep_ref_truong_kiem: 'assets/ancillaries/ref_wep_ref_truong_kiem.webp',
    wep_ref_ky_thuong:   'assets/ancillaries/ref_wep_ref_ky_thuong.webp',
    wep_ref_phu_viet:    'assets/ancillaries/ref_wep_ref_phu_viet.webp',
    wep_ref_cung_sat:    'assets/ancillaries/ref_wep_ref_cung_sat.webp',
    wep_ref_thiet_gian:  'assets/ancillaries/ref_wep_ref_thiet_gian.webp',
    // 6 Armours
    arm_ref_linh_giap:   'assets/ancillaries/ref_arm_ref_linh_giap.webp',
    arm_ref_ky_giap:     'assets/ancillaries/ref_arm_ref_ky_giap.webp',
    arm_ref_quan_bao:    'assets/ancillaries/ref_arm_ref_quan_bao.webp',
    arm_ref_da_giap:     'assets/ancillaries/ref_arm_ref_da_giap.webp',
    arm_ref_muu_si:      'assets/ancillaries/ref_arm_ref_muu_si.webp',
    arm_ref_bac_mang:    'assets/ancillaries/ref_arm_ref_bac_mang.webp',
    // 4 Mounts
    mnt_ref_bac_ma:      'assets/ancillaries/ref_mnt_ref_bac_ma.webp',
    mnt_ref_quan_ma:     'assets/ancillaries/ref_mnt_ref_quan_ma.webp',
    mnt_ref_bach_ma:     'assets/ancillaries/ref_mnt_ref_bach_ma.webp',
    mnt_ref_hong_ma:     'assets/ancillaries/ref_mnt_ref_hong_ma.webp',
    // 4 Followers
    fol_ref_thu_dong:    'assets/ancillaries/ref_fol_ref_thu_dong.webp',
    fol_ref_than_ve:     'assets/ancillaries/ref_fol_ref_than_ve.webp',
    fol_ref_trinh_sat:   'assets/ancillaries/ref_fol_ref_trinh_sat.webp',
    fol_ref_tai_chinh:   'assets/ancillaries/ref_fol_ref_tai_chinh.webp',
    // 4 Accessories
    acc_ref_ngoc_an:     'assets/ancillaries/ref_acc_ref_ngoc_an.webp',
    acc_ref_sa_ban_do:   'assets/ancillaries/ref_acc_ref_sa_ban_do.webp',
    acc_ref_ho_tam_phu:  'assets/ancillaries/ref_acc_ref_ho_tam_phu.webp',
    acc_ref_tuu_ho_lo:   'assets/ancillaries/ref_acc_ref_tuu_ho_lo.webp'
  };

  let _mounted = false;
  let _boundCount = 0;

  function getIcon(ancId) {
    return REFINED_ICONS_24_V89[ancId] || null;
  }

  function bindAllV89() {
    let count = 0;

    // 1. Register into v82 registry so resolveAncillaryIcon returns dedicated 2K icons
    if (typeof TW3KAssetsCompleteV82 !== 'undefined' && TW3KAssetsCompleteV82.LEGENDARY_ANCILLARY_ICONS_V82) {
      Object.assign(TW3KAssetsCompleteV82.LEGENDARY_ANCILLARY_ICONS_V82, REFINED_ICONS_24_V89);
    }

    // 2. Bind directly onto ANCILLARIES
    if (typeof ANCILLARIES !== 'undefined' && ANCILLARIES) {
      for (const [aid, iconPath] of Object.entries(REFINED_ICONS_24_V89)) {
        if (ANCILLARIES[aid]) {
          ANCILLARIES[aid].icon = iconPath;
          ANCILLARIES[aid].img = iconPath;
          ANCILLARIES[aid].iconSource = 'refined_2k_v89';
          count++;
        }
      }
    }

    _boundCount = count;
    return {
      ok: true,
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      refinedIconsBound: count
    };
  }

  function getCoverageReport() {
    const ancEntries = (typeof ANCILLARIES !== 'undefined' && ANCILLARIES) ? Object.entries(ANCILLARIES) : [];
    const uniqueAncs = ancEntries.filter(([, a]) => (a.rarity || a.tier) === 'unique');
    const exceptionalAncs = ancEntries.filter(([, a]) => (a.rarity || a.tier) === 'exceptional');
    const refinedAncs = ancEntries.filter(([, a]) => (a.rarity || a.tier) === 'refined');

    const dedicatedUnique = uniqueAncs.filter(([, a]) => String(a.icon || '').includes('relic_')).length;
    const dedicatedExceptional = exceptionalAncs.filter(([, a]) => String(a.icon || '').includes('exc_')).length;
    const dedicatedRefined = refinedAncs.filter(([, a]) => String(a.icon || '').includes('ref_')).length;
    const refinedMissing = refinedAncs.length - dedicatedRefined;

    return {
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      newRefinedIconsV89: Object.keys(REFINED_ICONS_24_V89).length,
      boundCountV89: _boundCount,
      uniqueTotal: uniqueAncs.length,
      dedicatedUnique,
      exceptionalTotal: exceptionalAncs.length,
      dedicatedExceptional,
      refinedTotal: refinedAncs.length,
      dedicatedRefined,
      refinedMissing,
      refinedCoveragePct: refinedAncs.length ? Math.round((dedicatedRefined / refinedAncs.length) * 100) : 0,
      totalDedicatedAncillaryIcons: dedicatedUnique + dedicatedExceptional + dedicatedRefined,
      ancillariesTotal: ancEntries.length
    };
  }

  function getTelemetry() {
    const rep = getCoverageReport();
    return {
      version: VERSION,
      mounted: _mounted,
      microAllowed: MICRO_ALLOWED,
      boundCountV89: _boundCount,
      dedicatedRefined: rep.dedicatedRefined,
      refinedCoveragePct: rep.refinedCoveragePct,
      totalDedicatedAncillaryIcons: rep.totalDedicatedAncillaryIcons
    };
  }

  function mount() {
    const res = bindAllV89();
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
    REFINED_ICONS_24_V89,
    getIcon,
    bindAllV89,
    getCoverageReport,
    getTelemetry,
    mount
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KRefinedCompleteV89 = TW3KRefinedCompleteV89;
}
