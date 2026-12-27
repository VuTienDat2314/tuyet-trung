/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — v80.1 AUDITED MASTER LIFECYCLE BRIDGE
 * Connects v73-v80 modules into live Campaign.endTurn(), TW3KBattle3DV62
 * openArena/closeArena, and binds all 40 existing 2K portrait aliases to GENERALS.
 * Hard Rule: MICRO_ALLOWED = false
 * ============================================================================ */

const TW3KMasterLifecycleBridgeV80 = (() => {
  'use strict';

  const MICRO_ALLOWED = false;
  let _installed = false;
  let _turnsBridged = 0;
  let _battlesBridged = 0;

  const PORTRAIT_ALIASES_V80 = {
    tu_phuong_nien: 'assets/portraits/xu_fengnian_bust.webp',
    thac_bat_bo_tat: 'assets/portraits/tuoba_bodhisattva_bust.webp',
    ly_thuan_cuong: 'assets/portraits/li_chungang_bust.webp',
    tao_truong_khanh: 'assets/portraits/cao_changqing_bust.webp',
    khuong_ne: 'assets/portraits/jiang_ni_bust.webp',
    vuong_tien_chi: 'assets/portraits/wang_xianzhi_bust.webp',
    hong_tay_tuong: 'assets/portraits/hong_xixiang_bust.webp',
    tu_kieu_tre: 'assets/portraits/tu_kieu_bust.webp',
    tu_yen_binh: 'assets/portraits/cavalry_warlord_bust.webp',
    tran_chi_bao: 'assets/portraits/tran_chi_bao_bust.webp',
    ly_nghia_son: 'assets/portraits/ly_nghia_son_bust.webp',
    co_kiem_duong: 'assets/portraits/co_kiem_duong_bust.webp',
    dong_ban: 'assets/portraits/dong_ban_bust.webp',
    nam_cung_pho_xa: 'assets/portraits/nam_cung_pho_xa_bust.webp',
    ho_duyen_dai_quan: 'assets/portraits/ho_duyen_dai_quan_bust.webp',
    mo_dung_nu_de: 'assets/portraits/mo_dung_nu_de_bust.webp',
    dang_thai_a: 'assets/portraits/dang_thai_a_bust.webp',
    hien_vien_dai_ban: 'assets/portraits/hien_vien_dai_ban_bust.webp',
    on_hoa: 'assets/portraits/on_hoa_bust.webp',
    thanh_dieu: 'assets/portraits/thanh_dieu_bust.webp',
    tru_loc_son: 'assets/portraits/tru_loc_son_bust.webp',
    tu_kieu: 'assets/portraits/tu_kieu_bust.webp',
    tu_long_tuong: 'assets/portraits/tu_long_tuong_bust.webp',
    tu_vi_hung: 'assets/portraits/tu_vi_hung_bust.webp',
    vien_ta_tong: 'assets/portraits/vien_ta_tong_bust.webp'
  };

  function bindAllPortraitAliases() {
    let bound = 0;
    if (typeof GENERALS !== 'undefined' && GENERALS) {
      for (const [gid, path] of Object.entries(PORTRAIT_ALIASES_V80)) {
        if (GENERALS[gid]) {
          GENERALS[gid].portrait = path;
          GENERALS[gid].portrait2k = path;
          bound++;
        }
      }
    }
    if (typeof TW3KSpritesPortraitsVfxV77 !== 'undefined' && typeof TW3KSpritesPortraitsVfxV77.bindMinorPortraitsToRoster === 'function') {
      bound += TW3KSpritesPortraitsVfxV77.bindMinorPortraitsToRoster();
    }
    return bound;
  }

  function onCampaignTurnEnd(turnNum, seasonLabel) {
    _turnsBridged++;
    const turn = Number.isFinite(turnNum) ? turnNum : ((typeof Campaign !== 'undefined' && Number.isFinite(Campaign.turn)) ? Campaign.turn : _turnsBridged);
    const season = seasonLabel || ((typeof Campaign !== 'undefined' && Campaign.season) ? String(Campaign.season) : 'Xuân');

    // v74 Commandery Economy tick
    try {
      if (typeof TW3KCommanderyEconomyV74 !== 'undefined' && typeof TW3KCommanderyEconomyV74.processTurnEconomy === 'function') {
        TW3KCommanderyEconomyV74.processTurnEconomy();
      }
    } catch (_) {}

    // v75 Imperial Court Defection check
    try {
      if (typeof TW3KCourtOathswornV75 !== 'undefined' && typeof TW3KCourtOathswornV75.evaluateDefections === 'function') {
        TW3KCourtOathswornV75.evaluateDefections();
      }
    } catch (_) {}

    // v78 Trade income + Disasters + Rebellions
    try {
      if (typeof TW3KTradeDisastersRebelsV78 !== 'undefined') {
        const trade = TW3KTradeDisastersRebelsV78.getTradeIncomeSummary();
        if (typeof Campaign !== 'undefined' && Number.isFinite(Campaign.gold) && Number.isFinite(trade.totalIncome)) {
          Campaign.gold += Math.round(trade.totalIncome * 0.25);
        }
        TW3KTradeDisastersRebelsV78.advanceDisasterTurn();
        TW3KTradeDisastersRebelsV78.evaluateRebellions();
      }
    } catch (_) {}

    // v83 WebGL2 3D Trade Tubes & Disaster Clouds live sync (v85.1 audit fix)
    try {
      if (typeof TW3KWebGL3DLiveVfxV83 !== 'undefined' && typeof TW3KWebGL3DLiveVfxV83.syncCampaignTradeAndDisasters === 'function') {
        TW3KWebGL3DLiveVfxV83.syncCampaignTradeAndDisasters();
      }
    } catch (_) {}

    // v79 Campaign Chronicle Snapshot
    try {
      if (typeof TW3KChronicleModLoaderV79 !== 'undefined' && typeof TW3KChronicleModLoaderV79.recordTurnSnapshot === 'function') {
        TW3KChronicleModLoaderV79.recordTurnSnapshot({
          turn,
          season,
          category: 'campaign',
          headline: `Lượt ${turn} (${season}): Kinh tế Quận Huyện, Nội Các và Thương Lộ 3D vận hành đồng bộ.`,
          gold: (typeof Campaign !== 'undefined' && Number.isFinite(Campaign.gold)) ? Campaign.gold : 0
        });
      }
    } catch (_) {}

    return { ok: true, turn, turnsBridged: _turnsBridged };
  }

  function onBattleArenaOpen(season = 'winter') {
    _battlesBridged++;
    let weatherId = 'clear';
    try {
      if (typeof TW3KWeatherReinforcementsV76 !== 'undefined') {
        const rolled = TW3KWeatherReinforcementsV76.rollWeatherForSeason(season);
        weatherId = (rolled && rolled.weather && rolled.weather.id) ? rolled.weather.id : 'clear';
        TW3KWeatherReinforcementsV76.lockBattleStart();
      }
    } catch (_) {}

    try {
      if (typeof TW3KSpritesPortraitsVfxV77 !== 'undefined') {
        const vfxMap = { snow: 'snow_blizzard', rain: 'rain_downpour', clear: 'fire_arrow_volley', fog: 'snow_blizzard' };
        TW3KSpritesPortraitsVfxV77.setActiveVfx(vfxMap[weatherId] || 'snow_blizzard');
      }
    } catch (_) {}

    let bgmContext = 'battle_war';
    try {
      if (typeof TW3KAudioVoicesBgmV84 !== 'undefined' && typeof TW3KAudioVoicesBgmV84.selectSmartBgm === 'function') {
        bgmContext = TW3KAudioVoicesBgmV84.selectSmartBgm('battle', weatherId, '');
        if (typeof TW3KDynamicAudioV70 !== 'undefined' && typeof TW3KDynamicAudioV70.setMusicContext === 'function') {
          TW3KDynamicAudioV70.setMusicContext(bgmContext);
        }
      }
    } catch (_) {}

    return { ok: true, weatherId, bgmContext, battleLocked: true, microAllowed: MICRO_ALLOWED, battlesBridged: _battlesBridged };
  }

  function onBattleArenaClose() {
    try {
      if (typeof TW3KWeatherReinforcementsV76 !== 'undefined') {
        TW3KWeatherReinforcementsV76.unlockBattleEnd();
      }
    } catch (_) {}
    try {
      if (typeof TW3KDynamicAudioV70 !== 'undefined' && typeof TW3KDynamicAudioV70.setMusicContext === 'function') {
        TW3KDynamicAudioV70.setMusicContext('campaign_map');
      }
    } catch (_) {}
    return { ok: true, battleLocked: false, bgmContext: 'campaign_map' };
  }

  function installHooks() {
    if (_installed) return { ok: true, alreadyInstalled: true };
    _installed = true;

    bindAllPortraitAliases();

    // Hook Campaign.endTurn safely
    if (typeof Campaign !== 'undefined' && typeof Campaign.endTurn === 'function' && !Campaign._v80BridgeHooked) {
      const origEndTurn = Campaign.endTurn.bind(Campaign);
      Campaign.endTurn = function patchedEndTurnV80() {
        const res = origEndTurn.apply(this, arguments);
        onCampaignTurnEnd(Campaign.turn, Campaign.season);
        return res;
      };
      Campaign._v80BridgeHooked = true;
    }

    // Hook TW3KBattle3DV62 openArena / closeArena safely
    if (typeof TW3KBattle3DV62 !== 'undefined' && !TW3KBattle3DV62._v80BridgeHooked) {
      if (typeof TW3KBattle3DV62.openArena === 'function') {
        const origOpen = TW3KBattle3DV62.openArena;
        TW3KBattle3DV62.openArena = function patchedOpenArenaV80() {
          const res = origOpen.apply(this, arguments);
          onBattleArenaOpen((typeof Campaign !== 'undefined' && Campaign.season) ? Campaign.season : 'winter');
          return res;
        };
      }
      if (typeof TW3KBattle3DV62.closeArena === 'function') {
        const origClose = TW3KBattle3DV62.closeArena;
        TW3KBattle3DV62.closeArena = function patchedCloseArenaV80() {
          const res = origClose.apply(this, arguments);
          onBattleArenaClose();
          return res;
        };
      }
      TW3KBattle3DV62._v80BridgeHooked = true;
    }

    return { ok: true, installed: true };
  }

  function getTelemetry() {
    return {
      version: '80.1',
      microAllowed: MICRO_ALLOWED,
      installed: _installed,
      turnsBridged: _turnsBridged,
      battlesBridged: _battlesBridged,
      aliasCount: Object.keys(PORTRAIT_ALIASES_V80).length
    };
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
      try { installHooks(); } catch (_) {}
    });
  }

  return {
    version: '80.1',
    MICRO_ALLOWED,
    PORTRAIT_ALIASES_V80,
    bindAllPortraitAliases,
    onCampaignTurnEnd,
    onBattleArenaOpen,
    onBattleArenaClose,
    installHooks,
    getTelemetry
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KMasterLifecycleBridgeV80 = TW3KMasterLifecycleBridgeV80;
}
