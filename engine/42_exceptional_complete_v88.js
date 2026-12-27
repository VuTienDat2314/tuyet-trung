/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 88 (v88.0)
 * Complete 38/38 (100%) Exceptional Ancillary 2K Icons (+14 remaining items)
 * Total 1-of-1 Dedicated Ancillary Icons: 38/38 Unique + 38/38 Exceptional = 76/120
 * Hard Rule: MICRO_ALLOWED = false
 * ============================================================================ */

const TW3KExceptionalCompleteV88 = (() => {
  'use strict';

  const VERSION = '88.0';
  const MICRO_ALLOWED = false;

  // Final 14 Dedicated 2K Exceptional Ancillary Icons (4 Wep / 3 Arm / 2 Mnt / 3 Fol / 2 Acc)
  const EXCEPTIONAL_ICONS_14_V88 = {
    // 4 Weapons
    wep_ex_thanh_suong:    'assets/ancillaries/exc_wep_ex_thanh_suong.webp',
    wep_ex_cuu_hoan:       'assets/ancillaries/exc_wep_ex_cuu_hoan.webp',
    wep_ex_bach_vu_cung:   'assets/ancillaries/exc_wep_ex_bach_vu_cung.webp',
    wep_ex_o_kim_thuong:   'assets/ancillaries/exc_wep_ex_o_kim_thuong.webp',
    // 3 Armours
    arm_ex_thanh_y:        'assets/ancillaries/exc_arm_ex_thanh_y.webp',
    arm_ex_bach_ho_bi:     'assets/ancillaries/exc_arm_ex_bach_ho_bi.webp',
    arm_ex_tay_so_bao:     'assets/ancillaries/exc_arm_ex_tay_so_bao.webp',
    // 2 Mounts
    mnt_ex_thanh_thong:    'assets/ancillaries/exc_mnt_ex_thanh_thong.webp',
    mnt_ex_hoang_phieu:    'assets/ancillaries/exc_mnt_ex_hoang_phieu.webp',
    // 3 Followers
    fol_ex_tang_binh:      'assets/ancillaries/exc_fol_ex_tang_binh.webp',
    fol_ex_tham_quan:      'assets/ancillaries/exc_fol_ex_tham_quan.webp',
    fol_ex_ky_hieu:        'assets/ancillaries/exc_fol_ex_ky_hieu.webp',
    // 2 Accessories
    acc_ex_kiem_tam_thach: 'assets/ancillaries/exc_acc_ex_kiem_tam_thach.webp',
    acc_ex_hoa_cong_do:    'assets/ancillaries/exc_acc_ex_hoa_cong_do.webp'
  };

  let _mounted = false;
  let _boundCount = 0;

  function getIcon(ancId) {
    return EXCEPTIONAL_ICONS_14_V88[ancId] || null;
  }

  function bindAllV88() {
    let count = 0;

    // 1. Register into v82 registry so resolveAncillaryIcon returns dedicated 2K icons
    if (typeof TW3KAssetsCompleteV82 !== 'undefined' && TW3KAssetsCompleteV82.LEGENDARY_ANCILLARY_ICONS_V82) {
      Object.assign(TW3KAssetsCompleteV82.LEGENDARY_ANCILLARY_ICONS_V82, EXCEPTIONAL_ICONS_14_V88);
    }

    // 2. Bind directly onto ANCILLARIES
    if (typeof ANCILLARIES !== 'undefined' && ANCILLARIES) {
      for (const [aid, iconPath] of Object.entries(EXCEPTIONAL_ICONS_14_V88)) {
        if (ANCILLARIES[aid]) {
          ANCILLARIES[aid].icon = iconPath;
          ANCILLARIES[aid].img = iconPath;
          ANCILLARIES[aid].iconSource = 'exceptional_2k_v88';
          count++;
        }
      }
    }

    _boundCount = count;
    return {
      ok: true,
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      newExceptionalIconsBound: count
    };
  }

  function getCoverageReport() {
    const ancEntries = (typeof ANCILLARIES !== 'undefined' && ANCILLARIES) ? Object.entries(ANCILLARIES) : [];
    const uniqueAncs = ancEntries.filter(([, a]) => (a.rarity || a.tier) === 'unique');
    const exceptionalAncs = ancEntries.filter(([, a]) => (a.rarity || a.tier) === 'exceptional');

    const dedicatedUnique = uniqueAncs.filter(([, a]) => String(a.icon || '').includes('relic_')).length;
    const dedicatedExceptional = exceptionalAncs.filter(([, a]) => String(a.icon || '').includes('exc_')).length;
    const exceptionalMissing = exceptionalAncs.length - dedicatedExceptional;

    return {
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      newExceptionalIconsV88: Object.keys(EXCEPTIONAL_ICONS_14_V88).length,
      boundCountV88: _boundCount,
      uniqueTotal: uniqueAncs.length,
      dedicatedUnique,
      exceptionalTotal: exceptionalAncs.length,
      dedicatedExceptional,
      exceptionalMissing,
      exceptionalCoveragePct: exceptionalAncs.length ? Math.round((dedicatedExceptional / exceptionalAncs.length) * 100) : 0,
      totalDedicatedTopTierIcons: dedicatedUnique + dedicatedExceptional,
      ancillariesTotal: ancEntries.length
    };
  }

  function getTelemetry() {
    const rep = getCoverageReport();
    return {
      version: VERSION,
      mounted: _mounted,
      microAllowed: MICRO_ALLOWED,
      boundCountV88: _boundCount,
      dedicatedExceptional: rep.dedicatedExceptional,
      exceptionalCoveragePct: rep.exceptionalCoveragePct,
      totalDedicatedTopTierIcons: rep.totalDedicatedTopTierIcons
    };
  }

  function mount() {
    const res = bindAllV88();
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
    EXCEPTIONAL_ICONS_14_V88,
    getIcon,
    bindAllV88,
    getCoverageReport,
    getTelemetry,
    mount
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KExceptionalCompleteV88 = TW3KExceptionalCompleteV88;
}
