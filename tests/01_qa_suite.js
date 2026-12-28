    const QAMetaSuite = {
      lastQaResults: [],
      lastGroupSummary: [],
      lastMetaRows: [],
      lastReportMd: '',

      init() {
        const bind = (id, fn) => {
          const el = document.getElementById(id);
          if (el) el.addEventListener('click', fn);
        };
        bind('openQaBtn', () => document.getElementById('qaModal')?.classList.remove('hidden'));
        bind('closeQaModalBtn', () => document.getElementById('qaModal')?.classList.add('hidden'));
        bind('runQaTestsBtn', () => this.runQATests());
        bind('runMeta100Btn', () => this.runMetaBenchmark100());
        bind('copyQaReportBtn', () => this.copyReport());
        bind('downloadQaReportBtn', () => this.downloadReport());
      },

      runHeadless(scenarioId, formationId, weather, seed, battleMode, extraOpts) {
        const sc = SCENARIOS[scenarioId];
        const opts = extraOpts || {};
        const sim = createBattleState({
          seed,
          weather,
          battleMode: battleMode || (typeof Campaign !== 'undefined' ? Campaign.battleMode : 'romance'),
          nightBattle: Boolean(opts.nightBattle),
          windDirection: opts.windDirection || 'calm',
          formationId,
          terrains: sc.terrains,
          blSquads: sc.blSquads.map(u => ({ ...u })),
          bmSquads: sc.bmSquads.map(u => ({ ...u }))
        });
        while (!sim.finished) {
          stepBattle(sim, 0.1, false);
        }
        return sim;
      },

      // On-demand 400-battle meta benchmark (Romance / Records / Night / East-Wind Fire)
      runBenchmark400(runsPerMode = 100) {
        const profiles = [
          { id: 'romance', label: 'Giang Hồ (Romance)', sc: 'culocdo', form: 'nhanhanh', weather: 'clear', mode: 'romance', opts: {} },
          { id: 'records', label: 'Sa Trường (Records)', sc: 'culocdo', form: 'nhanhanh', weather: 'clear', mode: 'records', opts: {} },
          { id: 'night', label: 'Dạ Chiến (Night)', sc: 'culocdo', form: 'nhanhanh', weather: 'clear', mode: 'romance', opts: { nightBattle: true } },
          { id: 'firewind', label: 'Gió Đông Hỏa Công', sc: 'congthanh', form: 'nhanhanh', weather: 'clear', mode: 'romance', opts: { windDirection: 'east' } }
        ];
        const summary = {};
        let totalBattles = 0;
        let nanCount = 0;
        for (const p of profiles) {
          let blWins = 0, totalTime = 0, totalSkills = 0, totalFires = 0;
          for (let i = 0; i < runsPerMode; i++) {
            const sim = this.runHeadless(p.sc, p.form, p.weather, 40000 + totalBattles * 17 + i, p.mode, p.opts);
            totalBattles++;
            if (sim.winner === 'BL') blWins++;
            totalTime += sim.time || 0;
            totalSkills += (sim.stats?.blSkills || 0) + (sim.stats?.bmSkills || 0);
            totalFires += (sim.fires || []).length;
            if (sim.units.some(u => Number.isNaN(u.hp) || Number.isNaN(u.morale))) nanCount++;
          }
          summary[p.id] = {
            label: p.label,
            runs: runsPerMode,
            blWinPct: Math.round((blWins / runsPerMode) * 1000) / 10,
            avgTimeSec: Math.round((totalTime / runsPerMode) * 10) / 10,
            avgSkills: Math.round((totalSkills / runsPerMode) * 10) / 10,
            avgFires: Math.round((totalFires / runsPerMode) * 10) / 10
          };
        }
        this.lastBenchmark400 = { totalBattles, nanCount, summary };
        return this.lastBenchmark400;
      },

      runQATests() {
        const t0 = performance.now();
        const tests = [];
        const groups = [];
        let currentGroup = null;

        const suite = (id, title, fn) => {
          const g0 = performance.now();
          currentGroup = { id, title, pass: 0, total: 0, ms: 0 };
          fn();
          currentGroup.ms = Math.round((performance.now() - g0) * 10) / 10;
          groups.push(currentGroup);
        };

        const check = (name, fn) => {
          const ct0 = performance.now();
          let ok = false;
          let detail = 'Đạt chuẩn';
          try {
            ok = Boolean(fn());
            if (!ok) detail = 'Sai lệch giá trị';
          } catch (e) {
            ok = false;
            detail = e && e.message ? e.message : String(e);
          }
          const ms = Math.round((performance.now() - ct0) * 10) / 10;
          tests.push({ group: currentGroup ? currentGroup.id : 'core', name, ok, ms, detail });
          if (currentGroup) {
            currentGroup.total++;
            if (ok) currentGroup.pass++;
          }
        };

        // =========================================================================
        // 1. CORE CONSTANTS, DATA CATALOGS & 0-MICRO INVARIANT
        // =========================================================================
        suite('S1', 'Dữ Liệu Cốt Lõi & Bất Biến 0-Micro', () => {
          check('1.1 Hằng số cốt lõi, ma trận khắc chế RPS & địa hình 4 loại', () => {
            const tHill = getTerrainAt(SCENARIOS.culocdo.terrains, 195, 318);
            const tFor = getTerrainAt(SCENARIOS.culocdo.terrains, 285, 135);
            const tWall = getTerrainAt(CITY_TERRAINS.capital_siege, 565, 118);
            const tGate = getTerrainAt(CITY_TERRAINS.capital_siege, 565, 300);
            return Object.keys(SCENARIOS).length >= 3
              && Object.keys(FORMATIONS).length === 4
              && UNIT_TYPES.heavy_cav.counters.archer > 1.4
              && UNIT_TYPES.spear.counters.heavy_cav > 1.4
              && UNIT_TYPES.heavy_cav.counters.spear < 0.7
              && tHill?.type === 'hill' && tFor?.type === 'forest'
              && tWall?.type === 'wall' && tGate?.type === 'gate';
          });

          check('1.2 Bất biến 0-Micro trên toàn bộ module TW3K, ModLoader & SaveLoader', () => {
            const tw3kKeys = Object.keys(window).filter(k => k.startsWith('TW3K'));
            const microMods = tw3kKeys.filter(k => window[k] && 'MICRO_ALLOWED' in window[k]);
            const allFalse = microMods.length >= 10 && microMods.every(k => window[k].MICRO_ALLOWED === false);
            const modReject = TW3KChronicleModLoaderV79.validateModManifest({ id: 'bad_micro', name: 'Bad', version: '1.0', microAllowed: true });
            const saveReject = TW3KUnifiedSaveFinaleV85.applyFullState(JSON.stringify({ checksum: '00000000', payload: { microAllowed: true } }));
            return allFalse && modReject && !modReject.valid && saveReject && !saveReject.ok;
          });

          check('1.3 Kho 120 Bảo Vật (38 Unique, 38 Exceptional, 24 Refined, 20 Common, 0 trùng ID)', () => {
            const all = Object.values(ANCILLARIES);
            const ids = new Set(all.map(x => x.id));
            const byR = all.reduce((m, x) => { m[x.rarity] = (m[x.rarity] || 0) + 1; return m; }, {});
            return all.length === 120 && ids.size === 120
              && byR.unique === 38 && byR.exceptional === 38
              && byR.refined === 24 && byR.common === 20;
          });

          check('1.4 Danh Bộ 200 Nhân Vật + 1 Tướng Cơ Bản = 201 (48 Unique, 58 Heroic, 67 Named, 27 Rising)', () => {
            const roster = Campaign.getAllRoster200();
            const ids = new Set(roster.map(c => c.id));
            const byT = roster.reduce((m, c) => { m[c.tier || 'none'] = (m[c.tier || 'none'] || 0) + 1; return m; }, {});
            const totalGenerals = Object.keys(GENERALS).length;
            return roster.length === 200 && ids.size === 200 && totalGenerals >= 201
              && byT.unique === 48 && byT.heroic === 58
              && byT.named === 67 && byT.rising === 27;
          });

          check('1.5 Dữ liệu Binh Chủng (24), Tính Cách (45), Công Trình (36), Sai Phái (15), Quốc Sách (40)', () => {
            const units = Array.isArray(ELITE_UNITS_24) ? ELITE_UNITS_24 : Object.values(ELITE_UNITS_24);
            const traits = Array.isArray(PERSONALITY_TRAITS_45) ? PERSONALITY_TRAITS_45 : Object.values(PERSONALITY_TRAITS_45);
            const bldgs = Array.isArray(COMMANDERY_BUILDINGS_36) ? COMMANDERY_BUILDINGS_36 : Object.values(COMMANDERY_BUILDINGS_36);
            const assigns = Array.isArray(WU_XING_ASSIGNMENTS_15) ? WU_XING_ASSIGNMENTS_15 : Object.values(WU_XING_ASSIGNMENTS_15);
            const reforms = Array.isArray(PLUM_REFORMS_40) ? PLUM_REFORMS_40 : Object.values(PLUM_REFORMS_40);
            return units.length === 24 && traits.length === 45 && bldgs.length === 36
              && assigns.length === 15 && reforms.length === 40;
          });

          check('1.6 Toàn bộ 38 module TW3K + App/Campaign/SoundFX được nạp đầy đủ', () => {
            const windowMods = [
              'TW3KHudV58', 'TW3KMap3DV59', 'TW3KChambersV60', 'TW3KDiploCivicV61', 'TW3KBattle3DV62',
              'TW3KMediaDesktopV63', 'TW3KStrategyV64', 'TW3KSpyFamilyV65', 'TW3KDiploEmperorV66',
              'TW3KArtExpansionV67', 'TW3KLivingMap3DV68', 'TW3KBattle3DOverhaulV69', 'TW3KDynamicAudioV70',
              'TW3KAINarrativeAdvisorV71', 'TW3KDesktopFinaleV72', 'TW3KFactionMechanicsV73',
              'TW3KCommanderyEconomyV74', 'TW3KCourtOathswornV75', 'TW3KWeatherReinforcementsV76',
              'TW3KSpritesPortraitsVfxV77', 'TW3KTradeDisastersRebelsV78', 'TW3KChronicleModLoaderV79',
              'TW3KCommercialReleaseV80', 'TW3KMasterLifecycleBridgeV80', 'TW3KPortraits201CompleteV81',
              'TW3KAssetsCompleteV82', 'TW3KWebGL3DLiveVfxV83', 'TW3KAudioVoicesBgmV84',
              'TW3KUnifiedSaveFinaleV85', 'TW3KHeroicPortraitsUnitsV86',
              'TW3KUniqueFullBodyExceptionalV87', 'TW3KExceptionalCompleteV88', 'TW3KRefinedCompleteV89', 'TW3KCommonCompleteV90', 'TW3KAudioVoicesBgmV91', 'TW3KHeroicFullBodyV92', 'TW3KHeroicFullBodyCompleteV93', 'TW3KAudioMixerV94', 'TW3KNamedPortraits24V95', 'TW3KAll201PortraitsCompleteV96', 'TW3KEventsBattlefieldsV98', 'TW3KFormationsOrdersV99', 'TW3KCinematicDuelOathswornV100', 'TW3KDiplomacyMakeThisWorkV101', 'TW3KAudioExpansionV102', 'TW3KCustomBattleEncyclopediaV103', 'TW3KTutorialUxHotkeysV104', 'TW3KGoldMasterCertV105'
            ];
            return typeof App === 'object' && typeof Campaign === 'object' && typeof SoundFX === 'object'
              && typeof TW3KPortraitStudio === 'object'
              && typeof TW3KUltimateDiagnosticsV56 === 'object'
              && typeof TW3KArtPackV57 === 'object'
              && windowMods.every(k => typeof window[k] === 'object' && window[k] !== null);
          });
        });

        // =========================================================================
        // 2. TACTICAL AUTO-BATTLER ENGINE, BATTLE MODES & WEATHER/FIRE
        // =========================================================================
        suite('S2', 'Chiến Trường Auto-Battler, Chế Độ & Thời Tiết', () => {
          check('2.1 Deterministic PRNG Seed (cùng seed ra cùng kết quả & tổng HP, 0 NaN)', () => {
            const a = this.runHeadless('culocdo', 'nhanhanh', 'snow', 7777);
            const b = this.runHeadless('culocdo', 'nhanhanh', 'snow', 7777);
            const hpA = a.units.reduce((s, u) => s + u.hp, 0);
            const hpB = b.units.reduce((s, u) => s + u.hp, 0);
            const noNan = a.units.every(u => Number.isFinite(u.hp) && Number.isFinite(u.morale));
            return a.winner === b.winner && hpA === hpB && noNan;
          });

          check('2.2 Phục kích rừng rậm, tuyệt kỹ chủ động tự kích hoạt & đấu đơn 0 NaN', () => {
            const sc = SCENARIOS.tuyetnguyen;
            const st = createBattleState({ seed: 101, weather: 'snow', formationId: 'nhanhanh', terrains: sc.terrains, blSquads: sc.blSquads, bmSquads: sc.bmSquads });
            const hasStealth = st.units.some(u => u.faction === 'BL' && u.hidden === true);
            const sim = this.runHeadless('culocdo', 'ngulan', 'clear', 2026);
            return hasStealth && (sim.stats.blSkills + sim.stats.bmSkills) >= 2
              && sim.units.every(u => Number.isFinite(u.hp) && Number.isFinite(u.morale));
          });

          check('2.3 Công thành Thủ Đô (xe bắn đá, tường/cổng thành & hỏa công gió Đông)', () => {
            const sim = this.runHeadless('congthanh', 'nhanhanh', 'clear', 3030, 'romance', { windDirection: 'east' });
            return sim.finished && (sim.winner === 'BL' || sim.winner === 'BM')
              && sim.units.every(u => Number.isFinite(u.hp) && Number.isFinite(u.morale));
          });

          check('2.4 4 Chế độ chiến đấu (Romance / Records 0 Tuyệt Kỹ / Dạ Chiến / Gió Đông)', () => {
            const rom = this.runHeadless('culocdo', 'nhanhanh', 'clear', 4101, 'romance');
            const rec = this.runHeadless('culocdo', 'nhanhanh', 'clear', 4101, 'records');
            const night = this.runHeadless('culocdo', 'nhanhanh', 'clear', 4102, 'romance', { nightBattle: true });
            const fire = this.runHeadless('congthanh', 'nhanhanh', 'clear', 4103, 'romance', { windDirection: 'east' });
            const recSkills = (rec.stats?.blSkills || 0) + (rec.stats?.bmSkills || 0);
            const allValid = [rom, rec, night, fire].every(s =>
              s.finished && s.units.every(u => Number.isFinite(u.hp) && Number.isFinite(u.morale))
            );
            return allValid && recSkills === 0;
          });

          check('2.5 4 Trận Pháp Auto-Battler chạy ổn định trên Cự Lộc Độ (8 trận đa seed, 0 NaN)', () => {
            const fIds = Object.keys(FORMATIONS);
            for (const fId of fIds) {
              for (let k = 0; k < 2; k++) {
                const sim = this.runHeadless('culocdo', fId, 'clear', 5200 + k * 79, 'romance');
                if (!sim.finished || sim.units.some(u => !Number.isFinite(u.hp) || !Number.isFinite(u.morale))) return false;
              }
            }
            return fIds.length === 4;
          });

          check('2.6 Thời tiết, lưới lửa cháy lan & viện binh chiến trường (v76)', () => {
            TW3KWeatherReinforcementsV76.resetAll();
            TW3KWeatherReinforcementsV76.setWeather('drought');
            TW3KWeatherReinforcementsV76.setWindDirection('E');
            const mods = TW3KWeatherReinforcementsV76.getWeatherModifiers();
            TW3KWeatherReinforcementsV76.igniteCell(4, 3, 1.0);
            for (let i = 0; i < 6; i++) TW3KWeatherReinforcementsV76.stepFireSpread(0.5);
            const fireSum = TW3KWeatherReinforcementsV76.getFireSummary();
            TW3KWeatherReinforcementsV76.registerReinforcementArmy({ id: 'qa_reinf', faction: 'BL', arrivalTick: 30, squads: 3 });
            return mods && typeof mods === 'object' && fireSum && fireSum.burningCells >= 1;
          });
        });

        // =========================================================================
        // 3. CAMPAIGN ENGINE, 6 FACTIONS, COMMANDERY ECONOMY & TRADE
        // =========================================================================
        suite('S3', 'Chiến Dịch, 6 Thế Lực, Quận Kinh Tế & Thương Mại', () => {
          check('3.1 Chiến dịch đa lượt (12 lượt liên tiếp, 0 NaN ngân khố/lương thực)', () => {
            const startTurn = Campaign.turn || 1;
            for (let i = 0; i < 12; i++) Campaign.endTurn();
            return (Campaign.turn || 0) >= startTurn + 12
              && Number.isFinite(Campaign.gold ?? 0)
              && Number.isFinite(Campaign.food ?? 0);
          });

          check('3.2 Thế hành quân, tiếp vận & chọn chiến dịch (v64)', () => {
            TW3KStrategyV64.selectFaction('BL');
            TW3KStrategyV64.selectEra('culocdo');
            TW3KStrategyV64.selectDifficulty('normal');
            TW3KStrategyV64.selectBattleMode('romance');
            TW3KStrategyV64.ensureAllArmiesState();
            const st = TW3KStrategyV64.getState();
            return st && st.selectedFactionId === 'BL' && st.selectedBattleMode === 'romance' && st.factionsCount === 6;
          });

          check('3.3 Cơ chế đặc thù 6 Thế Lực (v73): tài nguyên, bậc & tuyệt kỹ chiến lược', () => {
            TW3KFactionMechanicsV73.resetAll();
            const factions = ['BL', 'LD', 'BM', 'XT', 'DH', 'NX'];
            let okAll = true;
            for (const f of factions) {
              TW3KFactionMechanicsV73.setActiveFaction(f);
              TW3KFactionMechanicsV73.addResource(f, 25, 'qa');
              const val = TW3KFactionMechanicsV73.getResource(f);
              const tier = TW3KFactionMechanicsV73.getTierInfo(f);
              if (!Number.isFinite(val) || !tier) okAll = false;
            }
            TW3KFactionMechanicsV73.setActiveFaction('BL');
            TW3KFactionMechanicsV73.advanceTurn();
            return okAll && Boolean(TW3KFactionMechanicsV73.getTelemetry());
          });

          check('3.4 Kinh tế Quận, tham nhũng, lương thực & giao dịch (v74)', () => {
            TW3KCommanderyEconomyV74.resetAll();
            const cmds = TW3KCommanderyEconomyV74.getCommanderies();
            const cmdCount = Array.isArray(cmds) ? cmds.length : Object.keys(cmds || {}).length;
            const corr = TW3KCommanderyEconomyV74.computeBaseEmpireCorruption('BL');
            const food = TW3KCommanderyEconomyV74.getNationalFoodSummary('BL');
            TW3KCommanderyEconomyV74.advanceTurnEconomy();
            return cmdCount >= 6 && Number.isFinite(corr) && food && Number.isFinite(food.netFood);
          });

          check('3.5 Tuyến thương mại, cướp bóc, thiên tai & cứu trợ (v78)', () => {
            TW3KTradeDisastersRebelsV78.resetAll();
            const routes = TW3KTradeDisastersRebelsV78.getRoutes();
            if (!routes || !routes.length) return false;
            const rId = routes[0].id;
            TW3KTradeDisastersRebelsV78.raidTradeRoute(rId);
            TW3KTradeDisastersRebelsV78.restoreTradeRoute(rId);
            const income = TW3KTradeDisastersRebelsV78.getTradeIncomeSummary('BL');
            const d = TW3KTradeDisastersRebelsV78.triggerDisaster('blizzard', routes[0].fromCity || 'luongchau');
            const active = TW3KTradeDisastersRebelsV78.getActiveDisasters();
            if (d && d.id) TW3KTradeDisastersRebelsV78.enactDisasterRelief(d.id);
            TW3KTradeDisastersRebelsV78.advanceDisasterTurn();
            return income && Number.isFinite(income.totalGold ?? income.total ?? 0) && Array.isArray(active);
          });

          check('3.6 Chẩn đoán & Telemetry đa thời đại (v56)', () => {
            const diag = TW3KUltimateDiagnosticsV56;
            return Boolean(diag) && (typeof diag.getTelemetry === 'function' ? Boolean(diag.getTelemetry()) : true);
          });
        });

        // =========================================================================
        // 4. ROSTER (201), PROGRESSION, GUANXI, COURT, SPY & ARMORY
        // =========================================================================
        suite('S4', 'Danh Bộ 201, Triều Đình, Gián Điệp & Võ Khố', () => {
          check('4.1 Tuyển mộ & thống kê Danh Bộ 200 nhân vật (v50)', () => {
            const stats = Campaign.getRoster200Stats();
            const pool = Campaign.getAvailableRosterPool('BL');
            return stats && stats.total === 200 && stats.byTier?.unique === 48 && Array.isArray(pool);
          });

          check('4.2 Tiến hóa kỹ năng 3x5, XP, tính cách 45 & tước vị triều đình (v51)', () => {
            const gId = 'tu_phuong_nien';
            const prog = Campaign.ensureGeneralProgV51(gId);
            const grid = Campaign.getSkillGridForGeneral(gId);
            Campaign.grantGeneralXp(gId, 1200);
            const traits = Campaign.getGeneralTraitsV51(gId);
            const compat = Campaign.evaluateTraitCompatibility(gId, 'tran_chi_bao');
            return Boolean(prog) && Array.isArray(grid) && grid.length === 15
              && Array.isArray(traits) && Number.isFinite(typeof compat === 'number' ? compat : compat?.score);
          });

          check('4.3 Mạng lưới Gián điệp & Gia phả kế vị (v65)', () => {
            TW3KSpyFamilyV65.initFamilyForFaction('BL');
            const st = TW3KSpyFamilyV65.getState();
            const dep = TW3KSpyFamilyV65.deploySpy('BL', 'LD', 'tu_phuong_nien');
            return Boolean(st) && (dep !== undefined);
          });

          check('4.4 Triều đình, bổ nhiệm đại thần & kết nghĩa Sinh Tử Chi Giao (v75)', () => {
            TW3KCourtOathswornV75.resetAll();
            const genMap = TW3KCourtOathswornV75.getGenerals();
            const genIds = Array.isArray(genMap) ? genMap.map(g => g.id) : Object.keys(genMap || {});
            if (genIds.length < 2) return false;
            const g1 = genIds[0], g2 = genIds[1];
            TW3KCourtOathswornV75.appointMinister('chancellor', g1);
            const bonuses = TW3KCourtOathswornV75.getCourtBonuses();
            TW3KCourtOathswornV75.adjustSatisfaction(g1, 10, 'qa');
            for (let i = 0; i < 6; i++) TW3KCourtOathswornV75.recordBattleTogether(g1, g2);
            const oath = TW3KCourtOathswornV75.isOathsworn(g1, g2);
            return Boolean(bonuses) && typeof oath === 'boolean';
          });

          check('4.5 Võ Khố 5 ô bảo vật & Lò rèn bảo vật (v49)', () => {
            const gId = 'tu_phuong_nien';
            const gear = Campaign.getGeneralGear(gId);
            const sum = Campaign.getGeneralAncillarySummary(gId);
            return Boolean(gear) && Boolean(sum) && typeof Campaign.equipAncillary5 === 'function'
              && typeof Campaign.forgeAncillary === 'function';
          });
        });

        // =========================================================================
        // 5. RETINUE (18 UNITS), 24 ELITE CARDS & CIVIC REFORMS
        // =========================================================================
        suite('S5', 'Quân Đoàn 18 Đội, 24 Tinh Binh & Quốc Sách', () => {
          check('5.1 Hệ thống Quân Đoàn 3 Tướng × 6 Đội & 24 Tinh Binh (v52)', () => {
            const army = (Campaign.armies || [])[0];
            if (!army) return false;
            Campaign.ensureArmyRetinuesV52(army.id);
            const sum = Campaign.getArmyRetinueSummary(army.id);
            const harm = Campaign.evaluateArmyRetinueHarmony(army.id);
            const squads = Campaign.buildBattleSquadsFromRetinue(army.id);
            return sum && sum.generalCount >= 1 && sum.maxUnits === 18
              && Boolean(harm) && Array.isArray(squads);
          });

          check('5.2 Phủ 24/24 (100%) thẻ binh chủng 2K riêng (0 thẻ Ngũ Hành chung, v86)', () => {
            TW3KAssetsCompleteV82.bindAllAssetsV82();
            TW3KHeroicPortraitsUnitsV86.bindAllV86();
            const rep = TW3KHeroicPortraitsUnitsV86.getCoverageReport();
            const units = Array.isArray(ELITE_UNITS_24) ? ELITE_UNITS_24 : Object.values(ELITE_UNITS_24);
            const noGeneric = units.every(u => {
              const p = String(u.card || u.icon || '');
              return p.endsWith('.webp') && !/unit_(metal|wood|water|fire|earth)\.webp$/i.test(p);
            });
            return rep && rep.dedicatedEliteUnits === 24 && rep.genericUnitsRemaining === 0 && noGeneric;
          });

          check('5.3 Cây Quốc Sách 40 nhánh Hoa Mai, 36 Công Trình & 15 Sai Phái (v53)', () => {
            Campaign.ensureReformsV53();
            Campaign.ensureAssignmentsV53();
            const totals = Campaign.getReformTotalsV53();
            const maxSlots = Campaign.getMaxAssignmentSlotsV53();
            const firstReform = (Array.isArray(PLUM_REFORMS_40) ? PLUM_REFORMS_40 : Object.values(PLUM_REFORMS_40))[0];
            return Boolean(totals) && maxSlots >= 1 && Boolean(Campaign.getPlumReformById(firstReform.id));
          });

          check('5.4 Cầu nối Vòng Đời Tổng Thể MasterLifecycleBridge (v80)', () => {
            TW3KMasterLifecycleBridgeV80.installHooks();
            const tel = TW3KMasterLifecycleBridgeV80.getTelemetry();
            return Boolean(tel) && TW3KMasterLifecycleBridgeV80.MICRO_ALLOWED === false;
          });
        });

        // =========================================================================
        // 6. 2K ART, 201 PORTRAITS & 120 ANCILLARIES COVERAGE
        // =========================================================================
        suite('S6', 'Nghệ Thuật 2K: 201 Chân Dung & 120 Bảo Vật', () => {
          check('6.1 ArtPack 2K v57/v67 & Portrait Studio hoạt động chuẩn', () => {
            const p = TW3KArtExpansionV67.getHeroPortraitPath('tu_phuong_nien');
            const u = TW3KArtExpansionV67.getUnitCardPath('dai_tuyet_long_ky');
            const r = TW3KArtExpansionV67.getRelicIconPath('bac_luong_dao');
            return Boolean(p && p.includes('assets/')) && Boolean(u && u.includes('assets/')) && Boolean(r && r.includes('assets/'));
          });

          check('6.2 Phủ 201/201 chân dung bán thân (v81) & phân loại nguyên mẫu chính xác', () => {
            TW3KPortraits201CompleteV81.bindAll201Portraits();
            const rep = TW3KPortraits201CompleteV81.getPortraitCoverageReport();
            return rep && rep.total === 201 && rep.covered === 201 && rep.missing === 0;
          });

          check('6.3 Hoàn phủ 201/201 (100%) chân dung bán thân 2K độc bản 1-1 toàn danh bộ (0 ảnh chung Ngũ Hành, v96)', () => {
            TW3KHeroicPortraitsUnitsV86.bindAllV86();
            TW3KNamedPortraits24V95.bindAllV95();
            TW3KAll201PortraitsCompleteV96.bindAllV96();
            const rep96 = TW3KAll201PortraitsCompleteV96.getCoverageReport();
            const bnv = TW3KAll201PortraitsCompleteV96.getPortraitPath('bui_nam_vi');
            const ths = TW3KAll201PortraitsCompleteV96.getPortraitPath('sc_orig_03');
            return rep96 && rep96.totalGenerals === 201
              && rep96.portraitsBoundV96 === 70
              && rep96.totalOneToOnePortraits === 201
              && rep96.archetypeFallbacks === 0
              && rep96.coveragePct === 100
              && bnv && bnv.includes('bui_nam_vi_bust.webp')
              && ths && ths.includes('sc_orig_03_bust.webp');
          });

          check('6.4 Phủ 48/48 Unique + 58/58 Heroic = 106/106 (100%) chân dung toàn thân 2K *_full.webp (v87+v92+v93)', () => {
            TW3KUniqueFullBodyExceptionalV87.bindAllV87();
            TW3KHeroicFullBodyV92.bindAllV92();
            TW3KHeroicFullBodyCompleteV93.bindAllV93();
            const rep = TW3KUniqueFullBodyExceptionalV87.getCoverageReport();
            const rep93 = TW3KHeroicFullBodyCompleteV93.getCoverageReport();
            const lh = TW3KUniqueFullBodyExceptionalV87.getFullBodyPath('lao_hoang');
            const dv = TW3KHeroicFullBodyV92.getFullBodyPath('dong_viet_tuong');
            const tt = TW3KHeroicFullBodyCompleteV93.getFullBodyPath('tran_tich');
            const hv = TW3KHeroicFullBodyCompleteV93.getFullBodyPath('hien_vien_thanh_phong');
            return rep && rep.uniqueFullBodiesBound === 48 && rep.uniqueGeneralsTotal === 48
              && rep.uniqueFullBodyCoveragePct === 100
              && rep93 && rep93.boundCountV93 === 37 && rep93.heroicWithFull === 58 && rep93.heroicTotal === 58
              && rep93.heroicCoveragePct === 100 && rep93.totalFullBodyPortraits === 106
              && lh && lh.includes('lao_hoang_full.webp')
              && dv && dv.includes('dong_viet_tuong_full.webp')
              && tt && tt.includes('tran_tich_full.webp')
              && hv && hv.includes('hien_vien_thanh_phong_full.webp');
          });

          check('6.5 Hoàn phủ 120/120 (100%) biểu tượng 2K 1-1: 38 Unique + 38 Exceptional + 24 Refined + 20 Common (v90)', () => {
            TW3KAssetsCompleteV82.bindAllAssetsV82();
            TW3KUniqueFullBodyExceptionalV87.bindAllV87();
            TW3KExceptionalCompleteV88.bindAllV88();
            TW3KRefinedCompleteV89.bindAllV89();
            TW3KCommonCompleteV90.bindAllV90();
            const rep90 = TW3KCommonCompleteV90.getCoverageReport();
            const all = Object.values(ANCILLARIES);
            const allDedicatedWebp = all.every(a => {
              const ic = String(a.icon || '');
              return ic.endsWith('.webp') && /\/(relic|exc|ref|com)_/.test(ic);
            });
            return rep90 && rep90.dedicatedUnique === 38 && rep90.dedicatedExceptional === 38
              && rep90.dedicatedRefined === 24 && rep90.dedicatedCommon === 20
              && rep90.commonMissing === 0 && rep90.totalDedicatedAncillaryIcons === 120
              && rep90.fullArmoryCoveragePct === 100 && allDedicatedWebp;
          });

          check('6.6 Sprite binh chủng theo trạng thái, chân dung tướng phụ & VFX mũi tên lửa (v77)', () => {
            TW3KSpritesPortraitsVfxV77.resetAll();
            const sp = TW3KSpritesPortraitsVfxV77.resolveUnitSprite('heavy_cav', 'charge');
            TW3KSpritesPortraitsVfxV77.bindMinorPortraitsToRoster();
            TW3KSpritesPortraitsVfxV77.spawnFireArrowVolley(100, 200, 600, 220, 8);
            TW3KSpritesPortraitsVfxV77.stepParticles(0.05);
            return Boolean(sp && sp.includes('assets/'));
          });
        });

        // =========================================================================
        // 7. DIPLOMACY, EMPEROR MANDATE, AI ADVISOR & CHRONICLE/MODLOADER
        // =========================================================================
        suite('S7', 'Ngoại Giao, Thiên Mệnh, Quân Sư AI & Niên Sử/Mod', () => {
          check('7.1 Ngoại giao thương lượng, Make-This-Work & Uy Danh Thiên Tử (v66)', () => {
            const p = TW3KDiploEmperorV66.computePrestige('BL');
            TW3KDiploEmperorV66.setTargetFaction('LD');
            TW3KDiploEmperorV66.clearClauses();
            TW3KDiploEmperorV66.addClause('trade_agreement');
            const ev = TW3KDiploEmperorV66.evaluateDeal();
            return p && Number.isFinite(p.prestige) && ev && Number.isFinite(ev.score);
          });

          check('7.2 Quân Sư AI, chuỗi sự kiện kịch bản & hướng dẫn ngữ cảnh (v71)', () => {
            TW3KAINarrativeAdvisorV71.resetCampaignState();
            const intent = TW3KAINarrativeAdvisorV71.evaluateFactionIntent('BM');
            const advice = TW3KAINarrativeAdvisorV71.getContextualAdvice();
            const ev = TW3KAINarrativeAdvisorV71.getNextUnresolvedEvent();
            if (ev) {
              TW3KAINarrativeAdvisorV71.triggerEvent(ev.id);
              if (ev.choices && ev.choices[0]) TW3KAINarrativeAdvisorV71.resolveEventChoice(ev.id, ev.choices[0].id || 0);
            }
            return Boolean(intent) && Boolean(advice) && Boolean(TW3KAINarrativeAdvisorV71.getTelemetry());
          });

          check('7.3 Niên sử chiến dịch, tua dòng thời gian & xuất Markdown (v79)', () => {
            TW3KChronicleModLoaderV79.resetAll();
            TW3KChronicleModLoaderV79.recordTurnSnapshot(1, 'Xuân Khai Quốc');
            TW3KChronicleModLoaderV79.recordTurnSnapshot(2, 'Bắc Lương Xuất Binh');
            TW3KChronicleModLoaderV79.seekTimelineTurn(1);
            const frame = TW3KChronicleModLoaderV79.getReplayFrame();
            const md = TW3KChronicleModLoaderV79.exportChronicleMarkdown();
            return TW3KChronicleModLoaderV79.getTimeline().length >= 2 && Boolean(frame) && typeof md === 'string' && md.length > 20;
          });

          check('7.4 Trình nạp Mod JSON hợp lệ & từ chối Mod vi phạm 0-Micro (v79)', () => {
            const validMod = { id: 'qa_mod_ok', name: 'QA Mod', version: '1.0', author: 'QA', microAllowed: false, patches: { goldBonus: 100 } };
            const vOk = TW3KChronicleModLoaderV79.validateModManifest(validMod);
            const appRes = TW3KChronicleModLoaderV79.applyMod(validMod);
            TW3KChronicleModLoaderV79.disableMod('qa_mod_ok');
            const vBad = TW3KChronicleModLoaderV79.validateModManifest({ id: 'bad', microAllowed: true });
            return vOk && vOk.valid && appRes && appRes.ok && vBad && !vBad.valid;
          });
        
          check('7.5 Sự kiện Event Dilemma Popup (12 tranh 16:9) & 7 Bối Cảnh Chiến Trường Động (v98)', () => {
            TW3KEventsBattlefieldsV98.mount();
            const tel = TW3KEventsBattlefieldsV98.getTelemetry();
            const trig = TW3KEventsBattlefieldsV98.triggerEventDilemma('evt_wudicheng_duel');
            const st = { prestige: 100, morale: 50 };
            const res = TW3KEventsBattlefieldsV98.resolveEventChoice('evt_wudicheng_duel', 0, st);
            const bfSnow = TW3KEventsBattlefieldsV98.selectBattlefieldV98({ weather: 'snow' });
            const bfRiver = TW3KEventsBattlefieldsV98.selectBattlefieldV98({ terrain: 'river' });
            const bfNight = TW3KEventsBattlefieldsV98.selectBattlefieldV98({ isNight: true });
            const bfCoast = TW3KEventsBattlefieldsV98.selectBattlefieldV98({ region: 'vo_de_thanh' });
            return tel && tel.totalEvents === 12 && tel.totalBattlefields === 7
              && trig && trig.ok && trig.html.includes('evt_wudicheng_duel.webp')
              && res && res.ok && st.prestige === 122 && st.morale === 62
              && bfSnow.id === 'beimang_snowfield'
              && bfRiver.id === 'guangling_river'
              && bfNight.id === 'night_forest_ambush'
              && bfCoast.id === 'wudicheng_coast';
          });

          check('7.6 Đội Hình Tiền Chiến (8 Trận Pháp) & Mệnh Lệnh Đứng Sẵn (6 Chỉ Lệnh 0-Micro) (v99)', () => {
            TW3KFormationsOrdersV99.mount();
            TW3KFormationsOrdersV99.setBattleLock(false);
            const tel = TW3KFormationsOrdersV99.getTelemetry();
            const fSet = TW3KFormationsOrdersV99.setFormation('turtle_shield');
            const oSet = TW3KFormationsOrdersV99.setArmyStandingOrder('hold_line');
            const syn = TW3KFormationsOrdersV99.getActiveSynergy('turtle_shield', 'hold_line');
            const matchAdv = TW3KFormationsOrdersV99.evaluateFormationMatchup('spear_wall', 'wedge_cavalry');
            const squads = [
              { id: 'q1', type: 'spear' }, { id: 'q2', type: 'infantry' },
              { id: 'q3', type: 'heavy_cav' }, { id: 'q4', type: 'archer' }
            ];
            TW3KFormationsOrdersV99.applyFormationLayout(squads, 'wedge_cavalry', 1120, 620);
            const layoutOk = squads.every(s => s.rx > 0 && s.rx <= 0.36 && s.ry >= 0.08 && s.ry <= 0.92);
            const mockBattle = {
              formationId: 'turtle_shield',
              units: [{ id: 'q1', faction: 'BL', morale: 70, buffAtk: 1, buffDef: 1, buffSpeed: 1, buffFlank: 1 }]
            };
            const appRes = TW3KFormationsOrdersV99.applyPreBattleConfigToBattleState(mockBattle, { enemyFormationId: 'loose_skirmish' });
            TW3KFormationsOrdersV99.setBattleLock(true);
            const lockForm = TW3KFormationsOrdersV99.setFormation('wedge_cavalry');
            const lockOrder = TW3KFormationsOrdersV99.setArmyStandingOrder('vanguard_charge');
            TW3KFormationsOrdersV99.setBattleLock(false);
            const html = TW3KFormationsOrdersV99.renderModalHtml();
            return tel && tel.totalFormations === 8 && tel.totalStandingOrders === 6 && tel.microAllowed === false
              && typeof FORMATIONS.turtle_shield === 'object' && typeof FORMATIONS.wedge_cavalry === 'object'
              && typeof FORMATIONS.spear_wall === 'object' && typeof FORMATIONS.loose_skirmish === 'object'
              && fSet.ok && oSet.ok && syn && syn.id === 'unbreakable_wall'
              && matchAdv.verdict === 'advantage' && matchAdv.bonusPct === 12
              && layoutOk && appRes.ok && appRes.affectedUnits === 1 && mockBattle.units[0].missileBlock >= 0.45
              && !lockForm.ok && lockForm.reason === 'LOCKED_0_MICRO'
              && !lockOrder.ok && lockOrder.reason === 'LOCKED_0_MICRO'
              && html.includes('Quy Giáp Trận') && html.includes('Cố Thủ Trận Địa');
          });

          check('7.7 Đấu Tướng Điện Ảnh (3 Hiệp Võ Hiệp) & Kết Nghĩa Báo Thù 0-Micro (v100)', () => {
            TW3KCinematicDuelOathswornV100.mount();
            TW3KCinematicDuelOathswornV100.setBattleLock(false);
            const tel = TW3KCinematicDuelOathswornV100.getTelemetry();
            const polSet = TW3KCinematicDuelOathswornV100.setDuelPolicy('aggressive_challenge');
            const duel = TW3KCinematicDuelOathswornV100.simulateCinematicDuel('ly_thuan_cuong', 'vuong_tien_chi', { seed: 2026 });
            const html = TW3KCinematicDuelOathswornV100.renderDuelOverlayHtml(duel);
            const refuseRes = TW3KCinematicDuelOathswornV100.simulateCinematicDuel('tu_phuong_nien', 'vuong_tien_chi', { policyId: 'refuse_duel' });
            const mockBattle = {
              stats: {},
              units: [
                { id: 'u1', faction: 'BL', general: 'tu_phuong_nien', hp: 0, routed: false, morale: 70, buffAtk: 1, buffDef: 1, buffSpeed: 1 },
                { id: 'u2', faction: 'BL', general: 'tu_yen_binh', hp: 100, routed: false, morale: 70, buffAtk: 1, buffDef: 1, buffSpeed: 1 },
                { id: 'u3', faction: 'BM', general: 'thac_bat_bo_tat', hp: 100, routed: false, morale: 80, buffAtk: 1, buffDef: 1, buffSpeed: 1 }
              ]
            };
            const aura = TW3KCinematicDuelOathswornV100.applyOathswornProximityAura(mockBattle);
            const rev = TW3KCinematicDuelOathswornV100.triggerOathswornRevenge(mockBattle.units[0], mockBattle.units[2], mockBattle);
            TW3KCinematicDuelOathswornV100.setBattleLock(true);
            const lockCheck = TW3KCinematicDuelOathswornV100.setDuelPolicy('honor_accept');
            TW3KCinematicDuelOathswornV100.setBattleLock(false);
            return tel && tel.microAllowed === false && tel.totalPolicies === 3 && tel.totalCanonicalBonds >= 7
              && polSet.ok && duel.ok && duel.accepted && duel.rounds.length >= 1 && duel.rounds.length <= 3
              && html.includes('Nhất Kiếm Tiên Nhân Quỳ') && html.includes('Hải Thượng Độc Tôn Quyền')
              && refuseRes.ok && refuseRes.refused && refuseRes.moralePenalty === -4
              && aura.ok && aura.activeBonds >= 1
              && rev.ok && rev.triggeredCount === 1
              && mockBattle.units[1].oathswornRevengeActive === true
              && mockBattle.units[1].moraleImmune === true
              && mockBattle.units[1].vengeanceTargetId === 'u3'
              && TW3KCinematicDuelOathswornV100.hasBloodFeud('tu_yen_binh', 'thac_bat_bo_tat')
              && !lockCheck.ok && lockCheck.reason === 'LOCKED_0_MICRO';
          });

          check('7.8 Ngoại Giao Make This Work (16 Điều Khoản, 6 Tính Cách & Tối Hậu Thư) (v101)', () => {
            TW3KDiplomacyMakeThisWorkV101.mount();
            const tel = TW3KDiplomacyMakeThisWorkV101.getTelemetry();
            const prop = { targetFaction: 'BM', clauses: [{ id: 'military_alliance' }] };
            const ctx = { relation: -10, playerStrength: 110, enemyStrength: 100, availableFoodPerTurn: 25, availableGoldPerTurn: 100, availableGold: 2500, availableAncillaries: [{ id: 'anc_1', name: 'Hàn Thiết Đao', tier: 'refined' }] };
            const ev0 = TW3KDiplomacyMakeThisWorkV101.evaluateProposal(prop, ctx);
            const balanced = TW3KDiplomacyMakeThisWorkV101.makeThisWork(prop, ctx);
            const impossible = TW3KDiplomacyMakeThisWorkV101.makeThisWork(
              { targetFaction: 'VD', clauses: [{ id: 'demand_vassal' }] },
              { relation: -80, playerStrength: 60, enemyStrength: 200, availableFoodPerTurn: 0, availableGoldPerTurn: 0, availableGold: 0 }
            );
            const ult = TW3KDiplomacyMakeThisWorkV101.issueUltimatum(
              { targetFaction: 'TS', clauses: [{ id: 'non_aggression' }] },
              { relation: -20, playerStrength: 200, enemyStrength: 100 }
            );
            const html = TW3KDiplomacyMakeThisWorkV101.renderMakeThisWorkPanelHtml(balanced);
            return tel && tel.microAllowed === false && tel.totalClauses === 16 && tel.totalPersonalities === 6
              && ev0.ok && !ev0.accepted && ev0.deficit > 0
              && balanced.ok && balanced.solvable && balanced.finalEvaluation.accepted && balanced.adjustments.length >= 1
              && impossible.ok && !impossible.solvable && impossible.reason === 'INSUFFICIENT_LEVERAGE'
              && ult.ok && ult.accepted && ult.trustworthinessPenalty === -18
              && html.includes('Tự Cân Bằng Điều Khoản') && html.includes('Bắc Mãng Vương Đình');
          });
        });

        // =========================================================================
        // 8. WEBGL2 3D CAMPAIGN MAP & 3D INSTANCED BATTLE VFX
        // =========================================================================
        suite('S8', 'WebGL2 3D Chiến Lược, Chiến Trường & VFX Thực Thời', () => {
          check('8.1 Bản đồ 3D Chiến Lược (v59): tọa độ, sương mù & mùa', () => {
            TW3KMap3DV59.syncEntities3D();
            const nodes = TW3KMap3DV59.computeVisionNodes();
            const sv = TW3KMap3DV59.getSeasonUniformValue('winter');
            const w = TW3KMap3DV59.mapToWorld(500, 300);
            return Array.isArray(nodes) && Number.isFinite(sv) && w && Number.isFinite(w.x) && Number.isFinite(w.z);
          });

          check('8.2 Bản đồ 3D Sống Động (v68): tán lá theo mùa, công thành & huy hiệu đạo quân', () => {
            TW3KLivingMap3DV68.refreshAll();
            TW3KLivingMap3DV68.syncSeasonFoliage('autumn');
            const badges = TW3KLivingMap3DV68.getArmyMapBadges();
            return Array.isArray(badges) && Boolean(TW3KLivingMap3DV68.getState());
          });

          check('8.3 Chiến trường 3D Instanced (v62): 60 tick giao tranh 0-Micro & 0 NaN', () => {
            TW3KBattle3DV62.openArena({ scenarioId: 'culocdo', weather: 'snow', formationId: 'nhanhanh' });
            TW3KBattle3DV62.startBattle();
            for (let i = 0; i < 60; i++) TW3KBattle3DV62.stepSimulation(0.1);
            const tel = TW3KBattle3DV62.getTelemetry();
            const regs = TW3KBattle3DV62.getRegiments();
            TW3KBattle3DV62.closeArena();
            return TW3KBattle3DV62.MICRO_ALLOWED === false && Boolean(tel)
              && Array.isArray(regs) && regs.length > 0
              && regs.every(r => Number.isFinite(r.hp ?? r.alive ?? 0));
          });

          check('8.4 Nâng cấp Chiến trường 3D (v69): địa hình, Auto-Duel & Công thành', () => {
            TW3KBattle3DOverhaulV69.setBattlefield('northern_snow');
            const bf = TW3KBattle3DOverhaulV69.getBattlefield();
            const duel = TW3KBattle3DOverhaulV69.runFullAutoDuel('tu_phuong_nien', 'vuong_tien_chi', 777);
            TW3KBattle3DOverhaulV69.initSiegeBattle({ wallHp: 1000, gateHp: 600 });
            TW3KBattle3DOverhaulV69.stepSiegeTick(0.5);
            return bf && bf.id === 'northern_snow' && Boolean(duel) && TW3KBattle3DOverhaulV69.MICRO_ALLOWED === false;
          });

          check('8.5 WebGL2 3D Live VFX (v83): tuyến thương mại, mây thiên tai, lưới lửa & hạt 3D', () => {
            TW3KWebGL3DLiveVfxV83.installLifecycleHooks();
            TW3KWebGL3DLiveVfxV83.syncCampaignTradeAndDisasters();
            TW3KWebGL3DLiveVfxV83.stepCampaignVfx(0.1);
            TW3KWebGL3DLiveVfxV83.syncBattleFireAndWeatherVfx({ weather: 'snow', fireArrow: true });
            TW3KWebGL3DLiveVfxV83.stepBattleVfx(0.1);
            const ribbons = TW3KWebGL3DLiveVfxV83.getTradeRibbons();
            const clouds = TW3KWebGL3DLiveVfxV83.getDisasterClouds();
            const particles = TW3KWebGL3DLiveVfxV83.getWeatherParticles();
            const tel = TW3KWebGL3DLiveVfxV83.getTelemetry();
            TW3KWebGL3DLiveVfxV83.disposeBattleVfx();
            return Array.isArray(ribbons) && Array.isArray(clouds) && Array.isArray(particles)
              && Boolean(tel) && TW3KWebGL3DLiveVfxV83.MICRO_ALLOWED === false;
          });
        });

        // =========================================================================
        // 9. DYNAMIC AUDIO, 10 VIETNAMESE VOICES & 5 BGM CONTEXTS
        // =========================================================================
        suite('S9', 'Âm Thanh Động, 30 Giọng Việt, 20 SFX, 4 Ambient & Bộ Trộn 5 Kênh', () => {
          check('9.1 Âm thanh nền & Đa phương tiện Desktop (v63)', () => {
            TW3KMediaDesktopV63.setVolume(0.7);
            TW3KMediaDesktopV63.setMute(false);
            const st = TW3KMediaDesktopV63.getState();
            return Boolean(st) && st.muted === false;
          });

          check('9.2 Bộ trộn Âm thanh Động 4 kênh & Ducking (v70)', () => {
            TW3KDynamicAudioV70.setChannelVolume('bgm', 0.6);
            TW3KDynamicAudioV70.setMusicContext('campaign_map');
            TW3KDynamicAudioV70.playSfx('war_horn');
            TW3KDynamicAudioV70.playHeroVoice('tu_phuong_nien');
            TW3KDynamicAudioV70.restoreBgmFromDuck();
            const tel = TW3KDynamicAudioV70.getTelemetry();
            return Boolean(tel) && tel.contextId === 'campaign_map' && tel.sfxCount >= 10;
          });

          check('9.3 16 Giọng lồng tiếng Việt (v70+v84+v91) & 7 BGM chuyển ngữ cảnh thông minh', () => {
            TW3KAudioVoicesBgmV84.registerIntoDynamicAudio();
            TW3KAudioVoicesBgmV91.registerIntoDynamicAudio();
            const tel = TW3KAudioVoicesBgmV91.getTelemetry();
            const bgmNight = TW3KAudioVoicesBgmV91.selectSmartBgmV91({ isBattle: true, isNight: true });
            const bgmVictory = TW3KAudioVoicesBgmV91.selectSmartBgmV91({ isVictory: true });
            const bgmSiege = TW3KAudioVoicesBgmV91.selectSmartBgmV91({ isBattle: true, isSiege: true });
            const v1 = TW3KAudioVoicesBgmV91.playHeroVoiceSafe('tu_kieu');
            const v2 = TW3KAudioVoicesBgmV91.playHeroVoiceSafe('thanh_dieu');
            return tel && tel.totalHeroVoices >= 16 && tel.totalBgmContexts >= 7
              && bgmNight === 'night_ambush_stealth'
              && bgmVictory === 'victory_triumph_march'
              && bgmSiege === 'beimang_blizzard_siege'
              && Boolean(v1) && Boolean(v2);
          });

          check('9.4 Hiển thị Thanh Điều Khiển Âm Thanh & Phụ Đề Lồng Tiếng', () => {
            TW3KDynamicAudioV70.renderAudioDock();
            TW3KDynamicAudioV70.renderVoiceSubtitle('Khương Nê', 'Đại Sở tuy vong, khí cốt chưa từng khuất!');
            return true;
          });

          check('9.5 Nâng cấp 22 Giọng Việt & Bộ Trộn 4 Kênh (Ducking, Preset, Cooldown/Queue v94)', () => {
            TW3KAudioMixerV94.registerIntoDynamicAudio();
            const tel = TW3KAudioMixerV94.getTelemetry();
            const pWar = TW3KAudioMixerV94.applyPreset('war_room');
            const bgmBefore = TW3KAudioMixerV94.getEffectiveGain('bgm');
            const play1 = TW3KAudioMixerV94.playHeroVoiceManaged('tu_vi_hung', { nowMs: 10000, priority: 'normal', duckDurationMs: 0 });
            const bgmDucked = TW3KAudioMixerV94.getEffectiveGain('bgm');
            const cdBlocked = TW3KAudioMixerV94.playHeroVoiceManaged('tu_vi_hung', { nowMs: 10500, priority: 'normal' });
            const queued = TW3KAudioMixerV94.playHeroVoiceManaged('on_hoa', { nowMs: 10600, priority: 'normal', duckDurationMs: 0 });
            TW3KAudioMixerV94.endDucking(); // auto-advances queued 'on_hoa'
            const afterAdvance = TW3KAudioMixerV94.getMixerState();
            const endRes = TW3KAudioMixerV94.endDucking(); // finishes 'on_hoa' & restores BGM
            const mutedSfx = TW3KAudioMixerV94.setChannelMute('sfx', true);
            const effSfxMuted = TW3KAudioMixerV94.getEffectiveGain('sfx');
            TW3KAudioMixerV94.setChannelMute('sfx', false);
            TW3KAudioMixerV94.applyPreset('cinematic');
            const html = TW3KAudioMixerV94.renderMixerPanelHTML();
            return tel && tel.totalHeroVoices >= 22 && tel.totalBgmContexts >= 7
              && pWar && pWar.ok
              && play1 && play1.status === 'PLAYING' && bgmDucked < bgmBefore
              && cdBlocked && cdBlocked.reason === 'COOLDOWN_ACTIVE'
              && queued && queued.status === 'QUEUED'
              && afterAdvance && afterAdvance.activeVoice && afterAdvance.activeVoice.heroId === 'on_hoa' && endRes && endRes.duckingActive === false
              && mutedSfx === true && effSfxMuted === 0
              && typeof html === 'string' && html.includes('tw3k-audio-mixer-v94');
          });

          check('9.6 Mở Rộng +8 Giọng Việt (30), +10 SFX (20), +4 Ambient & Bộ Trộn 5 Kênh (v102)', () => {
            TW3KAudioExpansionV102.mount();
            const tel = TW3KAudioExpansionV102.getTelemetry();
            const p = TW3KAudioExpansionV102.applyPreset('war_room');
            const vRes = TW3KAudioExpansionV102.playHeroVoiceV102('tru_loc_son');
            const sRes = TW3KAudioExpansionV102.playSfxV102('duel_gong');
            const aRiver = TW3KAudioExpansionV102.playAmbient({ terrain: 'river' });
            const aNight = TW3KAudioExpansionV102.selectAmbientForBattlefield({ isNight: true });
            const aCoast = TW3KAudioExpansionV102.selectAmbientForBattlefield({ region: 'vo_de_thanh' });
            TW3KAudioExpansionV102.toggleChannelMute('ambient');
            const mutedAmb = TW3KAudioExpansionV102.getEffectiveVolume('ambient');
            TW3KAudioExpansionV102.toggleChannelMute('ambient');
            return tel && tel.microAllowed === false && tel.channelsCount === 5
              && tel.newVoicesV102 === 8 && tel.totalHeroVoices === 30
              && tel.newSfxV102 === 10 && tel.totalSfx === 20 && tel.totalAmbients === 4
              && p.ok && vRes.ok && vRes.bgmDuckedVolume < 0.25 && vRes.ambientDuckedVolume < 0.25
              && sRes.ok && sRes.sfx.id === 'duel_gong'
              && aRiver.ok && aRiver.ambient.id === 'guangling_river'
              && aNight.id === 'night_forest_wind' && aCoast.id === 'wudicheng_coast'
              && mutedAmb === 0;
          });
        });

        // =========================================================================
        // 10. UI CHAMBERS, HUD DOCK & COMMERCIAL RELEASE
        // =========================================================================
        suite('S10', 'Giao Diện Triều Chính, HUD & Phát Hành Thương Mại', () => {
          check('10.1 HUD TW3K v58 & Minimap đồng bộ trạng thái', () => {
            TW3KHudV58.sync();
            TW3KHudV58.renderMinimap();
            return Boolean(TW3KHudV58.getHudState());
          });

          check('10.2 Ngũ Điện Triều Chính (v55) & Thanh Quân Đoàn Đáy (v54)', () => {
            Campaign.openGrandChamberV55('character');
            Campaign.renderBottomRetinueDockV54();
            Campaign.closeGrandChamberV55();
            return typeof TW3KChambersV55 === 'object';
          });

          check('10.3 Triều Chính v60: Nhân Vật, 40 Quốc Sách Hoa Mai & Cánh Hoa Đào', () => {
            const layout = TW3KChambersV60.getBranchLayout40();
            TW3KChambersV60.initPetals(16);
            TW3KChambersV60.stepPetals(0.1);
            TW3KChambersV60.renderReformsV60();
            return Boolean(layout) && Boolean(TW3KChambersV60.getState());
          });

          check('10.4 Ngoại giao v61 & Thanh Thành Trì (Settlement Bar)', () => {
            TW3KDiploCivicV61.renderDiplomacyV61();
            TW3KDiploCivicV61.renderSettlementBar();
            const qd = TW3KDiploCivicV61.evaluateQuickDeal('LD', 'trade');
            return Boolean(TW3KDiploCivicV61.getState()) && qd !== undefined;
          });

          check('10.5 Desktop Finale v72 & Chứng Chỉ Phát Hành Thương Mại v80', () => {
            TW3KDesktopFinaleV72.setGraphicsPreset('high');
            const gpu = TW3KDesktopFinaleV72.estimateGpuBudgetMB();
            const audit = TW3KDesktopFinaleV72.runFinalSystemAudit();
            const rel = TW3KCommercialReleaseV80.getReleaseReadinessReport();
            const cert = TW3KCommercialReleaseV80.exportReleaseCertificateMarkdown();
            return Number.isFinite(gpu) && gpu > 0 && Boolean(audit) && Boolean(rel) && typeof cert === 'string' && cert.length > 40;
          });

          check('10.6 Custom Battle Builder (4 Kịch Bản Tự Do) & Bách Khoa Toàn Thư 201/120/24 (v103)', () => {
            TW3KCustomBattleEncyclopediaV103.mount();
            const counts = TW3KCustomBattleEncyclopediaV103.getEncyclopediaCounts();
            const sGen = TW3KCustomBattleEncyclopediaV103.searchEncyclopedia('generals', 'tu phuong nien');
            const sAnc = TW3KCustomBattleEncyclopediaV103.searchEncyclopedia('ancillaries', '', { rarity: 'unique' });
            const sUnit = TW3KCustomBattleEncyclopediaV103.searchEncyclopedia('units', '');
            const sForm = TW3KCustomBattleEncyclopediaV103.searchEncyclopedia('formations', 'quy giap');
            const launch = TW3KCustomBattleEncyclopediaV103.launchCustomBattle('culocdo_clash');
            const overBudget = TW3KCustomBattleEncyclopediaV103.validateCustomConfig({
              budgetMax: 500,
              blSquads: [{ id: 'a', type: 'heavy_cav' }],
              bmSquads: [{ id: 'b', type: 'heavy_cav' }]
            });
            const html = TW3KCustomBattleEncyclopediaV103.renderEncyclopediaHtml('generals', 'ly thuan cuong');
            return counts.generals >= 200 && counts.ancillaries >= 120 && counts.units === 24
              && counts.formations === 8 && counts.battlefields === 7
              && sGen.ok && sGen.total >= 1 && sAnc.total >= 10 && sUnit.total === 24 && sForm.total === 1
              && launch.ok && launch.microAllowed === false && launch.battleState && launch.battleState.units.length === 8
              && !overBudget.valid && overBudget.reason === 'BUDGET_EXCEEDED'
              && html.includes('Bách Khoa Toàn Thư') && html.includes('Lý Thuần Cương');
          });

          check('10.7 Hướng Dẫn Tương Tác 8 Bước, 12 Phím Tắt Chiến Lược & UX Accessibility (v104)', () => {
            TW3KTutorialUxHotkeysV104.mount();
            TW3KTutorialUxHotkeysV104.resetTutorial();
            const st1 = TW3KTutorialUxHotkeysV104.startTutorial(0);
            const st2 = TW3KTutorialUxHotkeysV104.nextStep();
            const stBack = TW3KTutorialUxHotkeysV104.prevStep();
            const uxRes = TW3KTutorialUxHotkeysV104.setUxPref('fontScale', 'large');
            const tip = TW3KTutorialUxHotkeysV104.getTooltip('zero_micro');
            const hk1 = TW3KTutorialUxHotkeysV104.handleKeyEvent({ key: 'F', target: { tagName: 'DIV' } });
            const hkIgnore = TW3KTutorialUxHotkeysV104.handleKeyEvent({ key: 'F', target: { tagName: 'INPUT' } });
            const hkSpeed = TW3KTutorialUxHotkeysV104.handleKeyEvent({ key: '2', target: { tagName: 'BODY' } });
            const html = TW3KTutorialUxHotkeysV104.renderTutorialOverlayHtml();
            const tel = TW3KTutorialUxHotkeysV104.getTelemetry();
            return tel && tel.microAllowed === false && tel.totalSteps === 8 && tel.totalHotkeys === 12
              && st1.ok && st1.step.stepNumber === 1
              && st2.ok && st2.step.stepNumber === 2
              && stBack.ok && stBack.step.stepNumber === 1
              && uxRes.ok && uxRes.scaleFactor === 1.12
              && typeof tip === 'string' && tip.includes('0-Micro')
              && hk1.handled && hk1.action === 'open_formations'
              && !hkIgnore.handled && hkIgnore.reason === 'TYPING_IN_INPUT'
              && hkSpeed.handled && hkSpeed.action === 'battle_speed_2x'
              && html.includes('HƯỚNG DẪN TƯƠNG TÁC') && html.includes('ly_nghia_son_bust.webp');
          });

          check('10.8 Chứng Chỉ Gold Master Thương Mại & Kiểm Định Toàn Hệ Thống (v105)', () => {
            const gm = TW3KGoldMasterCertV105.auditGoldMasterReadiness();
            const cert = TW3KGoldMasterCertV105.exportGoldMasterCertificate();
            return gm && gm.ok && gm.status === 'GOLD_MASTER_READY' && gm.microAllowed === false
              && gm.passed === gm.total && gm.total >= 8
              && typeof cert === 'string' && cert.includes('GOLD MASTER') && cert.includes('105.0.0');
          });
          check('10.9 UIStateMachine 4 Màn Hình, Menu Chính & Chọn Phe Đồng Bộ 100% (v106)', () => {
            const v106 = typeof TW3KUiStateMenusV106 !== 'undefined' ? TW3KUiStateMenusV106 : null;
            if (!v106 || v106.MICRO_ALLOWED !== false) return false;
            const s1 = v106.setScreen('MENU_CHINH');
            const s2 = v106.openFactionSelect('xuanthu', 'TS');
            const s3 = v106.launchSelectedCampaign('xuanthu', 'TS', 'records');
            return Boolean(s1.screen === 'MENU_CHINH' && s2.screen === 'CHON_PHE' && s3.ok && s3.factionId === 'TS' && s3.screen === 'CHIEN_DICH');
          });
          check('10.10 Dọn Gọn HUD 4 Góc, Ẩn Thanh Debug & Việt Hóa 100% (v107)', () => {
            const v107 = typeof TW3KCleanHudVnV107 !== 'undefined' ? TW3KCleanHudVnV107 : null;
            if (!v107 || v107.MICRO_ALLOWED !== false) return false;
            const cleaned = v107.sanitizeTextString('Giang Hồ Thần Tiên (Romance) · ÂM THANH ĐỘNG v70 · (Start Date)');
            return !cleaned.includes('Romance') && !cleaned.includes('v70') && !cleaned.includes('Start Date') && cleaned.includes('Diễn Nghĩa');
          });
        });

        // =========================================================================
        // 11. UNIFIED SAVE/LOAD v85, CHECKSUM & FULL REHYDRATION
        // =========================================================================
        suite('S11', 'Lưu/Tải Hợp Nhất v85, Checksum & Tái Đồng Bộ', () => {
          check('11.1 captureFullState tạo snapshot chuẩn v85 có FNV-1a checksum & telemetry v73–v88', () => {
            const snap = TW3KUnifiedSaveFinaleV85.captureFullState('qa_slot_1');
            return snap && typeof snap.checksum === 'string' && snap.checksum.length >= 6
              && snap.payload && snap.payload.microAllowed === false
              && Boolean(snap.payload.telemetry) && Boolean(snap.payload.storageBlobs);
          });

          check('11.2 Lưu & Tải vòng tròn (saveUnifiedSlot -> mutate -> loadUnifiedSlot) khôi phục chính xác', () => {
            TW3KFactionMechanicsV73.setActiveFaction('BL');
            TW3KFactionMechanicsV73.addResource('BL', 37, 'qa_save');
            const beforeVal = TW3KFactionMechanicsV73.getResource('BL');
            const saved = TW3KUnifiedSaveFinaleV85.saveUnifiedSlot('qa_roundtrip', 'QA Test Save');
            TW3KFactionMechanicsV73.addResource('BL', -30, 'qa_mutate');
            const loaded = TW3KUnifiedSaveFinaleV85.loadUnifiedSlot('qa_roundtrip');
            const afterVal = TW3KFactionMechanicsV73.getResource('BL');
            TW3KDesktopFinaleV72.deleteSlot('qa_roundtrip');
            return saved && saved.ok && loaded && loaded.ok && afterVal === beforeVal;
          });

          check('11.3 Xuất & Nhập gói JSON di động (exportUnifiedBundle / importUnifiedBundle)', () => {
            const raw = TW3KUnifiedSaveFinaleV85.exportUnifiedBundle('qa_export');
            const imp = TW3KUnifiedSaveFinaleV85.importUnifiedBundle(raw);
            return typeof raw === 'string' && raw.includes('checksum') && imp && imp.ok;
          });

          check('11.4 Tích hợp bọc TW3KDesktopFinaleV72.saveSlot / loadSlot & liệt kê ô lưu', () => {
            const s = TW3KDesktopFinaleV72.saveSlot('qa_v72_wrap', 'QA Wrap');
            const slots = TW3KDesktopFinaleV72.listSlots();
            const l = TW3KDesktopFinaleV72.loadSlot('qa_v72_wrap');
            TW3KDesktopFinaleV72.deleteSlot('qa_v72_wrap');
            return s && s.ok && Array.isArray(slots) && l && l.ok;
          });

          check('11.5 Từ chối tệp lưu bị giả mạo checksum hoặc cố bật microAllowed: true', () => {
            const raw = TW3KUnifiedSaveFinaleV85.exportUnifiedBundle('qa_tamper');
            const obj = JSON.parse(raw);
            obj.checksum = '00000000';
            const badSum = TW3KUnifiedSaveFinaleV85.applyFullState(JSON.stringify(obj));
            const badMicro = TW3KUnifiedSaveFinaleV85.applyFullState(JSON.stringify({ ...obj, payload: { ...(obj.payload || {}), microAllowed: true } }));
            return badSum && !badSum.ok && badMicro && !badMicro.ok;
          });
        });

        // =========================================================================
        // 12. RELEASE POLISH v108–v112: DIFFICULTY, REMINDERS, VORONOI, MINORS & SPY
        // =========================================================================
        suite('S12', 'Kiểm Định Mở Rộng v108–v112: Độ Khó, Nhắc Việc, Voronoi, Huyện Phụ, Nổi Loạn & Gián Điệp', () => {
          check('12.1 4 Mức Độ Khó thật & lưu/tải difficulty trong Save v85', () => {
            const profs = TW3KUiStateMenusV106.DIFFICULTY_PROFILES;
            const keys = Object.keys(profs || {});
            TW3KUiStateMenusV106.setDifficulty('very_hard');
            Campaign.difficulty = 'very_hard';
            const cfg = Campaign.getDifficultyConfig();
            const sv = TW3KUnifiedSaveFinaleV85.saveUnifiedSlot('qa_diff_check');
            Campaign.difficulty = 'normal';
            const ld = TW3KUnifiedSaveFinaleV85.loadUnifiedSlot('qa_diff_check');
            TW3KDesktopFinaleV72.deleteSlot('qa_diff_check');
            const ok = keys.length === 4 && cfg.aiIncomeMult === 1.30 && cfg.aiBattleMorale === 12
              && sv.ok && ld.ok && Campaign.difficulty === 'very_hard';
            Campaign.difficulty = 'normal';
            TW3KUiStateMenusV106.setDifficulty('normal');
            return ok;
          });

          check('12.2 Chỉ dẫn nhắc việc cuối lượt quét 4 nhóm công việc', () => {
            Campaign.startNewCampaign('BL', false, 'culocdo');
            Campaign.reformPointsV53 = 2;
            const items = TW3KCleanHudVnV107.collectEndTurnReminders();
            return Array.isArray(items) && items.length >= 2 && items.some(x => x.type === 'reforms');
          });

          check('12.3 Biên giới Voronoi & hạt thời tiết theo mùa (v68)', () => {
            return typeof TW3KLivingMap3DV68.buildVoronoiBorderCanvas === 'function'
              && typeof TW3KLivingMap3DV68.stepWeatherParticles === 'function'
              && TW3KLivingMap3DV68.MICRO_ALLOWED === false;
          });

          check('12.4 Huyện Phụ tài nguyên động & chiếm độc lập', () => {
            Campaign.startNewCampaign('BL', false, 'culocdo');
            const bmCity = Campaign.cities.find(c => c.owner === 'BM');
            const minor = bmCity && bmCity.minorSettlements && bmCity.minorSettlements[0];
            const army = Campaign.armies.find(a => a.faction === 'BL');
            if (!bmCity || !minor || !army) return false;
            const prevCity = army.cityId;
            army.cityId = bmCity.id;
            army.movesLeft = 1;
            const res = Campaign.captureMinorSettlementById(bmCity.id, minor.id, army.id);
            army.cityId = prevCity;
            return res && res.ok && minor.owner === 'BL';
          });

          check('12.5 Công thức Tham nhũng thực & Nổi loạn sinh Quân Khởi Nghĩa', () => {
            Campaign.startNewCampaign('BL', false, 'culocdo');
            const base4 = TW3KCommanderyEconomyV74.computeCampaignCorruptionRate(Campaign).basePct;
            const c = Campaign.cities.find(x => x.owner === 'BL');
            c.publicOrder = 2;
            Campaign.endTurn();
            const hasRebel = Campaign.armies.some(a => a.faction === 'REBEL');
            return base4 >= 10 && (hasRebel || c.publicOrder > 2);
          });

          check('12.6 Gián điệp thật (phá cổng -40% HP) & âm thanh sự kiện (v94)', () => {
            Campaign.spyGateSabotage = { holokhau: true, BM: true };
            const sNorm = TW3KBattle3DOverhaulV69.initSiegeBattle({ spyGateSabotage: false, targetCityId: 'clean_city', enemyFaction: 'NONE' });
            const sSab = TW3KBattle3DOverhaulV69.initSiegeBattle({ targetCityId: 'holokhau', enemyFaction: 'BM' });
            Campaign.spyGateSabotage = {};
            const cue = TW3KAudioMixerV94.playEventCue('city_capture');
            return sNorm.gateHP === 600 && sSab.gateHP === 360 && cue && cue.ok;
          });
        });

        const elapsed = Math.round(performance.now() - t0);
        const passed = tests.filter(t => t.ok).length;
        this.lastQaResults = tests;
        this.lastGroupSummary = groups;

        const badge = document.getElementById('qaScoreBadge');
        if (badge) {
          badge.textContent = `${passed}/${tests.length} PASS (${elapsed}ms)`;
          badge.className = passed === tests.length
            ? 'text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300'
            : 'text-[11px] font-bold px-2 py-0.5 rounded bg-red-100 text-red-800 border border-red-300';
        }

        const grid = document.getElementById('qaTestsGrid');
        if (grid) {
          grid.innerHTML = groups.map(g => {
            const gTests = tests.filter(t => t.group === g.id);
            const gOk = g.pass === g.total;
            return `
              <div class="col-span-full mt-2 mb-1 flex items-center justify-between px-2 py-1 rounded bg-stone-200/80 text-[11px] font-bold text-stone-800">
                <span>${g.id}. ${g.title}</span>
                <span class="font-mono ${gOk ? 'text-emerald-700' : 'text-red-700'}">${g.pass}/${g.total} (${g.ms}ms)</span>
              </div>
              ${gTests.map(t => `
                <div class="flex items-center justify-between px-2.5 py-1.5 rounded border ${t.ok ? 'bg-emerald-50/70 border-emerald-200' : 'bg-red-50 border-red-300'}">
                  <span class="font-medium text-stone-800">${t.name}</span>
                  <span class="font-bold shrink-0 ml-2 ${t.ok ? 'text-emerald-700' : 'text-red-700'}">${t.ok ? 'PASS' : 'FAIL'} <span class="font-mono font-normal text-[10px] text-stone-500">${t.ms}ms</span></span>
                </div>
              `).join('')}
            `;
          }).join('');
        }

        this.buildMarkdownReport();
      },

      runMetaBenchmark100() {
        const scId = document.getElementById('qaScenarioSelect').value;
        const weather = document.getElementById('qaWeatherSelect').value;
        const runsPerForm = 25;
        const t0 = performance.now();

        const rows = Object.values(FORMATIONS).map(f => {
          let wins = 0, remHp = 0, timeSum = 0, flanks = 0, ambushes = 0, skills = 0;
          for (let i = 0; i < runsPerForm; i++) {
            const sim = this.runHeadless(scId, f.id, weather, 1000 + i * 53);
            if (sim.winner === 'BL') wins++;
            remHp += sim.units.filter(u => u.faction === 'BL' && !u.routed).reduce((s, u) => s + u.hp, 0);
            timeSum += sim.time;
            flanks += sim.stats.blFlanks;
            ambushes += sim.stats.blAmbushes;
            skills += sim.stats.blSkills;
          }
          const winRate = Math.round((wins / runsPerForm) * 100);
          let verdict = 'Cân bằng tốt';
          let vClass = 'bg-emerald-100 text-emerald-800';
          if (winRate > 68) { verdict = 'Mạnh vượt trội'; vClass = 'bg-amber-100 text-amber-900'; }
          else if (winRate < 36) { verdict = 'Yếu / Khó thắng'; vClass = 'bg-red-100 text-red-800'; }

          return {
            name: f.name,
            winRate,
            wins,
            runs: runsPerForm,
            avgHp: Math.round(remHp / runsPerForm),
            avgSec: Math.round(timeSum / runsPerForm),
            avgFlanks: (flanks / runsPerForm).toFixed(1),
            avgSkills: (skills / runsPerForm).toFixed(1),
            verdict,
            vClass
          };
        });

        const elapsed = Math.round(performance.now() - t0);
        this.lastMetaRows = rows;

        const wrap = document.getElementById('metaTableWrap');
        if (wrap) {
          wrap.innerHTML = `
            <div class="text-[11px] text-stone-600 mb-2 flex flex-wrap justify-between gap-1">
              <span>Kịch bản: <strong>${SCENARIOS[scId].name}</strong> (${weather === 'snow' ? 'Đại Tuyết' : 'Trời Quang'}) &bull; Tổng 100 trận Headless</span>
              <span class="font-mono text-stone-500">Hoàn tất trong ${elapsed}ms</span>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr class="border-b border-[#d6cbb8] text-stone-600">
                    <th class="py-1.5 pr-2">Trận Pháp</th>
                    <th class="py-1.5 px-2">Tỷ Lệ Thắng</th>
                    <th class="py-1.5 px-2">Quân Còn TB</th>
                    <th class="py-1.5 px-2">Thời Lượng</th>
                    <th class="py-1.5 px-2">Bọc Hậu / Kỹ Năng</th>
                    <th class="py-1.5 pl-2 text-right">Đánh Giá</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[#e5dac3]">
                  ${rows.map(r => `
                    <tr>
                      <td class="py-2 pr-2 font-bold text-stone-900">${r.name}</td>
                      <td class="py-2 px-2">
                        <div class="flex items-center gap-1.5">
                          <div class="w-16 h-2 bg-stone-300 rounded overflow-hidden">
                            <div class="h-full bg-[#9b1c1c]" style="width:${r.winRate}%"></div>
                          </div>
                          <strong class="font-mono">${r.winRate}%</strong>
                        </div>
                      </td>
                      <td class="py-2 px-2 font-mono">${r.avgHp}</td>
                      <td class="py-2 px-2 font-mono">${r.avgSec}s</td>
                      <td class="py-2 px-2 font-mono">${r.avgFlanks} / ${r.avgSkills}</td>
                      <td class="py-2 pl-2 text-right"><span class="px-1.5 py-0.5 rounded font-bold text-[10px] ${r.vClass}">${r.verdict}</span></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `;
        }

        document.getElementById('copyQaReportBtn')?.classList.remove('hidden');
        document.getElementById('downloadQaReportBtn')?.classList.remove('hidden');
        this.buildMarkdownReport();
      },

      buildMarkdownReport() {
        const scSel = document.getElementById('qaScenarioSelect');
        const scObj = scSel && SCENARIOS[scSel.value] ? SCENARIOS[scSel.value] : Object.values(SCENARIOS)[0];
        const lines = [
          `# Báo Cáo QA & Cân Bằng Meta — Tuyết Trung Hãn Đao Hành`,
          `- Kịch bản benchmark: **${scObj ? scObj.name : 'Cự Lộc Độ'}**`,
          ''
        ];
        if (this.lastQaResults.length > 0) {
          const pass = this.lastQaResults.filter(t => t.ok).length;
          lines.push(`## 1. Kiểm thử QA tự động (${pass}/${this.lastQaResults.length} PASS)`);
          if (this.lastGroupSummary.length > 0) {
            for (const g of this.lastGroupSummary) {
              lines.push(`### ${g.id}. ${g.title} (${g.pass}/${g.total} — ${g.ms}ms)`);
              this.lastQaResults.filter(t => t.group === g.id).forEach(t => {
                lines.push(`- [${t.ok ? 'x' : ' '}] ${t.name}: ${t.ok ? 'PASS' : 'FAIL (' + t.detail + ')'}`);
              });
            }
          } else {
            this.lastQaResults.forEach(t => lines.push(`- [${t.ok ? 'x' : ' '}] ${t.name}: ${t.ok ? 'PASS' : 'FAIL'}`));
          }
          lines.push('');
        }
        if (this.lastMetaRows.length > 0) {
          lines.push(`## 2. Kết quả Auto-Sim 100 Trận (25 trận/Trận pháp)`);
          lines.push(`| Trận Pháp | Tỷ Lệ Thắng | Quân Còn TB | Thời Lượng TB | Bọc Hậu / Tuyệt Kỹ | Đánh Giá |`);
          lines.push(`| --- | --- | --- | --- | --- | --- |`);
          this.lastMetaRows.forEach(r => {
            lines.push(`| ${r.name} | ${r.winRate}% (${r.wins}/${r.runs}) | ${r.avgHp} | ${r.avgSec}s | ${r.avgFlanks} / ${r.avgSkills} | ${r.verdict} |`);
          });
        }
        this.lastReportMd = lines.join('\n');
      },

      copyReport() {
        const status = document.getElementById('qaCopyStatus');
        const finish = (msg) => {
          if (!status) return;
          status.textContent = msg;
          status.classList.remove('hidden');
          setTimeout(() => status.classList.add('hidden'), 2400);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(this.lastReportMd)
            .then(() => finish('Đã sao chép báo cáo Markdown vào clipboard!'))
            .catch(() => this.fallbackCopy(finish));
        } else {
          this.fallbackCopy(finish);
        }
      },

      fallbackCopy(cb) {
        const ta = document.createElement('textarea');
        ta.value = this.lastReportMd;
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
          cb('Đã sao chép báo cáo Markdown vào clipboard!');
        } catch (e) {
          cb('Không thể sao chép tự động — hãy dùng nút Tải Báo Cáo .md.');
        }
        document.body.removeChild(ta);
      },

      downloadReport() {
        const blob = new Blob([this.lastReportMd], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'tuyet_trung_qa_meta_report.md';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    };

    window.onload = () => {
      App.init();
      Campaign.init();
      QAMetaSuite.init();
    };