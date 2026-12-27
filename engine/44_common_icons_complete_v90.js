/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 90 (v90.0)
 * Complete 20/20 (100%) Common Ancillary 2K Icons (6 Wep / 4 Arm / 4 Mnt / 4 Fol / 2 Acc)
 * GRAND MILESTONE: 120/120 (100%) Dedicated 1-of-1 Ancillary 2K Icons!
 *   38/38 Unique + 38/38 Exceptional + 24/24 Refined + 20/20 Common = 120/120
 * Hard Rule: MICRO_ALLOWED = false
 * ============================================================================ */

const TW3KCommonCompleteV90 = (() => {
  'use strict';

  const VERSION = '90.0';
  const MICRO_ALLOWED = false;

  // Final 20 Dedicated 2K Common Ancillary Icons
  const COMMON_ICONS_20_V90 = {
    // 6 Weapons
    wep_com_dao:       'assets/ancillaries/com_wep_com_dao.webp',
    wep_com_kiem:      'assets/ancillaries/com_wep_com_kiem.webp',
    wep_com_thuong:    'assets/ancillaries/com_wep_com_thuong.webp',
    wep_com_loan:      'assets/ancillaries/com_wep_com_loan.webp',
    wep_com_cung:      'assets/ancillaries/com_wep_com_cung.webp',
    wep_com_truong:    'assets/ancillaries/com_wep_com_truong.webp',
    // 4 Armours
    arm_com_thiet:     'assets/ancillaries/com_arm_com_thiet.webp',
    arm_com_bi:        'assets/ancillaries/com_arm_com_bi.webp',
    arm_com_vai:       'assets/ancillaries/com_arm_com_vai.webp',
    arm_com_dong:      'assets/ancillaries/com_arm_com_dong.webp',
    // 4 Mounts
    mnt_com_ky:        'assets/ancillaries/com_mnt_com_ky.webp',
    mnt_com_la:        'assets/ancillaries/com_mnt_com_la.webp',
    mnt_com_thao:      'assets/ancillaries/com_mnt_com_thao.webp',
    mnt_com_xe:        'assets/ancillaries/com_mnt_com_xe.webp',
    // 4 Followers
    fol_com_linh_hieu: 'assets/ancillaries/com_fol_com_linh_hieu.webp',
    fol_com_tho_ren:   'assets/ancillaries/com_fol_com_tho_ren.webp',
    fol_com_thao_duoc: 'assets/ancillaries/com_fol_com_thao_duoc.webp',
    fol_com_thu_lai:   'assets/ancillaries/com_fol_com_thu_lai.webp',
    // 2 Accessories
    acc_com_dong_kinh: 'assets/ancillaries/com_acc_com_dong_kinh.webp',
    acc_com_truc_gian: 'assets/ancillaries/com_acc_com_truc_gian.webp'
  };

  let _mounted = false;
  let _boundCount = 0;

  function getIcon(ancId) {
    return COMMON_ICONS_20_V90[ancId] || null;
  }

  function bindAllV90() {
    let count = 0;

    // 1. Register into v82 registry so resolveAncillaryIcon returns dedicated 2K icons
    if (typeof TW3KAssetsCompleteV82 !== 'undefined' && TW3KAssetsCompleteV82.LEGENDARY_ANCILLARY_ICONS_V82) {
      Object.assign(TW3KAssetsCompleteV82.LEGENDARY_ANCILLARY_ICONS_V82, COMMON_ICONS_20_V90);
    }

    // 2. Bind directly onto ANCILLARIES
    if (typeof ANCILLARIES !== 'undefined' && ANCILLARIES) {
      for (const [aid, iconPath] of Object.entries(COMMON_ICONS_20_V90)) {
        if (ANCILLARIES[aid]) {
          ANCILLARIES[aid].icon = iconPath;
          ANCILLARIES[aid].img = iconPath;
          ANCILLARIES[aid].iconSource = 'common_2k_v90';
          count++;
        }
      }
    }

    _boundCount = count;
    return {
      ok: true,
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      commonIconsBound: count
    };
  }

  function getCoverageReport() {
    const ancEntries = (typeof ANCILLARIES !== 'undefined' && ANCILLARIES) ? Object.entries(ANCILLARIES) : [];
    const uniqueAncs = ancEntries.filter(([, a]) => (a.rarity || a.tier) === 'unique');
    const exceptionalAncs = ancEntries.filter(([, a]) => (a.rarity || a.tier) === 'exceptional');
    const refinedAncs = ancEntries.filter(([, a]) => (a.rarity || a.tier) === 'refined');
    const commonAncs = ancEntries.filter(([, a]) => (a.rarity || a.tier) === 'common');

    const dedicatedUnique = uniqueAncs.filter(([, a]) => String(a.icon || '').includes('relic_')).length;
    const dedicatedExceptional = exceptionalAncs.filter(([, a]) => String(a.icon || '').includes('exc_')).length;
    const dedicatedRefined = refinedAncs.filter(([, a]) => String(a.icon || '').includes('ref_')).length;
    const dedicatedCommon = commonAncs.filter(([, a]) => String(a.icon || '').includes('com_')).length;
    const commonMissing = commonAncs.length - dedicatedCommon;
    const totalDedicated = dedicatedUnique + dedicatedExceptional + dedicatedRefined + dedicatedCommon;

    return {
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      newCommonIconsV90: Object.keys(COMMON_ICONS_20_V90).length,
      boundCountV90: _boundCount,
      uniqueTotal: uniqueAncs.length,
      dedicatedUnique,
      exceptionalTotal: exceptionalAncs.length,
      dedicatedExceptional,
      refinedTotal: refinedAncs.length,
      dedicatedRefined,
      commonTotal: commonAncs.length,
      dedicatedCommon,
      commonMissing,
      commonCoveragePct: commonAncs.length ? Math.round((dedicatedCommon / commonAncs.length) * 100) : 0,
      totalDedicatedAncillaryIcons: totalDedicated,
      ancillariesTotal: ancEntries.length,
      fullArmoryCoveragePct: ancEntries.length ? Math.round((totalDedicated / ancEntries.length) * 100) : 0
    };
  }

  function getTelemetry() {
    const rep = getCoverageReport();
    return {
      version: VERSION,
      mounted: _mounted,
      microAllowed: MICRO_ALLOWED,
      boundCountV90: _boundCount,
      dedicatedCommon: rep.dedicatedCommon,
      totalDedicatedAncillaryIcons: rep.totalDedicatedAncillaryIcons,
      fullArmoryCoveragePct: rep.fullArmoryCoveragePct
    };
  }

  function mount() {
    const res = bindAllV90();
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
    COMMON_ICONS_20_V90,
    getIcon,
    bindAllV90,
    getCoverageReport,
    getTelemetry,
    mount
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KCommonCompleteV90 = TW3KCommonCompleteV90;
}
