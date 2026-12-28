/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 87 (v87.0)
 * 100% Unique Full-Body 2K Portraits (+28 -> 48/48 Unique 1-of-1 *_full.webp)
 * & 24 Dedicated 2K Exceptional Ancillary Icons (8 Wep / 5 Arm / 4 Mnt / 3 Fol / 4 Acc)
 * Hard Rule: MICRO_ALLOWED = false
 * ============================================================================ */

const TW3KUniqueFullBodyExceptionalV87 = (() => {
  'use strict';

  const VERSION = '87.0';
  const MICRO_ALLOWED = false;

  // 28 newly generated 2K Gongbi & Sumi-e Full-Body Portraits completing 48/48 Unique generals
  const UNIQUE_FULLBODY_NEW_V87 = {
    tu_kieu_tre:          'assets/portraits/tu_kieu_tre_full.webp',
    diep_bach_quy:        'assets/portraits/diep_bach_quy_full.webp',
    tay_thuc_kiem_hoang:  'assets/portraits/tay_thuc_kiem_hoang_full.webp',
    dong_trac:            'assets/portraits/dong_trac_full.webp',
    tu_yen_binh:          'assets/portraits/tu_yen_binh_full.webp',
    han_dieu_tu:          'assets/portraits/han_dieu_tu_full.webp',
    yen_van_loan:         'assets/portraits/yen_van_loan_full.webp',
    lao_hoang:            'assets/portraits/lao_hoang_full.webp',
    trieu_don:            'assets/portraits/trieu_don_full.webp',
    truong_cu_loc:        'assets/portraits/truong_cu_loc_full.webp',
    duong_thai_tue:       'assets/portraits/duong_thai_tue_full.webp',
    hong_kinh_nham:       'assets/portraits/hong_kinh_nham_full.webp',
    de_ngu_hac:           'assets/portraits/de_ngu_hac_full.webp',
    mo_dung_bao_dinh:     'assets/portraits/mo_dung_bao_dinh_full.webp',
    thai_binh_lenh:       'assets/portraits/thai_binh_lenh_full.webp',
    lac_duong:            'assets/portraits/lac_duong_full.webp',
    ngo_to:               'assets/portraits/ngo_to_full.webp',
    ngo_luc_dinh:         'assets/portraits/ngo_luc_dinh_full.webp',
    te_luyen_hoa:         'assets/portraits/te_luyen_hoa_full.webp',
    hien_vien_kinh_thanh: 'assets/portraits/hien_vien_kinh_thanh_full.webp',
    trieu_tuyen_to:       'assets/portraits/trieu_tuyen_to_full.webp',
    trieu_hi_bac:         'assets/portraits/trieu_hi_bac_full.webp',
    vuong_trong_lau:      'assets/portraits/vuong_trong_lau_full.webp',
    ly_dang_tam:          'assets/portraits/ly_dang_tam_full.webp',
    long_thu_tang:        'assets/portraits/long_thu_tang_full.webp',
    te_duong_long:        'assets/portraits/te_duong_long_full.webp',
    truong_phu_dieu:      'assets/portraits/truong_phu_dieu_full.webp',
    hoang_long_si:        'assets/portraits/hoang_long_si_full.webp'
  };

  // Existing 20 Unique full-body portraits (v57 + v67) for complete 48/48 registry
  const UNIQUE_FULLBODY_EXISTING = {
    tu_phuong_nien:    'assets/portraits/xu_fengnian_full.webp',
    khuong_ne:         'assets/portraits/jiang_ni_full.webp',
    ly_thuan_cuong:    'assets/portraits/li_chungang_full.webp',
    vuong_tien_chi:    'assets/portraits/wang_xianzhi_full.webp',
    tao_truong_khanh:  'assets/portraits/cao_changqing_full.webp',
    hong_tay_tuong:    'assets/portraits/hong_xixiang_full.webp',
    thac_bat_bo_tat:   'assets/portraits/tuoba_bodhisattva_full.webp',
    tu_kieu:           'assets/portraits/tu_kieu_full.webp',
    tran_chi_bao:      'assets/portraits/tran_chi_bao_full.webp',
    tu_vi_hung:        'assets/portraits/tu_vi_hung_full.webp',
    tu_long_tuong:     'assets/portraits/tu_long_tuong_full.webp',
    ly_nghia_son:      'assets/portraits/ly_nghia_son_full.webp',
    co_kiem_duong:     'assets/portraits/co_kiem_duong_full.webp',
    dang_thai_a:       'assets/portraits/dang_thai_a_full.webp',
    nam_cung_pho_xa:   'assets/portraits/nam_cung_pho_xa_full.webp',
    hien_vien_dai_ban: 'assets/portraits/hien_vien_dai_ban_full.webp',
    tru_loc_son:       'assets/portraits/tru_loc_son_full.webp',
    vien_ta_tong:      'assets/portraits/vien_ta_tong_full.webp',
    ho_duyen_dai_quan: 'assets/portraits/ho_duyen_dai_quan_full.webp',
    dong_ban:          'assets/portraits/dong_ban_full.webp',
    thanh_dieu:        'assets/portraits/thanh_dieu_full.webp',
    mo_dung_nu_de:     'assets/portraits/mo_dung_nu_de_full.webp',
    on_hoa:            'assets/portraits/on_hoa_full.webp'
  };

  const ALL_UNIQUE_FULLBODY_V87 = Object.assign({}, UNIQUE_FULLBODY_EXISTING, UNIQUE_FULLBODY_NEW_V87);

  // 24 Dedicated 2K Exceptional Ancillary Icons across all 5 slots
  const EXCEPTIONAL_ICONS_24_V87 = {
    // 8 Weapons
    wep_ex_han_tuyet:       'assets/ancillaries/exc_wep_ex_han_tuyet.webp',
    wep_ex_long_tuyen:      'assets/ancillaries/exc_wep_ex_long_tuyen.webp',
    wep_ex_pha_giap:        'assets/ancillaries/exc_wep_ex_pha_giap.webp',
    wep_ex_huyet_lang:      'assets/ancillaries/exc_wep_ex_huyet_lang.webp',
    wep_ex_tram_ma:         'assets/ancillaries/exc_wep_ex_tram_ma.webp',
    wep_ex_ngoc_tieu:       'assets/ancillaries/exc_wep_ex_ngoc_tieu.webp',
    wep_ex_kim_cang_xu:     'assets/ancillaries/exc_wep_ex_kim_cang_xu.webp',
    wep_ex_phuong_thien:    'assets/ancillaries/exc_wep_ex_phuong_thien.webp',
    // 5 Armours
    arm_ex_son_van:         'assets/ancillaries/exc_arm_ex_son_van.webp',
    arm_ex_nguy_vu:         'assets/ancillaries/exc_arm_ex_nguy_vu.webp',
    arm_ex_phuong_vu:       'assets/ancillaries/exc_arm_ex_phuong_vu.webp',
    arm_ex_huyen_giap:      'assets/ancillaries/exc_arm_ex_huyen_giap.webp',
    arm_ex_vo_dang_bao:     'assets/ancillaries/exc_arm_ex_vo_dang_bao.webp',
    // 4 Mounts
    mnt_ex_dai_uyen:        'assets/ancillaries/exc_mnt_ex_dai_uyen.webp',
    mnt_ex_luong_chau:      'assets/ancillaries/exc_mnt_ex_luong_chau.webp',
    mnt_ex_hac_phong:       'assets/ancillaries/exc_mnt_ex_hac_phong.webp',
    mnt_ex_chien_xa:        'assets/ancillaries/exc_mnt_ex_chien_xa.webp',
    // 3 Followers
    fol_ex_quan_y:          'assets/ancillaries/exc_fol_ex_quan_y.webp',
    fol_ex_tuong_cong:      'assets/ancillaries/exc_fol_ex_tuong_cong.webp',
    fol_ex_dao_dong:        'assets/ancillaries/exc_fol_ex_dao_dong.webp',
    // 4 Accessories
    acc_ex_binh_phap_ton:   'assets/ancillaries/exc_acc_ex_binh_phap_ton.webp',
    acc_ex_ngoc_boi_long:   'assets/ancillaries/exc_acc_ex_ngoc_boi_long.webp',
    acc_ex_kim_cang_kinh:   'assets/ancillaries/exc_acc_ex_kim_cang_kinh.webp',
    acc_ex_lang_vuong_lenh: 'assets/ancillaries/exc_acc_ex_lang_vuong_lenh.webp'
  };

  let _mounted = false;
  let _fullBodiesBound = 0;
  let _exceptionalIconsBound = 0;
  let _patchedV57 = false;

  function getFullBodyPath(genId) {
    if (ALL_UNIQUE_FULLBODY_V87[genId]) {
      return './' + ALL_UNIQUE_FULLBODY_V87[genId];
    }
    return null;
  }

  function getExceptionalIcon(ancId) {
    return EXCEPTIONAL_ICONS_24_V87[ancId] || null;
  }

  function patchPortraitResolversV87() {
    if (_patchedV57) return;
    if (typeof TW3KArtPackV57 !== 'undefined' && typeof TW3KArtPackV57.getPortraitPath === 'function') {
      const prevGetPortrait = TW3KArtPackV57.getPortraitPath.bind(TW3KArtPackV57);
      TW3KArtPackV57.getPortraitPath = function patchedGetPortraitV87(genId, variant = 'bust') {
        if (variant === 'full' && ALL_UNIQUE_FULLBODY_V87[genId]) {
          return './' + ALL_UNIQUE_FULLBODY_V87[genId];
        }
        if (genId === 'tu_kieu_tre') {
          return './assets/portraits/tu_kieu_bust.webp';
        }
        return prevGetPortrait(genId, variant);
      };
      if (typeof TW3KArtPackV57.renderPortraitHtml === 'function' && !TW3KArtPackV57.__v87RenderWrapped) {
        const prevRenderPortrait = TW3KArtPackV57.renderPortraitHtml.bind(TW3KArtPackV57);
        TW3KArtPackV57.renderPortraitHtml = function patchedRenderPortraitV87(genId, size = 56, variant = 'bust') {
          const html = prevRenderPortrait(genId, size, variant);
          if (genId === 'tu_kieu_tre' && typeof html === 'string') {
            return html.replace(
              '<img ',
              '<img onerror="this.onerror=null;this.src=\'./assets/portraits/tu_kieu_bust.webp\';" '
            ).replace(
              'style="filter:',
              'style="object-fit:cover;object-position:top center;filter:'
            );
          }
          return html;
        };
        TW3KArtPackV57.__v87RenderWrapped = true;
      }
      _patchedV57 = true;
    }
    if (typeof TW3KArtExpansionV67 !== 'undefined') {
      if (TW3KArtExpansionV67.HERO_PORTRAITS_V67) {
        // Keep bust fallback pointing to existing tu_kieu_bust.webp; full variant still uses tu_kieu_tre_full.webp
        TW3KArtExpansionV67.HERO_PORTRAITS_V67.tu_kieu_tre = 'tu_kieu';
      }
      if (typeof TW3KArtExpansionV67.getHeroPortraitPath === 'function' && !TW3KArtExpansionV67.__v87Wrapped) {
        const prevHeroPath = TW3KArtExpansionV67.getHeroPortraitPath.bind(TW3KArtExpansionV67);
        TW3KArtExpansionV67.getHeroPortraitPath = function patchedHeroPathV87(genId, variant = 'bust') {
          if (genId === 'tu_kieu_tre') {
            return variant === 'full' ? './' + ALL_UNIQUE_FULLBODY_V87.tu_kieu_tre : './assets/portraits/tu_kieu_bust.webp';
          }
          return prevHeroPath(genId, variant);
        };
        TW3KArtExpansionV67.__v87Wrapped = true;
      }
    }
  }

  function bindAllV87() {
    let fBound = 0;
    let aBound = 0;

    // 1. Bind full-body portrait paths directly onto all 48 Unique GENERALS
    if (typeof GENERALS !== 'undefined' && GENERALS) {
      for (const [gid, relPath] of Object.entries(ALL_UNIQUE_FULLBODY_V87)) {
        if (GENERALS[gid]) {
          GENERALS[gid].portraitFull = relPath;
          GENERALS[gid].fullPortrait = relPath;
          if (UNIQUE_FULLBODY_NEW_V87[gid]) {
            GENERALS[gid].fullPortraitTier = 'unique_full_2k_v87';
          }
          fBound++;
        }
      }
    }

    // 2. Patch runtime portrait resolvers so Character Chamber (v60) and Faction Cards render 1-of-1 full-body
    patchPortraitResolversV87();

    // 3. Register all 24 Exceptional Ancillary icons into v82 registry & ANCILLARIES
    if (typeof TW3KAssetsCompleteV82 !== 'undefined' && TW3KAssetsCompleteV82.LEGENDARY_ANCILLARY_ICONS_V82) {
      Object.assign(TW3KAssetsCompleteV82.LEGENDARY_ANCILLARY_ICONS_V82, EXCEPTIONAL_ICONS_24_V87);
    }

    if (typeof ANCILLARIES !== 'undefined' && ANCILLARIES) {
      for (const [aid, iconPath] of Object.entries(EXCEPTIONAL_ICONS_24_V87)) {
        if (ANCILLARIES[aid]) {
          ANCILLARIES[aid].icon = iconPath;
          ANCILLARIES[aid].img = iconPath;
          ANCILLARIES[aid].iconSource = 'exceptional_2k_v87';
          aBound++;
        }
      }
    }

    _fullBodiesBound = fBound;
    _exceptionalIconsBound = aBound;

    return {
      ok: true,
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      newUniqueFullBodies: Object.keys(UNIQUE_FULLBODY_NEW_V87).length,
      fullBodiesBound: fBound,
      exceptionalIconsBound: aBound
    };
  }

  function getCoverageReport() {
    const genEntries = (typeof GENERALS !== 'undefined' && GENERALS) ? Object.entries(GENERALS) : [];
    const uniqueGens = genEntries.filter(([, g]) => g.tier === 'unique');
    const uniqueWithFull = uniqueGens.filter(([, g]) => !!(g.portraitFull || g.fullPortrait)).length;

    const ancEntries = (typeof ANCILLARIES !== 'undefined' && ANCILLARIES) ? Object.entries(ANCILLARIES) : [];
    const exceptionalAncs = ancEntries.filter(([, a]) => (a.rarity || a.tier) === 'exceptional');
    const dedicatedExceptionalIcons = exceptionalAncs.filter(([, a]) => String(a.icon || '').includes('exc_')).length;
    const dedicatedUniqueIcons = ancEntries.filter(([, a]) => String(a.icon || '').includes('relic_')).length;

    return {
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      newUniqueFullBodies: Object.keys(UNIQUE_FULLBODY_NEW_V87).length,
      uniqueGeneralsTotal: uniqueGens.length,
      uniqueFullBodiesBound: uniqueWithFull,
      uniqueFullBodyCoveragePct: uniqueGens.length ? Math.round((uniqueWithFull / uniqueGens.length) * 100) : 0,
      newExceptionalIcons: Object.keys(EXCEPTIONAL_ICONS_24_V87).length,
      exceptionalTotal: exceptionalAncs.length,
      dedicatedExceptionalIcons,
      totalDedicatedAncillaryIcons: dedicatedUniqueIcons + dedicatedExceptionalIcons,
      ancillariesTotal: ancEntries.length
    };
  }

  function getTelemetry() {
    const rep = getCoverageReport();
    return {
      version: VERSION,
      mounted: _mounted,
      microAllowed: MICRO_ALLOWED,
      fullBodiesBound: _fullBodiesBound,
      exceptionalIconsBound: _exceptionalIconsBound,
      uniqueFullBodyCoveragePct: rep.uniqueFullBodyCoveragePct,
      dedicatedExceptionalIcons: rep.dedicatedExceptionalIcons
    };
  }

  function mount() {
    const res = bindAllV87();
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
    UNIQUE_FULLBODY_NEW_V87,
    ALL_UNIQUE_FULLBODY_V87,
    EXCEPTIONAL_ICONS_24_V87,
    getFullBodyPath,
    getExceptionalIcon,
    bindAllV87,
    getCoverageReport,
    getTelemetry,
    mount
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KUniqueFullBodyExceptionalV87 = TW3KUniqueFullBodyExceptionalV87;
}
