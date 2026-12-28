/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 85 (v85.0 FINALE)
 * Unified Electron Native Save/Load System (v73–v84 Full State Serialization)
 * - Captures & restores all 8 subsystem storage keys (v70, v73–v79) + live
 *   telemetry snapshots for v80–v84 inside TW3KDesktopFinaleV72 slots
 * - FNV-1a integrity checksum + tamper detection + Electron IPC mirror
 * - Cross-machine JSON export/import + strict MICRO_ALLOWED = false guard
 * Hard Rule: MICRO_ALLOWED = false
 * ============================================================================ */

const TW3KUnifiedSaveFinaleV85 = (() => {
  'use strict';

  const VERSION = '85.0';
  const SCHEMA_VERSION = '85.0';
  const AUDIT_PATCH = '85.1';
  const MICRO_ALLOWED = false;
  const UNIFIED_SLOT_PREFIX = 'tw3k_unified_v85_slot_';

  const SUBSYSTEM_STORAGE_KEYS = {
    v70Audio:            'tw3k_audio_mixer_v70',
    v73FactionMechanics: 'tw3k_faction_mechanics_v73',
    v74CommanderyEconomy:'tw3k_commandery_economy_v74',
    v75CourtOathsworn:   'tw3k_court_oathsworn_v75',
    v76WeatherReinf:     'tuyet_trung_v76_weather_reinf_v1',
    v77VisualVfx:        'tuyet_trung_v77_visual_vfx_v1',
    v78TradeDisasters:   'tuyet_trung_v78_trade_disasters_v1',
    v79ChronicleMods:    'tuyet_trung_v79_chronicle_mods_v1'
  };

  let _mounted = false;
  let _wrappedV72 = false;
  let _savesCompleted = 0;
  let _loadsCompleted = 0;
  let _lastSlot = null;

  function _fnv1a(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  function _cleanSlot(slotId) {
    return String(slotId || 'autosave').replace(/[^a-zA-Z0-9_-]/g, '') || 'autosave';
  }

  function _hasElectronBridge() {
    return typeof window !== 'undefined'
      && window.TW3KDesktopAPI
      && typeof window.TW3KDesktopAPI.saveNative === 'function';
  }

  function rehydrateAllSubsystems() {
    const mods = [
      typeof TW3KDynamicAudioV70 !== 'undefined' ? TW3KDynamicAudioV70 : null,
      typeof TW3KFactionMechanicsV73 !== 'undefined' ? TW3KFactionMechanicsV73 : null,
      typeof TW3KCommanderyEconomyV74 !== 'undefined' ? TW3KCommanderyEconomyV74 : null,
      typeof TW3KCourtOathswornV75 !== 'undefined' ? TW3KCourtOathswornV75 : null,
      typeof TW3KWeatherReinforcementsV76 !== 'undefined' ? TW3KWeatherReinforcementsV76 : null,
      typeof TW3KSpritesPortraitsVfxV77 !== 'undefined' ? TW3KSpritesPortraitsVfxV77 : null,
      typeof TW3KTradeDisastersRebelsV78 !== 'undefined' ? TW3KTradeDisastersRebelsV78 : null,
      typeof TW3KChronicleModLoaderV79 !== 'undefined' ? TW3KChronicleModLoaderV79 : null
    ];
    let count = 0;
    for (const m of mods) {
      if (m && typeof m.reloadFromStorage === 'function') {
        try { if (m.reloadFromStorage()) count++; } catch (_) {}
      }
    }
    return count;
  }

  function captureFullState(slotId = 'autosave') {
    const clean = _cleanSlot(slotId);
    const storageBlobs = {};
    let keysCaptured = 0;

    for (const [subName, key] of Object.entries(SUBSYSTEM_STORAGE_KEYS)) {
      let val = null;
      try {
        if (typeof localStorage !== 'undefined') val = localStorage.getItem(key);
      } catch (_) {}
      storageBlobs[subName] = val;
      if (val !== null) keysCaptured++;
    }

    const telemetry = {
      v73: (typeof TW3KFactionMechanicsV73 !== 'undefined' && TW3KFactionMechanicsV73.getTelemetry) ? TW3KFactionMechanicsV73.getTelemetry() : null,
      v74: (typeof TW3KCommanderyEconomyV74 !== 'undefined' && TW3KCommanderyEconomyV74.getTelemetry) ? TW3KCommanderyEconomyV74.getTelemetry() : null,
      v75: (typeof TW3KCourtOathswornV75 !== 'undefined' && TW3KCourtOathswornV75.getTelemetry) ? TW3KCourtOathswornV75.getTelemetry() : null,
      v76: (typeof TW3KWeatherReinforcementsV76 !== 'undefined' && TW3KWeatherReinforcementsV76.getTelemetry) ? TW3KWeatherReinforcementsV76.getTelemetry() : null,
      v77: (typeof TW3KSpritesPortraitsVfxV77 !== 'undefined' && TW3KSpritesPortraitsVfxV77.getTelemetry) ? TW3KSpritesPortraitsVfxV77.getTelemetry() : null,
      v78: (typeof TW3KTradeDisastersRebelsV78 !== 'undefined' && TW3KTradeDisastersRebelsV78.getTelemetry) ? TW3KTradeDisastersRebelsV78.getTelemetry() : null,
      v79: (typeof TW3KChronicleModLoaderV79 !== 'undefined' && TW3KChronicleModLoaderV79.getTelemetry) ? TW3KChronicleModLoaderV79.getTelemetry() : null,
      v80: (typeof TW3KCommercialReleaseV80 !== 'undefined' && TW3KCommercialReleaseV80.getTelemetry) ? TW3KCommercialReleaseV80.getTelemetry() : null,
      v81: (typeof TW3KPortraits201CompleteV81 !== 'undefined' && TW3KPortraits201CompleteV81.getPortraitCoverageReport) ? TW3KPortraits201CompleteV81.getPortraitCoverageReport() : null,
      v82: (typeof TW3KAssetsCompleteV82 !== 'undefined' && TW3KAssetsCompleteV82.getAssetCoverageReport) ? TW3KAssetsCompleteV82.getAssetCoverageReport() : null,
      v83: (typeof TW3KWebGL3DLiveVfxV83 !== 'undefined' && TW3KWebGL3DLiveVfxV83.getTelemetry) ? TW3KWebGL3DLiveVfxV83.getTelemetry() : null,
      v84: (typeof TW3KAudioVoicesBgmV84 !== 'undefined' && TW3KAudioVoicesBgmV84.getTelemetry) ? TW3KAudioVoicesBgmV84.getTelemetry() : null,
      v86: (typeof TW3KHeroicPortraitsUnitsV86 !== 'undefined' && TW3KHeroicPortraitsUnitsV86.getTelemetry) ? TW3KHeroicPortraitsUnitsV86.getTelemetry() : null,
      v87: (typeof TW3KUniqueFullBodyExceptionalV87 !== 'undefined' && TW3KUniqueFullBodyExceptionalV87.getTelemetry) ? TW3KUniqueFullBodyExceptionalV87.getTelemetry() : null,
      v88: (typeof TW3KExceptionalCompleteV88 !== 'undefined' && TW3KExceptionalCompleteV88.getTelemetry) ? TW3KExceptionalCompleteV88.getTelemetry() : null
    };

    const cityTiers = (typeof TW3KDiploCivicV61 !== 'undefined' && typeof TW3KDiploCivicV61.getCityTiers === 'function')
      ? TW3KDiploCivicV61.getCityTiers()
      : {};
    const savedArmies = (typeof Campaign !== 'undefined' && Campaign && Array.isArray(Campaign.armies))
      ? Campaign.armies.map((a) => ({
          id: a.id,
          name: a.name,
          cityId: a.cityId,
          faction: a.faction,
          moved: Boolean(a.moved),
          movesLeft: (typeof a.movesLeft === 'number') ? a.movesLeft : (a.moved ? 0 : 1),
          stance: a.stance || 'march',
          stanceV64: a.stanceV64 || 'normal',
          supplies: Number.isFinite(a.supplies) ? a.supplies : 100,
          mustering: Boolean(a.mustering),
          squads: Array.isArray(a.squads) ? a.squads.map((sq) => ({ ...sq })) : []
        }))
      : null;
    const savedCities = (typeof Campaign !== 'undefined' && Campaign && Array.isArray(Campaign.cities))
      ? Campaign.cities.map((c) => ({
          id: c.id,
          owner: c.owner,
          income: c.income,
          order: c.order,
          publicOrder: Number.isFinite(c.publicOrder) ? c.publicOrder : 78,
          defense: c.defense,
          minorSettlements: Array.isArray(c.minorSettlements) ? c.minorSettlements.map((m) => ({ ...m })) : []
        }))
      : null;

    const payload = {
      schemaVersion: SCHEMA_VERSION,
      microAllowed: MICRO_ALLOWED,
      slotId: clean,
      savedAt: Date.now(),
      cityTiers,
      campaign: {
        turn: (typeof Campaign !== 'undefined' && Campaign && Number.isFinite(Campaign.turn)) ? Campaign.turn : 1,
        gold: (typeof Campaign !== 'undefined' && Campaign && Number.isFinite(Campaign.gold)) ? Campaign.gold : 2500,
        food: (typeof Campaign !== 'undefined' && Campaign && Number.isFinite(Campaign.food)) ? Campaign.food : 1200,
        playerFaction: (typeof Campaign !== 'undefined' && Campaign && Campaign.playerFaction) ? Campaign.playerFaction : 'BL',
        difficulty: (typeof Campaign !== 'undefined' && Campaign && Campaign.difficulty) ? Campaign.difficulty : 'normal',
        trustworthiness: (typeof Campaign !== 'undefined' && Campaign && Number.isFinite(Campaign.trustworthiness)) ? Campaign.trustworthiness : 100,
        corruptionRate: (typeof Campaign !== 'undefined' && Campaign && Number.isFinite(Campaign.corruptionRate)) ? Campaign.corruptionRate : 0,
        diplo: (typeof Campaign !== 'undefined' && Campaign && Campaign.diplo) ? { ...Campaign.diplo } : {},
        tradePartners: (typeof Campaign !== 'undefined' && Campaign && Array.isArray(Campaign.tradePartners)) ? [...Campaign.tradePartners] : [],
        vassals: (typeof Campaign !== 'undefined' && Campaign && Array.isArray(Campaign.vassals)) ? [...Campaign.vassals] : [],
        vassalGuarantees: (typeof Campaign !== 'undefined' && Campaign && Array.isArray(Campaign.vassalGuarantees)) ? [...Campaign.vassalGuarantees] : [],
        nonAggressionPacts: (typeof Campaign !== 'undefined' && Campaign && Campaign.nonAggressionPacts) ? { ...Campaign.nonAggressionPacts } : {},
        perTurnDeals: (typeof Campaign !== 'undefined' && Campaign && Array.isArray(Campaign.perTurnDeals)) ? Campaign.perTurnDeals.map((d) => ({ ...d })) : [],
        spyGateSabotage: (typeof Campaign !== 'undefined' && Campaign && Campaign.spyGateSabotage) ? { ...Campaign.spyGateSabotage } : {},
        battlePairCounts: (typeof Campaign !== 'undefined' && Campaign && Campaign.battlePairCounts) ? { ...Campaign.battlePairCounts } : {},
        oathswornPairs: (typeof TW3KCourtOathswornV75 !== 'undefined' && typeof TW3KCourtOathswornV75.getOathswornPairs === 'function')
          ? TW3KCourtOathswornV75.getOathswornPairs()
          : [],
        courtState: (typeof TW3KCourtOathswornV75 !== 'undefined' && typeof TW3KCourtOathswornV75.exportSaveData === 'function') ? TW3KCourtOathswornV75.exportSaveData() : null,
        activeSpies: (typeof TW3KSpyFamilyV65 !== 'undefined' && typeof TW3KSpyFamilyV65.getActiveSpies === 'function')
          ? TW3KSpyFamilyV65.getActiveSpies()
          : [],
        spyState: (typeof TW3KSpyFamilyV65 !== 'undefined' && typeof TW3KSpyFamilyV65.exportSaveData === 'function') ? TW3KSpyFamilyV65.exportSaveData() : null,
        armies: savedArmies,
        citiesOwner: savedCities
      },
      storageBlobs,
      telemetry
    };

    const body = JSON.stringify(payload);
    const checksum = _fnv1a(body);
    return {
      payload,
      checksum,
      keysCaptured,
      subsystemCount: Object.keys(SUBSYSTEM_STORAGE_KEYS).length,
      raw: JSON.stringify({ payload, checksum })
    };
  }

  function applyFullState(rawJson) {
    if (!rawJson || typeof rawJson !== 'string') {
      return { ok: false, reason: 'empty_input' };
    }
    try {
      const parsed = JSON.parse(rawJson);
      if (!parsed || !parsed.payload || !parsed.checksum) {
        return { ok: false, reason: 'invalid_envelope' };
      }
      const expected = _fnv1a(JSON.stringify(parsed.payload));
      if (parsed.checksum !== expected) {
        return { ok: false, reason: 'checksum_mismatch' };
      }
      if (parsed.payload.microAllowed === true) {
        return { ok: false, reason: 'micro_policy_violation' };
      }

      const p = parsed.payload;
      let keysRestored = 0;

      if (p.storageBlobs && typeof localStorage !== 'undefined') {
        for (const [subName, key] of Object.entries(SUBSYSTEM_STORAGE_KEYS)) {
          const val = p.storageBlobs[subName];
          if (typeof val === 'string') {
            try {
              localStorage.setItem(key, val);
              keysRestored++;
            } catch (_) {}
          }
        }
      }

      if (typeof Campaign !== 'undefined' && Campaign && p.campaign) {
        if (Number.isFinite(p.campaign.turn)) Campaign.turn = p.campaign.turn;
        if (Number.isFinite(p.campaign.gold)) Campaign.gold = p.campaign.gold;
        if (Number.isFinite(p.campaign.food)) Campaign.food = p.campaign.food;
        if (p.campaign.playerFaction) Campaign.playerFaction = p.campaign.playerFaction;
        if (p.campaign.difficulty) Campaign.difficulty = p.campaign.difficulty;
        if (Number.isFinite(p.campaign.trustworthiness)) Campaign.trustworthiness = p.campaign.trustworthiness;
        if (Number.isFinite(p.campaign.corruptionRate)) Campaign.corruptionRate = p.campaign.corruptionRate;
        if (p.campaign.diplo && typeof p.campaign.diplo === 'object') Campaign.diplo = { ...p.campaign.diplo };
        if (Array.isArray(p.campaign.tradePartners)) Campaign.tradePartners = [...p.campaign.tradePartners];
        if (Array.isArray(p.campaign.vassals)) Campaign.vassals = [...p.campaign.vassals];
        if (Array.isArray(p.campaign.vassalGuarantees)) Campaign.vassalGuarantees = [...p.campaign.vassalGuarantees];
        if (p.campaign.nonAggressionPacts && typeof p.campaign.nonAggressionPacts === 'object') {
          Campaign.nonAggressionPacts = { ...p.campaign.nonAggressionPacts };
        }
        if (Array.isArray(p.campaign.perTurnDeals)) {
          Campaign.perTurnDeals = p.campaign.perTurnDeals.map((d) => ({ ...d }));
        }
        if (p.campaign.spyGateSabotage && typeof p.campaign.spyGateSabotage === 'object') {
          Campaign.spyGateSabotage = { ...p.campaign.spyGateSabotage };
        }
        if (p.campaign.battlePairCounts && typeof p.campaign.battlePairCounts === 'object') {
          Campaign.battlePairCounts = { ...p.campaign.battlePairCounts };
        }
        if (p.campaign.courtState && typeof TW3KCourtOathswornV75 !== 'undefined' && typeof TW3KCourtOathswornV75.importSaveData === 'function') {
          try { TW3KCourtOathswornV75.importSaveData(p.campaign.courtState); } catch (_) {}
        }
        if (p.campaign.spyState && typeof TW3KSpyFamilyV65 !== 'undefined' && typeof TW3KSpyFamilyV65.importSaveData === 'function') {
          try { TW3KSpyFamilyV65.importSaveData(p.campaign.spyState); } catch (_) {}
        }
        if (Array.isArray(p.campaign.citiesOwner) && Array.isArray(Campaign.cities)) {
          for (const sc of p.campaign.citiesOwner) {
            const liveCity = Campaign.cities.find((c) => c.id === sc.id);
            if (liveCity) {
              if (sc.owner) liveCity.owner = sc.owner;
              if (Number.isFinite(sc.income)) liveCity.income = sc.income;
              if (Number.isFinite(sc.order)) liveCity.order = sc.order;
              if (Number.isFinite(sc.publicOrder)) liveCity.publicOrder = sc.publicOrder;
              if (Number.isFinite(sc.defense)) liveCity.defense = sc.defense;
              if (Array.isArray(sc.minorSettlements)) {
                liveCity.minorSettlements = sc.minorSettlements.map((m) => ({ ...m }));
              }
            }
          }
        }
        if (typeof TW3KDiplomacyMakeThisWorkV101 !== 'undefined' && typeof TW3KDiplomacyMakeThisWorkV101.setTrustworthiness === 'function' && Number.isFinite(Campaign.trustworthiness)) {
          try { TW3KDiplomacyMakeThisWorkV101.setTrustworthiness(Math.round(Campaign.trustworthiness - 50)); } catch (_) {}
        }
        if (Array.isArray(p.campaign.armies) && p.campaign.armies.length > 0 && Array.isArray(Campaign.armies)) {
          const restoredIds = new Set(p.campaign.armies.map((a) => a.id));
          Campaign.armies = Campaign.armies.filter((a) => restoredIds.has(a.id));
          for (const sa of p.campaign.armies) {
            let liveArmy = Campaign.armies.find((a) => a.id === sa.id);
            if (liveArmy) {
              if (sa.cityId) liveArmy.cityId = sa.cityId;
              if (sa.faction) liveArmy.faction = sa.faction;
              liveArmy.moved = Boolean(sa.moved);
              liveArmy.movesLeft = (typeof sa.movesLeft === 'number') ? sa.movesLeft : (sa.moved ? 0 : 1);
              if (sa.stance) liveArmy.stance = sa.stance;
              if (sa.stanceV64) liveArmy.stanceV64 = sa.stanceV64;
              if (Number.isFinite(sa.supplies)) liveArmy.supplies = sa.supplies;
              liveArmy.mustering = Boolean(sa.mustering);
              if (Array.isArray(sa.squads)) liveArmy.squads = sa.squads.map((sq) => ({ ...sq }));
            } else {
              Campaign.armies.push({
                ...sa,
                squads: Array.isArray(sa.squads) ? sa.squads.map((sq) => ({ ...sq })) : []
              });
            }
          }
        }
      }
      if (p.cityTiers && typeof TW3KDiploCivicV61 !== 'undefined' && typeof TW3KDiploCivicV61.setCityTiers === 'function') {
        try { TW3KDiploCivicV61.setCityTiers(p.cityTiers); } catch (_) {}
      }

      // Rehydrate in-memory states for v70 & v73-v79 immediately from restored localStorage (v85.1 audit fix)
      const rehydratedCount = rehydrateAllSubsystems();

      // Apply authoritative unified snapshots AFTER rehydrate so stale localStorage never clobbers them
      if (typeof Campaign !== 'undefined' && Campaign && p.campaign) {
        if (p.campaign.spyGateSabotage && typeof p.campaign.spyGateSabotage === 'object') {
          Campaign.spyGateSabotage = { ...p.campaign.spyGateSabotage };
        }
        if (p.campaign.battlePairCounts && typeof p.campaign.battlePairCounts === 'object') {
          Campaign.battlePairCounts = { ...p.campaign.battlePairCounts };
        }
        if ((p.campaign.courtState || Array.isArray(p.campaign.oathswornPairs)) && typeof TW3KCourtOathswornV75 !== 'undefined' && typeof TW3KCourtOathswornV75.importSaveData === 'function') {
          try {
            TW3KCourtOathswornV75.importSaveData({
              ...(p.campaign.courtState || {}),
              ...(Array.isArray(p.campaign.oathswornPairs) ? { oathswornPairs: p.campaign.oathswornPairs } : {})
            });
          } catch (_) {}
        }
        if ((p.campaign.spyState || Array.isArray(p.campaign.activeSpies)) && typeof TW3KSpyFamilyV65 !== 'undefined' && typeof TW3KSpyFamilyV65.importSaveData === 'function') {
          try {
            const spyPayload = { ...(p.campaign.spyState || {}) };
            if (Array.isArray(p.campaign.activeSpies)) spyPayload.spies = p.campaign.activeSpies.map((s) => ({ ...s }));
            TW3KSpyFamilyV65.importSaveData(spyPayload);
          } catch (_) {}
        }
      }

      // Re-sync live registries after restore
      try { if (typeof Campaign !== 'undefined' && typeof Campaign.renderAll === 'function') Campaign.renderAll(); } catch (_) {}
      try { if (typeof window !== 'undefined' && window.TW3KHudV58?.sync) window.TW3KHudV58.sync(); } catch (_) {}
      try { if (typeof window !== 'undefined' && window.TW3KMap3DV59?.syncEntities3D) window.TW3KMap3DV59.syncEntities3D(); } catch (_) {}
      try { if (typeof window !== 'undefined' && window.TW3KMap3DV59?.updateBorderTexture) window.TW3KMap3DV59.updateBorderTexture(); } catch (_) {}

      // Re-sync live registries after restore
      try { if (typeof TW3KPortraits201CompleteV81 !== 'undefined') TW3KPortraits201CompleteV81.bindAll201Portraits(); } catch (_) {}
      try { if (typeof TW3KAssetsCompleteV82 !== 'undefined') TW3KAssetsCompleteV82.bindAllAssetsV82(); } catch (_) {}
      try { if (typeof TW3KWebGL3DLiveVfxV83 !== 'undefined') TW3KWebGL3DLiveVfxV83.syncCampaignTradeAndDisasters(); } catch (_) {}
      try { if (typeof TW3KAudioVoicesBgmV84 !== 'undefined') TW3KAudioVoicesBgmV84.registerIntoDynamicAudio(); } catch (_) {}
      try { if (typeof TW3KHeroicPortraitsUnitsV86 !== 'undefined') TW3KHeroicPortraitsUnitsV86.bindAllV86(); } catch (_) {}
      try { if (typeof TW3KUniqueFullBodyExceptionalV87 !== 'undefined') TW3KUniqueFullBodyExceptionalV87.bindAllV87(); } catch (_) {}
      try { if (typeof TW3KExceptionalCompleteV88 !== 'undefined') TW3KExceptionalCompleteV88.bindAllV88(); } catch (_) {}

      return {
        ok: true,
        schemaVersion: p.schemaVersion,
        slotId: p.slotId,
        checksumValid: true,
        keysRestored,
        rehydratedCount,
        restoredTurn: p.campaign ? p.campaign.turn : 1,
        restoredGold: p.campaign ? p.campaign.gold : 0
      };
    } catch (_) {
      return { ok: false, reason: 'parse_error' };
    }
  }

  function saveUnifiedSlot(slotId = 'autosave') {
    const clean = _cleanSlot(slotId);
    const snap = captureFullState(clean);
    let backend = 'localStorage';

    if (_hasElectronBridge()) {
      backend = 'electron_ipc';
      try { window.TW3KDesktopAPI.saveNative('v85_' + clean, snap.raw); } catch (_) {}
    }
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(UNIFIED_SLOT_PREFIX + clean, snap.raw);
      }
    } catch (_) {}

    _savesCompleted++;
    _lastSlot = clean;
    return {
      ok: true,
      slot: clean,
      schemaVersion: SCHEMA_VERSION,
      backend,
      checksum: snap.checksum,
      bytes: snap.raw.length,
      subsystemCount: snap.subsystemCount,
      keysCaptured: snap.keysCaptured
    };
  }

  function loadUnifiedSlot(slotId = 'autosave') {
    const clean = _cleanSlot(slotId);
    let raw = null;
    try {
      if (typeof localStorage !== 'undefined') raw = localStorage.getItem(UNIFIED_SLOT_PREFIX + clean);
    } catch (_) {}
    if (!raw) return { ok: false, slot: clean, reason: 'not_found' };
    const applied = applyFullState(raw);
    if (applied.ok) {
      _loadsCompleted++;
      _lastSlot = clean;
    }
    return Object.assign({ slot: clean }, applied);
  }

  function exportUnifiedBundle(slotId = 'autosave') {
    return captureFullState(slotId).raw;
  }

  function importUnifiedBundle(rawJson) {
    const res = applyFullState(rawJson);
    if (res.ok) _loadsCompleted++;
    return res;
  }

  function wrapDesktopFinaleV72() {
    if (_wrappedV72) return true;
    if (typeof TW3KDesktopFinaleV72 === 'undefined' || !TW3KDesktopFinaleV72) return false;
    _wrappedV72 = true;

    if (typeof TW3KDesktopFinaleV72.saveSlot === 'function' && !TW3KDesktopFinaleV72._v85SaveWrapped) {
      const origSave = TW3KDesktopFinaleV72.saveSlot;
      TW3KDesktopFinaleV72.saveSlot = function wrappedSaveV85(slotId = 'autosave') {
        const baseRes = origSave.call(this, slotId);
        const uniRes = saveUnifiedSlot(slotId);
        return Object.assign({}, baseRes, {
          unifiedV85: true,
          unifiedSchema: uniRes.schemaVersion,
          unifiedChecksum: uniRes.checksum,
          unifiedBytes: uniRes.bytes,
          subsystemCount: uniRes.subsystemCount
        });
      };
      TW3KDesktopFinaleV72._v85SaveWrapped = true;
    }

    if (typeof TW3KDesktopFinaleV72.loadSlot === 'function' && !TW3KDesktopFinaleV72._v85LoadWrapped) {
      const origLoad = TW3KDesktopFinaleV72.loadSlot;
      TW3KDesktopFinaleV72.loadSlot = function wrappedLoadV85(slotId = 'autosave') {
        const baseRes = origLoad.call(this, slotId);
        const uniRes = loadUnifiedSlot(slotId);
        return Object.assign({}, baseRes, {
          unifiedV85: uniRes.ok,
          unifiedKeysRestored: uniRes.keysRestored || 0,
          unifiedSchema: uniRes.schemaVersion || null
        });
      };
      TW3KDesktopFinaleV72._v85LoadWrapped = true;
    }

    if (typeof TW3KDesktopFinaleV72.loadSlotAsync === 'function' && !TW3KDesktopFinaleV72._v85LoadAsyncWrapped) {
      const origLoadAsync = TW3KDesktopFinaleV72.loadSlotAsync;
      TW3KDesktopFinaleV72.loadSlotAsync = async function wrappedLoadAsyncV85(slotId = 'autosave') {
        const clean = _cleanSlot(slotId);
        if (_hasElectronBridge() && typeof window.TW3KDesktopAPI.loadNative === 'function') {
          try {
            const nat = await window.TW3KDesktopAPI.loadNative('v85_' + clean);
            if (nat && nat.ok && nat.data && typeof localStorage !== 'undefined') {
              localStorage.setItem(UNIFIED_SLOT_PREFIX + clean, nat.data);
            }
          } catch (_) {}
        }
        const baseRes = await origLoadAsync.call(this, clean);
        const uniRes = loadUnifiedSlot(clean);
        return Object.assign({}, baseRes, {
          unifiedV85: uniRes.ok,
          unifiedKeysRestored: uniRes.keysRestored || 0
        });
      };
      TW3KDesktopFinaleV72._v85LoadAsyncWrapped = true;
    }

    return true;
  }

  function getTelemetry() {
    return {
      version: VERSION,
      auditPatch: AUDIT_PATCH,
      schemaVersion: SCHEMA_VERSION,
      microAllowed: MICRO_ALLOWED,
      wrappedV72: _wrappedV72,
      subsystemKeysCount: Object.keys(SUBSYSTEM_STORAGE_KEYS).length,
      savesCompleted: _savesCompleted,
      loadsCompleted: _loadsCompleted,
      lastSlot: _lastSlot
    };
  }

  function mount() {
    if (_mounted) return;
    _mounted = true;
    wrapDesktopFinaleV72();
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
      try { mount(); } catch (_) {}
    });
  }

  return {
    version: VERSION,
    SCHEMA_VERSION,
    MICRO_ALLOWED,
    SUBSYSTEM_STORAGE_KEYS,
    rehydrateAllSubsystems,
    captureFullState,
    applyFullState,
    saveUnifiedSlot,
    loadUnifiedSlot,
    exportUnifiedBundle,
    importUnifiedBundle,
    wrapDesktopFinaleV72,
    getTelemetry,
    mount
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KUnifiedSaveFinaleV85 = TW3KUnifiedSaveFinaleV85;
}
