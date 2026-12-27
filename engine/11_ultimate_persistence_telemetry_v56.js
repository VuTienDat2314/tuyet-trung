// =========================================================================
// PHASE 56 ULTIMATE FINALE: UNIFIED PERSISTENCE (v49–v56), AUTO-TURN SYNC,
// MULTI-ERA STRESS TEST & 24-UNIT AUTO-BATTLER META BALANCE AUDIT
// =========================================================================

const TW3KUltimateDiagnosticsV56 = (function createUltimateDiagnostics() {
  const EXT_SAVE_KEY = 'tuyet_trung_v56_ext_state';
  const _memFallback = {};

  function _storageSet(k, v) {
    _memFallback[k] = v;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem(k, v); } catch (e) {}
  }
  function _storageGet(k) {
    try {
      if (typeof localStorage !== 'undefined') {
        const val = localStorage.getItem(k);
        if (val !== null && val !== undefined) return val;
      }
    } catch (e) {}
    return _memFallback[k] || null;
  }

  function saveExtendedState() {
    if (typeof Campaign === 'undefined') return false;
    const payload = {
      version: '56.0-ultimate',
      guanxiMatrix: Campaign.guanxiMatrix || {},
      cityBuildingsV53: Campaign.cityBuildingsV53 || {},
      activeAssignmentsV53: Campaign.activeAssignmentsV53 || [],
      unlockedReformsV53: Campaign.unlockedReformsV53 || [],
      reformPointsV53: Campaign.reformPointsV53 ?? 2,
      mapCameraV54: Campaign.mapCameraV54 ? {
        zoom: Campaign.mapCameraV54.zoom,
        panX: Campaign.mapCameraV54.panX,
        panY: Campaign.mapCameraV54.panY,
        tilt25D: Campaign.mapCameraV54.tilt25D,
        theaterMode: Campaign.mapCameraV54.theaterMode,
      } : null,
      strategyV64: typeof TW3KStrategyV64 !== 'undefined' ? TW3KStrategyV64.exportSaveData() : null,
      spyFamilyV65: typeof TW3KSpyFamilyV65 !== 'undefined' ? TW3KSpyFamilyV65.exportSaveData() : null,
      diploEmperorV66: typeof TW3KDiploEmperorV66 !== 'undefined' ? TW3KDiploEmperorV66.exportSaveData() : null,
      armyRetinues: (Campaign.armies || []).map(a => ({
        id: a.id,
        formationId: a.formationId || 'hollow_square',
        retinues: a.retinues || null,
      })),
    };
    _storageSet(EXT_SAVE_KEY, JSON.stringify(payload));
    return true;
  }

  function loadExtendedState() {
    if (typeof Campaign === 'undefined') return false;
    const raw = _storageGet(EXT_SAVE_KEY);
    if (!raw) return false;
    try {
      const p = JSON.parse(raw);
      if (p.guanxiMatrix) Campaign.guanxiMatrix = p.guanxiMatrix;
      if (p.cityBuildingsV53) Campaign.cityBuildingsV53 = p.cityBuildingsV53;
      if (Array.isArray(p.activeAssignmentsV53)) Campaign.activeAssignmentsV53 = p.activeAssignmentsV53;
      if (Array.isArray(p.unlockedReformsV53)) Campaign.unlockedReformsV53 = p.unlockedReformsV53;
      if (typeof p.reformPointsV53 === 'number') Campaign.reformPointsV53 = p.reformPointsV53;
      if (p.mapCameraV54 && Campaign.mapCameraV54) {
        Object.assign(Campaign.mapCameraV54, p.mapCameraV54);
      }
      if (Array.isArray(p.armyRetinues)) {
        for (const ar of p.armyRetinues) {
          const army = (Campaign.armies || []).find(a => a.id === ar.id);
          if (army) {
            if (ar.formationId) army.formationId = ar.formationId;
            if (Array.isArray(ar.retinues)) army.retinues = ar.retinues;
          }
        }
      }
      if (p.strategyV64 && typeof TW3KStrategyV64 !== 'undefined') TW3KStrategyV64.importSaveData(p.strategyV64);
      if (p.spyFamilyV65 && typeof TW3KSpyFamilyV65 !== 'undefined') TW3KSpyFamilyV65.importSaveData(p.spyFamilyV65);
      if (p.diploEmperorV66 && typeof TW3KDiploEmperorV66 !== 'undefined') TW3KDiploEmperorV66.importSaveData(p.diploEmperorV66);
      return true;
    } catch (e) {
      return false;
    }
  }

  function getFullSystemManifest() {
    return {
      version: '56.0-ultimate',
      characters: typeof Campaign !== 'undefined' && Campaign.getAllRoster200 ? Campaign.getAllRoster200().length : 0,
      ancillaries: typeof ANCILLARIES !== 'undefined' ? Object.keys(ANCILLARIES).length : 0,
      ancillarySets: typeof ANCILLARY_SETS !== 'undefined' ? Object.keys(ANCILLARY_SETS).length : 0,
      skillNodes: typeof SKILL_GRID_3X5 !== 'undefined' ? Object.values(SKILL_GRID_3X5).reduce((s, a) => s + a.length, 0) : 0,
      traits: typeof PERSONALITY_TRAITS_45 !== 'undefined' ? Object.keys(PERSONALITY_TRAITS_45).length : 0,
      courtTitles: typeof COURT_TITLES_V51 !== 'undefined' ? Object.keys(COURT_TITLES_V51).length : 0,
      canonGuanxi: typeof CANON_GUANXI_SEED_V51 !== 'undefined' ? CANON_GUANXI_SEED_V51.length : 0,
      eliteUnits: typeof ELITE_UNITS_24 !== 'undefined' ? Object.keys(ELITE_UNITS_24).length : 0,
      formations: typeof RETINUE_FORMATIONS_V52 !== 'undefined' ? Object.keys(RETINUE_FORMATIONS_V52).length : 0,
      buildings: typeof COMMANDERY_BUILDINGS_36 !== 'undefined' ? Object.keys(COMMANDERY_BUILDINGS_36).length : 0,
      assignments: typeof WU_XING_ASSIGNMENTS_15 !== 'undefined' ? Object.keys(WU_XING_ASSIGNMENTS_15).length : 0,
      plumReforms: typeof PLUM_REFORMS_40 !== 'undefined' ? PLUM_REFORMS_40.length : 0,
      chambers: typeof TW3KChambersV55 !== 'undefined' ? TW3KChambersV55.CHAMBERS.length : 0,
    };
  }

  function runMultiEraStressTest(turnsPerEra = 12) {
    const eras = ['culocdo', 'bactinh', 'donghai'];
    let totalTurns = 0;
    let nanCount = 0;
    const perEra = [];

    for (const era of eras) {
      Campaign.startNewCampaign('BL', false, era);
      Campaign.gold = 2500;
      const myCity = (Campaign.cities || []).find(c => c.owner === 'BL');
      const myArmy = (Campaign.armies || []).find(a => a.faction === 'BL');
      if (myCity) {
        Campaign.constructCommanderyBuilding(myCity.id, 'b_water_1');
        Campaign.startAssignmentV53(myCity.id, 'tu_phuong_nien', 'asg_earth_1');
      }
      if (myArmy) {
        Campaign.ensureArmyRetinuesV52(myArmy);
        Campaign.setArmyFormationV52(myArmy.id, 'wedge_charge');
      }
      for (let t = 0; t < turnsPerEra; t++) {
        Campaign.endTurn();
        totalTurns++;
        if (Number.isNaN(Campaign.gold) || Number.isNaN(Campaign.turn)) nanCount++;
        if (myCity) {
          const tot = Campaign.getCityCivicTotalsV53(myCity.id);
          if (Object.values(tot).some(v => Number.isNaN(v))) nanCount++;
        }
      }
      perEra.push({ era, finalTurn: Campaign.turn, finalGold: Math.round(Campaign.gold), reformsPts: Campaign.reformPointsV53 });
    }
    return { totalTurns, nanCount, erasTested: eras.length, perEra };
  }

  function runRetinueAutoBattleMetaAudit(matches = 60) {
    Campaign.startNewCampaign('BL', false, 'culocdo');
    const formations = Object.keys(RETINUE_FORMATIONS_V52);
    const army = (Campaign.armies || []).find(a => a.faction === 'BL');
    Campaign.ensureArmyRetinuesV52(army);
    Campaign.assignGeneralToRetinue(army.id, 0, 'tu_phuong_nien');
    Campaign.assignGeneralToRetinue(army.id, 1, 'khuong_ne');
    Campaign.assignGeneralToRetinue(army.id, 2, 'ly_thuan_cuong');

    let wins = 0, nanCount = 0, totalPower = 0;
    for (let i = 0; i < matches; i++) {
      const fId = formations[i % formations.length];
      Campaign.setArmyFormationV52(army.id, fId);
      const squads = Campaign.buildBattleSquadsFromRetinue(army.id);
      const myPow = squads.reduce((s, q) => s + q.atk * 5 + q.def * 4 + q.maxHp * 0.1 + q.morale * 2 + q.chargeBonus * 2, 0);
      // Deterministic rival power scaling around parity (88%..112%)
      const rivalPow = myPow * (0.88 + ((i * 17) % 25) / 100);
      if (Number.isNaN(myPow) || Number.isNaN(rivalPow)) nanCount++;
      totalPower += myPow;
      if (myPow >= rivalPow) wins++;
    }
    return {
      matches,
      wins,
      winRatePct: Math.round((wins / Math.max(1, matches)) * 100),
      avgPower: Math.round(totalPower / Math.max(1, matches)),
      nanCount,
    };
  }

  return {
    saveExtendedState,
    loadExtendedState,
    getFullSystemManifest,
    runMultiEraStressTest,
    runRetinueAutoBattleMetaAudit,
  };
})();

(function attachPhase56PersistenceAndTurnHooks() {
  if (typeof Campaign === 'undefined') return;

  const _origSave = Campaign.saveCampaign;
  if (typeof _origSave === 'function') {
    Campaign.saveCampaign = function(...args) {
      const r = _origSave.apply(this, args);
      TW3KUltimateDiagnosticsV56.saveExtendedState();
      return r;
    };
  }

  const _origLoad = Campaign.loadCampaign;
  if (typeof _origLoad === 'function') {
    Campaign.loadCampaign = function(...args) {
      const r = _origLoad.apply(this, args);
      TW3KUltimateDiagnosticsV56.loadExtendedState();
      return r;
    };
  }

  const _origEndTurn = Campaign.endTurn;
  if (typeof _origEndTurn === 'function') {
    Campaign.endTurn = function(...args) {
      const r = _origEndTurn.apply(this, args);
      if (typeof this.tickAssignmentsV53 === 'function') this.tickAssignmentsV53();
      if (typeof this.ensureReformsV53 === 'function') {
        this.ensureReformsV53();
        if (this.turn % 4 === 0) this.reformPointsV53 += 1;
      }
      return r;
    };
  }
})();
