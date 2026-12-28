    const Campaign = {
      mode: 'campaign',
      eraId: 'culocdo',
      selectedPickerEra: 'xuanthu',
      coalitionTarget: null,
      coalitionMembers: [],
      playerFaction: 'BL',
      turn: 1,
      gold: 1150,
      food: 1350,
      cities: [],
      armies: [],
      selectedCityId: 'culoc',
      selectedArmyId: 'army_bl_1',
      courtTrust: 60,
      recruitedGuests: [],
      spyUsedThisTurn: false,
      spyActiveForNextBattle: false,
      resolvedBachY: false,
      diplo: { BL: 'truce', BM: 'war', LD: 'truce', TS: 'truce' }, // 'truce' | 'ally' | 'war'
      diploCooldown: {},
      trustworthiness: 100,
      tradePartners: [],
      vassals: [],
      spies: [],
      spyGateSabotage: {},
      dynamicBonds: [],
      battlePairCounts: {},
      courtPositions: { primeMinister: null, grandCommandant: null, administrators: {} },
      emperorState: { proclaimed: false, seats: [] },
      battlesWon: 0,
      sieges: {},
      recalledArmies: [],
      taxLevel: 2,
      generalTitles: {},
      executedGenerals: [],
      pendingCaptive: null,
      perTurnDeals: [],
      vassalGuarantees: [],
      nonAggressionPacts: {},
      allianceTier: 1,
      generalRealms: {},
      dragonQiShift: 0,
      lastDragonQiYear: 0,
      wudichengStage: 0,
      wudichengCleared: false,
      tingchaoUnlocked: [],
      stolenTally: { active: false, resolved: false, choice: null },
      beimangBalance: 0,
      fifthSectInfluence: 40,
      chronicle: [],
      recruitPool: [],
      lastAiDiploTurn: 0,
      generalAges: {},
      familyTree: { rulerId: null, heirId: null, generation: 1, marriages: [] },
      generalStats: {},
      ownedItems: [],
      unlockedReforms: [],
      reformPoints: 1,
      triggeredEvents: [],
      logs: [],
      finished: false,

      init() {
        if (typeof TW3KTheme !== 'undefined' && TW3KTheme.init) TW3KTheme.init();
        this.bindEvents();
        this.startNewCampaign('BL', true);
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
      },

      getFactionInfo(fid, eraId = this.eraId) {
        const base = FACTIONS[fid] || FACTIONS.BL;
        const era = START_DATES[eraId] || START_DATES.culocdo;
        const ov = (era.factionOverrides && era.factionOverrides[fid]) || {};
        return { ...base, ...ov };
      },

      getActiveFactions() {
        const era = START_DATES[this.eraId] || START_DATES.culocdo;
        return era.factions || ['BL', 'BM', 'LD', 'TS'];
      },

      getGatePassInfo(city) {
        if (!city) return null;
        const gpId = city.gatePassId || CITY_GATE_PASS_MAP[city.id];
        return gpId && GATE_PASSES[gpId] ? GATE_PASSES[gpId] : null;
      },

      hasWaterGeneral(army) {
        if (!army || !army.squads) return false;
        return army.squads.some(sq => sq.general && sq.general !== 'none' && getGeneralElement(sq.general).id === 'water');
      },

      getRedeployCost(entry) {
        const base = entry.recallCost || Math.round((entry.squads || []).reduce((s, sq) => s + (RECRUIT_COSTS[sq.type]?.gold || 120), 0) * 0.5);
        const pmDisc = this.courtPositions?.primeMinister ? 0.75 : 1.0;
        return Math.max(60, Math.round(base * pmDisc));
      },

      recallArmy(armyId) {
        const idx = this.armies.findIndex(a => a.id === armyId && a.faction === this.playerFaction);
        if (idx < 0) return false;
        const army = this.armies[idx];
        const leadingSiege = Object.values(this.sieges || {}).some(sg => sg && sg.attackerArmyId === army.id);
        if (leadingSiege) {
          this.showToast('Không thể triệu hồi quân đoàn đang bao vây thành!');
          return false;
        }
        const recallCost = Math.round(army.squads.reduce((s, sq) => s + (RECRUIT_COSTS[sq.type]?.gold || 120), 0) * 0.5);
        this.armies.splice(idx, 1);
        if (!this.recalledArmies) this.recalledArmies = [];
        const recEntry = {
          ...army,
          squads: army.squads.map(sq => ({ ...sq })),
          recalledAtTurn: this.turn,
          recallCost
        };
        this.recalledArmies.push(recEntry);
        this.log(`TRIỆU HỒI VỀ TRIỀU! ${army.name} đã rút khỏi bản đồ để tiết kiệm quân phí — sẵn sàng Tái Triển Khai ở bất kỳ thành nào từ lượt sau (Phí 50%: ${this.getRedeployCost(recEntry)} Bạc).`, 'bl');
        this.renderAll();
        return recEntry;
      },

      redeployArmy(recalledId, targetCityId, ignoreCooldown = false) {
        if (!this.recalledArmies) this.recalledArmies = [];
        const idx = this.recalledArmies.findIndex(a => a.id === recalledId);
        if (idx < 0) return false;
        const entry = this.recalledArmies[idx];
        const city = this.cities.find(c => c.id === targetCityId && c.owner === this.playerFaction);
        if (!city) return false;
        if (this.armies.some(a => a.cityId === targetCityId)) return false;
        if (!ignoreCooldown && this.turn < (entry.recalledAtTurn || 0) + 1) {
          this.showToast('Cần chờ ít nhất 1 lượt sau khi Triệu Hồi mới được Tái Triển Khai!');
          return false;
        }
        const cost = this.getRedeployCost(entry);
        if (this.gold < cost) {
          this.showToast(`Cần ${cost} Bạc để Tái Triển Khai ${entry.name}!`);
          return false;
        }
        this.gold -= cost;
        const hasFast = (city.resource === 'warhorses') || (this.getCityAssignment && this.getCityAssignment(city.id)?.element === 'fire');
        const mTurns = hasFast ? 2 : 3;
        const deployed = {
          ...entry,
          cityId: targetCityId,
          moved: true,
          supplies: 100,
          squads: entry.squads.map(sq => {
            const maxH = Math.round(UNIT_TYPES[sq.type].maxHp * (sq.countScale || 1));
            return { ...sq, currentHp: Math.max(120, Math.round(maxH * 0.35)), musteringTurns: mTurns };
          })
        };
        delete deployed.recalledAtTurn;
        delete deployed.recallCost;
        this.recalledArmies.splice(idx, 1);
        this.armies.push(deployed);
        this.log(`TÁI TRIỂN KHAI THÀNH CÔNG! ${deployed.name} đã tái lập tại ${city.name} (-${cost} Bạc, Chiêu Binh Chậm ${mTurns} lượt).`, 'bl');
        this.renderAll();
        return deployed;
      },

      openFactionSelectModal(isInitial = false) {
        const modal = document.getElementById('factionSelectModal');
        const eraBar = document.getElementById('eraSelectorBar');
        const eraBox = document.getElementById('eraSummaryBox');
        const grid = document.getElementById('factionCardsGrid');
        const closeBtn = document.getElementById('closeFactionModalBtn');
        if (closeBtn) closeBtn.classList.toggle('hidden', isInitial);

        const activeEraId = this.selectedPickerEra || this.eraId || 'xuanthu';
        const era = START_DATES[activeEraId] || START_DATES.xuanthu;

        if (eraBar) {
          eraBar.innerHTML = Object.values(START_DATES).map(e => {
            const sel = e.id === era.id;
            return `
              <button type="button" data-pick-era="${e.id}" class="text-left p-2.5 rounded-lg border transition ${sel ? 'bg-[#1c1917] text-amber-100 border-[#a16207] shadow-md' : 'bg-[#f5efe2] hover:bg-[#ebe3d2] text-stone-800 border-[#d6cbb8]'}">
                <div class="flex items-center justify-between gap-1">
                  <span class="text-[10px] font-bold uppercase tracking-wider ${sel ? 'text-amber-300' : 'text-[#9b1c1c]'}">${e.yearLabel}</span>
                  <span class="text-[10px] px-1.5 py-0.5 rounded ${sel ? 'bg-amber-900/60 text-amber-200' : 'bg-stone-200 text-stone-600'}">${e.factions.length} Phe</span>
                </div>
                <div class="font-serif-vn font-bold text-xs mt-1 leading-snug">${e.name}</div>
              </button>
            `;
          }).join('');
          eraBar.querySelectorAll('[data-pick-era]').forEach(btn => {
            btn.addEventListener('click', () => {
              this.selectedPickerEra = btn.dataset.pickEra;
              this.openFactionSelectModal(isInitial);
            });
          });
        }

        if (eraBox) {
          eraBox.innerHTML = `
            <div class="font-bold text-stone-900">${era.name} <span class="font-normal text-stone-600">&mdash; ${era.subtitle}</span></div>
            <div class="text-[11px] text-stone-700 mt-0.5 leading-relaxed">${era.desc}</div>
          `;
        }

        const modeBar = document.getElementById('modeSelectorBar');
        if (modeBar) {
          const curMode = this.battleMode || 'romance';
          modeBar.innerHTML = Object.values(CAMPAIGN_MODES).map(m => {
            const sel = m.id === curMode;
            return `
              <button type="button" data-pick-mode="${m.id}" class="text-left p-2.5 rounded-lg border transition ${sel ? 'bg-purple-950 text-amber-100 border-purple-500 shadow' : 'bg-[#f5efe2] hover:bg-[#ebe3d2] text-stone-800 border-[#d6cbb8]'}">
                <div class="font-bold text-xs flex items-center justify-between">
                  <span>${m.name}</span>
                  ${sel ? '<span class="text-[10px] px-1.5 py-0.5 rounded bg-amber-400 text-stone-950 font-bold">Đang chọn</span>' : ''}
                </div>
                <div class="text-[10px] mt-0.5 ${sel ? 'text-purple-100' : 'text-stone-600'}">${m.desc}</div>
              </button>
            `;
          }).join('');
          modeBar.querySelectorAll('[data-pick-mode]').forEach(btn => {
            btn.addEventListener('click', () => {
              this.battleMode = btn.dataset.pickMode;
              this.openFactionSelectModal(isInitial);
              this.renderAll();
            });
          });
        }

        const FACTION_SEAL_GLYPHS = {
          BL: '涼', BM: '莽', LY: '離', DC: '楚', DY: '燕',
          DS: '蜀', NG: '吳', QT: '秦', DT: '唐', LH: '漢',
          NM: '蠻', TY: '域', TD: '道', PH: '佛', NH: '儒'
        };
        grid.innerHTML = era.factions.map(fid => {
          const f = this.getFactionInfo(fid, era.id);
          const svg = typeof getGeneralPortraitSVG === 'function' ? getGeneralPortraitSVG(f.leaderId, 60) : '';
          const isCurrent = this.eraId === era.id && this.playerFaction === f.id;
          const sealGlyph = FACTION_SEAL_GLYPHS[f.id] || (f.shortName ? f.shortName.charAt(0).toUpperCase() : '印');
          return `
            <div class="tw3k-faction-scroll-card border ${isCurrent ? 'border-[#a16207] ring-2 ring-[#a16207]/60' : 'border-[#cbbca2]'} rounded-lg p-3 flex flex-col justify-between gap-2.5">
              <div class="flex items-start gap-3">
                <div class="shrink-0 relative">
                  ${svg}
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center justify-between gap-1.5 flex-wrap">
                    <div class="flex items-center gap-1.5 min-w-0">
                      <span class="tw3k-faction-seal-badge shrink-0" style="color:${f.color};background:${f.color}14">${sealGlyph}</span>
                      <h3 class="font-serif-vn text-base font-bold truncate" style="color:${f.color}">${f.name}</h3>
                    </div>
                    <span class="text-[10px] font-bold px-2 py-0.5 rounded border ${f.badgeCls}">${f.shortName}</span>
                  </div>
                  <div class="text-[11px] font-semibold text-stone-700 mt-0.5">${f.leaderTitle}</div>
                  <div class="text-[11px] text-stone-600 mt-1 leading-snug">${f.perk}</div>
                </div>
              </div>
              <div class="bg-[#ebe3d2] rounded px-2.5 py-1.5 text-[11px] text-stone-700 flex flex-wrap items-center justify-between gap-1">
                <span>Khởi đầu: <strong>${f.startGold} Bạc</strong> • <strong>${f.startFood} Lương</strong></span>
                <span>Đích: <strong style="color:${f.color}">${f.targetCityName}</strong></span>
              </div>
              <button type="button" data-pick-faction="${f.id}" class="w-full py-2 rounded ${f.btnCls} text-white text-xs font-bold transition shadow-sm">
                Cầm Quân ${f.shortName} (${era.shortBadge}) — Xuất Chinh!
              </button>
            </div>
          `;
        }).join('');
        grid.querySelectorAll('[data-pick-faction]').forEach(btn => {
          btn.addEventListener('click', () => {
            const fid = btn.dataset.pickFaction;
            modal.classList.add('hidden');
            this.startNewCampaign(fid, false, era.id);
            SoundFX.playDrum();
          });
        });
        modal.classList.remove('hidden');
      },

      startNewCampaign(factionId = this.playerFaction || 'BL', showPicker = false, eraId = this.eraId || 'culocdo') {
        const era = START_DATES[eraId] || START_DATES.culocdo;
        this.eraId = era.id;
        this.selectedPickerEra = showPicker ? 'xuanthu' : era.id;
        const validFid = era.factions.includes(factionId) ? factionId : era.factions[0];
        const fInfo = this.getFactionInfo(validFid, era.id);
        this.playerFaction = fInfo.id;
        this.turn = 1;
        this.gold = fInfo.startGold;
        this.food = fInfo.startFood;
        this.courtTrust = 60;
        this.recruitedGuests = [];
        this.spyUsedThisTurn = false;
        this.spyActiveForNextBattle = false;
        this.resolvedBachY = false;
        this.coalitionTarget = null;
        this.coalitionMembers = [];
        this.diplo = this.initDiploFor(fInfo.id, era.id);
        this.diploCooldown = {};
        this.trustworthiness = 100;
        this.tradePartners = [];
        this.vassals = [];
        this.spies = [];
        this.spyGateSabotage = {};
        this.dynamicBonds = [];
        this.battlePairCounts = {};
        this.courtPositions = { primeMinister: null, grandCommandant: null, administrators: {} };
        this.emperorState = { proclaimed: false, seats: [] };
        this.battlesWon = 0;
        const fMechInit = FACTION_MECHANICS[this.playerFaction] || FACTION_MECHANICS.DEFAULT;
        this.factionMeter = fMechInit.start;
        this.turnHadBattle = false;
        this.assignments = {};
        this.councilProposals = [];
        this.activeCouncilDecree = null;
        this.councilCorrBuffTurns = 0;
        this.lastCouncilYear = 0;
        this.sectInfluence = {
          long_ho: this.playerFaction === 'LD' ? 68 : 42,
          vo_dang: this.playerFaction === 'BL' ? 65 : 48,
          thuong_am: this.playerFaction === 'TS' ? 62 : 50,
          lan_da: this.playerFaction === 'BM' ? 68 : 38
        };
        this.imperialFavor = this.playerFaction === 'LD' ? 82 : this.playerFaction === 'BM' ? 35 : 62;
        this.juBeiTriggered = false;
        this.juBeiChoice = null;
        this.battleMode = this.battleMode || 'romance';
        this.defeatedMasters = [];
        this.generalTraits = {};
        this.sieges = {};
        this.recruitPool = [];
        this.lastAiDiploTurn = 0;
        this.generalAges = {};
        this.familyTree = { rulerId: null, heirId: null, generation: 1, marriages: [] };
        this.generalStats = {};
        const starterItemMap = { BL: 'tu_dong', BM: 'tuyet_long_ma', LD: 'sat_sinh_dao', TS: 'dai_luong_long_tuoc', DV: 'bach_ho_ky', BH: 'xuan_loi', DN: 'tu_dong', HS: 'mai_tu_tuu', ND: 'mai_tu_tuu', TT: 'moc_ma_nguu' };
        const starterItem = starterItemMap[fInfo.id] || 'tu_dong';
        this.ownedItems = era.id === 'luongmang' ? [starterItem, 'xuan_loi'] : [starterItem];
        this.unlockedReforms = era.id === 'luongmang' ? ['thuy_loi', 'luyen_quan'] : [];
        this.reformPoints = 1;
        this.triggeredEvents = [];
        this.recalledArmies = [];
        this.taxLevel = 2;
        this.generalTitles = {};
        this.executedGenerals = [];
        this.pendingCaptive = null;
        this.perTurnDeals = [];
        this.vassalGuarantees = [];
        this.nonAggressionPacts = {};
        this.allianceTier = 1;
        this.generalRealms = {};
        this.dragonQiShift = 0;
        this.lastDragonQiYear = 0;
        this.wudichengStage = 0;
        this.wudichengCleared = false;
        this.tingchaoUnlocked = [];
        this.stolenTally = { active: false, resolved: false, choice: null };
        this.beimangBalance = 0;
        this.fifthSectInfluence = 40;
        // Phase 33: Ngọc Tỷ Đại Tần, Hạn Chế Châu Mục, Chiếu Chỉ Kẻ Thù & Phục Hưng Ly Dương
        this.imperialSealOwner = 'LD';
        this.enemyOfHan = { target: null, turnsLeft: 0, cooldown: 0 };
        this.imperialRestoration = false;
        this.activeCourtTab = this.activeCourtTab || 'court';
        // Phase 34: Mưu Kế Triều Chính, Nội Gián Phản Biến & Trục Xuất Tướng
        this.schemePoints = 35;
        this.schemeUsedThisTurn = false;
        this.activeSchemes = [];
        this.banishedGenerals = [];
        // Phase 35: Lò Rèn Kiếm Trủng (Artisan Forge Commissions)
        this.forgeCooldown = 0;
        this.forgedItems = [];
        // Phase 36: Võ Khố Đội Trưởng (Captain Armoury 0-3)
        this.captainArmouryLvl = 0;
        // Phase 37: Thủy Lộ Quảng Lăng Giang, Thủy Sư & Thiết Tỏa Tây Thục
        this.navalFleetActive = false;
        this.riverChains = {};
        this.swordBreachCd = 0;
        // Phase 38: Mạng Lưới Du Hiệp (Tam Tiến Tam Xuất), Hợp Đồng Đánh Thuê & Loot-Supplies
        this.banditNetworkUnlocked = [];
        this.mercenaryContract = null;
        this.mercenaryFame = 0;
        this.lootSuppliesMode = false;
        // Phase 39: Quy Phục Bộ Tộc Tây Vực, Chiến Ý (0-10) & Đồng Hồ Vận Mệnh (Reckless Luck)
        this.subjugatedTribes = [];
        this.momentum = 3;
        this.peaceStreak = 0;
        this.recklessLuck = 65;
        this.claimedLuckMissions = [];
        // Phase 40: Tứ Đại Khuynh Hướng chữ U (0-250) & 3 Kết Cục Đại Tần / Khai Thiên Môn
        this.alignments = { spirit: 40, mind: 40, might: 40, wealth: 40 };
        this.completedFinale = null;
        this.chronicle = [{ year: 1, turn: 1, title: 'Khai Màn Chiến Dịch', detail: `${fInfo.shortName} xuất quân tại mốc ${era.shortBadge}.` }];
        this.finished = false;
        this.logs = [];

        this.cities = [
          // Bắc Lương (Tây Bắc)
          { id: 'langchau', name: 'Lăng Châu', owner: 'BL', x: 115, y: 355, foodYield: 320, goldYield: 240, farmLvl: 1, barrackLvl: 1, terrainKey: 'capital_siege', isCapital: 'BL', links: ['uchau', 'luuchau', 'taythuc'] },
          { id: 'uchau', name: 'U Châu', owner: 'BL', x: 130, y: 175, foodYield: 180, goldYield: 190, farmLvl: 1, barrackLvl: 2, terrainKey: 'ambush_pass', links: ['langchau', 'luuchau', 'culoc', 'modung'] },
          { id: 'luuchau', name: 'Lưu Châu', owner: 'BL', x: 295, y: 320, foodYield: 220, goldYield: 200, farmLvl: 1, barrackLvl: 1, terrainKey: 'hill_fort', links: ['langchau', 'uchau', 'culoc', 'holokhau', 'taythuc'] },
          { id: 'culoc', name: 'Cự Lộc Thành', owner: 'BL', x: 350, y: 185, foodYield: 140, goldYield: 170, farmLvl: 1, barrackLvl: 2, terrainKey: 'hill_fort', links: ['uchau', 'luuchau', 'holokhau', 'modung'] },
          // Bắc Mãng (Đông Bắc)
          { id: 'holokhau', name: 'Hồ Lô Khẩu', owner: 'BM', x: 525, y: 270, foodYield: 160, goldYield: 150, farmLvl: 1, barrackLvl: 1, terrainKey: 'ambush_pass', links: ['luuchau', 'culoc', 'donhoang', 'longyeu'] },
          { id: 'modung', name: 'Mộ Dung Thành', owner: 'BM', x: 520, y: 105, foodYield: 200, goldYield: 180, farmLvl: 1, barrackLvl: 1, terrainKey: 'steppe_plains', links: ['uchau', 'culoc', 'longyeu', 'vuongdinh'] },
          { id: 'donhoang', name: 'Đôn Hoàng Quan', owner: 'BM', x: 695, y: 340, foodYield: 220, goldYield: 210, farmLvl: 1, barrackLvl: 1, terrainKey: 'hill_fort', links: ['holokhau', 'longyeu', 'dongviet'] },
          { id: 'longyeu', name: 'Long Yêu Thành', owner: 'BM', x: 725, y: 195, foodYield: 260, goldYield: 250, farmLvl: 1, barrackLvl: 2, terrainKey: 'steppe_plains', links: ['holokhau', 'modung', 'donhoang', 'vuongdinh'] },
          { id: 'vuongdinh', name: 'Bắc Mãng Vương Đình', owner: 'BM', x: 880, y: 100, foodYield: 350, goldYield: 350, farmLvl: 2, barrackLvl: 2, terrainKey: 'capital_siege', isCapital: 'BM', links: ['modung', 'longyeu'] },
          // Tây Sở Phục Quốc (Tây Nam — DLC)
          { id: 'taythuc', name: 'Tây Thục Ải', owner: 'TS', x: 235, y: 452, foodYield: 190, goldYield: 175, farmLvl: 1, barrackLvl: 1, terrainKey: 'ambush_pass', links: ['langchau', 'luuchau', 'taysocodo', 'dongviet'] },
          { id: 'taysocodo', name: 'Tây Sở Cố Đô', owner: 'TS', x: 425, y: 482, foodYield: 250, goldYield: 240, farmLvl: 2, barrackLvl: 2, terrainKey: 'capital_siege', isCapital: 'TS', links: ['taythuc', 'thaian'] },
          // Ly Dương Vương Triều (Đông Nam — DLC)
          { id: 'dongviet', name: 'Đông Việt Quan', owner: 'LD', x: 655, y: 435, foodYield: 230, goldYield: 250, farmLvl: 1, barrackLvl: 2, terrainKey: 'hill_fort', links: ['donhoang', 'taythuc', 'thaian'] },
          { id: 'thaian', name: 'Thái An Thành', owner: 'LD', x: 855, y: 472, foodYield: 260, goldYield: 340, farmLvl: 2, barrackLvl: 2, terrainKey: 'capital_siege', isCapital: 'LD', links: ['dongviet', 'taysocodo'] }
        ];

        this.armies = [
          {
            id: 'army_bl_1', name: 'Bắc Lương Trung Quân', faction: 'BL', cityId: 'culoc', moved: false,
            squads: [
              { id: 'c_bl1', name: 'Bạch Y Trường Thương', type: 'spear', general: 'tran_chi_bao', gambit: 'hold', currentHp: 1350, countScale: 1.0 },
              { id: 'c_bl2', name: 'Thiết Bích Trọng Bộ', type: 'infantry', general: 'te_duong_quoc', gambit: 'hold', currentHp: 1450, countScale: 1.0 },
              { id: 'c_bl3', name: 'U Yên Nỏ Thủ', type: 'archer', general: 'none', gambit: 'hold', currentHp: 850, countScale: 1.0 },
              { id: 'c_bl4', name: 'Thiết Kỵ Tiền Phong', type: 'heavy_cav', general: 'tru_loc_son', gambit: 'flank', currentHp: 1200, countScale: 1.0 }
            ]
          },
          {
            id: 'army_bl_2', name: 'Đại Tuyết Long Kỵ Đoàn', faction: 'BL', cityId: 'uchau', moved: false,
            squads: [
              { id: 'c_bl5', name: 'Đại Tuyết Long Kỵ (Tả)', type: 'heavy_cav', general: 'vien_ta_tong', gambit: 'flank', currentHp: 1200, countScale: 1.0 },
              { id: 'c_bl6', name: 'Thế Tử Thân Vệ Kỵ', type: 'heavy_cav', general: 'tu_phuong_nien', gambit: 'duel_seek', currentHp: 1200, countScale: 1.0 },
              { id: 'c_bl7', name: 'U Châu Nỏ Thủ', type: 'archer', general: 'none', gambit: 'hold', currentHp: 850, countScale: 1.0 }
            ]
          },
          {
            id: 'army_bm_1', name: 'Lang Kỵ Tiên Phong', faction: 'BM', cityId: 'holokhau', moved: false,
            squads: [
              { id: 'c_bm1', name: 'Lang Kỵ Hồ Lạc Khôi', type: 'heavy_cav', general: 'ho_lac_khoi', gambit: 'flank', currentHp: 1200, countScale: 1.0 },
              { id: 'c_bm2', name: 'Đao Thủ Bắc Mãng', type: 'infantry', general: 'none', gambit: 'charge', currentHp: 1450, countScale: 1.0 },
              { id: 'c_bm3', name: 'Mâu Binh Bắc Mãng', type: 'spear', general: 'none', gambit: 'charge', currentHp: 1350, countScale: 1.0 },
              { id: 'c_bm4', name: 'Kỵ Cung Thảo Nguyên', type: 'archer', general: 'none', gambit: 'hold', currentHp: 850, countScale: 1.0 }
            ]
          },
          {
            id: 'army_bm_2', name: 'Thiết Giáp Đổng Trác', faction: 'BM', cityId: 'longyeu', moved: false,
            squads: [
              { id: 'c_bm5', name: 'Trọng Bộ Đổng Trác', type: 'infantry', general: 'dong_trac', gambit: 'charge', currentHp: 1500, countScale: 1.05 },
              { id: 'c_bm6', name: 'Thiết Kỵ Bắc Mãng', type: 'heavy_cav', general: 'none', gambit: 'flank', currentHp: 1250, countScale: 1.05 },
              { id: 'c_bm7', name: 'Trường Mâu Bắc Mãng', type: 'spear', general: 'none', gambit: 'hold', currentHp: 1350, countScale: 1.0 },
              { id: 'c_bm8', name: 'Cung Thủ Long Yêu', type: 'archer', general: 'none', gambit: 'hold', currentHp: 850, countScale: 1.0 }
            ]
          },
          {
            id: 'army_bm_3', name: 'Hồng Đề Long Tượng Quân', faction: 'BM', cityId: 'vuongdinh', moved: false,
            squads: [
              { id: 'c_bm9', name: 'Long Tượng Thân Vệ', type: 'heavy_cav', general: 'thac_bat_bo_tat', gambit: 'duel_seek', currentHp: 1500, countScale: 1.25 },
              { id: 'c_bm10', name: 'Thiết Kỵ Vương Đình', type: 'heavy_cav', general: 'none', gambit: 'flank', currentHp: 1300, countScale: 1.1 },
              { id: 'c_bm11', name: 'Trọng Bộ Vương Đình', type: 'infantry', general: 'none', gambit: 'charge', currentHp: 1500, countScale: 1.1 },
              { id: 'c_bm12', name: 'Trường Mâu Hoàng Gia', type: 'spear', general: 'none', gambit: 'hold', currentHp: 1400, countScale: 1.05 },
              { id: 'c_bm13', name: 'Cung Nỏ Vương Đình', type: 'archer', general: 'none', gambit: 'hold', currentHp: 900, countScale: 1.05 }
            ]
          },
          {
            id: 'army_ld_1', name: 'Ly Dương Kinh Sư Cấm Vệ', faction: 'LD', cityId: 'thaian', moved: false,
            squads: [
              { id: 'c_ld1', name: 'Cấm Vệ Binh Thánh', type: 'infantry', general: 'co_kiem_duong', gambit: 'hold', currentHp: 1550, countScale: 1.15 },
              { id: 'c_ld2', name: 'Huyền Giáp Nhân Miêu', type: 'heavy_cav', general: 'han_dieu_tu', gambit: 'duel_seek', currentHp: 1300, countScale: 1.1 },
              { id: 'c_ld3', name: 'Ly Dương Trường Thương', type: 'spear', general: 'none', gambit: 'hold', currentHp: 1400, countScale: 1.05 },
              { id: 'c_ld4', name: 'Thần Cơ Nỏ Thủ', type: 'archer', general: 'none', gambit: 'hold', currentHp: 900, countScale: 1.05 }
            ]
          },
          {
            id: 'army_ts_1', name: 'Tây Sở Phục Quốc Quân', faction: 'TS', cityId: 'taysocodo', moved: false,
            squads: [
              { id: 'c_ts1', name: 'Thanh Y Nho Quân', type: 'infantry', general: 'tao_truong_khanh', gambit: 'duel_seek', currentHp: 1500, countScale: 1.15 },
              { id: 'c_ts2', name: 'Long Tước Kiếm Vệ', type: 'heavy_cav', general: 'khuong_ne', gambit: 'flank', currentHp: 1300, countScale: 1.1 },
              { id: 'c_ts3', name: 'Tây Sở Trường Mâu', type: 'spear', general: 'none', gambit: 'hold', currentHp: 1350, countScale: 1.05 },
              { id: 'c_ts4', name: 'Tây Sở Cung Thủ', type: 'archer', general: 'none', gambit: 'hold', currentHp: 850, countScale: 1.0 }
            ]
          }
        ];

        if (era.id === 'xuanthu') {
          this.cities = era.cities.map(c => ({ ...c, links: [...c.links] }));
          this.armies = era.armies.map(a => ({ ...a, squads: a.squads.map(sq => ({ ...sq })) }));
        } else if (era.id === 'luongmang') {
          const lmOwners = { taythuc: 'TS', taysocodo: 'TS', luuchau: 'TS', dongviet: 'TS', thaian: 'LD', donhoang: 'LD', langchau: 'BL', uchau: 'BL', culoc: 'BL', holokhau: 'BM', modung: 'BM', longyeu: 'BM', vuongdinh: 'BM' };
          this.cities.forEach(c => { if (lmOwners[c.id]) c.owner = lmOwners[c.id]; });
          this.armies.forEach(a => {
            a.squads.forEach(sq => {
              sq.currentHp = Math.round(sq.currentHp * 1.15);
              if (sq.general && sq.general !== 'none') {
                this.generalStats[sq.general] = { level: 3, xp: 40, satisfaction: 82, item: null };
              }
            });
          });
        }

        const myArmy = this.armies.find(a => a.id === fInfo.startArmyId) || this.armies.find(a => a.faction === fInfo.id);
        this.selectedCityId = this.cities.some(c => c.id === fInfo.startCityId) ? fInfo.startCityId : (this.cities.find(c => c.owner === fInfo.id)?.id || this.cities[0].id);
        this.selectedArmyId = myArmy ? myArmy.id : null;
        document.getElementById('campEndModal').classList.add('hidden');
        this.log(`[${era.yearLabel}] ${era.name} khởi tranh! Bạn cầm quân ${fInfo.name} — mục tiêu đánh chiếm ${fInfo.targetCityName}.`, 'bl');
        this.setMode('campaign');
        (this.armies || []).forEach(a => { if (typeof a.supplies !== 'number') a.supplies = 100; });
        this.refreshRecruitPool();
        this.initFamilyTree();
        this.corruptionRate = 0;
        this.aiWars = {};
        this.defectedGenerals = [];
        this.aiPeacePacts = {};
        this.aiHegemonTarget = null;
        this.difficulty = ['normal', 'hard', 'very_hard', 'legendary'].includes(this.difficulty) ? this.difficulty : 'normal';
        this.cities.forEach((c, idx) => {
          if (!c.resource) c.resource = CITY_RESOURCE_MAP[c.id] || 'grain';
          this.ensureCityFields(c, idx);
        });
        this.initialCityCounts = {};
        this.cities.forEach(c => {
          if (c.owner && c.owner !== 'REBEL') {
            this.initialCityCounts[c.owner] = (this.initialCityCounts[c.owner] || 0) + 1;
          }
        });
        this.renderAll();
        if (showPicker) this.openFactionSelectModal(true);
      },

      initDiploFor(fid, eraId = this.eraId || 'culocdo') {
        const era = START_DATES[eraId] || START_DATES.culocdo;
        const base = {};
        era.factions.forEach(f => { base[f] = 'truce'; });
        if (era.id === 'xuanthu') {
          if (fid === 'LD') { base.TS = 'war'; base.DV = 'war'; base.DN = 'war'; }
          else if (['TS', 'DV', 'BH', 'DN', 'ND', 'TT'].includes(fid)) { base.LD = 'war'; }
          else if (fid === 'HS') { /* Hậu Tống – Hậu Tùy khởi đầu trung lập nhờ ngoại giao tả hữu phùng nguyên */ }
          else if (fid === 'BM') { base.BH = 'war'; base.DN = 'war'; }
        } else if (era.id === 'luongmang') {
          era.factions.forEach(f => { if (f !== fid) base[f] = 'war'; });
        } else {
          if (fid === 'BL') { base.BM = 'war'; }
          else if (fid === 'BM') { base.BL = 'war'; }
          else if (fid === 'LD') { base.BM = 'war'; base.TS = 'war'; }
          else if (fid === 'TS') { base.LD = 'war'; }
        }
        delete base[fid];
        return base;
      },

      triggerCoalitionAgainst(targetFid, initiatorName = 'Thiên Hạ') {
        const active = this.getActiveFactions();
        const members = active.filter(f => f !== targetFid && this.cities.some(c => c.owner === f));
        if (members.length < 2) return false;
        this.coalitionTarget = targetFid;
        this.coalitionMembers = members;
        const pf = this.playerFaction;
        if (targetFid === pf) {
          members.forEach(m => { this.diplo[m] = 'war'; });
          this.log(`HỢP TUNG KHÁNG BÁ! ${members.map(m => FACTIONS[m].shortName).join(', ')} lập Liên Minh Hợp Tung cùng tuyên chiến ${FACTIONS[pf].shortName}!`, 'bm');
        } else if (members.includes(pf)) {
          this.diplo[targetFid] = 'war';
          members.forEach(m => { if (m !== pf) this.diplo[m] = 'ally'; });
          this.log(`HỢP TUNG THÀNH CÔNG! ${initiatorName} hiệu triệu ${members.map(m => FACTIONS[m].shortName).join(', ')} kết minh cùng đánh ${FACTIONS[targetFid].shortName}!`, 'bl');
        }
        return true;
      },

      getDifficultyConfig(diffId = this.difficulty) {
        const table = {
          normal:    { id: 'normal',    name: 'Thường',      aiIncomeMult: 1.0,  aiUpkeepMult: 1.0,  aiBattleMorale: 0,  diploPenalty: 0,   playerPoDelta: 0,  autoSaveEachTurn: false },
          hard:      { id: 'hard',      name: 'Khó',         aiIncomeMult: 1.15, aiUpkeepMult: 1.0,  aiBattleMorale: 6,  diploPenalty: -5,  playerPoDelta: 0,  autoSaveEachTurn: false },
          very_hard: { id: 'very_hard', name: 'Cực Khó',     aiIncomeMult: 1.30, aiUpkeepMult: 0.85, aiBattleMorale: 12, diploPenalty: -10, playerPoDelta: 0,  autoSaveEachTurn: false },
          legendary: { id: 'legendary', name: 'Huyền Thoại', aiIncomeMult: 1.45, aiUpkeepMult: 0.85, aiBattleMorale: 16, diploPenalty: -12, playerPoDelta: -3, autoSaveEachTurn: true  }
        };
        return table[diffId] || table.normal;
      },

      evaluateQuickDeal({ targetId, treaty, offerGold = 0, offerFood = 0, offerItem = '', offerCityId = '' }) {
        const pf = this.playerFaction;
        const st = this.diplo[targetId] || 'truce';
        const myTroops = this.getFactionTroops(pf);
        const theirTroops = Math.max(1, this.getFactionTroops(targetId));
        const powerRatio = myTroops / theirTroops;
        const powerBonus = Math.max(-18, Math.min(24, Math.round((powerRatio - 1.0) * 18)));
        const trustBonus = Math.round(((this.trustworthiness ?? 100) - 70) * 0.35);

        let base = 0;
        if (treaty === 'trade') base = st === 'war' ? -45 : (st === 'ally' ? 12 : -4);
        else if (treaty === 'peace') base = st === 'war' ? -14 : -99;
        else if (treaty === 'ally') base = st === 'war' ? -32 : -12;
        else if (treaty === 'vassal') base = -34 + (powerRatio >= 1.5 ? 16 : 0);
        else if (treaty === 'swap_city') base = -38;
        else if (treaty === 'food_for_gold') base = st === 'war' ? -45 : 6;
        else if (treaty === 'buy_ancillary') base = st === 'war' ? -55 : -18;
        else if (treaty === 'non_aggression') base = st === 'war' ? -40 : 4;

        const goldPts = Math.round((offerGold || 0) / 18);
        const foodPts = Math.round((offerFood || 0) / 24);
        const itemPts = offerItem ? 22 : 0;
        const cityPts = offerCityId ? 36 : 0;

        const diffPen = this.getDifficultyConfig().diploPenalty || 0;
        const score = base + powerBonus + trustBonus + goldPts + foodPts + itemPts + cityPts + diffPen;
        return { score, accepted: score >= 0, base, powerBonus, trustBonus, sweetener: goldPts + foodPts + itemPts + cityPts };
      },

      executeQuickDeal(opts) {
        const { targetId, treaty, offerGold = 0, offerFood = 0, offerItem = '', offerCityId = '' } = opts;
        const pf = this.playerFaction;
        const res = this.evaluateQuickDeal(opts);
        if (!res.accepted) {
          this.showToast(`Đối phương từ chối thỏa thuận (Điểm: ${res.score}). Hãy thêm Bạc, Lương hoặc Thần Binh!`);
          return false;
        }
        if (offerGold > this.gold || offerFood > this.food) {
          this.showToast('Không đủ Bạc hoặc Quân Lương để ký kết!');
          return false;
        }

        const tName = FACTIONS[targetId]?.shortName || targetId;
        this.gold -= offerGold;
        this.food -= offerFood;
        if (offerItem) {
          this.ownedItems = this.ownedItems.filter(id => id !== offerItem);
          Object.values(this.generalStats).forEach(gs => { if (gs.item === offerItem) gs.item = null; });
        }
        if (offerCityId) {
          const c = this.cities.find(x => x.id === offerCityId && x.owner === pf && !x.isCapital);
          if (c) c.owner = targetId;
        }

        if (treaty === 'trade') {
          if (!this.tradePartners.includes(targetId)) this.tradePartners.push(targetId);
          this.log(`Thông Thương với ${tName} thành công! (+75 Bạc/lượt, Điểm thương lượng: +${res.score})`, 'bl');
        } else if (treaty === 'peace') {
          this.diplo[targetId] = 'truce';
          this.log(`Ký Hòa Ước ngừng chiến với ${tName} thành công!`, 'bl');
        } else if (treaty === 'ally') {
          this.diplo[targetId] = 'ally';
          this.log(`Ký Liên Minh Quân Sự với ${tName}! (+60 Bạc, +100 Lương/lượt)`, 'bl');
        } else if (treaty === 'vassal') {
          this.diplo[targetId] = 'ally';
          if (!this.vassals.includes(targetId)) this.vassals.push(targetId);
          this.log(`THU PHỤC CHƯ HẦU! ${tName} thần phục nộp cống +90 Bạc/lượt!`, 'bl');
        } else if (treaty === 'swap_city') {
          const targetCity = this.cities.find(c => c.owner === targetId && !c.isCapital);
          if (targetCity) {
            targetCity.owner = pf;
            targetCity.publicOrder = 55;
            this.log(`Ngoại giao đỉnh cao! ${tName} nhượng thành ${targetCity.name} cho ${FACTIONS[pf].shortName}!`, 'bl');
          }
        } else if (treaty === 'food_for_gold') {
          if (!this.perTurnDeals) this.perTurnDeals = [];
          this.perTurnDeals.push({
            id: `deal_${Date.now()}_${Math.floor(Math.random() * 999)}`,
            partnerId: targetId,
            goldDelta: 140,
            foodDelta: -80,
            turnsLeft: 10,
            label: `Bán Lương cho ${tName} (+140 Bạc / -80 Lương)`
          });
          this.log(`THƯƠNG VỤ 10 LƯỢT! Bán Quân Lương định kỳ cho ${tName} (+140 Bạc, -80 Lương mỗi lượt trong 10 lượt).`, 'bl');
        } else if (treaty === 'buy_ancillary') {
          const unowned = Object.keys(ANCILLARIES).filter(id => !(this.ownedItems || []).includes(id));
          if (unowned.length > 0) {
            const pick = unowned[0];
            this.ownedItems.push(pick);
            this.log(`THU MUA BẢO VẬT! Mua thành công ${ANCILLARIES[pick].name} từ ${tName}!`, 'bl');
          } else {
            this.gold += 200;
            this.log(`Kho Thần Binh đã đủ! ${tName} quy đổi thành +200 Bạc.`, 'bl');
          }
        } else if (treaty === 'non_aggression') {
          if (!this.nonAggressionPacts) this.nonAggressionPacts = {};
          this.nonAggressionPacts[targetId] = 10;
          if (this.diplo[targetId] === 'war') this.diplo[targetId] = 'truce';
          this.trustworthiness = Math.min(100, (this.trustworthiness ?? 100) + 2);
          this.log(`HIỆP ƯỚC BẤT XÂM PHẠM! Ký hòa hiếu 10 lượt với ${tName} (+6 Tín Nghĩa).`, 'bl');
        }
        this.trustworthiness = Math.min(100, (this.trustworthiness ?? 100) + 4);
        this.renderAll();
        return true;
      },

      declareWarOn(targetId, isManual = true) {
        if (!targetId || targetId === 'REBEL') return { ok: false, reason: 'invalid_target' };
        const pf = this.playerFaction;
        if (targetId === pf) return { ok: false, reason: 'self_target' };
        if (!this.diplo) this.diplo = {};
        if (!this.aiWars) this.aiWars = {};
        const tName = FACTIONS[targetId]?.shortName || FACTIONS[targetId]?.name || targetId;
        const pName = FACTIONS[pf]?.shortName || pf;
        const prevStatus = this.diplo[targetId] || 'neutral';
        const hasNap = (this.nonAggressionPacts?.[targetId] || 0) > 0;
        let trustPenalty = 0;

        if (prevStatus === 'ally' || prevStatus === 'truce' || hasNap) {
          trustPenalty = 25;
          this.trustworthiness = Math.max(0, (this.trustworthiness ?? 100) - 25);
          if (typeof TW3KDiplomacyMakeThisWorkV101 !== 'undefined' && typeof TW3KDiplomacyMakeThisWorkV101.adjustTrustworthiness === 'function') {
            try { TW3KDiplomacyMakeThisWorkV101.adjustTrustworthiness(-25, `Phá ước tuyên chiến ${targetId}`); } catch (_) {}
          }
          this.log(`⚠ BỘI ƯỚC NGOẠI GIAO! Phá hiệp ước với ${tName} làm tụt -25 Uy Tín (còn ${this.trustworthiness}/100)!`, 'bm');
        }

        this.diplo[targetId] = 'war';
        this.tradePartners = (this.tradePartners || []).filter(f => f !== targetId);
        this.vassals = (this.vassals || []).filter(f => f !== targetId);
        this.vassalGuarantees = (this.vassalGuarantees || []).filter(f => f !== targetId);
        if (this.nonAggressionPacts) delete this.nonAggressionPacts[targetId];
        if (Array.isArray(this.perTurnDeals)) {
          this.perTurnDeals = this.perTurnDeals.filter(d => d.partnerId !== targetId);
        }

        const joined = [];
        const callerSet = new Set();
        (this.vassals || []).forEach(v => { if (v !== targetId && v !== pf) callerSet.add(v); });
        Object.entries(this.diplo || {}).forEach(([fid, st]) => {
          if (fid !== pf && fid !== targetId && st === 'ally') callerSet.add(fid);
        });
        callerSet.forEach(allyFid => {
          if (this.cities.some(c => c.owner === allyFid)) {
            this.aiWars[allyFid] = targetId;
            joined.push(FACTIONS[allyFid]?.shortName || allyFid);
          }
        });

        this.log(
          `${isManual ? 'TUYÊN CHIẾN!' : 'KHAI CHIẾN!'} ${pName} phát hịch chinh phạt ${tName}.`,
          'bm'
        );
        if (joined.length > 0) {
          this.log(`⚔ CHƯ HẦU & ĐỒNG MINH THAM CHIẾN! ${joined.join(', ')} lập tức tham chiến cùng ${pName} đánh ${tName}!`, 'bl');
        }
        this.renderAll();
        if (typeof window !== 'undefined') {
          window.TW3KHudV58?.sync?.();
        }
        return { ok: true, targetId, trustPenalty, alliesJoined: [...callerSet] };
      },

      executeMultiClauseDeal(proposal = {}) {
        const pf = this.playerFaction;
        const targetId = proposal.targetFaction || proposal.targetId;
        const clauses = Array.isArray(proposal.clauses) ? proposal.clauses : [];
        if (!targetId || !FACTIONS[targetId] || targetId === pf) {
          return { ok: false, reason: 'invalid_target' };
        }
        if (!clauses.length) {
          return { ok: false, reason: 'empty_clauses' };
        }
        const tName = FACTIONS[targetId]?.shortName || FACTIONS[targetId]?.name || targetId;
        if (!this.diplo) this.diplo = {};
        if (!Array.isArray(this.tradePartners)) this.tradePartners = [];
        if (!Array.isArray(this.vassals)) this.vassals = [];
        if (!Array.isArray(this.perTurnDeals)) this.perTurnDeals = [];
        if (!this.nonAggressionPacts) this.nonAggressionPacts = {};

        const lumpGoldCost = clauses
          .filter(c => c.id === 'offer_gold_once')
          .reduce((s, c) => s + Math.max(0, Math.round(Number(c.amount) || 0)), 0);
        if (lumpGoldCost > this.gold) {
          return { ok: false, reason: 'insufficient_gold' };
        }
        const hasCede = clauses.some(c => c.id === 'ceding_territory');
        let cedeCity = null;
        if (hasCede) {
          const cid = proposal.cedeCityId || clauses.find(c => c.id === 'ceding_territory')?.cityId;
          cedeCity = this.cities.find(c => c.id === cid && c.owner === pf && !c.isCapital)
            || this.cities.find(c => c.owner === pf && !c.isCapital);
          if (!cedeCity) return { ok: false, reason: 'no_cedable_city' };
        }

        const summary = [];
        for (const cl of clauses) {
          const amt = Math.max(0, Math.round(Number(cl.amount) || 0));
          switch (cl.id) {
            case 'peace_treaty':
              this.diplo[targetId] = 'truce';
              if (this.aiWars) {
                Object.keys(this.aiWars).forEach(k => { if (this.aiWars[k] === targetId) delete this.aiWars[k]; });
              }
              summary.push('Đình Chiến');
              break;
            case 'non_aggression':
              this.nonAggressionPacts[targetId] = 10;
              if (this.diplo[targetId] === 'war') this.diplo[targetId] = 'truce';
              summary.push('Bất Xâm Phạm (10 lượt)');
              break;
            case 'trade_agreement':
              if (this.diplo[targetId] === 'war') this.diplo[targetId] = 'truce';
              if (!this.tradePartners.includes(targetId)) this.tradePartners.push(targetId);
              summary.push('Thông Thương');
              break;
            case 'military_alliance':
              this.diplo[targetId] = 'ally';
              summary.push('Đồng Minh Quân Sự');
              break;
            case 'demand_vassal':
              this.diplo[targetId] = 'ally';
              if (!this.vassals.includes(targetId)) this.vassals.push(targetId);
              summary.push('Xưng Thần Chư Hầu');
              break;
            case 'offer_gold_once':
              if (amt > 0) {
                this.gold = Math.max(0, this.gold - amt);
                summary.push(`Tặng ${amt} Bạc`);
              }
              break;
            case 'demand_gold_once':
              if (amt > 0) {
                this.gold += amt;
                summary.push(`Thu ${amt} Bạc`);
              }
              break;
            case 'offer_gold_per_turn':
              if (amt > 0) {
                this.perTurnDeals.push({
                  id: `deal_gout_${Date.now()}_${Math.floor(Math.random() * 999)}`,
                  partnerId: targetId,
                  goldDelta: -amt,
                  foodDelta: 0,
                  turnsLeft: 10,
                  label: `Cống ${amt} Bạc/lượt cho ${tName}`
                });
                summary.push(`Cống ${amt} Bạc/lượt (10 lượt)`);
              }
              break;
            case 'demand_gold_per_turn':
              if (amt > 0) {
                this.perTurnDeals.push({
                  id: `deal_gin_${Date.now()}_${Math.floor(Math.random() * 999)}`,
                  partnerId: targetId,
                  goldDelta: amt,
                  foodDelta: 0,
                  turnsLeft: 10,
                  label: `Thu ${amt} Bạc/lượt từ ${tName}`
                });
                summary.push(`Thu ${amt} Bạc/lượt (10 lượt)`);
              }
              break;
            case 'offer_food_per_turn':
              if (amt > 0) {
                this.perTurnDeals.push({
                  id: `deal_fout_${Date.now()}_${Math.floor(Math.random() * 999)}`,
                  partnerId: targetId,
                  goldDelta: 0,
                  foodDelta: -amt,
                  turnsLeft: 10,
                  label: `Cấp ${amt} Lương/lượt cho ${tName}`
                });
                summary.push(`Cấp ${amt} Lương/lượt (10 lượt)`);
              }
              break;
            case 'demand_food_per_turn':
              if (amt > 0) {
                this.perTurnDeals.push({
                  id: `deal_fin_${Date.now()}_${Math.floor(Math.random() * 999)}`,
                  partnerId: targetId,
                  goldDelta: 0,
                  foodDelta: amt,
                  turnsLeft: 10,
                  label: `Thu ${amt} Lương/lượt từ ${tName}`
                });
                summary.push(`Thu ${amt} Lương/lượt (10 lượt)`);
              }
              break;
            case 'political_marriage':
              if (!this.familyTree) this.familyTree = { rulerId: null, heirId: null, generation: 1, marriages: [] };
              if (!Array.isArray(this.familyTree.marriages)) this.familyTree.marriages = [];
              this.familyTree.marriages.push({ partnerFaction: targetId, turn: this.turn });
              this.trustworthiness = Math.min(100, (this.trustworthiness ?? 100) + 4);
              summary.push('Hôn Nhân Chính Trị');
              break;
            case 'ceding_territory':
              if (cedeCity) {
                cedeCity.owner = targetId;
                if (Array.isArray(cedeCity.minorSettlements)) {
                  cedeCity.minorSettlements.forEach(m => { if (m.owner === pf) m.owner = targetId; });
                }
                summary.push(`Nhượng thành ${cedeCity.name}`);
              }
              break;
            default:
              break;
          }
        }

        if (summary.length > 0) {
          this.log(`🖋 ĐÓNG ẤN NGOẠI GIAO với ${tName}: ${summary.join(' • ')}.`, 'bl');
        }
        this.renderAll();
        if (typeof window !== 'undefined') {
          window.TW3KHudV58?.sync?.();
          window.TW3KMap3DV59?.syncEntities3D?.();
          window.TW3KMap3DV59?.updateBorderTexture?.();
        }
        return { ok: true, targetId, summary };
      },

      issueUltimatum(opts) {
        const { targetId } = opts;
        if (!targetId || !FACTIONS[targetId]) return { outcome: 'invalid' };
        const res = this.evaluateQuickDeal(opts);
        const ultimatumScore = res.score + 28;
        const tName = FACTIONS[targetId].shortName;
        if (ultimatumScore >= 0) {
          const origEval = this.evaluateQuickDeal;
          this.evaluateQuickDeal = () => ({ ...res, score: ultimatumScore, accepted: true });
          const ok = this.executeQuickDeal(opts);
          this.evaluateQuickDeal = origEval;
          if (ok) {
            this.trustworthiness = Math.max(0, (this.trustworthiness ?? 100) - 22);
            this.log(`⚡ TỐI HẬU THƯ THÀNH CÔNG! ${tName} khuất phục trước uy hiếp (+28 điểm ép ký, -18 Tín Nghĩa)!`, 'bl');
            this.renderAll();
            return { outcome: 'accepted', ultimatumScore };
          }
          return { outcome: 'failed_cost', ultimatumScore };
        } else {
          this.diplo[targetId] = 'war';
          this.tradePartners = (this.tradePartners || []).filter(f => f !== targetId);
          this.perTurnDeals = (this.perTurnDeals || []).filter(d => d.partnerId !== targetId);
          this.trustworthiness = Math.max(0, (this.trustworthiness ?? 100) - 12);
          this.log(`⚡ TỐI HẬU THƯ BỊ TỪ CHỐI! ${tName} cự tuyệt khuất phục — CHIẾN TRANH BÙNG NỔ NGAY LẬP TỨC (-12 Tín Nghĩa)!`, 'bm');
          this.renderAll();
          return { outcome: 'war', ultimatumScore };
        }
      },

      guaranteeVassal(vassalId) {
        if (!(this.vassals || []).includes(vassalId)) return false;
        if (!this.vassalGuarantees) this.vassalGuarantees = [];
        if (this.vassalGuarantees.includes(vassalId)) return false;
        this.vassalGuarantees.push(vassalId);
        this.trustworthiness = Math.min(100, (this.trustworthiness ?? 100) + 8);
        this.log(`BẢO HỘ ĐỘC LẬP! Cam kết bảo vệ ${FACTIONS[vassalId]?.shortName} (+8 Tín Nghĩa, cống nạp tăng lên +120 Bạc/lượt).`, 'bl');
        this.renderAll();
        return true;
      },

      annexVassal(vassalId) {
        if (!(this.vassals || []).includes(vassalId)) return false;
        const pf = this.playerFaction;
        const wasGuaranteed = (this.vassalGuarantees || []).includes(vassalId);
        const vCities = this.cities.filter(c => c.owner === vassalId);
        vCities.forEach(c => {
          c.owner = pf;
          this.ensureCityFields(c);
          c.publicOrder = 48;
        });
        this.armies = this.armies.filter(a => a.faction !== vassalId);
        this.vassals = this.vassals.filter(f => f !== vassalId);
        this.vassalGuarantees = (this.vassalGuarantees || []).filter(f => f !== vassalId);
        const trustPen = wasGuaranteed ? 40 : 25;
        this.trustworthiness = Math.max(0, (this.trustworthiness ?? 100) - trustPen);
        this.log(`THÔN TÍNH CHƯ HẦU! Sáp nhập ${vCities.length} thành của ${FACTIONS[vassalId]?.shortName} vào bản đồ (${wasGuaranteed ? 'BỘI ƯỚC BẢO HỘ ' : ''}-${trustPen} Tín Nghĩa)!`, 'bm');
        this.checkCampaignEnd();
        this.renderAll();
        return true;
      },

      getAllianceTierInfo() {
        const t = Math.max(1, Math.min(3, this.allianceTier || 1));
        return ALLIANCE_TIERS[t - 1];
      },

      upgradeAllianceTier() {
        const cur = Math.max(1, Math.min(3, this.allianceTier || 1));
        if (cur >= 3) return false;
        const next = ALLIANCE_TIERS[cur];
        const pf = this.playerFaction;
        const allyCount = Object.entries(this.diplo || {}).filter(([f, st]) => f !== pf && st === 'ally').length;
        if (allyCount < 1 && !this.coalitionTarget) {
          this.showToast('Cần ít nhất 1 Đồng Minh hoặc Liên Minh Hợp Tung đang hoạt động để nâng cấp!');
          return false;
        }
        if ((this.trustworthiness ?? 100) < next.minTrust) {
          this.showToast(`Cần Độ Tin Cậy >= ${next.minTrust} để thăng cấp ${next.name}!`);
          return false;
        }
        if (this.gold < next.cost) {
          this.showToast(`Cần ${next.cost} Bạc để thăng cấp ${next.name}!`);
          return false;
        }
        this.gold -= next.cost;
        this.allianceTier = next.tier;
        this.log(`THĂNG CẤP LIÊN MINH! Nâng lên ${next.name} (${next.desc})!`, 'bl');
        this.renderAll();
        return true;
      },

      deploySpy(generalId, targetFaction) {
        if (this.gold < 120) { this.showToast('Cần 120 Bạc để cài Tướng làm Nội Gián.'); return false; }
        if ((this.spies || []).length >= 2) { this.showToast('Tối đa 2 Nội Gián hoạt động cùng lúc.'); return false; }
        if ((this.spies || []).some(s => s.targetFaction === targetFaction)) {
          this.showToast('Đã có Nội Gián nằm vùng tại thế lực này rồi.'); return false;
        }
        this.gold -= 120;
        const gName = GENERALS[generalId]?.name || 'Mật Thám Ngầm';
        this.spies.push({
          id: `spy_${Date.now()}`,
          generalId,
          generalName: gName,
          targetFaction,
          network: 35,
          cover: 40,
          deployedTurn: this.turn
        });
        this.log(`Cài ${gName} làm Nội Gián ngầm vào triều đình ${FACTIONS[targetFaction]?.shortName || targetFaction}!`, 'bl');
        this.renderAll();
        return true;
      },

      runSpyAction(spyId, action) {
        const spy = (this.spies || []).find(s => s.id === spyId);
        if (!spy) return false;
        const tName = FACTIONS[spy.targetFaction]?.shortName || spy.targetFaction;
        let coverCost = 0;
        if (action === 'poison') {
          if (spy.network < 40) { this.showToast('Cần 40 điểm Mạng Lưới để Đầu Độc Quân Lương.'); return false; }
          const enemyArmy = this.armies.find(a => a.faction === spy.targetFaction);
          if (!enemyArmy) { this.showToast(`${tName} hiện không có quân đoàn ngoài thực địa.`); return false; }
          spy.network -= 40;
          coverCost = 15;
          enemyArmy.supplies = Math.max(0, (enemyArmy.supplies ?? 100) - 40);
          enemyArmy.squads.forEach(sq => { sq.currentHp = Math.max(120, Math.round(sq.currentHp * 0.72)); });
          this.log(`NỘI GIÁN (${spy.generalName}): Đầu độc quân lương ${enemyArmy.name} của ${tName} (-28% quân số & -40 Quân Lương)!`, 'bl');
        } else if (action === 'revolt') {
          if (spy.network < 45) { this.showToast('Cần 45 điểm Mạng Lưới để Kích Động Bạo Loạn.'); return false; }
          const enemyCity = this.cities.find(c => c.owner === spy.targetFaction);
          if (!enemyCity) return false;
          this.ensureCityFields(enemyCity);
          spy.network -= 45;
          coverCost = 15;
          enemyCity.publicOrder = Math.max(5, enemyCity.publicOrder - 40);
          this.gold += 110;
          this.log(`NỘI GIÁN (${spy.generalName}): Kích động bạo loạn tại ${enemyCity.name} (-40 Trị An, đoạt +110 Bạc quân phí)!`, 'bl');
        } else if (action === 'sow_discord') {
          if (spy.network < 50) { this.showToast('Cần 50 điểm Mạng Lưới để Ly Gián Triều Đình địch.'); return false; }
          spy.network -= 50;
          coverCost = 20;
          this.spyActiveForNextBattle = true;
          this.adjustFactionMeter(12, `Nội gián ly gián triều đình ${tName}`);
          const enemyArmy = this.armies.find(a => a.faction === spy.targetFaction);
          if (enemyArmy) {
            (enemyArmy.squads || []).forEach(sq => { sq.currentHp = Math.max(120, Math.round(sq.currentHp * 0.85)); });
          }
          this.log(`NỘI GIÁN BẬC CAO (${spy.generalName}): Ly gián tướng lĩnh ${tName}! Địch nghi kỵ nội bộ (-15% quân số, suy yếu sĩ khí trận tới & +12 Thanh Thế Lực)!`, 'bl');
        } else if (action === 'steal_item') {
          if (spy.network < 55) { this.showToast('Cần 55 điểm Mạng Lưới để Đánh Cắp Thần Binh.'); return false; }
          spy.network -= 55;
          coverCost = 25;
          const unowned = Object.keys(ANCILLARIES).filter(id => !(this.ownedItems || []).includes(id));
          if (unowned.length > 0) {
            const stolenId = unowned[Math.floor(Math.random() * unowned.length)];
            this.ownedItems.push(stolenId);
            this.log(`NỘI GIÁN BẬC CAO (${spy.generalName}): Đột nhập vũ khố ${tName}, đánh cắp thành công Thần Binh [${ANCILLARIES[stolenId].name}]!`, 'bl');
          } else {
            this.gold += 260;
            this.log(`NỘI GIÁN BẬC CAO (${spy.generalName}): Vũ khố ta đã đủ Thần Binh, nội gián đoạt +260 Bạc ngân khố ${tName}!`, 'bl');
          }
        } else if (action === 'open_gate') {
          if (spy.network < 60) { this.showToast('Cần 60 điểm Mạng Lưới để Nội Ứng Mở Cổng Thành.'); return false; }
          spy.network -= 60;
          coverCost = 25;
          this.spyGateSabotage[spy.targetFaction] = true;
          this.spyActiveForNextBattle = true;
          this.log(`NỘI GIÁN (${spy.generalName}): Đã móc nối mở Cửa Ải & phá sẵn Tường Bắc cho trận công thành ${tName} kế tiếp!`, 'bl');
        } else if (action === 'admin_defection') {
          if (spy.network < 85) { this.showToast('Cần tối thiểu 85 điểm Mạng Lưới để kích hoạt Phản Biến Thứ Sử!'); return false; }
          const pf = this.playerFaction;
          const enemyCities = this.cities.filter(c => c.owner === spy.targetFaction);
          if (enemyCities.length === 0) { this.showToast(`${tName} không còn thành trì nào để phản biến.`); return false; }
          const targetCity = enemyCities.find(c => !c.isCapital) || enemyCities[0];
          const prevOwner = targetCity.owner;
          spy.network -= 85;
          coverCost = 35;
          targetCity.owner = pf;
          this.ensureCityFields(targetCity);
          targetCity.publicOrder = 48;
          if (this.sieges && this.sieges[targetCity.id]) delete this.sieges[targetCity.id];
          this.checkImperialSealTransfer(targetCity, pf, prevOwner);
          this.log(`NỘI GIÁN PHẢN BIẾN THỨ SỬ (${spy.generalName}): Thứ Sử ${targetCity.name} của ${tName} dâng thành quy hàng ${FACTIONS[pf]?.shortName || pf} không tốn một mũi tên!`, 'bl');
          if (Array.isArray(this.chronicle)) {
            this.chronicle.push({ year: this.getYear(), turn: this.turn, title: `Phản Biến Thứ Sử: ${targetCity.name}`, detail: `Nội gián ${spy.generalName} thuyết phục ${targetCity.name} quy hàng từ ${tName}.` });
          }
          this.checkCampaignEnd();
        } else if (action === 'military_revolt') {
          if (spy.network < 85) { this.showToast('Cần tối thiểu 85 điểm Mạng Lưới để kích động Binh Biến Quân Đoàn!'); return false; }
          const enemyArmy = this.armies.find(a => a.faction === spy.targetFaction);
          if (!enemyArmy) { this.showToast(`${tName} hiện không có quân đoàn ngoài thực địa để binh biến.`); return false; }
          spy.network -= 85;
          coverCost = 35;
          enemyArmy.supplies = Math.max(0, (enemyArmy.supplies ?? 100) - 50);
          (enemyArmy.squads || []).forEach(sq => { sq.currentHp = Math.max(80, Math.round((sq.currentHp || 600) * 0.55)); });
          this.gold += 240;
          this.log(`NỘI GIÁN BINH BIẾN QUÂN ĐOÀN (${spy.generalName}): Quân đoàn ${enemyArmy.name} của ${tName} nổi loạn nội bộ (-45% HP, -50 Quân Lương, đoạt +240 Bạc quân nhu)!`, 'bl');
        } else if (action === 'assassinate_leader') {
          if (spy.network < 90) { this.showToast('Cần tối thiểu 90 điểm Mạng Lưới để Ám Sát Chủ Soái / Tộc Trưởng!'); return false; }
          spy.network -= 90;
          coverCost = 45;
          const leaderId = FACTIONS[spy.targetFaction]?.leaderId;
          if (leaderId && !(this.executedGenerals || []).includes(leaderId)) {
            this.executedGenerals = this.executedGenerals || [];
            this.executedGenerals.push(leaderId);
          }
          this.cities.filter(c => c.owner === spy.targetFaction).forEach(c => {
            this.ensureCityFields(c);
            c.publicOrder = Math.max(5, c.publicOrder - 25);
          });
          this.armies.filter(a => a.faction === spy.targetFaction).forEach(a => {
            (a.squads || []).forEach(sq => { sq.currentHp = Math.max(100, Math.round((sq.currentHp || 600) * 0.80)); });
          });
          this.battlesWon = (this.battlesWon || 0) + 1;
          this.log(`NỘI GIÁN ÁM SÁT CHỦ SOÁI (${spy.generalName}): Ám sát thành công đầu lĩnh ${tName}! Toàn bộ thành trì địch -25 Trị An, quân đội hoang mang -20% quân số!`, 'bl');
          if (Array.isArray(this.chronicle)) {
            this.chronicle.push({ year: this.getYear(), turn: this.turn, title: `Ám Sát Chủ Soái ${tName}`, detail: `Nội gián ${spy.generalName} thực thi mật lệnh ám sát đầu lĩnh ${tName}.` });
          }
        } else if (action === 'recall') {
          this.spies = this.spies.filter(s => s.id !== spyId);
          this.log(`Đã rút Nội Gián ${spy.generalName} từ ${tName} trở về an toàn.`, 'info');
        }
        if (coverCost > 0) {
          spy.cover = Math.max(0, (spy.cover ?? 80) - coverCost);
          if (spy.cover <= 10) {
            this.spies = this.spies.filter(s => s.id !== spyId);
            this.trustworthiness = Math.max(0, (this.trustworthiness ?? 100) - 8);
            this.log(`BỊ LỘ NGỤY TRANG! Nội gián ${spy.generalName} tại ${tName} buộc phải rút khẩn cấp (-8 Uy Tín)!`, 'bm');
          }
        }
        this.renderAll();
        return true;
      },

      openPrisonerModal(genId, enemyFaction) {
        const g = GENERALS[genId];
        if (!g) return;
        const modal = document.getElementById('prisonerModal');
        const body = document.getElementById('prisonerBody');
        const choices = document.getElementById('prisonerChoices');
        if (!modal || !body || !choices) return;
        const el = getGeneralElement(genId);
        const svg = typeof getGeneralPortraitSVG === 'function' ? getGeneralPortraitSVG(genId, 52) : '';
        body.innerHTML = `
          <div class="flex items-center gap-3 bg-[#f3ede0] p-2.5 rounded border border-[#d6cbb8]">
            <div class="shrink-0">${svg}</div>
            <div>
              <div class="font-bold text-sm text-stone-900">${g.name} <span class="text-[10px] px-1.5 py-0.5 rounded border ${el.badge}">${el.name}</span></div>
              <div class="text-[11px] text-stone-600">${g.title} &bull; ${g.realm} (Vũ ${g.martial} / Thống ${g.cmd})</div>
              <div class="text-[10px] text-stone-500 mt-0.5">Bị bắt sống sau trận đại thắng. Bạn quyết định xử trí thế nào?</div>
            </div>
          </div>
        `;
        choices.innerHTML = `
          <button type="button" id="prisRecruitBtn" class="w-full py-2 px-3 rounded bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-xs font-bold text-left" ${this.gold < 140 ? 'disabled' : ''}>
            1. Chiêu Hàng (140 Bạc) — Thu phục ${g.name} về dưới trướng để gán vào Quân Đoàn!
          </button>
          <button type="button" id="prisRansomBtn" class="w-full py-2 px-3 rounded bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold text-left">
            2. Tha Bổng &amp; Đòi Tiền Chuộc (+180 Bạc, +6 Độ Tin Cậy Ngoại Giao)
          </button>
          <button type="button" id="prisExecBtn" class="w-full py-2 px-3 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] text-white text-xs font-bold text-left">
            3. Xử Trảm — Đoạt 1 Thần Binh/Danh Mã (hoặc +120 Bạc), nhưng kết Tử Thù Truyền Kiếp!
          </button>
        `;
        const closeP = () => { modal.classList.add('hidden'); this.renderAll(); };
        document.getElementById('prisRecruitBtn').addEventListener('click', () => {
          if (this.gold < 140) return;
          this.gold -= 140;
          if (!this.recruitedGuests.includes(genId)) this.recruitedGuests.push(genId);
          this.log(`CHIÊU HÀNG TÙ BINH! ${g.name} (${el.name}) cảm phục ân đức, chính thức quy hàng!`, 'bl');
          closeP();
        });
        document.getElementById('prisRansomBtn').addEventListener('click', () => {
          this.gold += 180;
          this.trustworthiness = Math.min(100, (this.trustworthiness ?? 100) + 6);
          this.log(`Tha bổng tù binh ${g.name}, nhận +180 Bạc tiền chuộc & +6 Độ Tin Cậy!`, 'info');
          closeP();
        });
        document.getElementById('prisExecBtn').addEventListener('click', () => {
          const unowned = Object.keys(ANCILLARIES).filter(id => !this.ownedItems.includes(id));
          if (unowned.length > 0) {
            const loot = unowned[Math.floor(Math.random() * unowned.length)];
            this.ownedItems.push(loot);
            this.log(`Xử trảm ${g.name}, đoạt chiến lợi phẩm ${ANCILLARIES[loot].name}!`, 'bm');
          } else {
            this.gold += 120;
            this.log(`Xử trảm ${g.name}, tịch thu +120 Bạc quân phí!`, 'bm');
          }
          const eLeader = FACTIONS[enemyFaction]?.leaderId || 'thac_bat_bo_tat';
          const pLeader = this.getFactionInfo(this.playerFaction).leaderId;
          const rKey = `rival::${pLeader}::${eLeader}`;
          if (!this.dynamicBonds.some(b => b.key === rKey)) {
            this.dynamicBonds.push({ key: rKey, g1: pLeader, g2: eLeader, type: 'rival', label: `${GENERALS[pLeader]?.name || pLeader} ⚔ ${GENERALS[eLeader]?.name || eLeader}: Tử Thù Truyền Kiếp` });
          }
          closeP();
        });
        modal.classList.remove('hidden');
      },

      refreshRecruitPool() {
        const owned = new Set(this.getAvailableCourtGenerals());
        const candidates = Object.keys(GENERALS).filter(id => id !== 'none' && !owned.has(id) && !GENERALS[id]?.guest);
        // Deterministic-ish shuffle based on turn
        const pool = [];
        let seed = (this.turn * 97 + candidates.length * 13) || 17;
        const copy = [...candidates];
        while (pool.length < 3 && copy.length > 0) {
          seed = (seed * 1103515245 + 12345) & 0x7fffffff;
          const idx = seed % copy.length;
          pool.push(copy.splice(idx, 1)[0]);
        }
        this.recruitPool = pool;
        return pool;
      },

      recruitFromPool(genId) {
        if (!this.recruitPool.includes(genId) || this.gold < 160) return false;
        this.gold -= 160;
        this.recruitPool = this.recruitPool.filter(id => id !== genId);
        if (!this.recruitedGuests.includes(genId)) this.recruitedGuests.push(genId);
        if (!this.generalStats[genId]) this.generalStats[genId] = { level: 2, xp: 0, satisfaction: 78, item: null };
        this.log(`CẦU HIỀN THÀNH CÔNG! Chiêu mộ ${GENERALS[genId]?.name || genId} từ Quán Trọ (-160 Bạc), có thể bổ nhiệm hoặc gán vào Bộ Khúc!`, 'bl');
        this.renderAll();
        return true;
      },

      processDefections() {
        const pf = this.playerFaction;
        const leaderId = this.getFactionInfo(pf)?.leaderId;
        const myGens = this.getAvailableCourtGenerals().filter(gid => gid !== leaderId);
        const defected = [];
        for (const gid of myGens) {
          const st = this.generalStats[gid];
          if (!st) continue;
          if (this.courtTrust < 35) st.satisfaction = Math.max(5, (st.satisfaction ?? 75) - 3);
          if ((st.satisfaction ?? 75) < 30) {
            const gName = GENERALS[gid]?.name || gid;
            // Check if administrator of a non-capital city -> risk of city rebellion!
            const admins = this.courtPositions?.administrators || {};
            const adminCityId = Object.keys(admins).find(cid => admins[cid] === gid);
            const adminCity = adminCityId && this.cities.find(c => c.id === adminCityId && c.owner === pf && !c.isCapital);
            if (adminCity && Math.random() < 0.40) {
              const rivalFac = Object.keys(FACTIONS).find(f => f !== pf && this.cities.some(c => c.owner === f)) || 'BM';
              adminCity.owner = rivalFac;
              delete admins[adminCityId];
              this.recruitedGuests = (this.recruitedGuests || []).filter(id => id !== gid);
              this.log(`THÁI THÚ LÀM PHẢN! ${gName} bất mãn (Hài lòng ${st.satisfaction}) đã dâng thành ${adminCity.name} cho ${FACTIONS[rivalFac]?.shortName || rivalFac}!`, 'bm');
              defected.push({ genId: gid, type: 'rebellion', cityId: adminCityId });
            } else if (Math.random() < 0.45) {
              // Abandon court & armies into recruit pool
              if (this.courtPositions?.primeMinister === gid) this.courtPositions.primeMinister = null;
              if (this.courtPositions?.grandCommandant === gid) this.courtPositions.grandCommandant = null;
              if (adminCityId) delete admins[adminCityId];
              (this.armies || []).filter(a => a.faction === pf).forEach(a => {
                (a.squads || []).forEach(sq => { if (sq.general === gid) sq.general = 'none'; });
              });
              this.recruitedGuests = (this.recruitedGuests || []).filter(id => id !== gid);
              if (!this.recruitPool.includes(gid)) this.recruitPool.unshift(gid);
              this.log(`TƯỚNG BỎ ĐI! ${gName} bất mãn sâu sắc (Hài lòng ${st.satisfaction}) đã từ quan rời bỏ quân ngũ!`, 'bm');
              defected.push({ genId: gid, type: 'desertion' });
            }
          }
        }
        return defected;
      },

      getIdleGeneralsForSpy() {
        const pf = this.playerFaction;
        const leaderId = this.getFactionInfo(pf)?.leaderId;
        const busy = new Set();
        if (leaderId) busy.add(leaderId);
        (this.armies || []).filter(a => a.faction === pf).forEach(a => {
          (a.squads || []).forEach(sq => { if (sq.general && sq.general !== 'none') busy.add(sq.general); });
        });
        if (typeof TW3KSpyFamilyV65 !== 'undefined' && typeof TW3KSpyFamilyV65.getActiveSpies === 'function') {
          TW3KSpyFamilyV65.getActiveSpies().forEach(s => { if (s.generalId) busy.add(s.generalId); });
        }
        const candIds = [...new Set([...(this.recruitPool || []), ...(this.recruitedGuests || [])])];
        return candIds
          .filter(id => id && id !== 'none' && !busy.has(id) && GENERALS[id])
          .map(id => ({ id, name: GENERALS[id].name, title: GENERALS[id].title || 'Tướng Lĩnh' }));
      },

      deployRealSpy(genId, targetFaction, roleId = 'court_official') {
        if (typeof TW3KSpyFamilyV65 === 'undefined' || typeof TW3KSpyFamilyV65.deploySpy !== 'function') return null;
        const g = GENERALS[genId];
        if (!g) return null;
        const sat = (typeof TW3KCourtOathswornV75 !== 'undefined' && TW3KCourtOathswornV75.getSatisfaction)
          ? TW3KCourtOathswornV75.getSatisfaction(genId)
          : (this.generalStats?.[genId]?.satisfaction ?? 80);
        const spy = TW3KSpyFamilyV65.deploySpy(g.name, targetFaction, roleId, sat, genId);
        if (spy) {
          this.recruitPool = (this.recruitPool || []).filter(id => id !== genId);
          this.log(`🕵 PHÁI GIÁN ĐIỆP: Đã cài tướng ${g.name} (${spy.roleName}) trà trộn vào ${FACTIONS[spy.targetFaction]?.shortName || spy.targetFaction}!`, 'bl');
          this.renderAll();
          if (typeof window !== 'undefined') window.TW3KHudV58?.sync?.();
        }
        return spy;
      },

      executeRealSpyAction(spyId, actionId, targetCityId = null) {
        if (typeof TW3KSpyFamilyV65 === 'undefined' || typeof TW3KSpyFamilyV65.executeSpyAction !== 'function') {
          return { ok: false, reason: 'spy_module_missing' };
        }
        const res = TW3KSpyFamilyV65.executeSpyAction(spyId, actionId, targetCityId);
        this.renderAll();
        if (typeof window !== 'undefined') {
          window.TW3KHudV58?.sync?.();
          window.TW3KMap3DV59?.syncEntities3D?.();
        }
        return res;
      },

      generateAiDiplomaticOffer(forceCheck) {
        if (this.finished) return null;
        if (!forceCheck && this.turn - (this.lastAiDiploTurn || 0) < 2) return null;
        const pf = this.playerFaction;
        const myCityCount = this.cities.filter(c => c.owner === pf).length;
        const aiFactions = Object.keys(FACTIONS).filter(f => f !== pf && this.cities.some(c => c.owner === f));
        if (aiFactions.length === 0) return null;

        let offer = null;
        for (const f of aiFactions) {
          const fCities = this.cities.filter(c => c.owner === f).length;
          const st = this.diplo[f] || 'neutral';
          const fName = FACTIONS[f]?.shortName || f;
          const strat = (typeof TW3KAINarrativeAdvisorV71 !== 'undefined' && typeof TW3KAINarrativeAdvisorV71.computeStrategicOrders === 'function')
            ? TW3KAINarrativeAdvisorV71.computeStrategicOrders(this, f)
            : null;
          if (st === 'war' && (strat?.shouldSueForPeace || (fCities <= 2 && myCityCount >= fCities + 1))) {
            const pGold = strat?.peaceOffer?.gold || 240;
            const pFood = strat?.peaceOffer?.food || 180;
            offer = {
              faction: f, type: 'peace_tribute', gold: pGold, food: pFood,
              tag: `Sứ Giả Cầu Hòa — ${fName}`,
              desc: `${fName} suy yếu (còn ${fCities} thành), chủ động phái sứ giả dâng ${pGold} Bạc & ${pFood} Lương xin lập Hòa Ước!`
            };
            break;
          }
          if (st !== 'war' && !(this.tradePartners || []).includes(f) && (this.trustworthiness ?? 100) >= 55) {
            offer = {
              faction: f, type: 'trade', gold: 0,
              tag: `Sứ Giả Thông Thương — ${fName}`,
              desc: `${fName} cảm phục uy tín của bạn, đề nghị ký Hiệp Ước Thông Thương (+75 Bạc/lượt cho cả hai bên).`
            };
            break;
          }
          if (st !== 'ally' && st !== 'war' && fCities >= myCityCount + 2) {
            offer = {
              faction: f, type: 'ultimatum', gold: 180,
              tag: `Tối Hậu Thư — ${fName}`,
              desc: `${fName} cậy thế lớn mạnh (${fCities} thành), gửi Tối Hậu Thư đòi cống nạp 180 Bạc; nếu khước từ sẽ lập tức khai chiến!`
            };
            break;
          }
        }
        if (offer) {
          this.lastAiDiploTurn = this.turn;
          this.openAiDiploModal(offer);
        }
        return offer;
      },

      openAiDiploModal(offer) {
        const modal = document.getElementById('aiDiploModal');
        const tag = document.getElementById('aiDiploTag');
        const body = document.getElementById('aiDiploBody');
        const btns = document.getElementById('aiDiploBtns');
        if (!modal || !body || !btns) return;
        const fName = FACTIONS[offer.faction]?.shortName || offer.faction;
        tag.textContent = offer.tag;
        body.innerHTML = `<div class="bg-[#f3ede0] p-3 rounded border border-[#d6cbb8] leading-relaxed">${offer.desc}</div>`;
        const canAfford = offer.type !== 'ultimatum' || this.gold >= offer.gold;
        btns.innerHTML = `
          <button type="button" id="aiDiploAcceptBtn" class="flex-1 py-2 px-3 rounded bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-xs font-bold" ${canAfford ? '' : 'disabled'}>
            ${offer.type === 'ultimatum' ? `Nộp ${offer.gold} Bạc (Giữ Hòa)` : 'Chấp Thuận Đề Nghị'}
          </button>
          <button type="button" id="aiDiploRejectBtn" class="flex-1 py-2 px-3 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] text-white text-xs font-bold">
            ${offer.type === 'ultimatum' ? 'Khước Từ (Khai Chiến!)' : 'Khước Từ Sứ Giả'}
          </button>
        `;
        const closeD = () => { modal.classList.add('hidden'); this.renderAll(); };
        document.getElementById('aiDiploAcceptBtn').addEventListener('click', () => {
          if (offer.type === 'peace_tribute') {
            this.diplo[offer.faction] = 'neutral';
            this.gold += offer.gold;
            this.food += (offer.food || 0);
            this.log(`Chấp thuận cầu hòa của ${fName}, nhận +${offer.gold} Bạc${offer.food ? `, +${offer.food} Lương` : ''} chiến phí!`, 'bl');
          } else if (offer.type === 'trade') {
            if (!this.tradePartners.includes(offer.faction)) this.tradePartners.push(offer.faction);
            this.trustworthiness = Math.min(100, (this.trustworthiness ?? 100) + 4);
            this.log(`Ký kết Thông Thương với sứ giả ${fName} (+75 Bạc/lượt)!`, 'bl');
          } else if (offer.type === 'ultimatum') {
            if (this.gold >= offer.gold) {
              this.gold -= offer.gold;
              this.diplo[offer.faction] = 'neutral';
              this.log(`Nộp ${offer.gold} Bạc cho ${fName} để tránh chiến tranh trước mắt.`, 'info');
            }
          }
          closeD();
        });
        document.getElementById('aiDiploRejectBtn').addEventListener('click', () => {
          if (offer.type === 'ultimatum') {
            this.diplo[offer.faction] = 'war';
            this.log(`Khước từ Tối Hậu Thư của ${fName}! Chiến tranh lập tức bùng nổ!`, 'bm');
          } else {
            this.log(`Đã khước từ đề nghị ngoại giao từ sứ giả ${fName}.`, 'info');
          }
          closeD();
        });
        modal.classList.remove('hidden');
      },

      initFamilyTree() {
        const pf = this.playerFaction;
        const eraShift = this.eraId === 'xuanthu' ? -18 : (this.eraId === 'luongmang' ? 10 : 0);
        this.generalAges = {};
        Object.keys(GENERALS).forEach(gid => {
          if (gid === 'none') return;
          const base = GENERAL_BASE_AGES[gid] || 32;
          // Keep Xuan Thu young legends at sensible ages
          const age = (this.eraId === 'xuanthu' && base <= 38) ? base : Math.max(18, base + eraShift);
          this.generalAges[gid] = age;
        });
        const fInfo = this.getFactionInfo(pf);
        const defaultRuler = (pf === 'BL' && this.eraId === 'culocdo') ? 'tu_kieu_tre' : (fInfo?.leaderId || 'tu_phuong_nien');
        if (pf === 'BL' && this.eraId === 'culocdo') this.generalAges.tu_kieu_tre = 56;
        const avail = this.getAvailableCourtGenerals().filter(id => id !== defaultRuler);
        const defaultHeir = (pf === 'BL' && GENERALS.tu_phuong_nien) ? 'tu_phuong_nien'
          : (pf === 'TS' && GENERALS.khuong_ne) ? 'khuong_ne'
          : (avail[0] || null);
        this.familyTree = {
          rulerId: defaultRuler,
          heirId: defaultHeir,
          generation: 1,
          marriages: []
        };
      },

      getGeneralAge(genId) {
        if (!this.generalAges) this.generalAges = {};
        if (typeof this.generalAges[genId] !== 'number') {
          this.generalAges[genId] = GENERAL_BASE_AGES[genId] || 32;
        }
        return this.generalAges[genId];
      },

      designateHeir(genId) {
        if (!this.familyTree) this.initFamilyTree();
        if (!genId || genId === this.familyTree.rulerId || !GENERALS[genId]) return false;
        this.familyTree.heirId = genId;
        if (!this.generalStats[genId]) this.generalStats[genId] = { level: 2, xp: 0, satisfaction: 80, item: null };
        this.generalStats[genId].satisfaction = Math.min(100, (this.generalStats[genId].satisfaction ?? 75) + 20);
        this.log(`GIA PHẢ: Lập ${GENERALS[genId].name} (${this.getGeneralAge(genId)} tuổi) làm Thế Tử Kế Vị (+20 Hài Lòng)!`, 'bl');
        this.renderAll();
        return true;
      },

      triggerSuccession(reason) {
        if (!this.familyTree) this.initFamilyTree();
        const oldRuler = this.familyTree.rulerId;
        let newRuler = this.familyTree.heirId;
        if (!newRuler || newRuler === oldRuler) {
          const avail = this.getAvailableCourtGenerals().filter(id => id !== oldRuler);
          newRuler = avail[0] || oldRuler;
        }
        if (!newRuler || newRuler === oldRuler) return false;
        const oldName = GENERALS[oldRuler]?.name || oldRuler;
        const newName = GENERALS[newRuler]?.name || newRuler;
        this.familyTree.rulerId = newRuler;
        this.familyTree.generation = (this.familyTree.generation || 1) + 1;
        const nextHeirs = this.getAvailableCourtGenerals().filter(id => id !== newRuler && id !== oldRuler);
        this.familyTree.heirId = nextHeirs[0] || null;
        if (!this.recruitedGuests.includes(newRuler)) this.recruitedGuests.push(newRuler);
        this.courtTrust = Math.min(100, (this.courtTrust || 60) + 12);
        this.battlesWon = (this.battlesWon || 0) + 2; // +20 Prestige boost for smooth succession
        const msg = reason === 'natural'
          ? `QUÂN CHỦ QUY TIÊN — KẾ VỊ ĐỜI ${this.familyTree.generation}! ${oldName} tuổi cao quy ẩn, Thế Tử ${newName} chính thức kế thừa đại nghiệp (+12 Triều Đình, +20 Uy Danh)!`
          : `TRUYỀN NGÔI KẾ VỊ ĐỜI ${this.familyTree.generation}! ${oldName} chủ động nhường ngôi cho ${newName}, giang sơn vững bền (+12 Triều Đình, +20 Uy Danh)!`;
        this.log(msg, 'bl');
        this.renderAll();
        return true;
      },

      proposeMarriage(targetFaction) {
        const pf = this.playerFaction;
        if (!targetFaction || targetFaction === pf || this.gold < 200) return false;
        if (!this.familyTree) this.initFamilyTree();
        if ((this.familyTree.marriages || []).some(m => m.faction === targetFaction)) return false;
        const fObj = FACTIONS[targetFaction];
        if (!fObj || !this.cities.some(c => c.owner === targetFaction)) return false;

        this.gold -= 200;
        const wasWar = this.diplo[targetFaction] === 'war';
        this.diplo[targetFaction] = wasWar ? 'neutral' : 'ally';
        if (!this.tradePartners.includes(targetFaction)) this.tradePartners.push(targetFaction);
        this.trustworthiness = Math.min(100, (this.trustworthiness ?? 100) + 12);
        const spouseTitle = `Tông Thất ${fObj.shortName}`;
        this.familyTree.marriages.push({ faction: targetFaction, spouseName: spouseTitle, turn: this.turn });
        this.log(`HÒA THÂN NGOẠI GIAO! Kết thông gia với ${fObj.name} (-200 Bạc, +12 Tin Cậy, mở Thông Thương & ${wasWar ? 'Đình Chiến lập hòa' : 'Kết Đồng Minh'})!`, 'bl');
        this.renderAll();
        return true;
      },

      processAgingAndSuccession() {
        // Age all generals by +1 every new year (Spring: turn % 4 === 1 and turn > 1)
        if (this.turn > 1 && this.turn % 4 === 1) {
          Object.keys(this.generalAges || {}).forEach(gid => {
            this.generalAges[gid] = (this.generalAges[gid] || 32) + 1;
          });
          const rulerId = this.familyTree?.rulerId;
          if (rulerId && this.getGeneralAge(rulerId) >= 68 && Math.random() < 0.35) {
            this.triggerSuccession('natural');
          }
        }
      },

      ensureCityFields(c, idx = 0) {
        if (typeof c.publicOrder !== 'number') c.publicOrder = 78;
        if (typeof c.marketLvl !== 'number') c.marketLvl = 1;
        if (typeof c.wallLvl !== 'number') c.wallLvl = c.isCapital ? 2 : 1;
        if (typeof c.postLvl !== 'number') c.postLvl = 1;
        if (typeof c.population !== 'number') c.population = c.isCapital ? 145000 : 88000;
        if (!Array.isArray(c.counties) || c.counties.length === 0) {
          const preset = COUNTY_PRESETS[c.id];
          if (preset) {
            c.counties = preset.map(p => ({ ...p, owner: c.owner }));
          } else {
            c.counties = [
              { id: `${c.id}_nong`, name: `Huyện ${c.name} Nông Điền`, type: 'grain', yieldVal: 60, owner: c.owner },
              { id: `${c.id}_thuong`, name: `Huyện ${c.name} Thương Trạm`, type: 'gold', yieldVal: 55, owner: c.owner }
            ];
          }
        }
        if (!Array.isArray(c.minorSettlements) || c.minorSettlements.length === 0) {
          if (typeof TW3KCommanderyEconomyV74 !== 'undefined' && typeof TW3KCommanderyEconomyV74.buildMinorSettlementsForCity === 'function') {
            c.minorSettlements = TW3KCommanderyEconomyV74.buildMinorSettlementsForCity(c, idx);
          } else {
            c.minorSettlements = [
              { id: `${c.id}_minor_0`, cityId: c.id, name: `Ruộng Lúa ${c.name}`, type: 'farmland', label: 'Ruộng Lúa', icon: '🌾', owner: c.owner, foodBonus: 70, goldBonus: 35, tier: 1, offsetX: -34, offsetY: 24 }
            ];
          }
        }
        return c;
      },

      captureMinorSettlementById(cityId, minorId, armyId = null) {
        const pf = this.playerFaction;
        const city = (this.cities || []).find(c => c.id === cityId);
        if (!city) return { ok: false, reason: 'city_not_found' };
        this.ensureCityFields(city);
        const minor = (city.minorSettlements || []).find(m => m.id === minorId);
        if (!minor) return { ok: false, reason: 'minor_not_found' };
        if (minor.owner === pf) return { ok: false, reason: 'already_owned' };

        const armies = Array.isArray(this.armies) ? this.armies : [];
        let army = armyId ? armies.find(a => a.id === armyId && a.faction === pf) : null;
        if (!army && this.selectedArmyId) {
          army = armies.find(a => a.id === this.selectedArmyId && a.faction === pf) || null;
        }
        const canReach = (a) => {
          if (!a) return false;
          const ml = (typeof a.movesLeft === 'number') ? a.movesLeft : (a.moved ? 0 : 1);
          if (ml <= 0) return false;
          if (a.cityId === city.id) return true;
          const origin = (this.cities || []).find(c => c.id === a.cityId);
          return Boolean(origin && Array.isArray(origin.links) && origin.links.includes(city.id));
        };
        if (!canReach(army)) {
          army = armies.find(a => a.faction === pf && canReach(a)) || null;
        }
        if (!army) {
          this.log(`Cần có quân đoàn còn lượt hành quân đứng tại hoặc sát ${city.name} để chiếm ${minor.name}.`, 'info');
          return { ok: false, reason: 'no_army_in_range' };
        }
        const st = army.stanceV64 || army.stance || 'normal';
        if (st === 'encamp' || st === 'encampment') {
          this.log(`Không thể đánh chiếm huyện phụ khi quân đoàn đang ở thế Hạ Trại.`, 'info');
          return { ok: false, reason: 'encamped' };
        }
        const prevOwner = minor.owner;
        if (prevOwner && prevOwner !== 'REBEL' && this.diplo?.[prevOwner] === 'ally') {
          this.log(`${minor.name} thuộc đồng minh ${FACTIONS[prevOwner]?.shortName || prevOwner}! Không thể chiếm khi đang kết minh.`, 'info');
          return { ok: false, reason: 'ally' };
        }
        if (prevOwner && prevOwner !== 'REBEL' && this.diplo?.[prevOwner] !== 'war') {
          this.declareWarOn(prevOwner, false);
        }

        minor.owner = pf;
        const curMoves = (typeof army.movesLeft === 'number') ? army.movesLeft : (army.moved ? 0 : 1);
        army.movesLeft = Math.max(0, curMoves - 1);
        army.moved = (army.movesLeft <= 0);
        const spoilsGold = Math.round((minor.goldBonus || 0) * 0.5);
        const spoilsFood = Math.round((minor.foodBonus || 0) * 0.5);
        this.gold += spoilsGold;
        this.food += spoilsFood;
        const prevName = prevOwner === 'REBEL' ? 'Quân Khởi Nghĩa' : (FACTIONS[prevOwner]?.shortName || prevOwner);
        this.log(`⚔ CHIẾM HUYỆN PHỤ! ${army.name} đánh chiếm [${minor.name}] từ tay ${prevName} (+${spoilsGold} Bạc, +${spoilsFood} Lương chiến lợi phẩm).`, 'bl');
        this.renderAll();
        if (typeof window !== 'undefined') {
          window.TW3KHudV58?.sync?.();
          window.TW3KMap3DV59?.syncEntities3D?.();
        }
        return { ok: true, cityId, minorId, minor, prevOwner, spoilsGold, spoilsFood };
      },

      getAvailableCourtGenerals() {
        const pf = this.playerFaction;
        const set = new Set();
        const leaderId = this.getFactionInfo(pf)?.leaderId;
        if (leaderId && GENERALS[leaderId]) set.add(leaderId);
        (this.armies || []).filter(a => a.faction === pf).forEach(a => {
          (a.squads || []).forEach(sq => { if (sq.general && sq.general !== 'none' && GENERALS[sq.general]) set.add(sq.general); });
        });
        (this.recruitedGuests || []).forEach(gid => { if (GENERALS[gid]) set.add(gid); });
        return [...set];
      },

      appointCourtPosition(role, genId, cityId) {
        if (!this.courtPositions) this.courtPositions = { primeMinister: null, grandCommandant: null, administrators: {} };
        if (!this.courtPositions.administrators) this.courtPositions.administrators = {};
        const val = genId || null;
        if (role === 'primeMinister') {
          this.courtPositions.primeMinister = val;
          if (val) {
            if (!this.generalStats[val]) this.generalStats[val] = { level: 1, xp: 0, satisfaction: 75, item: null }; this.generalStats[val].satisfaction = Math.min(100, (this.generalStats[val].satisfaction ?? 75) + 15);
            this.log(`TRIỀU ĐÌNH: Phong ${GENERALS[val]?.name || val} làm Thừa Tướng (-15% Tham Nhũng, +12% Thuế toàn quốc)!`, 'bl');
          }
        } else if (role === 'grandCommandant') {
          this.courtPositions.grandCommandant = val;
          if (val) {
            if (!this.generalStats[val]) this.generalStats[val] = { level: 1, xp: 0, satisfaction: 75, item: null }; this.generalStats[val].satisfaction = Math.min(100, (this.generalStats[val].satisfaction ?? 75) + 15);
            this.log(`TRIỀU ĐÌNH: Phong ${GENERALS[val]?.name || val} làm Tướng Quốc (-18% Phí nuôi quân, +8 Sĩ Khí toàn quân)!`, 'bl');
          }
        } else if (role === 'administrator' && cityId) {
          if (!val) {
            delete this.courtPositions.administrators[cityId];
          } else {
            this.courtPositions.administrators[cityId] = val;
            if (!this.generalStats[val]) this.generalStats[val] = { level: 1, xp: 0, satisfaction: 75, item: null }; this.generalStats[val].satisfaction = Math.min(100, (this.generalStats[val].satisfaction ?? 75) + 10);
            const cName = this.cities.find(c => c.id === cityId)?.name || cityId;
            this.log(`THÁI THÚ: Bổ nhiệm ${GENERALS[val]?.name || val} trấn nhậm ${cName} (+18% Thu thành, +6 Trị An/lượt, giảm Tham Nhũng)!`, 'bl');
          }
        }
        this.renderAll();
      },

      getCityResource(city) {
        if (!city) return STRATEGIC_RESOURCES.grain;
        const rid = city.resource || CITY_RESOURCE_MAP[city.id] || 'grain';
        return STRATEGIC_RESOURCES[rid] || STRATEGIC_RESOURCES.grain;
      },

      getOwnedResources(fid = this.playerFaction) {
        const counts = {};
        Object.keys(STRATEGIC_RESOURCES).forEach(k => { counts[k] = 0; });
        (this.cities || []).filter(c => c.owner === fid).forEach(c => {
          const r = this.getCityResource(c);
          counts[r.id] = (counts[r.id] || 0) + 1;
        });
        return counts;
      },

      getFactionMechanic(fid = this.playerFaction) {
        return FACTION_MECHANICS[fid] || FACTION_MECHANICS.DEFAULT;
      },

      getFactionMechanicTier(fid = this.playerFaction) {
        const mech = this.getFactionMechanic(fid);
        const val = typeof this.factionMeter === 'number' ? this.factionMeter : mech.start;
        return mech.tiers.find(t => val >= t.min) || mech.tiers[mech.tiers.length - 1];
      },

      adjustFactionMeter(delta, reason = '') {
        const mech = this.getFactionMechanic();
        const cur = typeof this.factionMeter === 'number' ? this.factionMeter : mech.start;
        this.factionMeter = Math.max(0, Math.min(100, Math.round(cur + delta)));
        if (reason && delta !== 0) {
          this.log(`[${mech.name}] ${delta > 0 ? '+' : ''}${delta} (${this.factionMeter}/100): ${reason}`, delta > 0 ? 'bl' : 'bm');
        }
        return this.factionMeter;
      },

      useFactionEdict(idx) {
        const pf = this.playerFaction;
        const mech = this.getFactionMechanic(pf);
        const edict = mech.edicts[idx];
        if (!edict) return false;
        if ((this.factionMeter || 0) < edict.cost) {
          this.showToast(`Cần tối thiểu ${edict.cost} điểm ${mech.name}!`);
          return false;
        }
        this.factionMeter = Math.max(0, (this.factionMeter || 0) - edict.cost);
        const myArmies = this.armies.filter(a => a.faction === pf);
        const myCities = this.cities.filter(c => c.owner === pf);

        if (edict.id === 'bl_muster') {
          myArmies.forEach(a => {
            a.supplies = Math.min(100, (a.supplies ?? 100) + 20);
            (a.squads || []).forEach(sq => {
              const maxHp = Math.round((UNIT_TYPES[sq.type]?.hp || 1200) * (sq.countScale || 1));
              sq.currentHp = Math.min(maxHp, Math.round((sq.currentHp || maxHp) * 1.10));
            });
          });
          this.log(`CHIẾU CHỈ BẮC LƯƠNG: Đốc Chiến Thiết Kỵ! Toàn quân hồi +20 Quân Lương & +10% quân số.`, 'bl');
        } else if (edict.id === 'bl_memorial') {
          this.courtTrust = Math.min(100, (this.courtTrust || 60) + 12);
          Object.keys(this.generalStats || {}).forEach(gid => {
            this.generalStats[gid].satisfaction = Math.min(100, (this.generalStats[gid].satisfaction ?? 80) + 8);
          });
          this.log(`CHIẾU CHỈ BẮC LƯƠNG: Dâng Biểu Trấn An! +12 Triều Đình & +8 Độ Hài Lòng toàn tướng.`, 'bl');
        } else if (edict.id === 'ld_decree') {
          this.gold += 250;
          myCities.forEach(c => { this.ensureCityFields(c); c.publicOrder = Math.min(100, c.publicOrder + 10); });
          this.log(`CHIẾU CHỈ LY DƯƠNG: Ban Sắc Thiên Tử! Quốc khố +250 Bạc & +10 Trị An mọi thành.`, 'bl');
        } else if (edict.id === 'ld_censure') {
          this.trustworthiness = Math.min(100, (this.trustworthiness ?? 100) + 15);
          Object.values(this.sieges || {}).forEach(sg => { sg.buildPoints = (sg.buildPoints || 0) + 1; });
          this.log(`CHIẾU CHỈ LY DƯƠNG: Truyền Chiếu Suy Địch! +15 Uy Tín ngoại giao & +1 điểm Khí Cụ công thành.`, 'bl');
        } else if (edict.id === 'bm_sacrifice') {
          myArmies.forEach(a => {
            (a.squads || []).forEach(sq => {
              const maxHp = Math.round((UNIT_TYPES[sq.type]?.hp || 1200) * (sq.countScale || 1));
              sq.currentHp = Math.min(maxHp, Math.round((sq.currentHp || maxHp) * 1.15));
            });
          });
          const sel = myArmies.find(a => a.id === this.selectedArmyId) || myArmies[0];
          if (sel) sel.moved = false;
          this.log(`CHIẾU CHỈ BẮC MÃNG: Huyết Tế Vương Đình! Toàn quân hồi +15% quân số${sel ? ` & ${sel.name} sẵn sàng đột kích thêm 1 bước!` : '!'}`, 'bl');
        } else if (edict.id === 'bm_raid') {
          this.gold += 220;
          this.food += 200;
          this.log(`CHIẾU CHỈ BẮC MÃNG: Cướp Bóc Biên Ải! Thu ngay +220 Bạc & +200 Lương thảo.`, 'bl');
        } else if (edict.id === 'ts_manifesto') {
          this.food += 280;
          myCities.forEach(c => { this.ensureCityFields(c); c.publicOrder = Math.min(100, c.publicOrder + 15); });
          Object.keys(this.generalStats || {}).forEach(gid => {
            this.generalStats[gid].satisfaction = Math.min(100, (this.generalStats[gid].satisfaction ?? 80) + 12);
          });
          this.log(`CHIẾU CHỈ TÂY SỞ: Hịch Văn Phục Quốc! +15 Trị An toàn quốc, +280 Lương & +12 Hài Lòng toàn tướng.`, 'bl');
        } else if (edict.id === 'ts_persuade') {
          const siegeEntries = Object.entries(this.sieges || {});
          if (siegeEntries.length > 0) {
            const [cid, sg] = siegeEntries[0];
            sg.turns = Math.min(sg.maxTurns || 3, (sg.turns || 1) + 1);
            sg.starvationPct = Math.min(60, sg.turns * 18);
            const cObj = this.cities.find(c => c.id === cid);
            this.log(`CHIẾU CHỈ TÂY SỞ: Khuyên Hàng Cựu Thành! Đẩy nhanh bao vây ${cObj?.name || cid} lên lượt ${sg.turns}/${sg.maxTurns || 3}.`, 'bl');
          } else {
            const enemyArmy = this.armies.find(a => a.faction !== pf);
            if (enemyArmy) {
              (enemyArmy.squads || []).forEach(sq => { sq.currentHp = Math.max(100, Math.round((sq.currentHp || 1000) * 0.75)); });
              this.log(`CHIẾU CHỈ TÂY SỞ: Khuyên Hàng Cựu Thành! ${enemyArmy.name} dao động, hao hụt -25% quân số!`, 'bl');
            } else {
              this.gold += 200;
              this.log(`CHIẾU CHỈ TÂY SỞ: Khuyên Hàng Cựu Thành! Hào kiệt quy phụ, góp +200 Bạc.`, 'bl');
            }
          }
        } else if (edict.id === 'def_summit') {
          this.gold += 200;
          this.courtTrust = Math.min(100, (this.courtTrust || 60) + 10);
          this.log(`CHIẾU CHỈ XUÂN THU: Hội Minh Chư Quốc! +200 Bạc & +10 Triều Đình.`, 'bl');
        } else if (edict.id === 'def_rally') {
          myArmies.forEach(a => {
            a.supplies = Math.min(100, (a.supplies ?? 100) + 15);
            (a.squads || []).forEach(sq => {
              const maxHp = Math.round((UNIT_TYPES[sq.type]?.hp || 1200) * (sq.countScale || 1));
              sq.currentHp = Math.min(maxHp, Math.round((sq.currentHp || maxHp) * 1.15));
            });
          });
          this.log(`CHIẾU CHỈ XUÂN THU: Cổ Vũ Tam Quân! Toàn quân hồi +15% quân số & +15 Quân Lương.`, 'bl');
        }

        if (typeof SoundFX !== 'undefined' && SoundFX.playUiClick) SoundFX.playUiClick();
        this.renderAll();
        return true;
      },

      getCityAssignment(cityId) {
        return (this.assignments || {})[cityId] || null;
      },

      getAvailableAssignmentGenerals(cityId) {
        const busyElsewhere = new Set(
          Object.entries(this.assignments || {})
            .filter(([cid]) => cid !== cityId)
            .map(([, a]) => a.genId)
        );
        const cityAdmin = (this.courtPositions?.administrators || {})[cityId];
        return this.getAvailableCourtGenerals().filter(gid => !busyElsewhere.has(gid) && gid !== cityAdmin);
      },

      assignGeneralToCity(cityId, genId) {
        if (!this.assignments) this.assignments = {};
        const city = this.cities.find(c => c.id === cityId);
        if (!city || city.owner !== this.playerFaction) return false;
        if (!genId) {
          if (this.assignments[cityId]) {
            const oldG = GENERALS[this.assignments[cityId].genId]?.name || this.assignments[cityId].genId;
            delete this.assignments[cityId];
            this.log(`Thu hồi lệnh Điều Phái của ${oldG} tại ${city.name}.`, 'info');
            this.renderAll();
          }
          return true;
        }
        Object.keys(this.assignments).forEach(cid => {
          if (this.assignments[cid].genId === genId) delete this.assignments[cid];
        });
        const elem = getGeneralElement(genId);
        const spec = WUXING_ASSIGNMENTS[elem.id] || WUXING_ASSIGNMENTS.earth;
        this.assignments[cityId] = {
          genId,
          element: elem.id,
          turnsLeft: spec.turns,
          totalTurns: spec.turns
        };
        const gName = GENERALS[genId]?.name || genId;
        this.log(`ĐIỀU PHÁI QUAN VIÊN: Cử ${gName} (${elem.name}) đến ${city.name} thực hiện "${spec.name}" (${spec.turns} lượt).`, 'bl');
        if (typeof SoundFX !== 'undefined' && SoundFX.playUiClick) SoundFX.playUiClick();
        this.renderAll();
        return true;
      },

      processAssignmentsTurn() {
        if (!this.assignments) return;
        const pf = this.playerFaction;
        const admins = this.courtPositions?.administrators || {};
        for (const [cid, asgn] of Object.entries({ ...this.assignments })) {
          const city = this.cities.find(c => c.id === cid);
          if (!city || city.owner !== pf) {
            delete this.assignments[cid];
            continue;
          }
          this.ensureCityFields(city);
          if (asgn.element === 'wood') {
            city.population = Math.min(450000, Math.round((city.population || 88000) * 1.03));
          } else if (asgn.element === 'earth') {
            city.publicOrder = Math.min(100, city.publicOrder + 10);
          } else if (asgn.element === 'fire') {
            const stationed = this.armies.find(a => a.faction === pf && a.cityId === cid);
            if (stationed) {
              stationed.supplies = Math.min(100, (stationed.supplies ?? 100) + 15);
              (stationed.squads || []).forEach(sq => {
                const maxH = Math.round((UNIT_TYPES[sq.type]?.maxHp || UNIT_TYPES[sq.type]?.hp || 1200) * (sq.countScale || 1));
                sq.currentHp = Math.min(maxH, Math.round((sq.currentHp || maxH) + maxH * 0.15));
              });
            }
          }
          asgn.turnsLeft = (asgn.turnsLeft || 1) - 1;
          if (asgn.turnsLeft <= 0) {
            const gName = GENERALS[asgn.genId]?.name || asgn.genId;
            const spec = WUXING_ASSIGNMENTS[asgn.element] || WUXING_ASSIGNMENTS.earth;
            delete this.assignments[cid];
            this.log(`HOÀN TẤT ĐIỀU PHÁI: ${gName} hoàn thành "${spec.name}" tại ${city.name} (+8 Độ Hài Lòng)!`, 'bl');
            if (!this.generalStats[asgn.genId]) this.generalStats[asgn.genId] = { level: 1, xp: 0, satisfaction: 80, item: null };
            this.generalStats[asgn.genId].satisfaction = Math.min(100, (this.generalStats[asgn.genId].satisfaction ?? 80) + 8);
            const adminId = admins[cid];
            if (adminId && adminId !== asgn.genId) {
              const pairKey = [asgn.genId, adminId].sort().join('::');
              if (!(this.dynamicBonds || []).some(b => b.key === pairKey)) {
                const admName = GENERALS[adminId]?.name || adminId;
                this.dynamicBonds.push({
                  key: pairKey,
                  g1: asgn.genId,
                  g2: adminId,
                  type: 'sworn',
                  label: `${gName} × ${admName}: Kim Lan Chi Giao (Đồng công tác ${city.name})`
                });
                this.log(`QUAN HỆ VÕNG ĐỘNG! ${gName} và Thái Thú ${admName} đồng tâm trị lý ${city.name}, kết nghĩa Kim Lan Chi Giao!`, 'bl');
              }
            }
          }
        }
      },

      generateSpringCouncil() {
        const curYear = this.getYear();
        const avail = this.getAvailableCourtGenerals();
        const shuffled = [...SPRING_COUNCIL_TEMPLATES].sort(() => Math.random() - 0.5);
        const picked = shuffled.slice(0, 3).map(tpl => {
          const proposerId = avail.find(gid => getGeneralElement(gid)?.id === tpl.element) || avail[0] || FACTIONS[this.playerFaction]?.leaderId || 'tu_phuong_nien';
          return { ...tpl, proposerId };
        });
        this.councilProposals = picked;
        this.lastCouncilYear = curYear;
        return picked;
      },

      openCouncilModal() {
        const modal = document.getElementById('councilModal');
        const body = document.getElementById('councilModalBody');
        if (!modal || !body) return;
        const curYear = this.getYear();
        if (!this.councilProposals || this.councilProposals.length === 0) {
          this.generateSpringCouncil();
        }
        const alreadyDone = this.activeCouncilDecree && this.activeCouncilDecree.year === curYear;
        const activeHtml = this.activeCouncilDecree ? `
          <div class="p-2.5 rounded bg-indigo-50 border border-indigo-300 text-indigo-950">
            <div class="font-bold text-xs">★ Chiếu Chỉ Hội Đồng Đang Hiệu Lực (Năm ${this.activeCouncilDecree.year}): ${this.activeCouncilDecree.title}</div>
            <div class="text-[11px] mt-0.5">${this.activeCouncilDecree.effectLabel}${this.councilCorrBuffTurns > 0 ? ` &bull; Giảm -6% Tham Nhũng còn ${this.councilCorrBuffTurns} lượt.` : ''}</div>
          </div>
        ` : '';

        const cardsHtml = (this.councilProposals || []).map((p, idx) => {
          const g = GENERALS[p.proposerId] || { name: 'Đại Thần Triều Đình' };
          const elem = WUXING_ELEMENTS[p.element] || WUXING_ELEMENTS.earth;
          const canAfford = this.gold >= (p.costGold || 0) && this.food >= (p.costFood || 0);
          const costTxt = (p.costGold || 0) > 0 ? `Chi phí: ${p.costGold} Bạc` : (p.costFood || 0) > 0 ? `Chi phí: ${p.costFood} Lương` : 'Miễn phí';
          return `
            <div class="bg-[#f3ede0] p-3 rounded-lg border border-[#cbbda3] flex flex-col justify-between gap-2">
              <div class="space-y-1">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-bold text-stone-900 text-xs">${p.title}</span>
                  <span class="px-1.5 py-0.5 rounded text-[10px] font-bold border border-stone-300 bg-white text-stone-800">${p.estate}</span>
                </div>
                <div class="text-[10px] text-stone-600">Đệ trình bởi: <strong>${g.name}</strong> (${elem.name}) &bull; <span class="font-semibold text-amber-800">${costTxt}</span></div>
                <p class="text-[11px] text-stone-700">${p.desc}</p>
                <div class="text-[11px] font-semibold text-indigo-900 bg-indigo-50/70 px-2 py-1 rounded border border-indigo-200">${p.effectLabel}</div>
              </div>
              <button type="button" data-council-idx="${idx}" class="w-full py-1.5 rounded bg-indigo-800 hover:bg-indigo-900 disabled:opacity-40 text-white text-xs font-bold transition" ${(!canAfford || alreadyDone) ? 'disabled' : ''}>
                ${alreadyDone ? 'Đã Ban Hành Chiếu Chỉ Năm Nay' : 'Chuẩn Tấu & Ban Hành'}
              </button>
            </div>
          `;
        }).join('');

        body.innerHTML = `
          ${activeHtml}
          <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5">${cardsHtml}</div>
        `;
        body.querySelectorAll('[data-council-idx]').forEach(btn => {
          btn.addEventListener('click', () => {
            if (this.adoptCouncilProposal(parseInt(btn.dataset.councilIdx, 10))) {
              this.openCouncilModal();
            }
          });
        });
        modal.classList.remove('hidden');
      },

      adoptCouncilProposal(idx) {
        const p = (this.councilProposals || [])[idx];
        const curYear = this.getYear();
        if (!p) return false;
        if (this.activeCouncilDecree && this.activeCouncilDecree.year === curYear) return false;
        if (this.gold < (p.costGold || 0) || this.food < (p.costFood || 0)) {
          this.showToast('Không đủ tài nguyên để ban hành kiến nghị này!');
          return false;
        }
        this.gold -= (p.costGold || 0);
        this.food -= (p.costFood || 0);
        const pf = this.playerFaction;
        const myCities = this.cities.filter(c => c.owner === pf);
        const myArmies = this.armies.filter(a => a.faction === pf);

        if (p.id === 'council_water_trade') {
          this.gold += 280;
          this.adjustFactionMeter(10, 'Hội Đồng Khai Thông Thương Lộ');
        } else if (p.id === 'council_wood_harvest') {
          this.food += 340;
          myCities.forEach(c => { this.ensureCityFields(c); c.publicOrder = Math.min(100, c.publicOrder + 10); });
        } else if (p.id === 'council_fire_drill') {
          myArmies.forEach(a => {
            a.supplies = Math.min(100, (a.supplies ?? 100) + 25);
            (a.squads || []).forEach(sq => {
              const maxH = Math.round((UNIT_TYPES[sq.type]?.maxHp || UNIT_TYPES[sq.type]?.hp || 1200) * (sq.countScale || 1));
              sq.currentHp = Math.min(maxH, Math.round((sq.currentHp || maxH) + maxH * 0.18));
            });
          });
          this.adjustFactionMeter(12, 'Hội Đồng Chỉnh Đốn Tam Quân');
        } else if (p.id === 'council_earth_reform') {
          this.courtTrust = Math.min(100, (this.courtTrust || 60) + 15);
          this.trustworthiness = Math.min(100, (this.trustworthiness ?? 100) + 12);
          this.councilCorrBuffTurns = 4;
        } else if (p.id === 'council_metal_fortify') {
          this.gold += 180;
          myCities.forEach(c => { this.ensureCityFields(c); c.publicOrder = Math.min(100, c.publicOrder + 12); });
          if (this.food >= 400) this.reformPoints = (this.reformPoints || 0) + 1;
        }

        this.getAvailableCourtGenerals().forEach(gid => {
          if (getGeneralElement(gid)?.id === p.element) {
            if (!this.generalStats[gid]) this.generalStats[gid] = { level: 1, xp: 0, satisfaction: 80, item: null };
            this.generalStats[gid].satisfaction = Math.min(100, (this.generalStats[gid].satisfaction ?? 80) + 8);
          }
        });

        this.activeCouncilDecree = { id: p.id, title: p.title, effectLabel: p.effectLabel, year: curYear };
        this.log(`HỘI ĐỒNG MÙA XUÂN (Năm ${curYear}): Chuẩn tấu "${p.title}" (${p.estate}) — ${p.effectLabel}`, 'bl');
        if (typeof SoundFX !== 'undefined' && SoundFX.playUiClick) SoundFX.playUiClick();
        this.renderAll();
        return true;
      },

      getImperialFavorStatus() {
        const val = typeof this.imperialFavor === 'number' ? this.imperialFavor : 62;
        if (val >= 75) return { val, tier: 'favored', label: 'Thiên Tử Sủng Ái', taxMult: 1.10, corrDelta: -2, prestigeBonus: 12, cls: 'text-emerald-800' };
        if (val < 30) return { val, tier: 'enemy', label: 'Nghịch Tặc!', taxMult: 0.88, corrDelta: 6, prestigeBonus: -10, cls: 'text-[#9b1c1c] font-extrabold' };
        return { val, tier: 'normal', label: 'Chính Thống', taxMult: 1.0, corrDelta: 0, prestigeBonus: 0, cls: 'text-amber-900' };
      },

      getTotalJianghuInfluence() {
        const si = this.sectInfluence || {};
        return (si.long_ho || 0) + (si.vo_dang || 0) + (si.thuong_am || 0) + (si.lan_da || 0);
      },

      befriendSect(sectId) {
        const sect = THREE_TEACHINGS_SECTS[sectId];
        if (!sect || this.gold < 120) return false;
        if (!this.sectInfluence) this.sectInfluence = { long_ho: 45, vo_dang: 50, thuong_am: 50, lan_da: 38 };
        this.gold -= 120;
        this.sectInfluence[sectId] = Math.min(100, (this.sectInfluence[sectId] || 40) + 18);
        if (sect.rivalId) {
          this.sectInfluence[sect.rivalId] = Math.max(0, (this.sectInfluence[sect.rivalId] || 40) - 6);
        }
        if (sectId === 'long_ho') this.imperialFavor = Math.min(100, (this.imperialFavor ?? 62) + 8);
        if (sectId === 'thuong_am') this.courtTrust = Math.min(100, (this.courtTrust ?? 60) + 6);
        this.log(`TAM GIÁO KẾT GIAO: Tặng lễ 120 Bạc cho ${sect.name} (+18 ảnh hưởng, hiện ${this.sectInfluence[sectId]}/100).`, 'bl');
        if (typeof SoundFX !== 'undefined' && SoundFX.playUiClick) SoundFX.playUiClick();
        this.renderAll();
        return true;
      },

      invokeSectBoon(sectId) {
        const sect = THREE_TEACHINGS_SECTS[sectId];
        if (!sect) return false;
        if (!this.sectInfluence) this.sectInfluence = { long_ho: 45, vo_dang: 50, thuong_am: 50, lan_da: 38 };
        if ((this.sectInfluence[sectId] || 0) < 35) {
          this.showToast(`Cần tối thiểu 35 điểm ảnh hưởng ${sect.name}!`);
          return false;
        }
        this.sectInfluence[sectId] = Math.max(0, this.sectInfluence[sectId] - 35);
        const pf = this.playerFaction;
        const myCities = this.cities.filter(c => c.owner === pf);
        const myArmies = this.armies.filter(a => a.faction === pf);

        if (sectId === 'long_ho') {
          this.gold += 120;
          this.imperialFavor = Math.min(100, (this.imperialFavor ?? 62) + 15);
          myCities.forEach(c => { this.ensureCityFields(c); c.publicOrder = Math.min(100, c.publicOrder + 15); });
        } else if (sectId === 'vo_dang') {
          myArmies.forEach(a => {
            (a.squads || []).forEach(sq => {
              const maxH = Math.round((UNIT_TYPES[sq.type]?.maxHp || UNIT_TYPES[sq.type]?.hp || 1200) * (sq.countScale || 1));
              sq.currentHp = Math.min(maxH, Math.round((sq.currentHp || maxH) + maxH * 0.18));
            });
          });
          this.adjustFactionMeter(12, 'Võ Đang Đại Hoàng Đình trợ lực');
        } else if (sectId === 'thuong_am') {
          this.gold += 200;
          this.reformPoints = (this.reformPoints || 0) + 1;
        } else if (sectId === 'lan_da') {
          myArmies.forEach(a => { a.supplies = Math.min(100, (a.supplies ?? 100) + 25); });
          Object.keys(this.generalStats || {}).forEach(gid => {
            this.generalStats[gid].satisfaction = Math.min(100, (this.generalStats[gid].satisfaction ?? 80) + 10);
          });
        }
        this.log(`MƯỢN SỨC TAM GIÁO (${sect.name}): ${sect.boonName} — ${sect.boonDesc}`, 'bl');
        if (typeof SoundFX !== 'undefined' && SoundFX.playUiClick) SoundFX.playUiClick();
        this.renderAll();
        return true;
      },

      tributeToEmperor() {
        if (this.gold < 150) return false;
        this.gold -= 150;
        this.imperialFavor = Math.min(100, (this.imperialFavor ?? 62) + 18);
        this.courtTrust = Math.min(100, (this.courtTrust ?? 60) + 8);
        this.log(`DÂNG CỐNG THÁI AN THÀNH (-150 Bạc): +18 Thiên Tử Uy Nghi (${this.imperialFavor}/100) & +8 Triều Đình!`, 'bl');
        if (typeof SoundFX !== 'undefined' && SoundFX.playUiClick) SoundFX.playUiClick();
        this.renderAll();
        return true;
      },

      triggerJuBeiCrisis(force = false) {
        if (this.juBeiTriggered && !force) return false;
        this.juBeiTriggered = true;
        const modal = document.getElementById('juBeiModal');
        const body = document.getElementById('juBeiModalBody');
        if (!modal || !body) return true;
        const totalJH = this.getTotalJianghuInfluence();
        const vdVal = this.sectInfluence?.vo_dang || 0;
        const canRallyMasters = totalJH >= 180 || vdVal >= 65;
        const isBM = this.playerFaction === 'BM';
        body.innerHTML = `
          <p class="text-stone-800 leading-relaxed">
            ${isBM
              ? 'Liên quân Trung Nguyên tập kết trước <strong>Cự Bắc Thành</strong> cùng các tông sư Giang Hồ nhằm chặn bước Nam Hạ của Vương Đình! Hãy chọn đối sách chiến lược:'
              : 'Khói lửa biên ải bốc cao! Đại quân Bắc Mãng tràn xuống <strong>Cự Bắc Thành</strong> trong trận chiến sinh tử quyết định vận mệnh Trung Nguyên!'}
          </p>
          <div class="p-2 rounded bg-amber-50 border border-amber-300 text-[11px] flex items-center justify-between">
            <span>Tổng Ảnh Hưởng Tam Giáo Giang Hồ: <strong class="font-mono text-indigo-900">${totalJH}/400</strong> (Võ Đang: <strong>${vdVal}</strong>)</span>
            <span class="font-bold ${canRallyMasters ? 'text-emerald-700' : 'text-stone-500'}">${canRallyMasters ? 'Đủ điều kiện Hiệu Triệu Tông Sư ✓' : 'Cần Tổng ≥180 hoặc Võ Đang ≥65'}</span>
          </div>
          <div class="space-y-2">
            <button type="button" data-jubei-opt="masters" class="w-full text-left p-2.5 rounded-lg border-2 ${canRallyMasters ? 'border-emerald-600 bg-emerald-50 hover:bg-emerald-100' : 'border-stone-300 bg-stone-100 opacity-50'} transition" ${canRallyMasters ? '' : 'disabled'}>
              <div class="font-bold text-emerald-950">1. Hiệu Triệu Tông Sư Giang Hồ Thủ Cự Bắc Thành</div>
              <div class="text-[11px] text-stone-700">Cao thủ Trung Nguyên (Lý Thuần Cương, Đặng Thái A...) kéo lên biên ải trợ chiến: thêm 1 đội tinh nhuệ Tông Sư vào quân đoàn chủ lực, đầy 100 Quân Lương &amp; +20 Thanh Thế Lực!</div>
            </button>
            <button type="button" data-jubei-opt="fortify" class="w-full text-left p-2.5 rounded-lg border border-amber-500 bg-amber-50/80 hover:bg-amber-100 disabled:opacity-45 transition" ${this.food < 250 ? 'disabled' : ''}>
              <div class="font-bold text-amber-950">2. Tử Thủ Cự Bắc Thành Bằng Quân Lương (-250 Lương)</div>
              <div class="text-[11px] text-stone-700">Toàn bộ thành trì +20 Trị An, toàn quân hồi +25% quân số &amp; +20 Thiên Tử Uy Nghi.</div>
            </button>
            <button type="button" data-jubei-opt="ambush" class="w-full text-left p-2.5 rounded-lg border border-[#9b1c1c] bg-red-50/70 hover:bg-red-100 disabled:opacity-45 transition" ${this.gold < 200 ? 'disabled' : ''}>
              <div class="font-bold text-[#9b1c1c]">3. Đột Kích Đường Lương Phủ Đầu (-200 Bạc)</div>
              <div class="text-[11px] text-stone-700">Toàn bộ quân đoàn địch hao hụt ngay -22% quân số &amp; nhận +25 Thanh Thế Lực Dị Biệt.</div>
            </button>
          </div>
        `;
        body.querySelectorAll('[data-jubei-opt]').forEach(btn => {
          btn.addEventListener('click', () => {
            if (this.resolveJuBeiCrisis(btn.dataset.jubeiOpt)) {
              modal.classList.add('hidden');
            }
          });
        });
        modal.classList.remove('hidden');
        try { if (typeof SoundFX !== 'undefined' && SoundFX.playReinforcementHorn) SoundFX.playReinforcementHorn(); } catch (e) {}
        return true;
      },

      resolveJuBeiCrisis(choice) {
        const pf = this.playerFaction;
        const myArmies = this.armies.filter(a => a.faction === pf);
        const myCities = this.cities.filter(c => c.owner === pf);
        if (choice === 'masters') {
          const totalJH = this.getTotalJianghuInfluence();
          const vdVal = this.sectInfluence?.vo_dang || 0;
          if (totalJH < 180 && vdVal < 65) return false;
          const mainArmy = myArmies[0];
          if (mainArmy) {
            mainArmy.supplies = 100;
            if (mainArmy.squads.length < 6) {
              mainArmy.squads.push({
                id: `jubei_masters_${Date.now()}`,
                name: 'Giang Hồ Tông Sư Đoàn (Cự Bắc Thành)',
                type: 'heavy_cav',
                general: 'ly_thuan_cuong',
                gambit: 'duel_seek',
                currentHp: 1650,
                countScale: 1.25
              });
            }
          }
          this.battlesWon = (this.battlesWon || 0) + 2;
          this.adjustFactionMeter(20, 'Giang Hồ Tông Sư đồng thủ Cự Bắc Thành');
          this.log('HUYẾT CHIẾN CỰ BẮC THÀNH: Tông sư Giang Hồ kéo lên biên ải trợ chiến! Nhận đội tinh nhuệ Giang Hồ Tông Sư Đoàn & đầy 100 Quân Lương!', 'bl');
        } else if (choice === 'fortify') {
          if (this.food < 250) return false;
          this.food -= 250;
          myCities.forEach(c => { this.ensureCityFields(c); c.publicOrder = Math.min(100, c.publicOrder + 20); });
          myArmies.forEach(a => {
            (a.squads || []).forEach(sq => {
              const maxH = Math.round((UNIT_TYPES[sq.type]?.maxHp || UNIT_TYPES[sq.type]?.hp || 1200) * (sq.countScale || 1));
              sq.currentHp = Math.min(maxH, Math.round((sq.currentHp || maxH) + maxH * 0.25));
            });
          });
          this.imperialFavor = Math.min(100, (this.imperialFavor ?? 62) + 20);
          this.log('HUYẾT CHIẾN CỰ BẮC THÀNH: Tử thủ thành quách! Toàn thành +20 Trị An, toàn quân hồi +25% & +20 Thiên Tử Uy Nghi!', 'bl');
        } else if (choice === 'ambush') {
          if (this.gold < 200) return false;
          this.gold -= 200;
          this.armies.filter(a => a.faction !== pf).forEach(a => {
            (a.squads || []).forEach(sq => { sq.currentHp = Math.max(120, Math.round((sq.currentHp || 1000) * 0.78)); });
          });
          this.adjustFactionMeter(25, 'Đột kích đường lương Cự Bắc Thành');
          this.log('HUYẾT CHIẾN CỰ BẮC THÀNH: Tập kích đường lương thành công! Toàn bộ quân đoàn địch hao -22% quân số!', 'bl');
        } else {
          return false;
        }
        this.juBeiChoice = choice;
        this.renderAll();
        return true;
      },

      toggleBattleMode() {
        this.battleMode = this.battleMode === 'records' ? 'romance' : 'records';
        const mInfo = CAMPAIGN_MODES[this.battleMode];
        this.log(`CHẾ ĐỘ CHIẾN DỊCH: Chuyển sang ${mInfo.name} — ${mInfo.desc}`, 'bl');
        if (typeof SoundFX !== 'undefined' && SoundFX.playUiClick) SoundFX.playUiClick();
        this.renderAll();
        return this.battleMode;
      },

      getMartialBoardBonuses() {
        const defeated = new Set(this.defeatedMasters || []);
        const out = { taxBonus: 0, foodBonus: 0, corrRed: 0, upkeepRed: 0, prestige: 0, duelBonus: 0, moraleBonus: 0, supplyBonus: 0, lootGold: 0 };
        MARTIAL_RANKING_BOARD.forEach(m => {
          if (!defeated.has(m.id)) return;
          if (m.taxBonus) out.taxBonus += m.taxBonus;
          if (m.foodBonus) out.foodBonus += m.foodBonus;
          if (m.corrRed) out.corrRed += m.corrRed;
          if (m.upkeepRed) out.upkeepRed += m.upkeepRed;
          if (m.prestige) out.prestige += m.prestige;
          if (m.duelBonus) out.duelBonus += m.duelBonus;
          if (m.moraleBonus) out.moraleBonus += m.moraleBonus;
          if (m.supplyBonus) out.supplyBonus += m.supplyBonus;
          if (m.lootGold) out.lootGold += m.lootGold;
        });
        return out;
      },

      recordMasterDefeat(genId) {
        const entry = MARTIAL_RANKING_BOARD.find(m => m.id === genId);
        if (!entry) return false;
        if (!this.defeatedMasters) this.defeatedMasters = [];
        if (this.defeatedMasters.includes(genId)) return false;
        this.defeatedMasters.push(genId);
        const gName = GENERALS[genId]?.name || genId;
        this.log(`VÕ BÌNH BẢNG LƯU DANH! Đánh bại #${entry.rank} ${gName} (${entry.title}) — mở khóa buff vĩnh viễn: ${entry.buffDesc}!`, 'bl');
        return true;
      },

      challengeMartialMaster(masterId) {
        const entry = MARTIAL_RANKING_BOARD.find(m => m.id === masterId);
        if (!entry || (this.defeatedMasters || []).includes(masterId)) return false;
        if (this.gold < 100) {
          this.showToast('Cần 100 Bạc để gửi chiến thư luận võ Võ Bình!');
          return false;
        }
        this.gold -= 100;
        const avail = this.getAvailableCourtGenerals();
        const champId = avail.sort((a, b) => (GENERALS[b]?.martial || 0) - (GENERALS[a]?.martial || 0))[0] || FACTIONS[this.playerFaction]?.leaderId || 'tu_phuong_nien';
        const cGen = GENERALS[champId] || { name: 'Chủ Tướng', martial: 82 };
        const mGen = GENERALS[masterId] || { name: masterId, martial: 90 };
        const wx = getWuxingDuelMult(champId, masterId);
        const mb = this.getMartialBoardBonuses();
        const cScore = (cGen.martial || 80) * wx.mult * (1 + (mb.duelBonus || 0)) + Math.random() * 22;
        const mScore = (mGen.martial || 88) + Math.random() * 14;
        if (cScore >= mScore) {
          this.recordMasterDefeat(masterId);
          this.adjustFactionMeter(10, `Thắng luận võ Võ Bình trước ${mGen.name}`);
        } else {
          this.log(`LUẬN VÕ VÕ BÌNH: ${cGen.name} chưa vượt qua được ${mGen.name} (${entry.title}) — hãy rèn cấp tướng hoặc chọn Ngũ Hành khắc chế!`, 'bm');
        }
        try { if (typeof SoundFX !== 'undefined' && SoundFX.playSwordClash) SoundFX.playSwordClash(); } catch (e) {}
        this.renderAll();
        return true;
      },

      getGeneralTraits(genId) {
        if (!genId || genId === 'none') return [];
        const base = GENERAL_BASE_TRAITS[genId] || ['brave'];
        const extra = (this.generalTraits && this.generalTraits[genId]) ? this.generalTraits[genId] : [];
        return [...new Set([...base, ...extra])].slice(0, 3);
      },

      addDynamicTrait(genId, traitId, reason = '') {
        if (!genId || !CHARACTER_TRAITS[traitId]) return false;
        const cur = this.getGeneralTraits(genId);
        if (cur.includes(traitId) || cur.length >= 3) return false;
        if (!this.generalTraits) this.generalTraits = {};
        if (!this.generalTraits[genId]) this.generalTraits[genId] = [];
        this.generalTraits[genId].push(traitId);
        const gName = GENERALS[genId]?.name || genId;
        const tName = CHARACTER_TRAITS[traitId].name;
        if (reason) this.log(`TÍNH CÁCH MỚI! ${gName} hình thành tính cách [${tName}] (${reason}).`, 'info');
        return true;
      },

      calcArmyTraitSynergy(army) {
        if (!army) return { moraleBonus: 0, clashPenalty: false, label: '' };
        const genIds = [...new Set((army.squads || []).map(s => s.general).filter(g => g && g !== 'none'))];
        const allTraits = genIds.flatMap(g => this.getGeneralTraits(g));
        const hasRuthless = allTraits.includes('ruthless');
        const hasBenevolent = allTraits.includes('benevolent');
        const braveCount = allTraits.filter(t => t === 'brave' || t === 'loyal').length;
        if (hasRuthless && hasBenevolent) {
          return { moraleBonus: -6, clashPenalty: true, label: 'Bất Hòa Tính Cách (Tàn Nhẫn × Nhân Từ: -6 Sĩ Khí)' };
        }
        if (braveCount >= 2) {
          return { moraleBonus: 8, clashPenalty: false, label: 'Đồng Tâm Hiệp Lực (+8 Sĩ Khí)' };
        }
        return { moraleBonus: 0, clashPenalty: false, label: '' };
      },

      processMusteringTurn() {
        const pf = this.playerFaction;
        (this.armies || []).filter(a => a.faction === pf).forEach(a => {
          const curCity = this.cities.find(c => c.id === a.cityId);
          const inFriendly = curCity && (curCity.owner === pf || this.diplo[curCity.owner] === 'ally');
          const hasFireAsgn = curCity && this.assignments?.[curCity.id]?.element === 'fire';
          const hasHorses = curCity && this.getCityResource(curCity)?.id === 'warhorses';
          const fastMuster = Boolean(hasFireAsgn || hasHorses);
          const musterRate = fastMuster ? 0.40 : 0.25;
          const stepDown = fastMuster ? 2 : 1;
          let armyStillMustering = false;
          (a.squads || []).forEach(sq => {
            if ((sq.musteringTurns || 0) > 0 && inFriendly) {
              const maxH = Math.round((UNIT_TYPES[sq.type]?.maxHp || 1200) * (sq.countScale || 1));
              sq.currentHp = Math.min(maxH, Math.round((sq.currentHp || 0) + maxH * musterRate));
              sq.musteringTurns = Math.max(0, sq.musteringTurns - stepDown);
              if (sq.musteringTurns === 0) sq.currentHp = maxH;
              else armyStillMustering = true;
            } else if ((sq.musteringTurns || 0) > 0) {
              armyStillMustering = true;
            }
          });
          a.mustering = armyStillMustering;
        });
      },

      calcCorruption() {
        const courtCorrRed = (typeof TW3KCourtOathswornV75 !== 'undefined' && typeof TW3KCourtOathswornV75.getCourtBonuses === 'function')
          ? (TW3KCourtOathswornV75.getCourtBonuses().corruptionReductionPct || 0)
          : 0;
        const legacyPm = this.courtPositions?.primeMinister ? 12 : 0;
        const extraCourt = Math.max(0, courtCorrRed - legacyPm);
        if (typeof TW3KCommanderyEconomyV74 !== 'undefined' && typeof TW3KCommanderyEconomyV74.computeCampaignCorruptionRate === 'function') {
          const baseEff = TW3KCommanderyEconomyV74.computeCampaignCorruptionRate(this).effectivePct;
          const pct = Math.max(0, Math.min(60, baseEff - extraCourt));
          this.corruptionRate = pct;
          return pct;
        }
        const pf = this.playerFaction;
        const myCities = this.cities.filter(c => c.owner === pf);
        const base = Math.min(60, Math.max(0, (myCities.length - 3) * 5));
        const pmRed = Math.max(legacyPm, courtCorrRed);
        const admins = this.courtPositions?.administrators || {};
        const activeAdminCount = myCities.filter(c => admins[c.id]).length;
        const greedyAdmins = myCities.filter(c => admins[c.id] && this.getGeneralTraits(admins[c.id]).includes('greedy')).length;
        const adminRed = activeAdminCount * 5 - greedyAdmins * 2;
        const civicRed = myCities.reduce((s, c) => s + Math.max(0, ((c.postLvl || 1) - 1) * 4), 0);
        const refRed = (this.unlockedReforms || []).includes('thuong_dao') ? 8 : 0;
        const resCounts = this.getOwnedResources(pf);
        const copperRed = (resCounts.copper_mine || 0) * 4;
        const metalAsgnCount = myCities.filter(c => this.assignments?.[c.id]?.element === 'metal').length;
        const metalAsgnRed = metalAsgnCount * 6;
        const councilCorrRed = (this.councilCorrBuffTurns || 0) > 0 ? 6 : 0;
        const thuongAmRed = (this.sectInfluence?.thuong_am || 0) >= 60 ? 6 : 0;
        const masterCorrRed = this.getMartialBoardBonuses().corrRed || 0;
        const impCorrDelta = this.getImperialFavorStatus().corrDelta || 0;
        const fTier = this.getFactionMechanicTier(pf);
        const mechCorr = fTier?.corrDelta || 0;
        const pct = Math.max(0, Math.min(60, base - pmRed - adminRed - civicRed - refRed - copperRed - metalAsgnRed - councilCorrRed - thuongAmRed - masterCorrRed + impCorrDelta + mechCorr));
        this.corruptionRate = pct;
        return pct;
      },

      calcPrestige() {
        const pf = this.playerFaction;
        const myCities = this.cities.filter(c => c.owner === pf);
        myCities.forEach(c => this.ensureCityFields(c));
        const totalPop = myCities.reduce((s, c) => s + (c.population || 88000), 0);
        const bldSum = myCities.reduce((s, c) => s + (c.farmLvl || 1) + (c.barracksLvl || 1) + (c.marketLvl || 1) + (c.wallLvl || 1) + (c.postLvl || 1) - 5, 0);
        const admins = this.courtPositions?.administrators || {};
        const adminCnt = myCities.filter(c => admins[c.id]).length;
        const courtPts = (this.courtPositions?.primeMinister ? 18 : 0) + (this.courtPositions?.grandCommandant ? 18 : 0) + adminCnt * 12;
        const resCounts = this.getOwnedResources(pf);
        const sealBonus = (this.getImperialSealBonuses(pf).prestige || 0) + (this.completedFinale === 'khai_thien_mon' ? 150 : this.completedFinale === 'dai_tan_kiep_truoc' ? 180 : this.completedFinale === 'trieu_hoang_sao_pha_mach' ? 160 : 0);
        const acadBonus = (resCounts.academy || 0) * 15 + ((this.sectInfluence?.thuong_am || 0) >= 60 ? 12 : 0) + (this.getImperialFavorStatus().prestigeBonus || 0) + (this.getMartialBoardBonuses().prestige || 0) + sealBonus;
        return Math.max(0, myCities.length * 34 + Math.floor(totalPop / 25000) * 4 + bldSum * 6 + (this.unlockedReforms || []).length * 20 + courtPts + (this.vassals || []).length * 25 + (this.battlesWon || 0) * 10 + acadBonus);
      },

      // Phase 33: Hạn Chế Châu Mục (Governors Lock) & Ngọc Tỷ Đại Tần (Imperial Seal)
      isGovernorFaction(factionId = this.playerFaction) {
        return ['HS', 'TT', 'ND'].includes(factionId);
      },

      getImperialSealBonuses(factionId = this.playerFaction) {
        const held = (this.imperialSealOwner || 'LD') === factionId;
        return held
          ? { held: true, prestige: 120, moraleBonus: 10, favorBonus: 10 }
          : { held: false, prestige: 0, moraleBonus: 0, favorBonus: 0 };
      },

      canClaimEmperor() {
        if (this.emperorState?.proclaimed) return { ok: false, reason: 'already_proclaimed', label: 'Đã Xưng Đế' };
        const pf = this.playerFaction;
        const myCities = (this.cities || []).filter(c => c.owner === pf);
        const p = this.calcPrestige();
        if (p < 300 && myCities.length < 6) {
          return { ok: false, reason: 'low_prestige', label: `Cần 300 Uy Danh (hiện ${p}) hoặc 6 thành.` };
        }
        if (this.isGovernorFaction(pf)) {
          const hasSeal = (this.imperialSealOwner || 'LD') === pf;
          const holdsThaiAn = myCities.some(c => c.id === 'thaian');
          const holdsSeat = (this.emperorState?.seats || []).some(s => myCities.some(c => c.id === s.cityId));
          if (!hasSeal && !holdsThaiAn && !holdsSeat) {
            return {
              ok: false,
              reason: 'governor_lock',
              label: 'Hạn Chế Châu Mục: cần đoạt Ngọc Tỷ Đại Tần hoặc chiếm Thái An Thành mới được Xưng Đế!'
            };
          }
        }
        return { ok: true, reason: 'ready', label: 'Đủ điều kiện Xưng Đế' };
      },

      checkImperialSealTransfer(capturedCity, newOwner, oldOwner) {
        if (!capturedCity || !newOwner || newOwner === oldOwner) return false;
        const curHolder = this.imperialSealOwner || 'LD';
        if (curHolder !== oldOwner) return false;
        const oldHasLeft = (this.cities || []).some(c => c.owner === oldOwner);
        if (capturedCity.isCapital === oldOwner || capturedCity.id === 'thaian' || !oldHasLeft) {
          this.imperialSealOwner = newOwner;
          const nName = FACTIONS[newOwner]?.shortName || newOwner;
          const oName = FACTIONS[oldOwner]?.shortName || oldOwner;
          this.log(`ĐOẠT NGỌC TỶ ĐẠI TẦN! ${nName} thu giữ Ngọc Tỷ từ ${oName} tại ${capturedCity.name} (+120 Uy Danh, +10 Sĩ Khí toàn quân)!`, newOwner === this.playerFaction ? 'bl' : 'bm');
          if (Array.isArray(this.chronicle)) {
            this.chronicle.push({ year: this.getYear(), turn: this.turn, title: 'Đoạt Ngọc Tỷ Đại Tần', detail: `${nName} đoạt Ngọc Tỷ từ ${oName} tại ${capturedCity.name}.` });
          }
          return true;
        }
        return false;
      },

      getFactionMilitaryPower(factionId) {
        const armyHp = (this.armies || []).filter(a => a.faction === factionId)
          .reduce((s, a) => s + (a.squads || []).reduce((ss, sq) => ss + (sq.currentHp || 0), 0), 0);
        const cityCount = (this.cities || []).filter(c => c.owner === factionId).length;
        return armyHp + cityCount * 900;
      },

      canDemandAbdication(targetFaction) {
        const pf = this.playerFaction;
        if (!this.emperorState?.proclaimed) return { ok: false, reason: 'not_emperor', targetCities: 0, powerRatio: 1 };
        if (!targetFaction || targetFaction === pf) return { ok: false, reason: 'invalid_target', targetCities: 0, powerRatio: 1 };
        const tCities = (this.cities || []).filter(c => c.owner === targetFaction);
        if (tCities.length === 0) return { ok: false, reason: 'eliminated', targetCities: 0, powerRatio: 0 };
        const pPow = Math.max(1, this.getFactionMilitaryPower(pf));
        const tPow = this.getFactionMilitaryPower(targetFaction);
        const ratio = tPow / pPow;
        const eligible = tCities.length <= 2 || ratio < 0.35;
        return {
          ok: eligible,
          reason: eligible ? 'ready' : 'too_strong',
          targetCities: tCities.length,
          powerRatio: Math.round(ratio * 100)
        };
      },

      demandAbdication(targetFaction) {
        const chk = this.canDemandAbdication(targetFaction);
        if (!chk.ok) {
          this.showToast(chk.reason === 'not_emperor'
            ? 'Cần Xưng Đế (Thiên Hạ Tam Phân) mới có thể Bức Thoái Vị!'
            : `Chưa thể Bức Thoái Vị: địch còn ${chk.targetCities} thành và binh lực bằng ${chk.powerRatio}% quân ta (cần ≤ 2 thành hoặc < 35%).`);
          return false;
        }
        const pf = this.playerFaction;
        const tCities = (this.cities || []).filter(c => c.owner === targetFaction);
        const fName = FACTIONS[targetFaction]?.shortName || targetFaction;
        const pName = FACTIONS[pf]?.shortName || pf;
        // Annex all remaining cities cleanly
        tCities.forEach(c => {
          c.owner = pf;
          this.ensureCityFields(c);
          c.publicOrder = Math.max(55, c.publicOrder || 55);
          if (this.sieges && this.sieges[c.id]) delete this.sieges[c.id];
        });
        // Transfer Imperial Seal if held by target
        if ((this.imperialSealOwner || 'LD') === targetFaction) {
          this.imperialSealOwner = pf;
        }
        // Absorb up to 2 surviving unique generals into recruitPool
        const absorbed = [];
        const targetArmies = (this.armies || []).filter(a => a.faction === targetFaction);
        targetArmies.forEach(a => {
          (a.squads || []).forEach(sq => {
            if (sq.general && sq.general !== 'none' && GENERALS[sq.general] && absorbed.length < 2 && !absorbed.includes(sq.general)) {
              absorbed.push(sq.general);
            }
          });
        });
        this.armies = (this.armies || []).filter(a => a.faction !== targetFaction);
        if (!Array.isArray(this.recruitPool)) this.recruitPool = [];
        absorbed.forEach(gid => {
          if (!this.recruitPool.some(r => r.id === gid)) {
            this.recruitPool.push({ id: gid, cost: 140, arrivedTurn: this.turn });
          }
        });
        this.diplo[targetFaction] = 'peace';
        this.gold += 250;
        this.imperialFavor = Math.min(100, (this.imperialFavor ?? 62) + 10);
        this.log(`BỨC THOÁI VỊ THÀNH CÔNG! ${fName} dâng biểu quy hàng ${pName}, bàn giao ${tCities.length} thành trì (+250 Bạc, +10 Uy Nghi${absorbed.length ? `, ${absorbed.length} hàng tướng vào Quán Trọ` : ''})!`, 'bl');
        if (Array.isArray(this.chronicle)) {
          this.chronicle.push({ year: this.getYear(), turn: this.turn, title: `Bức Thoái Vị ${fName}`, detail: `${pName} buộc ${fName} thoái vị, tiếp quản ${tCities.length} thành trì không đổ máu.` });
        }
        if (typeof SoundFX !== 'undefined' && SoundFX.playReinforcementHorn) SoundFX.playReinforcementHorn();
        this.checkCampaignEnd();
        this.renderAll();
        return true;
      },

      declareEnemyOfHan(targetFaction) {
        const pf = this.playerFaction;
        if (!targetFaction || targetFaction === pf) return false;
        if (!(this.cities || []).some(c => c.owner === targetFaction)) return false;
        if (!this.enemyOfHan) this.enemyOfHan = { target: null, turnsLeft: 0, cooldown: 0 };
        if ((this.enemyOfHan.cooldown || 0) > 0) {
          this.showToast(`Chiếu Chỉ Kẻ Thù đang hồi chiêu (còn ${this.enemyOfHan.cooldown} lượt)!`);
          return false;
        }
        if ((this.imperialFavor ?? 62) < 25) {
          this.showToast('Cần tối thiểu 25 điểm Thiên Tử Uy Nghi để phát Chiếu Chỉ Thái An Thành!');
          return false;
        }
        this.imperialFavor = Math.max(0, (this.imperialFavor ?? 62) - 25);
        this.enemyOfHan = { target: targetFaction, turnsLeft: 10, cooldown: 10 };
        this.diplo[targetFaction] = 'war';
        this.trustworthiness = Math.min(100, (this.trustworthiness ?? 100) + 5);
        const tName = FACTIONS[targetFaction]?.shortName || targetFaction;
        this.log(`CHIẾU CHỈ THÁI AN THÀNH! Tuyên bố ${tName} là Kẻ Thù Của Ly Dương (-25 Uy Nghi, hiệu lực 10 lượt: +15% Công/Sĩ Khí khi đánh ${tName} & miễn mọi hình phạt Uy Nghi)!`, 'bl');
        if (Array.isArray(this.chronicle)) {
          this.chronicle.push({ year: this.getYear(), turn: this.turn, title: `Chiếu Chỉ Kẻ Thù: ${tName}`, detail: `Phát hịch thảo phạt ${tName} trong 10 lượt.` });
        }
        if (typeof SoundFX !== 'undefined' && SoundFX.playUiClick) SoundFX.playUiClick();
        this.renderAll();
        return true;
      },

      applyImperialFavorPenalty(delta, targetFaction = null, reason = '') {
        const absDelta = Math.abs(delta || 0);
        if (absDelta === 0) return { applied: 0, exempt: true };
        const isRebel = targetFaction === 'REBEL' || targetFaction === 'phienquan' || targetFaction === 'rebels';
        const isDeclaredEnemy = Boolean(targetFaction && this.enemyOfHan?.target === targetFaction && (this.enemyOfHan?.turnsLeft || 0) > 0);
        if (isRebel || isDeclaredEnemy) {
          return { applied: 0, exempt: true, reason: isRebel ? 'rebel_exempt' : 'enemy_of_han_exempt' };
        }
        this.imperialFavor = Math.max(0, (this.imperialFavor ?? 62) - absDelta);
        if (reason) this.log(`UY NGHI TRIỀU ĐÌNH: -${absDelta} (${reason}).`, 'bm');
        return { applied: absDelta, exempt: false };
      },

      restoreLyDuongHouse() {
        if (this.imperialRestoration) {
          this.showToast('Hoàng Thất Ly Dương đã được Phục Hưng!');
          return false;
        }
        const pf = this.playerFaction;
        const holdsThaiAn = (this.cities || []).some(c => c.id === 'thaian' && c.owner === pf);
        const holdsSeal = (this.imperialSealOwner || 'LD') === pf;
        if (!holdsThaiAn && !holdsSeal) {
          this.showToast('Cần kiểm soát Thái An Thành hoặc giữ Ngọc Tỷ Đại Tần để Phục Hưng Hoàng Thất Ly Dương!');
          return false;
        }
        if ((this.imperialFavor ?? 62) < 75) {
          this.showToast('Cần tối thiểu 75 Thiên Tử Uy Nghi để Phục Hưng Hoàng Thất Ly Dương!');
          return false;
        }
        this.imperialRestoration = true;
        this.imperialFavor = Math.min(100, (this.imperialFavor ?? 62) + 20);
        this.trustworthiness = Math.min(100, (this.trustworthiness ?? 100) + 15);
        this.gold += 300;
        const pName = FACTIONS[pf]?.shortName || pf;
        this.log(`PHỤC HƯNG HOÀNG THẤT LY DƯƠNG! ${pName} giữ vững chính thống Thái An (+300 Bạc, +15% Thuế vĩnh viễn, +15 Tín Nghĩa, +20 Uy Nghi)!`, 'bl');
        if (Array.isArray(this.chronicle)) {
          this.chronicle.push({ year: this.getYear(), turn: this.turn, title: 'Phục Hưng Hoàng Thất Ly Dương', detail: `${pName} phò tá chính thống Ly Dương, hưởng +15% thuế quốc khố.` });
        }
        if (typeof SoundFX !== 'undefined' && SoundFX.playReinforcementHorn) SoundFX.playReinforcementHorn();
        this.renderAll();
        return true;
      },

      setCourtTab(tabId) {
        this.activeCourtTab = tabId || 'court';
        document.querySelectorAll('#courtTabBar .court-tab-btn').forEach(btn => {
          const active = btn.dataset.courtTab === this.activeCourtTab;
          btn.className = active
            ? 'court-tab-btn px-2.5 py-1 rounded bg-[#1c1917] text-amber-100 transition'
            : 'court-tab-btn px-2.5 py-1 rounded bg-[#faf6ed] text-stone-700 hover:bg-[#f3ede0] border border-[#d6cbb8] transition';
        });
        document.querySelectorAll('[data-court-pane]').forEach(pane => {
          pane.classList.toggle('hidden', pane.dataset.courtPane !== this.activeCourtTab);
        });
      },

      // Phase 34: Mưu Kế Triều Chính (Schemes), Khát Vọng Thăng Tiến & Trục Xuất Tướng (800-5000 Bạc)
      executeCourtScheme(schemeId, targetFaction = null) {
        const sch = COURT_SCHEMES.find(x => x.id === schemeId);
        if (!sch) return false;
        if (this.schemeUsedThisTurn) {
          this.showToast('Mỗi lượt chỉ được thi triển 1 Mưu Kế Triều Chính!');
          return false;
        }
        const pf = this.playerFaction;
        if (typeof this.schemePoints !== 'number') this.schemePoints = 35;
        if (sch.cost > 0 && this.schemePoints < sch.cost) {
          this.showToast(`Cần ${sch.cost} Điểm Mưu Lược (hiện có ${this.schemePoints}/100)!`);
          return false;
        }
        if (sch.type === 'enemy') {
          if (!targetFaction || targetFaction === pf || !(this.cities || []).some(c => c.owner === targetFaction)) {
            this.showToast('Hãy chọn một thế lực địch còn thành trì để thi triển mưu kế!');
            return false;
          }
        }
        if (sch.id === 'khai_kho_chan_tai') {
          if (this.gold < 180) { this.showToast('Cần 180 Bạc để Mở Kho Chẩn Tai!'); return false; }
          this.gold -= 180;
          this.schemePoints = Math.min(100, this.schemePoints + sch.gainPts);
          this.cities.filter(c => c.owner === pf).forEach(c => {
            this.ensureCityFields(c);
            c.publicOrder = Math.min(100, c.publicOrder + 12);
          });
          this.activeSchemes = this.activeSchemes || [];
          this.activeSchemes.push({ id: sch.id, name: sch.name, targetFaction: pf, turnsLeft: 3, popGrowthMult: 0.90 });
          this.log(`MƯU KẾ TỰ THÂN (${sch.name}): -180 Bạc & giảm 10% tăng dân 3 lượt → +${sch.gainPts} Điểm Mưu Lược (${this.schemePoints}/100) & +12 Trị An toàn thành!`, 'bl');
        } else if (sch.id === 'giam_bong_quan_lai') {
          this.gold += 160;
          this.schemePoints = Math.min(100, this.schemePoints + sch.gainPts);
          Object.keys(this.generalStats || {}).forEach(gid => {
            this.generalStats[gid].satisfaction = Math.max(10, (this.generalStats[gid].satisfaction ?? 75) - 10);
          });
          this.log(`MƯU KẾ TỰ THÂN (${sch.name}): -10 Hài Lòng toàn tướng → +${sch.gainPts} Điểm Mưu Lược (${this.schemePoints}/100) & +160 Bạc quốc khố!`, 'bl');
        } else if (sch.id === 'lieu_hao_su_chan_cua') {
          this.schemePoints -= sch.cost;
          this.activeSchemes = this.activeSchemes || [];
          this.activeSchemes.push({ id: sch.id, name: sch.name, targetFaction: pf, turnsLeft: 3, wallDefBonus: 0.25, moraleBonus: 15 });
          this.log(`MƯU KẾ BẠCH Y ÁN (${sch.name}): Liễu Hao Sư trấn giữ cửa thành (+25% phòng thủ & +15 Sĩ Khí thủ thành trong 3 lượt)!`, 'bl');
        } else if (sch.id === 'nguyen_ban_khe_am_sat') {
          this.schemePoints -= sch.cost;
          const tName = FACTIONS[targetFaction]?.shortName || targetFaction;
          this.cities.filter(c => c.owner === targetFaction).forEach(c => {
            this.ensureCityFields(c);
            c.publicOrder = Math.max(5, c.publicOrder - 20);
          });
          this.activeSchemes = this.activeSchemes || [];
          this.activeSchemes.push({ id: sch.id, name: sch.name, targetFaction, turnsLeft: 3 });
          this.log(`MƯU KẾ BẠCH Y ÁN (${sch.name}): Mật lệnh Thái An đánh vào ${tName} (-20 Trị An toàn thành địch trong 3 lượt)!`, 'bl');
        } else if (sch.id === 'han_dieu_tu_phong_toa') {
          this.schemePoints -= sch.cost;
          const tName = FACTIONS[targetFaction]?.shortName || targetFaction;
          this.armies.filter(a => a.faction === targetFaction).forEach(a => {
            a.supplies = Math.max(0, (a.supplies ?? 100) - 35);
            (a.squads || []).forEach(sq => { sq.currentHp = Math.max(120, Math.round((sq.currentHp || 600) * 0.85)); });
          });
          this.log(`MƯU KẾ BẠCH Y ÁN (${sch.name}): Hàn Điêu Tự phong tỏa tuyến tiếp vận ${tName} (-35 Quân Lương & -15% quân số toàn quân địch)!`, 'bl');
        } else if (sch.id === 'pha_kho_luong_dich') {
          this.schemePoints -= sch.cost;
          const tName = FACTIONS[targetFaction]?.shortName || targetFaction;
          const enemyArmy = this.armies.find(a => a.faction === targetFaction);
          if (enemyArmy) {
            enemyArmy.supplies = Math.max(0, (enemyArmy.supplies ?? 100) - 45);
            (enemyArmy.squads || []).forEach(sq => { sq.currentHp = Math.max(120, Math.round((sq.currentHp || 600) * 0.82)); });
          }
          this.log(`MƯU KẾ TRIỀU CHÍNH (${sch.name}): Đốt kho lương ${tName} (-45 Quân Lương & -18% quân số quân đoàn chủ lực)!`, 'bl');
        } else if (sch.id === 'ly_gian_dong_minh') {
          this.schemePoints -= sch.cost;
          const tName = FACTIONS[targetFaction]?.shortName || targetFaction;
          this.diplo[targetFaction] = 'war';
          this.imperialFavor = Math.min(100, (this.imperialFavor ?? 62) + 10);
          this.courtTrust = Math.min(100, (this.courtTrust ?? 60) + 8);
          this.log(`MƯU KẾ TRIỀU CHÍNH (${sch.name}): Ly gián chư hầu chống ${tName} (+10 Uy Nghi & +8 Uy Tín Triều Chính)!`, 'bl');
        } else if (sch.id === 'tuong_ke_tuu_ke') {
          this.schemePoints -= sch.cost;
          this.gold += 180;
          this.spyActiveForNextBattle = true;
          (this.spies || []).forEach(sp => { sp.network = Math.min(100, (sp.network || 0) + 18); });
          this.log(`MƯU KẾ BẠCH Y ÁN (${sch.name}): Tương kế tựu kế đoạt +180 Bạc, +18 Mạng Lưới cho mọi Nội Gián & làm loạn sĩ khí địch trận tới!`, 'bl');
        }
        this.schemeUsedThisTurn = true;
        if (typeof SoundFX !== 'undefined' && SoundFX.playUiClick) SoundFX.playUiClick();
        this.renderAll();
        return true;
      },

      getGeneralOfficeDesire(genId) {
        const st = this.getGenStat(genId);
        if (!st || (st.level || 1) < 4) return { hasDesire: false, penalty: 0, label: '' };
        const cp = this.courtPositions || { primeMinister: null, grandCommandant: null, administrators: {} };
        const holdsCourt = cp.primeMinister === genId || cp.grandCommandant === genId || Object.values(cp.administrators || {}).includes(genId);
        const titleRank = (this.getGeneralTitle ? this.getGeneralTitle(genId)?.rank : 0) || 0;
        if (holdsCourt || titleRank >= 2) return { hasDesire: false, penalty: 0, label: 'Đã thỏa mãn chức vị' };
        const penalty = Math.min(18, 6 + (st.level - 3) * 3);
        return {
          hasDesire: true,
          penalty,
          label: `Khát Vọng Thăng Tiến (-${penalty} Hài Lòng — cần bổ nhiệm Quan Chức hoặc phong Tước bậc ≥ 2)`
        };
      },

      banishGeneral(genId) {
        if (!genId || !GENERALS[genId]) return false;
        if (this.familyTree?.rulerId === genId) {
          this.showToast('Không thể trục xuất Quân Chủ hiện tại!');
          return false;
        }
        const st = this.getGenStat(genId);
        const level = st?.level || 1;
        let rewardGold = 800 + (level - 1) * 450;
        if (st?.weapon) { rewardGold += 400; st.weapon = null; }
        if (st?.mount) { rewardGold += 350; st.mount = null; }
        rewardGold = Math.max(800, Math.min(5000, rewardGold));
        // Remove from court positions
        if (this.courtPositions) {
          if (this.courtPositions.primeMinister === genId) this.courtPositions.primeMinister = null;
          if (this.courtPositions.grandCommandant === genId) this.courtPositions.grandCommandant = null;
          if (this.courtPositions.administrators) {
            for (const [cid, gid] of Object.entries(this.courtPositions.administrators)) {
              if (gid === genId) delete this.courtPositions.administrators[cid];
            }
          }
        }
        // Detach from player squads
        (this.armies || []).filter(a => a.faction === this.playerFaction).forEach(a => {
          (a.squads || []).forEach(sq => { if (sq.general === genId) sq.general = 'none'; });
        });
        this.banishedGenerals = this.banishedGenerals || [];
        if (!this.banishedGenerals.includes(genId)) this.banishedGenerals.push(genId);
        this.gold += rewardGold;
        Object.entries(this.generalStats || {}).forEach(([oid, ost]) => {
          if (oid !== genId) ost.satisfaction = Math.max(10, (ost.satisfaction ?? 75) - 4);
        });
        const gName = GENERALS[genId].name;
        this.log(`TRỤC XUẤT TƯỚNG LĨNH! Tước binh quyền và tịch thu gia sản của ${gName} (+${rewardGold} Bạc quốc khố, -4 Hài Lòng các tướng khác)!`, 'bm');
        if (typeof SoundFX !== 'undefined' && SoundFX.playUiClick) SoundFX.playUiClick();
        this.renderAll();
        return true;
      },

      // Phase 35: Lò Rèn Kiếm Trủng (Artisan Forge Commissions)
      getForgeCost() {
        const res = this.getOwnedResources ? this.getOwnedResources(this.playerFaction) : {};
        return (res.sword_tomb || 0) > 0 ? 200 : 260;
      },

      commissionForgeItem(slot = 'weapon') {
        if ((this.forgeCooldown || 0) > 0) {
          this.showToast(`Lò Rèn Kiếm Trủng đang nguội lò (còn ${this.forgeCooldown} lượt)!`);
          return null;
        }
        const cost = this.getForgeCost();
        if (this.gold < cost) {
          this.showToast(`Cần ${cost} Bạc để đặt rèn tại Lò Rèn Kiếm Trủng!`);
          return null;
        }
        this.gold -= cost;
        this.forgeCooldown = 3;
        this.forgedItems = this.forgedItems || [];
        const unowned = Object.values(ANCILLARIES).filter(it => it.slot === slot && !this.ownedItems.includes(it.id));
        let item;
        if (unowned.length > 0) {
          item = unowned[0];
        } else {
          const idx = this.forgedItems.length + 1;
          const id = `forged_${slot}_${idx}`;
          item = slot === 'mount'
            ? { id, slot: 'mount', name: `Tuấn Mã Kiếm Trủng #${idx}`, cost: 260, martial: 4, cmd: 7, speedMult: 1.15, desc: '+15% tốc độ hành quân, +4 Vũ Lực, +7 Thống Soái' }
            : { id, slot: 'weapon', name: `Danh Đao Kiếm Trủng #${idx}`, cost: 260, martial: 14, cmd: 5, atkMult: 1.10, desc: '+14 Vũ Lực, +5 Thống Soái, +10% sát thương' };
          ANCILLARIES[id] = item;
          this.forgedItems.push(item);
        }
        if (!this.ownedItems.includes(item.id)) this.ownedItems.push(item.id);
        this.log(`LÒ RÈN KIẾM TRỦNG (-${cost} Bạc): Chế tác thành công [${item.name}] (${item.desc})! Hồi lò 3 lượt.`, 'bl');
        if (typeof SoundFX !== 'undefined' && SoundFX.playUiClick) SoundFX.playUiClick();
        this.renderAll();
        return item;
      },

      // Phase 36: Quận–Huyện Chia Cắt (Split Ownership), Chuỗi Hậu Cần Cự Bắc & Đồn Binh Đội Trưởng
      getCommanderyControl(city) {
        this.ensureCityFields(city);
        const total = city.counties.length;
        const owned = city.counties.filter(ct => ct.owner === city.owner).length;
        const lost = total - owned;
        const unified = total > 0 && lost === 0;
        const yieldMult = unified ? 1.10 : Math.max(0.55, 1.0 - lost * 0.20);
        return { total, owned, lost, unified, yieldMult };
      },

      seizeCounty(cityId, countyId, actorFaction = this.playerFaction) {
        const city = (this.cities || []).find(c => c.id === cityId);
        if (!city) return false;
        this.ensureCityFields(city);
        const ct = city.counties.find(x => x.id === countyId);
        if (!ct || ct.owner === actorFaction) return false;
        if (actorFaction === this.playerFaction) {
          if (this.gold < 80) {
            this.showToast('Cần 80 Bạc để phái kỵ binh cướp/thu hồi Huyện vệ tinh!');
            return false;
          }
          this.gold -= 80;
        }
        const prevOwner = ct.owner;
        ct.owner = actorFaction;
        const aName = FACTIONS[actorFaction]?.shortName || actorFaction;
        const pName = FACTIONS[prevOwner]?.shortName || prevOwner;
        this.log(`QUẬN–HUYỆN CHIA CẮT: ${aName} đoạt quyền kiểm soát ${ct.name} (thuộc ${city.name}) từ ${pName}!`, actorFaction === this.playerFaction ? 'bl' : 'bm');
        if (typeof SoundFX !== 'undefined' && SoundFX.playUiClick) SoundFX.playUiClick();
        this.renderAll();
        return true;
      },

      getJuBeiFourGatesStatus(factionId = this.playerFaction) {
        let held = 0, total = 0;
        (this.cities || []).forEach(c => {
          this.ensureCityFields(c);
          c.counties.forEach(ct => {
            if (ct.jubeiGate) {
              total++;
              if (ct.owner === factionId) held++;
            }
          });
        });
        const complete = total > 0 && held === total;
        return { held, total, complete, supplyBonus: complete ? 15 : 0 };
      },

      upgradeCaptainArmoury() {
        const lvl = this.captainArmouryLvl || 0;
        if (lvl >= 3) {
          this.showToast('Võ Khố Đội Trưởng đã đạt cấp tối đa (Cấp 3)!');
          return false;
        }
        const cost = 180 + lvl * 80;
        if (this.gold < cost) {
          this.showToast(`Cần ${cost} Bạc để nâng cấp Võ Khố Đội Trưởng lên Cấp ${lvl + 1}!`);
          return false;
        }
        this.gold -= cost;
        this.captainArmouryLvl = lvl + 1;
        this.log(`VÕ KHỐ ĐỘI TRƯỞNG CẤP ${this.captainArmouryLvl}! Toàn bộ Đồn Binh Đội Trưởng tăng +${this.captainArmouryLvl * 10}% HP & Công (-${cost} Bạc).`, 'bl');
        if (typeof SoundFX !== 'undefined' && SoundFX.playUiClick) SoundFX.playUiClick();
        this.renderAll();
        return true;
      },

      recruitCaptainRetinue(armyId, retinueId = 'don_binh_bo') {
        const army = (this.armies || []).find(a => a.id === armyId && a.faction === this.playerFaction);
        const spec = CAPTAIN_RETINUES.find(r => r.id === retinueId) || CAPTAIN_RETINUES[0];
        if (!army || !spec) return false;
        if (army.squads.length >= 6) {
          this.showToast('Quân đoàn đã đầy tối đa 6 đạo (bao gồm Đồn Binh Đội Trưởng)!');
          return false;
        }
        if (this.gold < spec.cost || this.food < spec.food) {
          this.showToast(`Cần ${spec.cost} Bạc & ${spec.food} Lương để chiêu mộ ${spec.name}!`);
          return false;
        }
        this.gold -= spec.cost;
        this.food -= spec.food;
        const armMult = 1 + (this.captainArmouryLvl || 0) * 0.10;
        const baseHp = Math.round((UNIT_TYPES[spec.unitType]?.maxHp || 1000) * armMult);
        army.squads.push({
          type: spec.unitType,
          name: spec.name,
          general: 'none',
          isCaptainRetinue: true,
          countScale: Number(armMult.toFixed(2)),
          currentHp: Math.round(baseHp * 0.30),
          mustering: true
        });
        army.mustering = true;
        this.log(`CHIÊU MỘ ĐỒN BINH (0 SLOT TƯỚNG): Bổ sung ${spec.name} vào ${army.name} (-${spec.cost} Bạc, bảo trì thấp ${spec.upkeep} Bạc/lượt)!`, 'bl');
        if (typeof SoundFX !== 'undefined' && SoundFX.playUiClick) SoundFX.playUiClick();
        this.renderAll();
        return true;
      },

      checkCaptainRetinueDisband(army, commandingGeneralFell = false) {
        if (!army || !Array.isArray(army.squads)) return 0;
        const hasNamedGeneral = army.squads.some(sq => sq.general && sq.general !== 'none' && (sq.currentHp || 0) > 0);
        if (!commandingGeneralFell && hasNamedGeneral) return 0;
        const before = army.squads.length;
        army.squads = army.squads.filter(sq => !sq.isCaptainRetinue);
        const removed = before - army.squads.length;
        if (removed > 0) {
          this.log(`ĐỒN BINH TAN RÃ! Chủ tướng ${army.name} tử trận/rút khỏi đội hình khiến ${removed} đạo Đồn Binh Đội Trưởng tự tan rã!`, 'bm');
        }
        return removed;
      },

      // Phase 37: Thủy Lộ Quảng Lăng Giang, Thủy Sư Giang Nam, Thiết Tỏa Tây Thục & Lý Thuần Cương Phá Giáp
      getActiveRiverRoutes() {
        const ids = new Set((this.cities || []).map(c => c.id));
        return RIVER_ROUTES.filter(([a, b]) => ids.has(a) && ids.has(b));
      },

      isRiverPort(cityId) {
        return this.getActiveRiverRoutes().some(([a, b]) => a === cityId || b === cityId);
      },

      getRiverNeighbors(cityId) {
        const res = [];
        this.getActiveRiverRoutes().forEach(([a, b]) => {
          if (a === cityId) res.push(b);
          else if (b === cityId) res.push(a);
        });
        return [...new Set(res)];
      },

      getRiverReachableCities(startCityId, maxHops = 2) {
        const visited = new Map([[startCityId, 0]]);
        const queue = [[startCityId, 0]];
        const out = [];
        while (queue.length > 0) {
          const [cur, d] = queue.shift();
          if (d >= maxHops) continue;
          for (const nb of this.getRiverNeighbors(cur)) {
            if (!visited.has(nb)) {
              visited.set(nb, d + 1);
              out.push({ cityId: nb, hops: d + 1 });
              // Cannot pass through a city locked by enemy Thiết Tỏa Tây Thục
              const nbCity = (this.cities || []).find(c => c.id === nb);
              const blocked = Boolean(this.riverChains?.[nb] && nbCity && nbCity.owner !== this.playerFaction);
              if (!blocked) queue.push([nb, d + 1]);
            }
          }
        }
        return out;
      },

      toggleNavalFleet() {
        if (this.navalFleetActive) {
          this.navalFleetActive = false;
          this.log('GIẢI TÁN THỦY SƯ GIANG NAM: Ngừng bảo trì 45 Bạc/lượt (tạm đóng đổ bộ đường sông 2 chặng).', 'info');
          this.renderAll();
          return true;
        }
        if (this.gold < 140) {
          this.showToast('Cần 140 Bạc để biên chế Thủy Sư Giang Nam (Triệu Nghị)!');
          return false;
        }
        this.gold -= 140;
        this.navalFleetActive = true;
        this.log('BIÊN CHẾ THỦY SƯ GIANG NAM (-140 Bạc, bảo trì 45 Bạc/lượt): Mở khóa Đổ Bộ Đường Sông 2 Chặng/Lượt & +65 Bạc thương mại mỗi bến cảng!', 'bl');
        if (typeof SoundFX !== 'undefined' && SoundFX.playUiClick) SoundFX.playUiClick();
        this.renderAll();
        return true;
      },

      deployIronChainBlockade(cityId) {
        const city = (this.cities || []).find(c => c.id === cityId && c.owner === this.playerFaction);
        if (!city || !this.isRiverPort(cityId)) {
          this.showToast('Chỉ có thể giăng Thiết Tỏa Tây Thục tại Bến Cảng đường sông thuộc phe bạn!');
          return false;
        }
        if (this.riverChains?.[cityId]) {
          this.showToast(`${city.name} đã giăng Thiết Tỏa chắn sông rồi!`);
          return false;
        }
        if (this.gold < 110) {
          this.showToast('Cần 110 Bạc để giăng Thiết Tỏa Tây Thục chắn sông!');
          return false;
        }
        this.gold -= 110;
        this.riverChains = this.riverChains || {};
        this.riverChains[cityId] = true;
        this.log(`THIẾT TỎA TÂY THỤC (-110 Bạc): Đã giăng xích sắt chắn thủy lộ tại ${city.name}, chặn đứng địch đổ bộ đường sông!`, 'bl');
        this.renderAll();
        return true;
      },

      breachRiverWithSword(cityId) {
        const city = (this.cities || []).find(c => c.id === cityId);
        if (!city || !this.riverChains?.[cityId]) {
          this.showToast('Bến cảng này không có Thiết Tỏa chắn sông để phá!');
          return false;
        }
        if ((this.swordBreachCd || 0) > 0) {
          this.showToast(`Nhất Kiếm Phá Giáp đang hồi chiêu (còn ${this.swordBreachCd} lượt)!`);
          return false;
        }
        if (this.gold < 150) {
          this.showToast('Cần 150 Bạc để thỉnh Kiếm Thần Lý Thuần Cương Phá Giáp Thủy Sư!');
          return false;
        }
        this.gold -= 150;
        delete this.riverChains[cityId];
        this.swordBreachCd = 5;
        const enemyArmy = (this.armies || []).find(a => a.cityId === cityId && a.faction !== this.playerFaction);
        if (enemyArmy) {
          (enemyArmy.squads || []).forEach(sq => { sq.currentHp = Math.max(100, Math.round((sq.currentHp || 600) * 0.75)); });
        }
        this.log(`LÝ THUẦN CƯƠNG NHẤT KIẾM PHÁ GIÁP! Chém đứt Thiết Tỏa Tây Thục tại ${city.name}${enemyArmy ? ' & đánh tan 25% thủy sư địch' : ''}!`, 'bl');
        if (Array.isArray(this.chronicle)) {
          this.chronicle.push({ year: this.getYear(), turn: this.turn, title: `Quảng Lăng Giang Triều: Phá Giáp ${city.name}`, detail: `Chém đứt Thiết Tỏa chắn sông tại ${city.name}, mở thông thủy lộ.` });
        }
        this.renderAll();
        return true;
      },

      riverEmbarkMove(armyId, targetCityId) {
        const army = (this.armies || []).find(a => a.id === armyId && a.faction === this.playerFaction);
        const targetCity = (this.cities || []).find(c => c.id === targetCityId);
        if (!army || !targetCity) return false;
        if (!this.navalFleetActive) {
          this.showToast('Cần biên chế Thủy Sư Giang Nam trước khi hành quân đổ bộ đường sông!');
          return false;
        }
        if (army.moved) {
          this.showToast('Quân đoàn này đã hành quân trong lượt này rồi!');
          return false;
        }
        const reach = this.getRiverReachableCities(army.cityId, 2);
        const hit = reach.find(r => r.cityId === targetCityId);
        if (!hit) {
          this.showToast(`${targetCity.name} nằm ngoài tầm 2 chặng Thủy Lộ Quảng Lăng Giang!`);
          return false;
        }
        if (this.riverChains?.[targetCityId] && targetCity.owner !== this.playerFaction) {
          this.showToast(`Bị chặn bởi Thiết Tỏa Tây Thục tại ${targetCity.name}! Hãy dùng Lý Thuần Cương Phá Giáp trước!`);
          return false;
        }
        if (targetCity.owner === this.playerFaction) {
          army.cityId = targetCity.id;
          army.moved = true;
          this.selectedCityId = targetCity.id;
          this.selectedArmyId = army.id;
          this.log(`THỦY LỘ QUẢNG LĂNG GIANG (${hit.hops} chặng): ${army.name} xuôi dòng cập bến ${targetCity.name} trong 1 lượt!`, 'bl');
          if (typeof SoundFX !== 'undefined' && SoundFX.playUiClick) SoundFX.playUiClick();
          this.renderAll();
          return true;
        }
        // Enemy port: amphibious assault
        army.moved = true;
        this.log(`ĐỔ BỘ THỦY SƯ (${hit.hops} chặng): ${army.name} tập kích bến cảng ${targetCity.name}!`, 'bl');
        this.moveArmyTo(army, targetCity, true);
        return true;
      },

      // Phase 38: Mạng Lưới Du Hiệp (Tam Tiến Tam Xuất), Hợp Đồng Đánh Thuê & Chế Độ Cướp Lương (Loot-Supplies)
      unlockBanditNode(nodeId) {
        const node = BANDIT_NETWORK_NODES.find(n => n.id === nodeId);
        if (!node) return false;
        this.banditNetworkUnlocked = this.banditNetworkUnlocked || [];
        if (this.banditNetworkUnlocked.includes(nodeId)) {
          this.showToast(`Đã kết nối mạng lưới [${node.name}] rồi!`);
          return false;
        }
        if (this.gold < node.cost) {
          this.showToast(`Cần ${node.cost} Bạc để kết nối ${node.name}!`);
          return false;
        }
        this.gold -= node.cost;
        this.banditNetworkUnlocked.push(nodeId);
        if (nodeId === 'on_hoa_moc_kiem') {
          this.schemePoints = Math.min(100, (this.schemePoints ?? 35) + 10);
        } else if (nodeId === 'lu_bach_hiet_thuong') {
          this.mercenaryFame = (this.mercenaryFame || 0) + 15;
        } else if (nodeId === 'hien_vien_huy_son') {
          this.dragonQiShift = (this.dragonQiShift || 0) + 15;
        } else if (nodeId === 'hong_tay_tuong_vo_dang') {
          if (this.sectInfluence) this.sectInfluence.vo_dang = Math.min(100, (this.sectInfluence.vo_dang || 48) + 20);
        }
        this.log(`TAM TIẾN TAM XUẤT DU LỊCH GIANG HỒ: Kết nối [${node.name}] (-${node.cost} Bạc — ${node.desc})!`, 'bl');
        if (Array.isArray(this.chronicle)) {
          this.chronicle.push({ year: this.getYear(), turn: this.turn, title: `Du Hiệp Giang Hồ: ${node.name}`, detail: node.desc });
        }
        if (typeof SoundFX !== 'undefined' && SoundFX.playUiClick) SoundFX.playUiClick();
        this.renderAll();
        return true;
      },

      signMercenaryContract(employerFaction, targetFaction, bundledWithPeace = false) {
        const pf = this.playerFaction;
        // Strict TW:3K anti-exploit: never allow Peace Treaty + Mercenary Contract bundled in the same deal
        if (bundledWithPeace || this.diplo[employerFaction] === 'war') {
          this.showToast('Không được gộp Cầu Hòa và Hợp Đồng Đánh Thuê trong cùng một điều khoản!');
          return { ok: false, reason: 'no_peace_bundle' };
        }
        if (this.mercenaryContract) {
          this.showToast('Bạn đang thực thi một Hợp Đồng Đánh Thuê khác!');
          return { ok: false, reason: 'already_active' };
        }
        if (!employerFaction || !targetFaction || employerFaction === pf || targetFaction === pf || employerFaction === targetFaction) {
          return { ok: false, reason: 'invalid_factions' };
        }
        if (!(this.cities || []).some(c => c.owner === targetFaction)) {
          return { ok: false, reason: 'target_eliminated' };
        }
        const upfront = 180;
        const rewardGold = 320 + ((this.banditNetworkUnlocked || []).includes('on_hoa_moc_kiem') ? 50 : 0);
        this.gold += upfront;
        this.diplo[targetFaction] = 'war';
        this.mercenaryContract = { employer: employerFaction, target: targetFaction, rewardGold, turnsLeft: 6 };
        const eName = FACTIONS[employerFaction]?.shortName || employerFaction;
        const tName = FACTIONS[targetFaction]?.shortName || targetFaction;
        this.log(`HỢP ĐỒNG ĐÁNH THUÊ GIANG HỒ! Nhận trước +${upfront} Bạc từ ${eName} để thảo phạt ${tName} trong 6 lượt (hoàn thành thưởng +${rewardGold} Bạc & +20 Danh Vọng)!`, 'bl');
        if (typeof SoundFX !== 'undefined' && SoundFX.playUiClick) SoundFX.playUiClick();
        this.renderAll();
        return { ok: true, contract: this.mercenaryContract };
      },

      completeMercenaryContract(cityName = '') {
        if (!this.mercenaryContract) return false;
        const mc = this.mercenaryContract;
        this.gold += mc.rewardGold;
        this.mercenaryFame = (this.mercenaryFame || 0) + 20;
        const eName = FACTIONS[mc.employer]?.shortName || mc.employer;
        const tName = FACTIONS[mc.target]?.shortName || mc.target;
        this.mercenaryContract = null;
        this.log(`HOÀN THÀNH HỢP ĐỒNG ĐÁNH THUÊ! ${eName} thanh toán +${mc.rewardGold} Bạc & +20 Danh Vọng sau chiến công trước ${tName}${cityName ? ` tại ${cityName}` : ''}!`, 'bl');
        if (Array.isArray(this.chronicle)) {
          this.chronicle.push({ year: this.getYear(), turn: this.turn, title: `Hoàn Thành Đánh Thuê cho ${eName}`, detail: `Thảo phạt ${tName}${cityName ? ` tại ${cityName}` : ''}, thu +${mc.rewardGold} Bạc.` });
        }
        return true;
      },

      toggleLootSuppliesMode() {
        this.lootSuppliesMode = !this.lootSuppliesMode;
        this.log(this.lootSuppliesMode
          ? 'CHẾ ĐỘ DU HIỆP CƯỚP LƯƠNG (BẬT): Quân ngoài thực địa tự cướp +20 Quân Lương & +65 Bạc/lượt thay vì hao lương (đánh đổi -5 Uy Nghi/lượt).'
          : 'CHẾ ĐỘ DU HIỆP CƯỚP LƯƠNG (TẮT): Trở về tiếp vận quân lương chính quy.', 'info');
        this.renderAll();
        return this.lootSuppliesMode;
      },

      // Phase 39: Quy Phục Bộ Tộc Tây Vực, Chiến Ý (Momentum 0-10) & Đồng Hồ Vận Mệnh (Reckless Luck)
      subjugateTribe(tribeId) {
        const tr = WESTERN_TRIBES.find(x => x.id === tribeId);
        if (!tr) return false;
        this.subjugatedTribes = this.subjugatedTribes || [];
        if (this.subjugatedTribes.includes(tribeId)) {
          this.showToast(`Bộ tộc ${tr.name} đã quy phục!`);
          return false;
        }
        if (this.gold < tr.cost) {
          this.showToast(`Cần ${tr.cost} Bạc để thu phục ${tr.name}!`);
          return false;
        }
        this.gold -= tr.cost;
        this.subjugatedTribes.push(tribeId);
        // Real TW:3K trade-off: each subjugated tribe lowers Ly Duong Imperial Favor & Court Trust by -5
        this.imperialFavor = Math.max(0, (this.imperialFavor ?? 62) - 5);
        this.courtTrust = Math.max(0, (this.courtTrust ?? 60) - 5);
        if (tribeId === 'lan_da_tang_binh' && this.sectInfluence) {
          this.sectInfluence.lan_da = Math.min(100, (this.sectInfluence.lan_da || 38) + 10);
        }
        this.log(`QUY PHỤC BỘ TỘC (${tr.name}): -${tr.cost} Bạc, cống nạp +${tr.goldPerTurn}B/+${tr.foodPerTurn}L mỗi lượt (Đánh đổi: -5 Uy Nghi & -5 Uy Tín Ly Dương)!`, 'bl');
        if (Array.isArray(this.chronicle)) {
          this.chronicle.push({ year: this.getYear(), turn: this.turn, title: `Quy Phục ${tr.name}`, detail: `Thu phục bộ tộc Tây Vực/Bắc Mãng (-5 Uy Nghi Ly Dương).` });
        }
        if (typeof SoundFX !== 'undefined' && SoundFX.playUiClick) SoundFX.playUiClick();
        this.renderAll();
        return true;
      },

      getTribeTributeTotals() {
        const subs = this.subjugatedTribes || [];
        let gold = 0, food = 0;
        WESTERN_TRIBES.forEach(tr => {
          if (subs.includes(tr.id)) {
            gold += tr.goldPerTurn || 0;
            food += tr.foodPerTurn || 0;
          }
        });
        const allUnified = subs.length >= WESTERN_TRIBES.length;
        if (allUnified) gold += 100;
        return { count: subs.length, total: WESTERN_TRIBES.length, allUnified, gold, food };
      },

      getMomentumInfo() {
        const m = Math.max(0, Math.min(10, this.momentum ?? 3));
        if (m >= 8) return { val: m, tier: 'peak', label: 'Chiến Thần Cuồng Nộ (+18% Công, -15% Bảo Trì)', atkBonus: 0.18, upkeepMult: 0.85 };
        if (m >= 4) return { val: m, tier: 'rising', label: 'Khí Thế Đang Lên (+8% Công)', atkBonus: 0.08, upkeepMult: 1.0 };
        return { val: m, tier: 'low', label: 'Hào Khí Trầm Lắng (Cần giao chiến giữ Chiến Ý)', atkBonus: 0, upkeepMult: 1.0 };
      },

      stokeMomentum(delta = 2) {
        this.momentum = Math.max(0, Math.min(10, (this.momentum ?? 3) + delta));
        this.peaceStreak = 0;
        return this.momentum;
      },

      getRecklessLuckStatus() {
        const val = Math.max(0, Math.min(100, this.recklessLuck ?? 65));
        if (val >= 70) return { val, tier: 'blessed', label: 'Thiên Mệnh Hộ Thể (+12% Thuế)', taxMult: 1.12, cls: 'text-emerald-800' };
        if (val < 30) return { val, tier: 'danger', label: 'Hạn Mệnh Áp Sát! (-10% Thuế)', taxMult: 0.90, cls: 'text-[#9b1c1c] font-bold' };
        return { val, tier: 'steady', label: 'Vận Mệnh Cân Bằng', taxMult: 1.0, cls: 'text-amber-900' };
      },

      canClaimLuckMission(missionId) {
        if ((this.claimedLuckMissions || []).includes(missionId)) return false;
        if (missionId === 'quy_phuc_bo_toc') return (this.subjugatedTribes || []).length >= 1;
        if (missionId === 'chien_y_thang_hoa') return (this.momentum ?? 0) >= 6;
        if (missionId === 'du_hiep_nhi_moc') return (this.banditNetworkUnlocked || []).length >= 2;
        if (missionId === 'kinh_te_vung_manh') return this.cities.filter(c => c.owner === this.playerFaction).length >= 5 || this.gold >= 1500;
        return false;
      },

      claimRecklessMission(missionId) {
        const m = RECKLESS_MISSIONS.find(x => x.id === missionId);
        if (!m || !this.canClaimLuckMission(missionId)) {
          this.showToast('Chưa đủ điều kiện hoặc đã nhận thưởng mốc Vận Mệnh này!');
          return false;
        }
        this.claimedLuckMissions = this.claimedLuckMissions || [];
        this.claimedLuckMissions.push(missionId);
        this.recklessLuck = Math.min(100, (this.recklessLuck ?? 65) + m.luckGain);
        this.gold += 120;
        this.log(`ĐỒNG HỒ VẬN MỆNH (${m.name}): +${m.luckGain} Vận Mệnh (${this.recklessLuck}/100) & +120 Bạc!`, 'bl');
        if (typeof SoundFX !== 'undefined' && SoundFX.playUiClick) SoundFX.playUiClick();
        this.renderAll();
        return true;
      },

      // Phase 40: Tứ Đại Khuynh Hướng chữ U (Spirit/Mind/Might/Wealth 0-250) & 3 Kết Cục Đại Tần / Khai Thiên Môn
      ensureAlignments() {
        if (!this.alignments || typeof this.alignments !== 'object') {
          this.alignments = { spirit: 40, mind: 40, might: 40, wealth: 40 };
        }
        FOUR_ALIGNMENTS.forEach(a => {
          if (typeof this.alignments[a.id] !== 'number') this.alignments[a.id] = 40;
          this.alignments[a.id] = Math.max(0, Math.min(250, Math.round(this.alignments[a.id])));
        });
        return this.alignments;
      },

      getAlignmentTier(axis) {
        const al = this.ensureAlignments();
        const val = al[axis] ?? 40;
        if (val >= 200) return { val, tier: 3, label: 'Chí Cực (200–250)' };
        if (val >= 125) return { val, tier: 2, label: 'Thịnh Vượng (125–199)' };
        if (val >= 50) return { val, tier: 1, label: 'Khởi Sắc (50–124)' };
        return { val, tier: 0, label: 'Bình Thường (0–49)' };
      },

      getAlignmentBonuses() {
        const sp = this.getAlignmentTier('spirit').tier;
        const mi = this.getAlignmentTier('mind').tier;
        const mg = this.getAlignmentTier('might').tier;
        const we = this.getAlignmentTier('wealth').tier;
        const taxMult = (we >= 3 ? 1.14 : we === 2 ? 1.08 : we === 1 ? 1.03 : 1.0) * (mg >= 3 ? 0.96 : 1.0);
        const foodMult = sp >= 3 ? 1.14 : sp === 2 ? 1.08 : sp === 1 ? 1.03 : 1.0;
        const upkeepMult = mg >= 3 ? 0.88 : mg === 2 ? 0.93 : mg === 1 ? 0.97 : 1.0;
        const atkMult = mg >= 3 ? 1.14 : mg === 2 ? 1.08 : mg === 1 ? 1.04 : 1.0;
        const corruptionDelta = (mi >= 3 ? -12 : mi === 2 ? -7 : mi === 1 ? -3 : 0) + (we >= 3 ? 5 : 0);
        const orderBonus = sp >= 3 ? 8 : sp === 2 ? 4 : 0;
        return { taxMult, foodMult, upkeepMult, atkMult, corruptionDelta, orderBonus, tiers: { spirit: sp, mind: mi, might: mg, wealth: we } };
      },

      shiftAlignment(axis, delta, reason) {
        const def = FOUR_ALIGNMENTS.find(a => a.id === axis);
        if (!def) return false;
        const al = this.ensureAlignments();
        al[axis] = Math.max(0, Math.min(250, Math.round(al[axis] + delta)));
        if (delta > 0 && def.opposite) {
          const oppDrop = Math.max(1, Math.round(delta * 0.25));
          al[def.opposite] = Math.max(0, Math.min(250, Math.round(al[def.opposite] - oppDrop)));
        }
        if (reason) this.log(`TỨ ĐẠI KHUYNH HƯỚNG: ${def.name} ${delta >= 0 ? '+' : ''}${delta} (${al[axis]}/250) — ${reason}.`);
        return true;
      },

      invokeAlignmentDecree(axis) {
        const def = FOUR_ALIGNMENTS.find(a => a.id === axis);
        if (!def) return false;
        if (this.gold < 120) {
          this.showToast('Cần 120 Bạc để ban hành Chiếu Chỉ Định Hướng!');
          return false;
        }
        this.gold -= 120;
        this.shiftAlignment(axis, 35, `Chiếu Chỉ ${def.name}`);
        this.showToast(`${def.name} +35 (Đối cực -9)!`);
        this.renderAll();
        return true;
      },

      canTriggerEndgameFinale(finaleId) {
        if (this.completedFinale) return false;
        const al = this.ensureAlignments();
        const myCities = (this.cities || []).filter(c => c.owner === this.playerFaction).length;
        if (finaleId === 'khai_thien_mon') return al.might >= 120 || al.spirit >= 120 || myCities >= 6;
        if (finaleId === 'dai_tan_kiep_truoc') return al.mind >= 120 || al.wealth >= 120 || this.imperialSealOwner === this.playerFaction;
        if (finaleId === 'trieu_hoang_sao_pha_mach') return al.spirit >= 110 || (this.recklessLuck ?? 65) >= 70;
        return false;
      },

      triggerEndgameFinale(finaleId) {
        const fin = ENDGAME_FINALES.find(f => f.id === finaleId);
        if (!fin) return false;
        if (!this.canTriggerEndgameFinale(finaleId)) {
          this.showToast(`Chưa đủ điều kiện hoặc đã hoàn thành Kết Cục Thiên Hạ!`);
          return false;
        }
        this.completedFinale = finaleId;
        if (finaleId === 'khai_thien_mon') {
          this.prestige = (this.prestige || 0) + 150;
          this.dragonQiShift = Math.min(100, (this.dragonQiShift || 50) + 25);
        } else if (finaleId === 'dai_tan_kiep_truoc') {
          this.prestige = (this.prestige || 0) + 180;
          this.gold += 400;
        } else if (finaleId === 'trieu_hoang_sao_pha_mach') {
          this.prestige = (this.prestige || 0) + 160;
          this.food += 300;
        }
        this.chronicle = this.chronicle || [];
        this.chronicle.push({
          year: Math.floor((this.turn - 1) / 4) + 1,
          turn: this.turn,
          title: `Kết Cục: ${fin.title}`,
          detail: fin.desc
        });
        this.log(`KẾT CỤC ĐẠI TẦN — KHAI THIÊN MÔN: ${fin.name}! Nhận danh hiệu [${fin.title}].`);
        this.showToast(`Hoàn thành Kết Cục: ${fin.title}!`);
        this.renderAll();
        return true;
      },

      getRankInfo() {
        const p = this.calcPrestige();
        if (this.emperorState?.proclaimed) return { name: 'Thiên Tử', maxArmies: 4, canProclaim: false, nextAt: 300, prestige: p, claimCheck: { ok: false, reason: 'already_proclaimed' } };
        const claimCheck = this.canClaimEmperor();
        if (p >= 300) return { name: claimCheck.ok ? 'Bá Chủ (Đủ Xưng Đế)' : 'Châu Mục (Chờ Ngọc Tỷ)', maxArmies: 4, canProclaim: claimCheck.ok, nextAt: 300, prestige: p, claimCheck };
        if (p >= 220) return { name: 'Bá Chủ', maxArmies: 4, canProclaim: claimCheck.ok, nextAt: 300, prestige: p, claimCheck };
        if (p >= 140) return { name: 'Đại Tướng Quân', maxArmies: 3, canProclaim: false, nextAt: 220, prestige: p, claimCheck };
        return { name: 'Phiên Vương', maxArmies: 3, canProclaim: false, nextAt: 140, prestige: p, claimCheck };
      },

      getMaxArmies() {
        return this.getRankInfo().maxArmies;
      },

      proclaimEmperor() {
        if (this.emperorState?.proclaimed) return false;
        const pf = this.playerFaction;
        const myCities = this.cities.filter(c => c.owner === pf);
        const claimCheck = this.canClaimEmperor();
        if (!claimCheck.ok) {
          if (claimCheck.reason === 'governor_lock') this.showToast(claimCheck.label);
          return false;
        }

        const pCap = myCities.find(c => c.isCapital) || myCities[0];
        if (!pCap) return false;
        const seats = [{ faction: pf, cityId: pCap.id, cityName: pCap.name, title: `${FACTIONS[pf]?.shortName || pf} Hoàng Đô` }];

        // Pick 2 strongest remaining AI factions to form Thiên Hạ Tam Phân
        const facCounts = {};
        this.cities.forEach(c => {
          if (c.owner !== pf) facCounts[c.owner] = (facCounts[c.owner] || 0) + 1;
        });
        const rivals = Object.entries(facCounts).sort((a, b) => b[1] - a[1]).slice(0, 2);
        rivals.forEach(([rf]) => {
          const rCities = this.cities.filter(c => c.owner === rf);
          const rCap = rCities.find(c => c.isCapital) || rCities[0];
          if (rCap) {
            seats.push({ faction: rf, cityId: rCap.id, cityName: rCap.name, title: `${FACTIONS[rf]?.shortName || rf} Hoàng Đô` });
            this.diplo[rf] = 'war';
          }
        });

        this.emperorState = { proclaimed: true, seats };
        this.gold += 350;
        const seatNames = seats.map(s => `${s.cityName} (${FACTIONS[s.faction]?.shortName || s.faction})`).join(', ');
        SoundFX.playReinforcementHorn();
        this.log(`THIÊN HẠ TAM PHÂN! ${FACTIONS[pf]?.name || pf} chính thức Xưng Đế (+350 Bạc, giới hạn 4 Quân Đoàn)! Ba Hoàng Đô hình thành: ${seatNames}. Chiếm trọn cả 3 Hoàng Đô để Nhất Thống Thiên Hạ!`, 'bl');
        this.renderAll();
        return true;
      },

      // Phase 46: Plum-Blossom Ink-Wash SVG Reform Tree (TW:3K Blooming Branches)
      unlockReform(reformId) {
        const r = REFORMS.find(x => x.id === reformId);
        if (!r || this.reformPoints <= 0 || this.unlockedReforms.includes(r.id)) return false;
        if (r.req && !this.unlockedReforms.includes(r.req)) return false;
        this.reformPoints--;
        this.unlockedReforms.push(r.id);
        if (r.id === 'mat_tham') this.courtTrust = Math.min(100, this.courtTrust + 10);
        if (r.id === 'chieu_hien') {
          Object.values(this.generalStats || {}).forEach(st => { st.satisfaction = Math.min(100, (st.satisfaction ?? 70) + 12); });
        }
        this.log(`BAN HÀNH QUỐC SÁCH: [${r.branch}] ${r.name} — ${r.desc}`, 'bl');
        if (typeof SoundFX !== 'undefined' && SoundFX.playDrum) SoundFX.playDrum();
        this.renderAll();
        return true;
      },

      buildPlumTreeSVG() {
        const branches = [
          { name: 'Nông Thương', color: '#23704b', bx: 150, d: 'M 400 182 C 360 155, 250 132, 110 56' },
          { name: 'Binh Pháp',   color: '#c53024', bx: 315, d: 'M 400 182 C 385 135, 345 105, 300 42' },
          { name: 'Giang Hồ',    color: '#6b21a8', bx: 485, d: 'M 400 182 C 415 135, 455 105, 500 42' },
          { name: 'Tình Báo',    color: '#1d4ed8', bx: 650, d: 'M 400 182 C 440 155, 550 132, 690 56' }
        ];
        let nodesSvg = '';
        branches.forEach((br, bi) => {
          const items = REFORMS.filter(r => r.branch === br.name);
          items.forEach((r, idx) => {
            const frac = items.length === 1 ? 0.65 : (0.38 + idx * 0.42);
            const nx = Math.round(400 + (br.bx - 400) * (0.45 + idx * 0.68));
            const ny = Math.round(150 - idx * 62 - (bi === 1 || bi === 2 ? 18 : 6));
            const done = (this.unlockedReforms || []).includes(r.id);
            const reqOk = !r.req || (this.unlockedReforms || []).includes(r.req);
            const canBuy = !done && reqOk && this.reformPoints > 0;
            // 5-petal blooming plum blossom when unlocked, golden bud when ready, muted ink bud when locked
            let flower = '';
            if (done) {
              for (let p = 0; p < 5; p++) {
                const ang = (p * 72 - 90) * Math.PI / 180;
                flower += `<circle cx="${(nx + Math.cos(ang) * 8).toFixed(1)}" cy="${(ny + Math.sin(ang) * 8).toFixed(1)}" r="6" fill="${br.color}" opacity="0.92"/>`;
              }
              flower += `<circle cx="${nx}" cy="${ny}" r="4.5" fill="#fde047" stroke="#78350f" stroke-width="1"/>`;
            } else {
              flower = `<circle cx="${nx}" cy="${ny}" r="10" fill="${canBuy ? '#fef3c7' : '#e7e0d0'}" stroke="${canBuy ? '#d97706' : '#78716c'}" stroke-width="${canBuy ? 2.4 : 1.5}" ${canBuy ? 'stroke-dasharray="3 2"' : ''}/>`
                + `<circle cx="${nx}" cy="${ny}" r="4" fill="${canBuy ? br.color : '#a8a29e'}"/>`;
            }
            const shortNm = r.name.length > 16 ? r.name.slice(0, 15) + '…' : r.name;
            nodesSvg += `<g class="plum-node" data-plum-reform="${r.id}" style="cursor:${canBuy ? 'pointer' : 'default'};">
              <title>${r.name} (Bậc ${r.tier}) — ${r.desc}</title>
              ${flower}
              <text x="${nx}" y="${ny + 22}" text-anchor="middle" fill="${done ? br.color : '#292524'}" font-family="Plus Jakarta Sans, Inter, sans-serif" font-size="10.5" font-weight="700">${shortNm}</text>
            </g>`;
          });
        });
        return `<svg viewBox="0 0 800 198" class="w-full h-[155px] sm:h-[180px]" xmlns="http://www.w3.org/2000/svg" aria-label="Cây Quốc Sách Hoa Mai Thủy Mặc">
          <defs>
            <linearGradient id="plumBg" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#f7f1e3" stop-opacity="0.4"/>
              <stop offset="100%" stop-color="#e7dcc6" stop-opacity="0.5"/>
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="800" height="198" rx="8" fill="url(#plumBg)" stroke="#cbbca2" stroke-width="1"/>
          <!-- Gnarled Ink Trunk -->
          <path d="M 392 198 Q 396 172 400 158 Q 404 172 408 198 Z" fill="#292524"/>
          ${branches.map(br => `<path d="${br.d}" fill="none" stroke="#3c332c" stroke-width="4.2" stroke-linecap="round"/><path d="${br.d}" fill="none" stroke="${br.color}" stroke-width="1.4" stroke-linecap="round" opacity="0.55"/>`).join('')}
          ${nodesSvg}
          <text x="14" y="186" fill="#78716c" font-family="Spectral, serif" font-size="11" font-style="italic">Cây Hoa Mai Quốc Sách • Nhấp vào nụ hoa phát sáng để ban hành</text>
        </svg>`;
      },

      openReformModal() {
        const modal = document.getElementById('reformModal');
        document.getElementById('reformModalPoints').textContent = `Điểm: ${this.reformPoints}`;
        const plumWrap = document.getElementById('reformPlumTreeWrap');
        if (plumWrap) {
          plumWrap.innerHTML = this.buildPlumTreeSVG();
          plumWrap.querySelectorAll('[data-plum-reform]').forEach(g => {
            g.addEventListener('click', () => {
              const rid = g.getAttribute('data-plum-reform');
              if (rid && this.unlockReform(rid)) {
                if (typeof TW3KTheme !== 'undefined') TW3KTheme.triggerSealFeedback(plumWrap);
                this.openReformModal();
              }
            });
          });
        }
        const grid = document.getElementById('reformTreeGrid');
        const branches = ['Nông Thương', 'Binh Pháp', 'Giang Hồ', 'Tình Báo'];
        grid.innerHTML = branches.map(bName => {
          const items = REFORMS.filter(r => r.branch === bName);
          const color = items[0].branchColor;
          return `
            <div class="bg-[#f3ede0] rounded-lg border border-[#d6cbb8] p-2.5 flex flex-col gap-2.5">
              <div class="font-serif-vn font-bold text-center text-sm pb-1 border-b border-[#d6cbb8]" style="color:${color}">${bName}</div>
              ${items.map(r => {
                const done = this.unlockedReforms.includes(r.id);
                const reqOk = !r.req || this.unlockedReforms.includes(r.req);
                const canBuy = !done && reqOk && this.reformPoints > 0;
                return `
                  <div class="p-2 rounded border ${done ? 'bg-emerald-50 border-emerald-400' : reqOk ? 'bg-[#faf6ed] border-[#d6cbb8]' : 'bg-stone-200/60 border-stone-300 opacity-75'} flex flex-col justify-between gap-2">
                    <div>
                      <div class="flex items-center justify-between gap-1">
                        <span class="font-bold text-stone-900">${r.name}</span>
                        <span class="text-[9px] font-bold px-1.5 py-0.5 rounded bg-stone-200 text-stone-700">Bậc ${r.tier}</span>
                      </div>
                      <p class="text-[10px] text-stone-600 mt-1 leading-snug">${r.desc}</p>
                    </div>
                    ${done
                      ? '<div class="text-center py-1 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">✓ Đã Ban Hành</div>'
                      : `<button type="button" data-unlock-reform="${r.id}" class="unlock-reform-btn w-full py-1.5 rounded text-white text-[10px] font-bold transition disabled:opacity-40" style="background:${color}" ${!canBuy ? 'disabled' : ''}>${!reqOk ? 'Cần Bậc 1 trước' : 'Ban Hành (1 Điểm)'}</button>`
                    }
                  </div>
                `;
              }).join('<div class="text-center text-stone-400 text-xs leading-none">↓</div>')}
            </div>
          `;
        }).join('');

        grid.querySelectorAll('.unlock-reform-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            if (this.unlockReform(btn.dataset.unlockReform)) {
              this.openReformModal();
            }
          });
        });
        modal.classList.remove('hidden');
      },

      getGenStat(gid) {
        if (!gid || gid === 'none') return null;
        if (!this.generalStats[gid]) {
          this.generalStats[gid] = { level: 1, xp: 0, satisfaction: 78, weapon: null, mount: null };
        }
        return this.generalStats[gid];
      },

      enrichSquadsForBattle(squads) {
        return squads.map(sq => {
          const st = this.getGenStat(sq.general);
          return st
            ? { ...sq, genLevel: st.level, genSatisfaction: st.satisfaction, genWeapon: st.weapon, genMount: st.mount }
            : { ...sq };
        });
      },

      getFactionTroops(fid) {
        return this.armies
          .filter(a => a.faction === fid)
          .reduce((sum, a) => sum + a.squads.reduce((s2, sq) => s2 + sq.currentHp, 0), 0);
      },

      getSeason() {
        return SEASONS[(this.turn - 1) % 4];
      },

      getYear() {
        return Math.floor((this.turn - 1) / 4) + 1;
      },

      log(text, type = 'info') {
        this.logs.push({ turn: this.turn, season: this.getSeason().name, text, type });
        if (this.logs.length > 60) this.logs.shift();
      },

      playInkTransition(glyph = '戰', subtitle = 'Sa Bàn Thủy Mặc') {
        const el = document.getElementById('tw3kInkTransition');
        const em = document.getElementById('tw3kInkEmblem');
        const sub = document.getElementById('tw3kInkSubtitle');
        if (!el) return false;
        if (em) em.textContent = glyph;
        if (sub) sub.textContent = subtitle;
        el.classList.remove('active');
        if (typeof el.offsetWidth === 'number') void el.offsetWidth;
        el.classList.add('active');
        clearTimeout(this._inkTransTimer);
        this._inkTransTimer = setTimeout(() => el.classList.remove('active'), 640);
        return true;
      },

      setMode(m) {
        const prevMode = this.mode;
        this.mode = m;
        if (prevMode && prevMode !== m) {
          if (m === 'campaign') this.playInkTransition('圖', 'Trở Về Bản Đồ Chiến Dịch');
          else if (m === 'sandbox') this.playInkTransition('演', 'Sa Bàn Diễn Tập Tự Do');
          else this.playInkTransition('戰', 'Khởi Chiến Sa Bàn Thủy Mặc');
        }
        const campEl = document.getElementById('campaignView');
        const battleEl = document.getElementById('battleView');
        const sbControls = document.getElementById('sandboxControlsWrap');
        const btnC = document.getElementById('modeCampaignBtn');
        const btnS = document.getElementById('modeSandboxBtn');

        if (m === 'campaign') {
          campEl.classList.remove('hidden');
          battleEl.classList.add('hidden');
          sbControls.classList.add('hidden');
          btnC.className = 'px-3 py-1.5 font-semibold bg-[#9b1c1c] text-amber-100 transition';
          btnS.className = 'px-3 py-1.5 font-semibold bg-stone-800 text-stone-300 hover:text-white transition';
          this.resizeCanvas();
          this.renderAll();
        } else if (m === 'sandbox') {
          campEl.classList.add('hidden');
          battleEl.classList.remove('hidden');
          sbControls.classList.remove('hidden');
          btnC.className = 'px-3 py-1.5 font-semibold bg-stone-800 text-stone-300 hover:text-white transition';
          btnS.className = 'px-3 py-1.5 font-semibold bg-[#9b1c1c] text-amber-100 transition';
          if (App.campaignContext) App.loadScenario(App.scenarioId);
          App.resizeCanvas();
        } else {
          campEl.classList.add('hidden');
          battleEl.classList.remove('hidden');
          sbControls.classList.add('hidden');
          btnC.className = 'px-3 py-1.5 font-semibold bg-amber-700 text-amber-50 transition';
          btnS.className = 'px-3 py-1.5 font-semibold bg-stone-800 text-stone-400 transition';
          App.resizeCanvas();
        }
      },

      bindEvents() {
        document.getElementById('modeCampaignBtn').addEventListener('click', () => {
          if (App.campaignContext && App.phase !== 'finished') return;
          this.setMode('campaign');
        });
        document.getElementById('modeSandboxBtn').addEventListener('click', () => {
          if (App.campaignContext && App.phase !== 'finished') return;
          this.setMode('sandbox');
        });
        document.getElementById('endTurnBtn').addEventListener('click', () => {
          if (typeof TW3KTheme !== 'undefined') TW3KTheme.triggerSealFeedback(document.getElementById('endTurnBtn'));
          this.endTurn();
        });
        const bronzeBtn = document.getElementById('tw3kBronzeEndTurnBtn');
        if (bronzeBtn) bronzeBtn.addEventListener('click', () => {
          if (typeof TW3KTheme !== 'undefined') TW3KTheme.triggerSealFeedback(bronzeBtn);
          this.endTurn();
        });
        const qCourt = document.getElementById('hudQuickCourtBtn');
        if (qCourt) qCourt.addEventListener('click', () => this.openCourtModal());
        const qReform = document.getElementById('hudQuickReformBtn');
        if (qReform) qReform.addEventListener('click', () => this.openReformModal());
        const qCouncil = document.getElementById('hudQuickCouncilBtn');
        if (qCouncil) qCouncil.addEventListener('click', () => this.openCouncilModal());
        const qQa = document.getElementById('hudQuickQaBtn');
        if (qQa) qQa.addEventListener('click', () => document.getElementById('qaModal')?.classList.remove('hidden'));
        document.getElementById('campTaxSelect')?.addEventListener('change', (e) => {
          this.setTaxLevel(parseInt(e.target.value, 10));
        });
        const fe1 = document.getElementById('factionEdictBtn1');
        const fe2 = document.getElementById('factionEdictBtn2');
        if (fe1) fe1.addEventListener('click', () => this.useFactionEdict(0));
        if (fe2) fe2.addEventListener('click', () => this.useFactionEdict(1));
        document.getElementById('openCouncilModalBtn')?.addEventListener('click', () => this.openCouncilModal());
        document.getElementById('closeCouncilModalBtn')?.addEventListener('click', () => {
          document.getElementById('councilModal')?.classList.add('hidden');
        });
        document.getElementById('closeJuBeiModalBtn')?.addEventListener('click', () => {
          document.getElementById('juBeiModal')?.classList.add('hidden');
        });
        document.getElementById('campBattleModeBadge')?.addEventListener('click', () => this.toggleBattleMode());
        document.getElementById('newCampaignBtn').addEventListener('click', () => this.openFactionSelectModal(false));
        document.getElementById('closeFactionModalBtn').addEventListener('click', () => document.getElementById('factionSelectModal').classList.add('hidden'));
        document.getElementById('openReformModalBtn').addEventListener('click', () => this.openReformModal());
        document.getElementById('proclaimEmperorBtn')?.addEventListener('click', () => this.proclaimEmperor());
        document.getElementById('closeReformModalBtn').addEventListener('click', () => document.getElementById('reformModal').classList.add('hidden'));
        document.getElementById('openCourtModalBtn').addEventListener('click', () => this.openCourtModal());
        document.getElementById('closeCourtModalBtn').addEventListener('click', () => document.getElementById('courtModal').classList.add('hidden'));
        document.getElementById('saveCampBtn').addEventListener('click', () => this.saveCampaign());
        document.getElementById('loadCampBtn').addEventListener('click', () => this.loadCampaign());
        document.getElementById('campEndRestartBtn').addEventListener('click', () => { document.getElementById('campEndModal').classList.add('hidden'); this.openFactionSelectModal(false); });

        const canvas = document.getElementById('campaignCanvas');
        canvas.addEventListener('click', (evt) => {
          if (this.finished) return;
          const rect = canvas.getBoundingClientRect();
          const x = ((evt.clientX - rect.left) / rect.width) * FIELD_W;
          const y = ((evt.clientY - rect.top) / rect.height) * FIELD_H;

          const clickedCity = this.cities.find(c => Math.hypot(c.x - x, c.y - y) <= 34);
          if (!clickedCity) return;
          this.interactWithCityById(clickedCity.id);
        });
      },

      interactWithCityById(cityId) {
        if (this.finished || !cityId || !Array.isArray(this.cities)) return false;
        const clickedCity = this.cities.find(c => c.id === cityId);
        if (!clickedCity) return false;

        const pf = this.playerFaction;
        const armies = Array.isArray(this.armies) ? this.armies : [];
        const selArmy = armies.find(a => a.id === this.selectedArmyId && a.faction === pf);
        const selMovesLeft = selArmy ? ((typeof selArmy.movesLeft === 'number') ? selArmy.movesLeft : (selArmy.moved ? 0 : 1)) : 0;
        if (selArmy && selMovesLeft > 0 && selArmy.cityId !== clickedCity.id) {
          const curCity = this.cities.find(c => c.id === selArmy.cityId);
          if (curCity && Array.isArray(curCity.links) && curCity.links.includes(clickedCity.id)) {
            this.moveArmyTo(selArmy, clickedCity);
            if (typeof document !== 'undefined' && document.body && document.body.dataset) {
              document.body.dataset.armySelected = this.selectedArmyId ? '1' : '0';
            }
            if (typeof window !== 'undefined') {
              window.TW3KHudV58?.sync?.();
              window.TW3KMap3DV59?.syncEntities3D?.();
            }
            return true;
          }
        }

        this.selectedCityId = clickedCity.id;
        const myHere = armies.find(a => a.cityId === clickedCity.id && a.faction === pf);
        this.selectedArmyId = myHere ? myHere.id : null;
        this.renderAll();

        if (typeof document !== 'undefined' && document.body && document.body.dataset) {
          document.body.dataset.armySelected = this.selectedArmyId ? '1' : '0';
        }
        if (typeof window !== 'undefined') {
          window.TW3KHudV58?.sync?.();
          window.TW3KMap3DV59?.syncEntities3D?.();
          window.TW3KDiploCivicV61?.selectCity?.(clickedCity.id, true);
        }
        return true;
      },

      recordChronicle(title, detail) {
        if (!this.chronicle) this.chronicle = [];
        this.chronicle.push({ year: this.getYear(), turn: this.turn, title, detail });
        if (this.chronicle.length > 80) this.chronicle = this.chronicle.slice(-80);
      },

      buildChronicleTimelineHTML(limit = 14) {
        const items = [...(this.chronicle || [])].reverse().slice(0, limit);
        if (!items.length) {
          return '<div class="text-[10.5px] text-stone-500 italic py-1">Chưa có cột mốc sử thi nào được ghi nhận.</div>';
        }
        const classify = (title = '', detail = '') => {
          const s = `${title} ${detail}`.toLowerCase();
          if (s.includes('chiến') || s.includes('công thành') || s.includes('trận') || s.includes('cướp')) {
            return { icon: '⚔', color: '#9b1c1c', tag: 'Chinh Chiến' };
          }
          if (s.includes('hiệp ước') || s.includes('đồng minh') || s.includes('ngoại giao') || s.includes('chư hầu') || s.includes('hòa')) {
            return { icon: '印', color: '#1d4ed8', tag: 'Ngoại Giao' };
          }
          if (s.includes('kiếm') || s.includes('giang hồ') || s.includes('tông') || s.includes('võ')) {
            return { icon: '☯', color: '#6b21a8', tag: 'Giang Hồ' };
          }
          if (s.includes('đại tần') || s.includes('thiên môn') || s.includes('kết cục') || s.includes('xưng')) {
            return { icon: '👑', color: '#b47b09', tag: 'Thiên Hạ' };
          }
          return { icon: '📜', color: '#23704b', tag: 'Quốc Sự' };
        };
        return `<div class="tw3k-chronicle-timeline">${items.map(c => {
          const meta = classify(c.title, c.detail);
          return `<div class="tw3k-chronicle-node">
            <span class="tw3k-chronicle-dot" style="background:${meta.color}"></span>
            <div class="flex items-center justify-between gap-1.5 flex-wrap">
              <span class="font-serif-vn font-bold text-[11px] text-stone-900">${meta.icon} ${c.title || 'Sự Kiện'}</span>
              <span class="font-mono text-[9.5px] px-1.5 py-0.5 rounded bg-amber-100/80 text-stone-700 border border-amber-300/60">Năm ${c.year || 1} &middot; L${c.turn || 1}</span>
            </div>
            <div class="text-[10px] text-stone-600 mt-0.5 leading-snug">${c.detail || ''}</div>
          </div>`;
        }).join('')}</div>`;
      },

      exportChronicleMarkdown() {
        const pf = FACTIONS[this.playerFaction]?.shortName || this.playerFaction;
        const lines = [
          `# Niên Sử Chiến Dịch — ${pf} (Năm ${this.getYear()}, Lượt ${this.turn})`,
          `- Thành trì: ${this.cities.filter(c => c.owner === this.playerFaction).length}/${this.cities.length} | Bạc: ${this.gold} | Lương: ${this.food} | Long Khí: ${this.calcDragonQi()}/100`,
          ''
        ];
        (this.chronicle || []).forEach((ev, idx) => {
          lines.push(`${idx + 1}. **[Năm ${ev.year} • Lượt ${ev.turn}] ${ev.title}**: ${ev.detail}`);
        });
        return lines.join('\n');
      },

      getBeimangCourtState() {
        const b = this.beimangBalance || 0;
        if (b <= -20) return { balance: b, ...BEIMANG_COURTS.north };
        if (b >= 20) return { balance: b, ...BEIMANG_COURTS.south };
        return { balance: b, ...BEIMANG_COURTS.balanced };
      },

      shiftBeimangCourt(side) {
        if (this.gold < 130) { this.showToast('Cần 130 Bạc để điều phối Nam–Bắc Viện!'); return false; }
        this.gold -= 130;
        const delta = side === 'north' ? -25 : 25;
        this.beimangBalance = Math.max(-50, Math.min(50, (this.beimangBalance || 0) + delta));
        const st = this.getBeimangCourtState();
        this.recordChronicle('Điều Phối Nam–Bắc Viện', `Chuyển trục sang ${st.name} (Chỉ số ${this.beimangBalance}).`);
        this.log(`NAM–BẮC VIỆN: Chuyển trục sang ${st.name} (${st.balance}, ${st.desc})!`, 'bl');
        this.renderAll();
        return true;
      },

      nomadRaid(targetCityId) {
        const st = this.getBeimangCourtState();
        if (st.id !== 'north') {
          this.showToast('Cần nghiêng về Bắc Viện (chỉ số <= -20) để phát động Du Mục Cướp Bóc!');
          return false;
        }
        const city = this.cities.find(c => c.id === targetCityId && c.owner !== this.playerFaction);
        if (!city) return false;
        this.ensureCityFields(city);
        this.gold += 220;
        this.food += 120;
        city.publicOrder = Math.max(0, city.publicOrder - 15);
        this.recordChronicle('Du Mục Cướp Bóc', `Tập kích ${city.name} thu +220 Bạc & +120 Lương.`);
        this.log(`DU MỤC CƯỚP BÓC! Kỵ binh tập kích ${city.name} (+220 Bạc, +120 Quân Lương, địch -15 Dân Tâm)!`, 'bl');
        this.renderAll();
        return true;
      },

      boostFifthSect() {
        if (this.gold < FIFTH_SECT.cost) { this.showToast(`Cần ${FIFTH_SECT.cost} Bạc để kết giao ${FIFTH_SECT.name}!`); return false; }
        this.gold -= FIFTH_SECT.cost;
        this.fifthSectInfluence = Math.min(100, (this.fifthSectInfluence ?? 40) + 25);
        if (this.fifthSectInfluence >= 60) this.dragonQiShift = (this.dragonQiShift || 0) + 6;
        Object.values(this.generalStats || {}).forEach(st => { st.xp = (st.xp || 0) + 120; });
        this.recordChronicle('Kết Giao Tông Môn Thứ 5', `Ảnh hưởng ${FIFTH_SECT.name} đạt ${this.fifthSectInfluence}/100.`);
        this.log(`ĐÔNG HẢI KIẾM TRÌ! Ảnh hưởng tăng lên ${this.fifthSectInfluence}/100 (+120 XP toàn tướng)!`, 'bl');
        this.renderAll();
        return true;
      },

      spreadRestoration(cityId) {
        const city = this.cities.find(c => c.id === cityId && c.owner !== this.playerFaction);
        if (!city) return false;
        if (this.gold < 140) { this.showToast('Cần 140 Bạc để gieo Hỏa Chủng Phục Quốc!'); return false; }
        this.gold -= 140;
        this.ensureCityFields(city);
        city.restorationFervour = Math.min(100, (city.restorationFervour || 0) + 40);
        city.publicOrder = Math.max(0, city.publicOrder - 12);
        this.recordChronicle('Lan Truyền Phục Quốc', `Gieo hỏa chủng tại ${city.name} (Nhiệt huyết ${city.restorationFervour}/100).`);
        this.log(`LAN TRUYỀN PHỤC QUỐC! Nhiệt huyết tại ${city.name} tăng lên ${city.restorationFervour}/100 (-12 Dân Tâm địch)!`, 'bl');
        this.renderAll();
        return true;
      },

      suppressRestoration(cityId) {
        const city = this.cities.find(c => c.id === cityId);
        if (!city) return false;
        if (this.gold < 110) { this.showToast('Cần 110 Bạc để trấn áp Hỏa Chủng Phục Quốc!'); return false; }
        this.gold -= 110;
        this.ensureCityFields(city);
        city.restorationFervour = Math.max(0, (city.restorationFervour || 0) - 45);
        city.publicOrder = Math.min(100, city.publicOrder + 12);
        this.log(`TRẤN ÁP PHỤC QUỐC! Dập tắt bất ổn tại ${city.name} (Nhiệt huyết còn ${city.restorationFervour}/100, +12 Dân Tâm).`, 'info');
        this.renderAll();
        return true;
      },

      getTingchaoBonuses() {
        const u = this.tingchaoUnlocked || [];
        return {
          upkeepMult: u.includes('binh_thu_xuan_thu') ? 0.85 : 1.0,
          taxMult: u.includes('bach_gia_vo_hoc') ? 1.10 : 1.0,
          crossFactionElites: u.includes('binh_thu_xuan_thu')
        };
      },

      studyTingchaoSecret(secretId) {
        const sec = TINGCHAO_PAVILION[secretId];
        if (!sec) return false;
        if (!this.tingchaoUnlocked) this.tingchaoUnlocked = [];
        if (this.tingchaoUnlocked.includes(secretId)) return false;
        if (this.tingchaoUnlocked.length < (sec.reqCount || 0)) {
          this.showToast(`Cần lĩnh ngộ ít nhất ${sec.reqCount} tầng trước khi lên ${sec.name}!`);
          return false;
        }
        if (this.gold < sec.cost) {
          this.showToast(`Cần ${sec.cost} Bạc để mở khóa ${sec.name}!`);
          return false;
        }
        this.gold -= sec.cost;
        this.tingchaoUnlocked.push(secretId);
        if (secretId === 'dai_hoang_dinh_ky') {
          Object.values(this.generalStats || {}).forEach(st => { st.satisfaction = Math.min(100, (st.satisfaction ?? 75) + 8); });
        } else if (secretId === 'luong_tu_kiem_quyet') {
          Object.values(this.generalStats || {}).forEach(st => { st.xp = (st.xp || 0) + 80; });
        } else if (secretId === 'bach_gia_vo_hoc') {
          this.dragonQiShift = (this.dragonQiShift || 0) + 15;
          Object.values(this.generalStats || {}).forEach(st => { st.xp = (st.xp || 0) + 200; });
        }
        this.log(`THÍNH TRIỀU VÕ KHỐ! Lĩnh ngộ thành công ${sec.name} (${sec.desc})!`, 'bl');
        this.renderAll();
        return true;
      },

      recruitEliteSquad(armyId, eliteId) {
        const army = this.armies.find(a => a.id === armyId);
        const reg = ELITE_REGIMENTS[eliteId];
        if (!army || !reg || army.squads.length >= 5) return false;
        const tc = this.getTingchaoBonuses();
        if (reg.faction !== this.playerFaction && !tc.crossFactionElites) {
          this.showToast(`Cần lĩnh ngộ Tầng 3: Xuân Thu Binh Thư để tuyển ${reg.name} của thế lực khác!`);
          return false;
        }
        const tallyMult = (this.stolenTally && this.stolenTally.active) ? 1.20 : 1.0;
        const gCost = Math.round(reg.gold * tallyMult);
        const fCost = Math.round(reg.food * tallyMult);
        if (this.gold < gCost || this.food < fCost) {
          this.showToast(`Cần ${gCost} Bạc & ${fCost} Lương để chiêu mộ ${reg.name}!`);
          return false;
        }
        this.gold -= gCost;
        this.food -= fCost;
        const base = UNIT_TYPES[reg.baseType];
        const recCity = this.cities.find(c => c.id === army.cityId);
        const fastM = Boolean((recCity && this.assignments?.[recCity.id]?.element === 'fire') || (recCity && this.getCityResource(recCity)?.id === 'warhorses'));
        const initMuster = fastM ? 2 : 3;
        army.squads.push({
          id: `elite_${Date.now()}_${Math.floor(Math.random() * 999)}`,
          name: `★ ${reg.name}`,
          type: reg.baseType,
          eliteId: reg.id,
          general: 'none',
          gambit: reg.gambit,
          currentHp: Math.round(base.maxHp * reg.countScale * 0.30),
          musteringTurns: initMuster,
          mustering: true,
          countScale: reg.countScale
        });
        army.mustering = true;
        this.log(`TINH BINH XUẤT TRẬN! Chiêu mộ ${reg.name} (${reg.countScale}x quân số) vào ${army.name} (-${gCost} Bạc, -${fCost} Lương).`, 'bl');
        this.renderAll();
        return true;
      },

      triggerStolenTallyCrisis() {
        if (!this.stolenTally) this.stolenTally = { active: false, resolved: false, choice: null };
        if (this.stolenTally.active || this.stolenTally.resolved) return false;
        this.stolenTally.active = true;
        this.log(`BIẾN CỐ BINH PHÙ BỊ CƯỚP! Hổ Phù điều binh thất lạc — chi phí chiêu binh tăng +20% cho tới khi thu hồi trong Giang Hồ & Triều Chính!`, 'bm');
        this.renderAll();
        return true;
      },

      resolveStolenTally(choice) {
        if (!this.stolenTally || !this.stolenTally.active) return false;
        if (choice === 'reclaim_force') {
          if (this.gold < 180) { this.showToast('Cần 180 Bạc để phái thiết kỵ đoạt lại Hổ Phù!'); return false; }
          this.gold -= 180;
          this.adjustFactionMeter(15, 'Đoạt lại Hổ Phù bằng thiết kỵ');
          this.dragonQiShift = (this.dragonQiShift || 0) + 10;
          this.imperialFavor = Math.max(0, (this.imperialFavor ?? 62) - 6);
          this.log(`THU HỒI HỔ PHÙ! Thiết kỵ truy kích đoạt lại Binh Phù (-180 Bạc, +15 Thế Lực, +10 Long Khí, -6 Uy Nghi).`, 'bl');
        } else if (choice === 'negotiate_court') {
          if (this.gold < 240) { this.showToast('Cần 240 Bạc để tấu trình Thái An Thành thu hồi Binh Phù!'); return false; }
          this.gold -= 240;
          this.imperialFavor = Math.min(100, (this.imperialFavor ?? 62) + 12);
          this.courtTrust = Math.min(100, (this.courtTrust ?? 60) + 8);
          this.trustworthiness = Math.min(100, (this.trustworthiness ?? 100) + 6);
          this.log(`THU HỒI HỔ PHÙ! Tấu trình Thái An Thành danh chính ngôn thuận (-240 Bạc, +12 Uy Nghi, +8 Triều Đình, +6 Tín Nghĩa).`, 'bl');
        } else if (choice === 'purge_traitors') {
          Object.values(this.generalStats || {}).forEach(st => { st.satisfaction = Math.max(10, (st.satisfaction ?? 75) - 8); });
          this.adjustFactionMeter(10, 'Thanh trừng nội gián đoạt Binh Phù');
          this.log(`THU HỒI HỔ PHÙ! Thanh trừng nội gián lấy lại Binh Phù (0 Bạc, +10 Thế Lực, -8 Hài Lòng toàn tướng).`, 'bm');
        } else {
          return false;
        }
        this.stolenTally.active = false;
        this.stolenTally.resolved = true;
        this.stolenTally.choice = choice;
        this.renderAll();
        return true;
      },

      getGeneralRealm(genId) {
        const savedId = this.generalRealms && this.generalRealms[genId];
        const st = this.getGenStat(genId);
        const lv = st ? st.level : 1;
        let autoRank = 0;
        if (lv >= 8) autoRank = 3;
        else if (lv >= 5) autoRank = 2;
        else if (lv >= 3) autoRank = 1;
        const savedObj = savedId ? MARTIAL_REALMS.find(r => r.id === savedId) : null;
        const bestRank = Math.max(autoRank, savedObj ? savedObj.rank : 0);
        return MARTIAL_REALMS[bestRank];
      },

      breakthroughRealm(genId) {
        if (!genId || !GENERALS[genId]) return false;
        const cur = this.getGeneralRealm(genId);
        if (cur.rank >= 3) {
          this.showToast(`${GENERALS[genId].name} đã đạt đỉnh phong Lục Địa Thần Tiên!`);
          return false;
        }
        const next = MARTIAL_REALMS[cur.rank + 1];
        if (this.gold < next.cost) {
          this.showToast(`Cần ${next.cost} Bạc linh dược để đột phá ${next.name}!`);
          return false;
        }
        this.gold -= next.cost;
        if (!this.generalRealms) this.generalRealms = {};
        this.generalRealms[genId] = next.id;
        const st = this.getGenStat(genId);
        st.satisfaction = Math.min(100, (st.satisfaction ?? 75) + 10);
        if (next.id === 'luc_dia_than_tien') this.dragonQiShift = (this.dragonQiShift || 0) + 6;
        this.log(`ĐỘT PHÁ CẢNH GIỚI! ${GENERALS[genId].name} bước vào ${next.name} (+${next.martialBonus} Vũ Lực, -${next.cost} Bạc)!`, 'bl');
        this.renderAll();
        return true;
      },

      calcDragonQi() {
        const pf = this.playerFaction;
        const myCities = (this.cities || []).filter(c => c.owner === pf).length;
        const impPart = Math.round((this.imperialFavor ?? 62) * 0.20);
        const wdcPart = (this.wudichengStage || 0) * 6;
        const val = 10 + myCities * 6 + impPart + wdcPart + (this.dragonQiShift || 0);
        return Math.max(0, Math.min(100, val));
      },

      getDragonQiTier() {
        const qi = this.calcDragonQi();
        const tier = DRAGON_QI_TIERS.find(t => qi >= t.min && qi <= t.max) || DRAGON_QI_TIERS[1];
        return { qi, ...tier };
      },

      channelDragonQi() {
        const yr = this.getYear();
        if (this.lastDragonQiYear === yr) {
          this.showToast('Mỗi năm chỉ được Tế Thiên Tụ Khí 1 lần!');
          return false;
        }
        if (this.gold < 200) {
          this.showToast('Cần 200 Bạc để mở đàn Tế Thiên Tụ Khí!');
          return false;
        }
        this.gold -= 200;
        this.lastDragonQiYear = yr;
        this.dragonQiShift = (this.dragonQiShift || 0) + 15;
        this.imperialFavor = Math.min(100, (this.imperialFavor ?? 62) + 8);
        const info = this.getDragonQiTier();
        this.log(`TẾ THIÊN TỤ KHÍ! Long Khí Trung Nguyên tụ về ${FACTIONS[this.playerFaction].shortName} (${info.qi}/100 — ${info.name}, +8 Uy Nghi)!`, 'bl');
        this.renderAll();
        return true;
      },

      challengeWudicheng(genId) {
        if (this.wudichengCleared) {
          this.showToast('Bạn đã chinh phục Đông Hải Vũ Đế Thành!');
          return { ok: false, reason: 'cleared' };
        }
        if (!genId || !GENERALS[genId]) return { ok: false, reason: 'invalid_gen' };
        if (this.gold < 180) {
          this.showToast('Cần 180 Bạc lộ phí vượt Đông Hải vấn kiếm Vũ Đế Thành!');
          return { ok: false, reason: 'no_gold' };
        }
        const trial = WUDICHENG_TRIALS[this.wudichengStage || 0];
        if (!trial) return { ok: false, reason: 'no_trial' };
        this.gold -= 180;
        const g = GENERALS[genId];
        const st = this.getGenStat(genId);
        const realm = this.getGeneralRealm(genId);
        const weaponBonus = st.weapon ? 12 : 0;
        const power = (g.martial || 75) + (st.level || 1) * 4 + (realm.martialBonus || 0) + weaponBonus;
        if (power >= trial.reqPower) {
          this.wudichengStage = (this.wudichengStage || 0) + 1;
          this.dragonQiShift = (this.dragonQiShift || 0) + trial.rewardQi;
          st.xp += trial.rewardXp;
          if (!this.generalRealms) this.generalRealms = {};
          const targetObj = MARTIAL_REALMS.find(r => r.id === trial.targetRealm);
          if (targetObj && targetObj.rank > realm.rank) {
            this.generalRealms[genId] = targetObj.id;
          }
          if (this.wudichengStage >= WUDICHENG_TRIALS.length) {
            this.wudichengCleared = true;
            const unowned = Object.keys(ANCILLARIES).filter(id => !(this.ownedItems || []).includes(id));
            if (unowned.length > 0) this.ownedItems.push(unowned[0]);
            this.log(`CHẤN ĐỘNG GIANG HỒ! ${g.name} vấn kiếm thắng Vương Tiên Chi tại Vũ Đế Thành — chứng đạo Lục Địa Thần Tiên (+${trial.rewardQi} Long Khí)!`, 'bl');
          } else {
            this.log(`VẤN KIẾM THÀNH CÔNG! ${g.name} vượt ${trial.name} (+${trial.rewardQi} Long Khí, đột phá ${targetObj?.name || ''})!`, 'bl');
          }
          this.renderAll();
          return { ok: true, won: true, power, reqPower: trial.reqPower, stage: this.wudichengStage };
        } else {
          st.xp += 60;
          this.log(`VẤN KIẾM THẤT BẠI! ${g.name} (Chiến lực ${power}/${trial.reqPower}) bại trước ${trial.name}, nhưng lĩnh ngộ kiếm ý (+60 XP).`, 'info');
          this.renderAll();
          return { ok: true, won: false, power, reqPower: trial.reqPower, stage: this.wudichengStage };
        }
      },

      getTaxTier() {
        const idx = Math.max(0, Math.min(TAX_TIERS.length - 1, typeof this.taxLevel === 'number' ? this.taxLevel : 2));
        return TAX_TIERS[idx];
      },

      setTaxLevel(lvl) {
        const clamped = Math.max(0, Math.min(TAX_TIERS.length - 1, Number.isFinite(lvl) ? lvl : 2));
        this.taxLevel = clamped;
        const tier = this.getTaxTier();
        this.log(`ĐIỀU CHỈNH THUẾ SUẤT: ${tier.name} (${tier.desc}).`, 'info');
        this.renderAll();
      },

      getGeneralTitle(genId) {
        const tid = (this.generalTitles && this.generalTitles[genId]) || 'none';
        return NOBLE_TITLES[tid] || NOBLE_TITLES.none;
      },

      getGeneralSalary(genId) {
        const st = this.getGenStat(genId);
        const title = this.getGeneralTitle(genId);
        const rankSalary = Math.max(0, ((st?.level || 1) - 3) * 15);
        return rankSalary + (title?.salary || 0);
      },

      calcGeneralSalaries() {
        const pf = this.playerFaction;
        const seen = new Set();
        let total = 0;
        for (const a of (this.armies || [])) {
          if (a.faction !== pf) continue;
          for (const sq of (a.squads || [])) {
            if (!sq.general || sq.general === 'none' || seen.has(sq.general)) continue;
            seen.add(sq.general);
            total += this.getGeneralSalary(sq.general);
          }
        }
        return total;
      },

      grantNobleTitle(genId, titleId) {
        const title = NOBLE_TITLES[titleId];
        if (!title || !GENERALS[genId]) return false;
        const cur = this.getGeneralTitle(genId);
        if (cur.id === title.id) return false;
        if (this.gold < title.cost) {
          this.showToast(`Cần ${title.cost} Bạc để phong tước ${title.name}!`);
          return false;
        }
        this.gold -= title.cost;
        if (!this.generalTitles) this.generalTitles = {};
        this.generalTitles[genId] = title.id;
        const st = this.getGenStat(genId);
        const satDiff = title.satBonus - (cur.satBonus || 0);
        if (satDiff !== 0) {
          st.satisfaction = Math.max(0, Math.min(100, (st.satisfaction ?? 75) + satDiff));
        }
        const gName = GENERALS[genId].name;
        this.log(`PHONG TƯỚC HIỆU! Ban tước ${title.name} cho ${gName} (-${title.cost} Bạc, Bổng lộc ${title.salary}/lượt, +${title.cmdBonus} Thống Soái, Hài Lòng ${st.satisfaction}/100).`, 'bl');
        this.renderAll();
        return true;
      },

      triggerCaptiveDecision(genId, enemyFaction = 'BM', openUi = true) {
        if (!genId || genId === 'none' || !GENERALS[genId]) return null;
        const g = GENERALS[genId];
        const ransomGold = 240 + Math.round(((g.martial || 70) + (g.cmd || 70)) * 0.9);
        const unowned = Object.keys(ANCILLARIES).filter(id => !(this.ownedItems || []).includes(id));
        const lootItemId = unowned.length > 0 ? unowned[Math.floor(Math.random() * unowned.length)] : null;
        this.pendingCaptive = {
          genId,
          genName: g.name,
          faction: enemyFaction,
          ransomGold,
          lootItemId
        };
        if (openUi) this.openCaptiveModal();
        return this.pendingCaptive;
      },

      openCaptiveModal() {
        const cap = this.pendingCaptive;
        const modal = document.getElementById('captiveModal');
        const body = document.getElementById('captiveModalBody');
        if (!cap || !modal || !body) return;
        const g = GENERALS[cap.genId] || { name: cap.genName, martial: 75, cmd: 75, desc: '' };
        const fName = (FACTIONS[cap.faction] || FACTIONS.BM).shortName;
        const lootName = cap.lootItemId && ANCILLARIES[cap.lootItemId] ? ANCILLARIES[cap.lootItemId].name : '+180 Bạc';
        body.innerHTML = `
          <div class="flex items-center gap-3 bg-[#f3ede0] p-3 rounded border border-[#d6cbb8]">
            ${getGeneralPortraitSVG(cap.genId, 52)}
            <div>
              <div class="font-bold text-sm text-stone-900">${g.name} <span class="text-[10px] font-semibold text-red-800 ml-1">(${fName})</span></div>
              <div class="text-[11px] text-stone-700">Vũ lực ${g.martial} &bull; Thống soái ${g.cmd}</div>
              <div class="text-[10px] text-stone-600 mt-0.5">${g.desc || 'Danh tướng địch bị bắt sống sau trận chiến.'}</div>
            </div>
          </div>
          <div class="grid grid-cols-1 gap-2">
            <button type="button" data-cap-act="employ" class="cap-act-btn text-left p-2.5 rounded border border-emerald-400 bg-emerald-50 hover:bg-emerald-100 transition">
              <div class="font-bold text-emerald-900">1. 🤝 Chiêu Hàng (Thu Nạp Tướng Địch)</div>
              <div class="text-[10px] text-emerald-800">Đưa ${g.name} vào Sổ Chiêu Mộ miễn phí (0 Bạc), +5 Tín Nghĩa, +4 Uy Nghi Thiên Tử.</div>
            </button>
            <button type="button" data-cap-act="ransom" class="cap-act-btn text-left p-2.5 rounded border border-amber-400 bg-amber-50 hover:bg-amber-100 transition">
              <div class="font-bold text-amber-900">2. 💰 Tha &amp; Đòi Tiền Chuộc (+${cap.ransomGold} Bạc)</div>
              <div class="text-[10px] text-amber-800">Phóng thích ${g.name} đổi lấy ${cap.ransomGold} Bạc chuộc mạng &amp; +3 Tín Nghĩa.</div>
            </button>
            <button type="button" data-cap-act="execute" class="cap-act-btn text-left p-2.5 rounded border border-red-400 bg-red-50 hover:bg-red-100 transition">
              <div class="font-bold text-red-900">3. ⚔ Xử Trảm — Tước Thần Binh (${lootName})</div>
              <div class="text-[10px] text-red-800">Chém đầu thị uy: đoạt ngay ${lootName}, +12 Điểm Thế Lực, nhưng -6 Tín Nghĩa.</div>
            </button>
          </div>
        `;
        body.querySelectorAll('.cap-act-btn').forEach(btn => {
          btn.addEventListener('click', () => this.resolveCaptive(btn.dataset.capAct));
        });
        modal.classList.remove('hidden');
      },

      resolveCaptive(action) {
        const cap = this.pendingCaptive;
        if (!cap) return false;
        const gName = cap.genName;
        if (action === 'employ') {
          if (!this.recruitPool) this.recruitPool = [];
          if (!this.recruitPool.some(r => r.genId === cap.genId)) {
            this.recruitPool.unshift({ genId: cap.genId, name: gName, cost: 0, recruited: false, fromCaptive: true });
          } else {
            const ex = this.recruitPool.find(r => r.genId === cap.genId);
            ex.cost = 0; ex.recruited = false; ex.fromCaptive = true;
          }
          this.trustworthiness = Math.min(100, (this.trustworthiness ?? 100) + 5);
          this.imperialFavor = Math.min(100, (this.imperialFavor ?? 62) + 4);
          this.log(`CHIÊU HÀNG THÀNH CÔNG! ${gName} quy thuận — đã sẵn sàng nhận lệnh miễn phí trong Sổ Chiêu Mộ (+5 Tín Nghĩa)!`, 'bl');
        } else if (action === 'ransom') {
          this.gold += cap.ransomGold;
          this.trustworthiness = Math.min(100, (this.trustworthiness ?? 100) + 3);
          this.log(`CHUỘC TƯỚNG! Phóng thích ${gName}, thu +${cap.ransomGold} Bạc tiền chuộc (+3 Tín Nghĩa).`, 'bl');
        } else if (action === 'execute') {
          if (!this.executedGenerals) this.executedGenerals = [];
          if (!this.executedGenerals.includes(cap.genId)) this.executedGenerals.push(cap.genId);
          if (cap.lootItemId && ANCILLARIES[cap.lootItemId] && !this.ownedItems.includes(cap.lootItemId)) {
            this.ownedItems.push(cap.lootItemId);
            this.log(`XỬ TRẢM THỊ UY! Chém đầu ${gName}, đoạt được ${ANCILLARIES[cap.lootItemId].name} (+12 Thế Lực, -6 Tín Nghĩa)!`, 'bm');
          } else {
            this.gold += 180;
            this.log(`XỬ TRẢM THỊ UY! Chém đầu ${gName}, tịch thu +180 Bạc (+12 Thế Lực, -6 Tín Nghĩa)!`, 'bm');
          }
          this.adjustFactionMeter(12, 'Xử trảm tướng địch thị uy');
          this.trustworthiness = Math.max(0, (this.trustworthiness ?? 100) - 6);
        } else {
          return false;
        }
        this.pendingCaptive = null;
        document.getElementById('captiveModal')?.classList.add('hidden');
        this.renderAll();
        return true;
      },

      calcEconomy() {
        const sea = this.getSeason();
        const pf = this.playerFaction;
        const myCities = this.cities.filter(c => c.owner === pf);
        const courtMult = this.courtTrust < 30 ? 0.85 : 1.0;
        const courtBonus = this.courtTrust >= 75 ? 150 : 0;
        myCities.forEach(c => this.ensureCityFields(c));
        const allyCount = Object.entries(this.diplo).filter(([f, st]) => f !== pf && st === 'ally').length;
        const refGoldMult = this.unlockedReforms.includes('thuong_dao') ? 1.22 : 1.0;
        const refFoodMult = this.unlockedReforms.includes('thuy_loi') ? 1.20 : 1.0;
        const refWinterMult = (sea.id === 'winter' && this.unlockedReforms.includes('thuy_loi')) ? 0.85 : 1.0;
        const refUpkeepMult = this.unlockedReforms.includes('tinh_nhue') ? 0.75 : 1.0;
        const admins = this.courtPositions?.administrators || {};
        const asgnMap = this.assignments || {};
        let waterAsgnTradeBonus = 0;
        const rawGold = myCities.reduce((s, c) => {
          const popMult = 1 + Math.min(0.45, Math.max(0, ((c.population || 88000) - 80000) / 300000));
          const admMult = admins[c.id] ? 1.18 : 1.0;
          const aEl = asgnMap[c.id]?.element;
          const asgnGoldMult = aEl === 'water' ? 1.60 : aEl === 'earth' ? 1.25 : 1.0;
          if (aEl === 'water') waterAsgnTradeBonus += 45;
          const cmdCtrl = this.getCommanderyControl(c);
          return s + (c.goldYield + (c.marketLvl - 1) * 95) * (c.publicOrder >= 75 ? 1.10 : 1.0) * popMult * admMult * asgnGoldMult * cmdCtrl.yieldMult;
        }, 0);
        const rawFood = myCities.reduce((s, c) => {
          const popMult = 1 + Math.min(0.30, Math.max(0, ((c.population || 88000) - 80000) / 350000));
          const asgnFoodMult = asgnMap[c.id]?.element === 'wood' ? 1.50 : 1.0;
          const cmdCtrl = this.getCommanderyControl(c);
          return s + (c.foodYield + (c.farmLvl - 1) * 90) * (c.publicOrder >= 75 ? 1.10 : 1.0) * popMult * asgnFoodMult * cmdCtrl.yieldMult;
        }, 0);
        const corruptionPct = this.calcCorruption();
        const pmTaxMult = this.courtPositions?.primeMinister ? 1.12 : 1.0;
        const gcUpkeepMult = this.courtPositions?.grandCommandant ? 0.82 : 1.0;
        const resCounts = this.getOwnedResources(pf);
        const fTier = this.getFactionMechanicTier(pf);
        const mechTaxMult = fTier?.taxMult || 1.0;
        const mechUpkeepMult = fTier?.upkeepMult || 1.0;
        const horseUpkeepMult = Math.max(0.76, 1 - (resCounts.warhorses || 0) * 0.12);
        const activeTradeCount = (this.tradePartners || []).filter(f => this.cities.some(c => c.owner === f) && this.diplo[f] !== 'war').length;
        const silkMult = 1 + (resCounts.silk || 0) * 0.35;
        const portTradeBonus = activeTradeCount * (resCounts.trade_port || 0) * 45;
        const tradeIncome = Math.round(activeTradeCount * 75 * silkMult) + portTradeBonus + waterAsgnTradeBonus;
        const resGoldBonus = (resCounts.salt_iron || 0) * 110 + (resCounts.trade_port || 0) * 125 + (resCounts.copper_mine || 0) * 70;
        const resFoodBonus = (resCounts.grain || 0) * 120;
        const vassalTribute = (this.vassals || []).filter(f => this.cities.some(c => c.owner === f))
          .reduce((s, f) => s + ((this.vassalGuarantees || []).includes(f) ? 120 : 90), 0);
        const allyTier = this.getAllianceTierInfo();
        const dealGoldNet = (this.perTurnDeals || []).reduce((s, d) => s + (d.goldDelta || 0), 0);
        const dealFoodNet = (this.perTurnDeals || []).reduce((s, d) => s + (d.foodDelta || 0), 0);
        const mbEco = this.getMartialBoardBonuses();
        const impTaxMult = (this.getImperialFavorStatus().taxMult || 1.0) * (1 + (mbEco.taxBonus || 0)) * (this.imperialRestoration ? 1.15 : 1.0);
        const lanDaUpkeepMult = ((this.sectInfluence?.lan_da || 0) >= 60 ? 0.90 : 1.0) * Math.max(0.75, 1 - (mbEco.upkeepRed || 0));
        const taxTier = this.getTaxTier();
        const dqInfo = this.getDragonQiTier();
        const tcBonus = this.getTingchaoBonuses();
        const bmCourt = this.getBeimangCourtState();
        const fifthSectTaxMult = (this.fifthSectInfluence ?? 40) >= 60 ? 1.08 : 1.0;
        const luckMult = this.getRecklessLuckStatus ? (this.getRecklessLuckStatus().taxMult || 1.0) : 1.0;
        const alBonus = this.getAlignmentBonuses ? this.getAlignmentBonuses() : { taxMult: 1.0, foodMult: 1.0, upkeepMult: 1.0 };
        const courtB = (typeof TW3KCourtOathswornV75 !== 'undefined' && typeof TW3KCourtOathswornV75.getCourtBonuses === 'function')
          ? TW3KCourtOathswornV75.getCourtBonuses()
          : { taxBonusPct: 0, nationalFoodBonus: 0, upkeepReductionPct: 0, totalSalary: 0 };
        const courtTaxMult = 1 + (courtB.taxBonusPct || 0) / 100;
        const courtUpkeepMult = 1 - Math.min(0.25, (courtB.upkeepReductionPct || 0) / 100);
        const goldIn = Math.round(rawGold * taxTier.taxMult * dqInfo.taxMult * tcBonus.taxMult * bmCourt.taxMult * fifthSectTaxMult * luckMult * alBonus.taxMult * sea.goldProdMult * courtMult * refGoldMult * pmTaxMult * mechTaxMult * impTaxMult * courtTaxMult * (1 - corruptionPct / 100)) + courtBonus + allyCount * allyTier.goldPerAlly + tradeIncome + vassalTribute + resGoldBonus + dealGoldNet;
        const foodIn = Math.round(rawFood * taxTier.foodMult * dqInfo.foodMult * bmCourt.foodMult * alBonus.foodMult * sea.foodProdMult * refFoodMult * (1 + (mbEco.foodBonus || 0)) * (pf === 'TS' && (this.factionMeter || 0) >= 75 ? 1.15 : 1.0)) + allyCount * allyTier.foodPerAlly + resFoodBonus + dealFoodNet + (courtB.nationalFoodBonus || 0) * 10;
        let extraCountyGold = 0, extraCountyFood = 0;
        (this.cities || []).forEach(c => {
          this.ensureCityFields(c);
          if (c.owner !== pf) {
            c.counties.forEach(ct => {
              if (ct.owner === pf) {
                if (ct.type === 'grain') extraCountyFood += ct.yieldVal || 60;
                else extraCountyGold += ct.yieldVal || 55;
              }
            });
          }
        });
        let regularSquads = 0, captainSquads = 0;
        this.armies.filter(a => a.faction === pf).forEach(a => {
          (a.squads || []).forEach(sq => { if (sq.isCaptainRetinue) captainSquads++; else regularSquads++; });
        });
        const totalSquads = regularSquads + captainSquads;
        const generalSalaries = this.calcGeneralSalaries();
        const navalUpkeep = this.navalFleetActive ? 45 : 0;
        const riverPortCount = this.navalFleetActive ? myCities.filter(c => this.isRiverPort(c.id)).length : 0;
        const riverTradeBonus = riverPortCount * 65;
        const goldUpkeep = Math.round((regularSquads * 42 + captainSquads * 22) * refUpkeepMult * gcUpkeepMult * horseUpkeepMult * mechUpkeepMult * lanDaUpkeepMult * tcBonus.upkeepMult * bmCourt.upkeepMult * alBonus.upkeepMult * courtUpkeepMult) + generalSalaries + navalUpkeep + (courtB.totalSalary || 0);
        const foodUpkeep = Math.round(totalSquads * 66 * sea.foodUpkeepMult * refWinterMult);
        const tribeTrib = this.getTribeTributeTotals ? this.getTribeTributeTotals() : { gold: 0, food: 0 };
        let minorGold = 0, minorFood = 0;
        if (typeof TW3KCommanderyEconomyV74 !== 'undefined' && typeof TW3KCommanderyEconomyV74.computeMinorSettlementYields === 'function') {
          const my = TW3KCommanderyEconomyV74.computeMinorSettlementYields(this.cities, pf);
          minorGold = my.gold || 0;
          minorFood = my.food || 0;
        } else {
          (this.cities || []).forEach(c => {
            (c.minorSettlements || []).forEach(m => {
              if (m && m.owner === pf) {
                const mult = Math.max(1, Number(m.tier) || 1);
                minorGold += (m.goldBonus || 0) * mult;
                minorFood += (m.foodBonus || 0) * mult;
              }
            });
          });
        }
        const finalGoldIn = goldIn + extraCountyGold + minorGold + riverTradeBonus + tribeTrib.gold;
        const finalFoodIn = foodIn + extraCountyFood + minorFood + tribeTrib.food;
        return { goldNet: finalGoldIn - goldUpkeep, foodNet: finalFoodIn - foodUpkeep, goldIn: finalGoldIn, foodIn: finalFoodIn, foodUpkeep, corruptionPct, corruptionRate: corruptionPct, minorGold, minorFood, resGoldBonus, resFoodBonus, tradeIncome, taxTier, generalSalaries };
      },

      moveArmyTo(army, targetCity) {
        const pf = this.playerFaction;
        const pName = FACTIONS[pf].shortName;
        if (typeof army.movesLeft !== 'number') army.movesLeft = army.moved ? 0 : 1;
        if (army.movesLeft <= 0) {
          this.log(`${army.name} đã hết lượt di chuyển trong lượt này.`, 'info');
          this.renderAll();
          return;
        }
        const enemyArmy = this.armies.find(a => a.faction !== pf && a.cityId === targetCity.id);
        const friendlyArmy = this.armies.find(a => a.faction === pf && a.cityId === targetCity.id && a.id !== army.id);

        if (friendlyArmy) {
          this.log(`Không thể dồn 2 quân đoàn ${pName} vào cùng ${targetCity.name}.`, 'info');
          this.renderAll();
          return;
        }

        const targetOwner = targetCity.owner;
        const defenderFaction = enemyArmy ? enemyArmy.faction : targetOwner;
        if (defenderFaction !== pf && this.diplo[defenderFaction] === 'ally') {
          const allyName = (FACTIONS[defenderFaction] || FACTIONS.TS).shortName;
          this.log(`${targetCity.name} thuộc đồng minh ${allyName}! Hãy phá minh trong Ngoại Giao nếu muốn tiến công.`, 'info');
          this.renderAll();
          return;
        }

        if (enemyArmy || targetOwner !== pf) {
          const st = army.stanceV64 || army.stance || 'normal';
          if (st === 'forced_march') {
            this.log(`Không thể công thành khi đang ở thế Cấp Hành.`, 'info');
            this.renderAll();
            return;
          }
          if (st === 'encampment' || st === 'encamp') {
            this.log(`Không thể công thành khi đang ở thế Hạ Trại.`, 'info');
            this.renderAll();
            return;
          }
          if (defenderFaction !== pf && defenderFaction !== 'REBEL' && this.diplo[defenderFaction] !== 'war') {
            this.declareWarOn(defenderFaction, false);
          }
          this.openSiegeChoiceModal(army, targetCity, defenderFaction, enemyArmy);
        } else {
          // If this army was besieging a city, lift its siege when moving away
          Object.keys(this.sieges || {}).forEach(cid => {
            if (this.sieges[cid]?.attackerArmyId === army.id) delete this.sieges[cid];
          });
          army.movesLeft = Math.max(0, army.movesLeft - 1);
          army.moved = (army.movesLeft <= 0);
          army.cityId = targetCity.id;
          this.selectedCityId = targetCity.id;
          this.log(`${army.name} hành quân tới đóng tại ${targetCity.name} (còn ${army.movesLeft} bước).`, 'bl');
          this.renderAll();
        }
      },

      collectReinforcements(targetCity, sideFaction, excludeArmyId) {
        const pf = this.playerFaction;
        const adjIds = new Set(targetCity.links || targetCity.neighbors || []);
        const besiegingArmyIds = new Set(Object.values(this.sieges || {}).map(s => s.attackerArmyId));
        const eligibleArmies = (this.armies || []).filter(a => {
          if (a.id === excludeArmyId) return false;
          if (besiegingArmyIds.has(a.id)) return false;
          if (!adjIds.has(a.cityId)) return false;
          if (a.faction === sideFaction) return true;
          if (sideFaction === pf && this.diplo[a.faction] === 'ally') return true;
          return false;
        });
        const reinfSquads = [];
        const sources = [];
        for (const a of eligibleArmies) {
          const fromCity = this.cities.find(c => c.id === a.cityId)?.name || a.cityId;
          const sorted = [...(a.squads || [])].sort((x, y) => (y.currentHp || 0) - (x.currentHp || 0));
          let added = 0;
          for (const sq of sorted) {
            if (reinfSquads.length >= 3) break;
            reinfSquads.push({
              ...sq,
              id: `reinf_${sq.id}_${reinfSquads.length}`,
              name: `[Viện] ${sq.name}`,
              isReinforcement: true,
              reinforceFrom: fromCity
            });
            added++;
          }
          if (added > 0) sources.push(`${a.name} (${fromCity}, +${added})`);
          if (reinfSquads.length >= 3) break;
        }
        return { squads: reinfSquads, sources };
      },

      openSiegeChoiceModal(army, targetCity, defenderFaction, enemyArmy) {
        const modal = document.getElementById('siegeChoiceModal');
        const body = document.getElementById('siegeChoiceBody');
        const btns = document.getElementById('siegeChoiceBtns');
        if (!modal || !body || !btns) {
          this.executeAssault(army, targetCity);
          return;
        }
        const pf = this.playerFaction;
        const defName = (FACTIONS[defenderFaction] || FACTIONS.BM).shortName;
        const blReinf = this.collectReinforcements(targetCity, pf, army.id);
        const bmReinf = isNight ? { squads: [], sources: [] } : this.collectReinforcements(targetCity, defenderFaction, enemyArmy?.id || null);
        const gpInfo = this.getGatePassInfo(targetCity);
        if (isNight) {
          this.log(`DẠ TẬP THÀNH CÔNG! Đêm tối che mắt thám báo — cắt đứt toàn bộ viện binh địch tại ${targetCity.name} và gây -15 sĩ khí!`, 'bl');
        }
        const curSiege = (this.sieges || {})[targetCity.id];

        body.innerHTML = `
          <div class="bg-[#f3ede0] p-2.5 rounded border border-[#d6cbb8] space-y-1.5">
            <div class="font-bold text-sm text-stone-900">${army.name} tiến đánh ${targetCity.name} (${defName})</div>
            <div class="text-[11px] text-stone-600">Tường thành cấp ${targetCity.wallLvl || 1} &bull; ${enemyArmy ? `Địch có ${enemyArmy.squads.length} đại đội chủ lực` : 'Quân đồn trú thủ thành'}</div>
            ${curSiege ? `<div class="text-[11px] font-bold text-amber-800">Đang bao vây lượt ${curSiege.turns}/${curSiege.maxTurns} (Địch hao hụt -${curSiege.starvationPct}% quân số)</div>` : ''}
            <div class="text-[11px] ${blReinf.squads.length ? 'text-emerald-800 font-semibold' : 'text-stone-500'}">
              Viện binh phe ta lân cận: ${blReinf.squads.length ? blReinf.sources.join(', ') : 'Không có quân đoàn gần kề'}
            </div>
            <div class="text-[11px] ${bmReinf.squads.length ? 'text-[#9b1c1c] font-semibold' : 'text-stone-500'}">
              Viện binh địch lân cận: ${bmReinf.squads.length ? bmReinf.sources.join(', ') : 'Địch bị cô lập (không có viện binh)'}
            </div>
          </div>
        `;
        btns.innerHTML = `
          <button type="button" id="siegeBattle3DBtn" class="w-full py-2 px-3 rounded bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold text-left">
            🔥 Đánh Trực Tiếp 3D — Chiến Trường 3D Tự Động
          </button>
          <button type="button" id="siegeAssaultBtn" class="w-full py-2 px-3 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] text-white text-xs font-bold text-left">
            1. Cường Công Ngay — Mở Sa Bàn công thành${blReinf.squads.length ? ` (kèm +${blReinf.squads.length} đạo viện binh)` : ''}
          </button>
          <button type="button" id="siegeNightBtn" class="w-full py-2 px-3 rounded bg-indigo-900 hover:bg-indigo-950 disabled:opacity-45 text-indigo-50 text-xs font-bold text-left" ${(!this.hasWaterGeneral(army) && !this.spyActiveForNextBattle) ? 'disabled' : ''}>
            2. 🌙 Dạ Tập (Chặn Viện Binh Địch &amp; -15 Sĩ Khí) — ${(this.hasWaterGeneral(army) || this.spyActiveForNextBattle) ? 'Sẵn sàng kích hoạt!' : 'Cần tướng hệ Thủy (Mưu Sĩ) hoặc Gián Điệp'}
          </button>
          <button type="button" id="siegeMaintainBtn" class="w-full py-2 px-3 rounded bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold text-left">
            3. Bao Vây Cắt Lương (${this.getGatePassInfo(targetCity)?.siegeMaxTurns || 3} Lượt) — Cắt đứt tiếp tế; đủ lượt thành tự đầu hàng!
          </button>
          <button type="button" id="siegeCancelBtn" class="w-full py-1.5 px-3 rounded bg-stone-200 hover:bg-stone-300 text-stone-800 text-xs font-semibold text-center">
            Rút Quân (Giữ nguyên vị trí)
          </button>
        `;
        const closeM = () => modal.classList.add('hidden');
        document.getElementById('siegeBattle3DBtn')?.addEventListener('click', () => {
          closeM();
          this.launchCampaignBattle3D(army, targetCity, { enemyArmy, defenderFaction, isAmbush: false });
        });
        document.getElementById('siegeAssaultBtn').addEventListener('click', () => {
          closeM();
          this.executeAssault(army, targetCity, { nightBattle: false });
        });
        document.getElementById('siegeNightBtn')?.addEventListener('click', () => {
          closeM();
          this.executeAssault(army, targetCity, { nightBattle: true });
        });
        document.getElementById('siegeMaintainBtn').addEventListener('click', () => {
          closeM();
          this.startSiege(army, targetCity, defenderFaction);
        });
        document.getElementById('siegeCancelBtn').addEventListener('click', closeM);
        modal.classList.remove('hidden');
      },

      startSiege(army, targetCity, defenderFaction) {
        const pf = this.playerFaction;
        const defFac = defenderFaction || targetCity.owner;
        if (defFac !== pf && this.diplo[defFac] !== 'war') {
          this.diplo[defFac] = 'war';
          if (defFac === 'LD') this.courtTrust = Math.max(0, this.courtTrust - 20);
        }
        if (!this.sieges) this.sieges = {};
        // Clear any old siege by this same army
        Object.keys(this.sieges).forEach(cid => {
          if (this.sieges[cid]?.attackerArmyId === army.id) delete this.sieges[cid];
        });
        const gp = this.getGatePassInfo(targetCity);
        this.sieges[targetCity.id] = {
          attackerArmyId: army.id,
          turns: 1,
          maxTurns: gp ? gp.siegeMaxTurns : 3,
          starvationPct: gp ? 10 : 18,
          buildPoints: 1,
          equipment: { ram: 0, tower: 0 }
        };
        army.movesLeft = Math.max(0, (typeof army.movesLeft === 'number' ? army.movesLeft : 1) - 1);
        army.moved = (army.movesLeft <= 0);
        this.selectedCityId = targetCity.id;
        SoundFX.playSiegeDrum();
        this.log(`BAO VÂY THÀNH TRÌ! ${army.name} đã phong tỏa chặt ${targetCity.name} (Lượt 1/3) — cắt đứt lương thảo, địch bắt đầu đói khát!`, 'bl');
        this.renderAll();
        return this.sieges[targetCity.id];
      },

      launchCampaignBattle3D(playerArmy, targetCity, opts = {}) {
        const pf = this.playerFaction;
        const enemyArmy = opts.enemyArmy || (this.armies || []).find(a => a.faction !== pf && a.cityId === targetCity?.id) || null;
        const defenderFaction = opts.defenderFaction || (enemyArmy ? enemyArmy.faction : targetCity?.owner);
        if (defenderFaction && defenderFaction !== pf && this.diplo[defenderFaction] !== 'war') {
          this.diplo[defenderFaction] = 'war';
          if (defenderFaction === 'LD') this.courtTrust = Math.max(0, this.courtTrust - 20);
        }
        if (playerArmy) {
          playerArmy.movesLeft = Math.max(0, (typeof playerArmy.movesLeft === 'number' ? playerArmy.movesLeft : 1) - 1);
          playerArmy.moved = (playerArmy.movesLeft <= 0);
        }
        const api = (typeof window !== 'undefined' && window.TW3KBattle3DV62) ? window.TW3KBattle3DV62 : (typeof TW3KBattle3DV62 !== 'undefined' ? TW3KBattle3DV62 : null);
        if (!api || typeof api.openArena !== 'function') return false;
        return api.openArena({
          playerArmy,
          enemyArmy,
          targetCity,
          isAmbush: Boolean(opts.isAmbush),
          playerStance: playerArmy?.stanceV64 || playerArmy?.stance || 'normal',
          enemyStance: enemyArmy?.stanceV64 || enemyArmy?.stance || 'normal',
          playerFaction: playerArmy?.faction || pf,
          enemyFaction: defenderFaction,
          attackerFaction: opts.attackerFaction || playerArmy?.faction || pf
        });
      },

      liftSiege(cityId) {
        if (!this.sieges || !this.sieges[cityId]) return false;
        const cName = this.cities.find(c => c.id === cityId)?.name || cityId;
        delete this.sieges[cityId];
        this.log(`Đã rút quân giải vây tại ${cName}.`, 'info');
        this.renderAll();
        return true;
      },

      buildSiegeEquipment(cityId, type) {
        const sg = (this.sieges || {})[cityId];
        if (!sg) return false;
        if (!sg.equipment) sg.equipment = { ram: 0, tower: 0 };
        if ((sg.buildPoints || 0) < 1 || this.gold < 40) return false;
        if (type !== 'ram' && type !== 'tower') return false;
        this.gold -= 40;
        sg.buildPoints -= 1;
        sg.equipment[type] = (sg.equipment[type] || 0) + 1;
        const label = type === 'ram' ? 'Xung Xa Công Cổng' : 'Tháp Công Thành';
        const cName = this.cities.find(c => c.id === cityId)?.name || cityId;
        SoundFX.playSiegeDrum();
        this.log(`KHÍ CỤ CÔNG THÀNH! Đã đóng xong 1 ${label} tại chiến hào ${cName} (-40 Bạc)!`, 'bl');
        this.renderAll();
        return true;
      },

      triggerAiSallyOut(cityId, atkArmy, defArmy) {
        const pf = this.playerFaction;
        const city = this.cities.find(c => c.id === cityId);
        if (!city || !atkArmy || !defArmy) return false;
        delete this.sieges[cityId];
        const defName = (FACTIONS[defArmy.faction] || FACTIONS.BM).shortName;
        this.log(`ĐỊCH PHÁ VÂY (SALLY OUT)! ${defArmy.name} (${defName}) tại ${city.name} không chịu ngồi chờ chết đói, mở cổng liều chết phản kích ngoài thành!`, 'bm');
        SoundFX.playReinforcementHorn();
        App.launchCampaignBattle({
          turn: this.turn,
          title: `Phá Vây Ngoài Thành ${city.name}`,
          playerFaction: pf,
          attackerFaction: defArmy.faction,
          enemyFaction: defArmy.faction,
          blArmyId: atkArmy.id,
          bmArmyId: defArmy.id,
          cityId: city.id,
          weather: this.getSeason().weather,
          terrains: CITY_TERRAINS.river_ford || CITY_TERRAINS.hill_fort,
          spyDebuff: true,
          sallyOut: true,
          blSquads: this.enrichSquadsForBattle(atkArmy.squads),
          bmSquads: defArmy.squads.map(sq => ({ ...sq }))
        });
        return true;
      },

      executeAssault(army, targetCity, opts = {}) {
        const isNight = Boolean(opts.nightBattle);
        const pf = this.playerFaction;
        const enemyArmy = this.armies.find(a => a.faction !== pf && a.cityId === targetCity.id);
        const defenderFaction = enemyArmy ? enemyArmy.faction : targetCity.owner;
        if (defenderFaction !== pf && this.diplo[defenderFaction] !== 'war') {
          this.diplo[defenderFaction] = 'war';
          if (defenderFaction === 'LD') this.courtTrust = Math.max(0, this.courtTrust - 20);
        }
        army.movesLeft = Math.max(0, (typeof army.movesLeft === 'number' ? army.movesLeft : 1) - 1);
        army.moved = (army.movesLeft <= 0);
        const defName = (FACTIONS[defenderFaction] || FACTIONS.BM).shortName;
        const activeSiege = (this.sieges || {})[targetCity.id];
        const starveMult = activeSiege ? Math.max(0.4, 1 - (activeSiege.starvationPct || 0) / 100) : 1.0;

        let bmSquads = (enemyArmy
          ? enemyArmy.squads.map(sq => ({ ...sq }))
          : this.createGarrisonSquads(targetCity)
        ).map(sq => ({
          ...sq,
          currentHp: Math.max(80, Math.round((sq.currentHp || 1000) * starveMult))
        }));

        const blReinf = this.collectReinforcements(targetCity, pf, army.id);
        const bmReinf = this.collectReinforcements(targetCity, defenderFaction, enemyArmy?.id || null);
        const equipSquads = [];
        if (activeSiege?.equipment?.ram > 0) {
          equipSquads.push({
            id: `eq_ram_${targetCity.id}`, name: `[Khí Cụ] Xung Xa x${activeSiege.equipment.ram}`,
            type: 'siege', general: 'none', gambit: 'charge',
            currentHp: 1200 + activeSiege.equipment.ram * 220, countScale: 1.0 + activeSiege.equipment.ram * 0.15
          });
        }
        if (activeSiege?.equipment?.tower > 0) {
          equipSquads.push({
            id: `eq_tower_${targetCity.id}`, name: `[Khí Cụ] Tháp Công Thành x${activeSiege.equipment.tower}`,
            type: 'infantry', general: 'none', gambit: 'charge',
            currentHp: 1350 + activeSiege.equipment.tower * 250, countScale: 1.1 + activeSiege.equipment.tower * 0.15
          });
        }
        const blSquads = [...this.enrichSquadsForBattle(army.squads), ...this.enrichSquadsForBattle(blReinf.squads), ...equipSquads];
        bmSquads = [...bmSquads, ...bmReinf.squads];

        if (activeSiege) {
          this.log(`CÔNG PHÁ THÀNH ĐÓI! ${targetCity.name} bị vây ${activeSiege.turns} lượt, thủ quân hao -${activeSiege.starvationPct}% sức chiến đấu!`, 'bl');
          delete this.sieges[targetCity.id];
        }
        if (blReinf.squads.length) {
          this.log(`VIỆN BINH PHE TA! +${blReinf.squads.length} đạo quân chi viện từ ${blReinf.sources.join(', ')}!`, 'bl');
        }
        if (bmReinf.squads.length) {
          this.log(`VIỆN BINH ĐỊCH! +${bmReinf.squads.length} đạo quân địch kéo tới từ ${bmReinf.sources.join(', ')}!`, 'bm');
        }

        const reinfTag = (blReinf.squads.length || bmReinf.squads.length) ? ` [Viện +${blReinf.squads.length}/+${bmReinf.squads.length}]` : '';
        this.log(`${army.name} tiến đánh ${targetCity.name} (${defName})!`, 'bl');
        if (blReinf.squads.length || bmReinf.squads.length) SoundFX.playReinforcementHorn();
        else SoundFX.playSiegeDrum();
        App.launchCampaignBattle({
          turn: this.turn,
          title: `Công chiếm ${targetCity.name}${reinfTag}`,
          playerFaction: pf,
          attackerFaction: pf,
          enemyFaction: defenderFaction,
          blArmyId: army.id,
          bmArmyId: enemyArmy ? enemyArmy.id : null,
          cityId: targetCity.id,
          weather: this.getSeason().weather,
          terrains: gpInfo ? CITY_TERRAINS.capital_siege : (CITY_TERRAINS[targetCity.terrainKey] || CITY_TERRAINS.hill_fort),
          nightBattle: isNight,
          gatePassBonus: gpInfo ? gpInfo.defBonus : 0,
          spyDebuff: this.spyActiveForNextBattle || Boolean(activeSiege),
          blSquads,
          bmSquads
        });
        this.spyActiveForNextBattle = false;
      },

      createGarrisonSquads(city) {
        const lvl = city.barrackLvl || 1;
        return [
          { id: `gar_${city.id}_1`, name: `Thủ Thành Bộ Binh (${city.name})`, type: 'infantry', general: 'none', gambit: 'hold', currentHp: 1100 + lvl * 200, countScale: 0.9 + lvl * 0.1 },
          { id: `gar_${city.id}_2`, name: `Thủ Thành Trường Mâu`, type: 'spear', general: 'none', gambit: 'hold', currentHp: 1050 + lvl * 180, countScale: 0.9 + lvl * 0.1 },
          { id: `gar_${city.id}_3`, name: `Cung Thủ Mặt Thành`, type: 'archer', general: 'none', gambit: 'hold', currentHp: 750 + lvl * 120, countScale: 0.9 + lvl * 0.1 }
        ];
      },

      applyBattleOutcome(ctx, battle) {
        const blArmy = this.armies.find(a => a.id === ctx.blArmyId);
        const bmArmy = ctx.bmArmyId ? this.armies.find(a => a.id === ctx.bmArmyId) : null;
        const city = this.cities.find(c => c.id === ctx.cityId);

        if (blArmy) {
          blArmy.squads = blArmy.squads
            .map(sq => {
              const u = battle.units.find(x => x.id === sq.id);
              if (!u || u.hp <= 40) return null;
              return { ...sq, currentHp: u.hp, general: u.general, gambit: u.gambit };
            })
            .filter(Boolean);
        }

        if (bmArmy) {
          bmArmy.squads = bmArmy.squads
            .map(sq => {
              const u = battle.units.find(x => x.id === sq.id);
              if (!u || u.hp <= 40) return null;
              return { ...sq, currentHp: u.hp };
            })
            .filter(Boolean);
        }

        const pf = this.playerFaction;
        const pName = FACTIONS[pf].shortName;
        const ef = ctx.enemyFaction || (bmArmy ? bmArmy.faction : 'BM');
        const eName = (FACTIONS[ef] || FACTIONS.BM).shortName;

        const enemyGenIds = (bmArmy && bmArmy.squads ? bmArmy.squads : [])
          .map(sq => sq.general)
          .filter(gid => gid && gid !== 'none' && GENERALS[gid]);
        if (battle.winner === 'BL') {
          if (bmArmy) {
            this.armies = this.armies.filter(a => a.id !== bmArmy.id);
          }
          if (enemyGenIds.length > 0 && (ctx.forceCapture || Math.random() < 0.65)) {
            const capGen = enemyGenIds[0];
            this.triggerCaptiveDecision(capGen, ef, !ctx.headless);
          }
          if (city.owner !== pf) {
            const prevOwner = city.owner;
            city.owner = pf;
            this.ensureCityFields(city);
            city.publicOrder = 42;
            this.gold += 220;
            this.log(`ĐẠI THẮNG! ${pName} hạ thành ${city.name} (+220 Bạc chiến lợi phẩm)!`, 'bl');
            this.checkImperialSealTransfer(city, pf, prevOwner);
            if (this.mercenaryContract && this.mercenaryContract.target === prevOwner) {
              this.completeMercenaryContract(city.name);
            }
          } else {
            this.log(`THỦ THÀNH THÀNH CÔNG! Quân ${pName} đẩy lùi ${eName} tại ${city.name}!`, 'bl');
          }
          if (blArmy && blArmy.squads.length > 0) {
            blArmy.cityId = city.id;
            this.selectedCityId = city.id;
            this.selectedArmyId = blArmy.id;
          }
        } else {
          if (ctx.attackerFaction !== pf) {
            const prevOwner = city.owner;
            city.owner = ef;
            if (bmArmy && bmArmy.squads.length > 0) bmArmy.cityId = city.id;
            this.log(`THẤT THỦ! ${city.name} đã rơi vào tay ${eName}!`, 'bm');
            this.checkImperialSealTransfer(city, ef, prevOwner);
          } else {
            this.log(`Công thành ${city.name} thất bại! Quân ${pName} rút lui bảo toàn lực lượng.`, 'bm');
          }
        }

        // Award General XP, Level-up, Satisfaction & Thần Binh loot (Giai đoạn 8)
        if (blArmy) {
          const won = battle.winner === 'BL';
          const xpGain = Math.round((won ? 70 : 30) * (this.unlockedReforms.includes('kiem_dao') ? 1.5 : 1.0));
          const satDelta = won ? 6 : -8;
          for (const sq of blArmy.squads) {
            if (!sq.general || sq.general === 'none') continue;
            const st = this.getGenStat(sq.general);
            st.xp += xpGain;
            st.satisfaction = Math.max(0, Math.min(100, st.satisfaction + satDelta));
            while (st.level < 10 && st.xp >= st.level * 100) {
              st.xp -= st.level * 100;
              st.level++;
              st.satisfaction = Math.min(100, st.satisfaction + 10);
              const gName = GENERALS[sq.general]?.name || sq.general;
              this.log(`THĂNG CẤP! ${gName} đạt Cấp ${st.level} (+3 Vũ Lực, +3 Thống Soái, +10 Hài Lòng)!`, 'bl');
            }
          }
          this.turnHadBattle = true;
          if (won) this.stokeMomentum(2);
          if (won) {
            const pfWin = this.playerFaction;
            const resWin = this.getOwnedResources(pfWin);
            const dropRate = Math.min(0.90, 0.45 + (resWin.sword_tomb || 0) * 0.18);
            const unowned = Object.keys(ANCILLARIES).filter(id => !this.ownedItems.includes(id));
            if (unowned.length > 0 && Math.random() < dropRate) {
              const dropId = unowned[Math.floor(Math.random() * unowned.length)];
              this.ownedItems.push(dropId);
              this.log(`CHIẾN LỢI PHẨM THẦN BINH! Thu được ${ANCILLARIES[dropId].name} (${ANCILLARIES[dropId].desc}) — trang bị trong Giang Hồ & Triều Chính!`, 'bl');
            }
            const winGain = pfWin === 'BM' ? 18 : 12;
            this.adjustFactionMeter(winGain, 'Đại thắng trên sa bàn');
            if (pfWin === 'BM' && (this.factionMeter || 0) >= 75) {
              this.gold += 95;
              this.log('NAM HẠ CUỒNG TRIỀU: Kỵ binh Bắc Mãng thu thêm +95 Bạc chiến lợi phẩm!', 'bl');
            }
          } else {
            this.adjustFactionMeter(-10, 'Thất bại trên sa bàn');
          }
          // Dynamic Guanxi (Kim Lan Chi Giao after 2 victories together) & Prisoner Capture (Giai đoạn 13)
          if (won) {
            this.battlesWon = (this.battlesWon || 0) + 1;
            const genIds = [...new Set(blArmy.squads.map(s => s.general).filter(g => g && g !== 'none'))];
            for (let i = 0; i < genIds.length; i++) {
              for (let j = i + 1; j < genIds.length; j++) {
                const pairKey = [genIds[i], genIds[j]].sort().join('::');
                this.battlePairCounts[pairKey] = (this.battlePairCounts[pairKey] || 0) + 1;
                if (this.battlePairCounts[pairKey] === 2 && !this.dynamicBonds.some(b => b.key === pairKey)) {
                  const n1 = GENERALS[genIds[i]]?.name || genIds[i];
                  const n2 = GENERALS[genIds[j]]?.name || genIds[j];
                  this.dynamicBonds.push({ key: pairKey, g1: genIds[i], g2: genIds[j], type: 'sworn', label: `${n1} × ${n2}: Kim Lan Chi Giao (+10% công & +10 sĩ khí)` });
                  this.log(`QUAN HỆ VÕNG ĐỘNG! ${n1} và ${n2} vào sinh ra tử, kết nghĩa Kim Lan Chi Giao!`, 'bl');
                }
              }
            }
            const enemyGens = [...new Set((battle.units || []).filter(u => u.faction !== 'BL' && u.general && u.general !== 'none').map(u => u.general))];
            enemyGens.forEach(egId => this.recordMasterDefeat(egId));
            const mbLoot = this.getMartialBoardBonuses().lootGold || 0;
            if (mbLoot > 0) {
              this.gold += mbLoot;
              this.log(`VÕ BÌNH CHIẾN LỢI: Thu thêm +${mbLoot} Bạc từ danh hiệu Lang Vương!`, 'bl');
            }
            const capturable = enemyGens.filter(g => !this.recruitedGuests.includes(g));
            if (capturable.length > 0 && Math.random() < 0.65) {
              const capId = capturable[Math.floor(Math.random() * capturable.length)];
              this.openPrisonerModal(capId, battle.defenderFaction || 'BM');
            }
          }
        }

        this.armies = this.armies.filter(a => a.squads.length > 0);
        this.checkCampaignEnd();
        this.renderAll();
      },

      endTurn() {
        if (this.finished) return;

        const eco = this.calcEconomy();
        this.corruptionRate = eco.corruptionPct;
        if (typeof TW3KCommanderyEconomyV74 !== 'undefined' && typeof TW3KCommanderyEconomyV74.syncCampaignEconomyTurn === 'function') {
          TW3KCommanderyEconomyV74.syncCampaignEconomyTurn(this, eco);
        }
        this.gold = Math.max(0, this.gold + eco.goldNet);
        this.food = Math.max(0, this.food + eco.foodNet);

        const pf = this.playerFaction;
        const pName = FACTIONS[pf]?.shortName || pf;
        const isFamine = this.food <= 0;
        if (isFamine) {
          this.log(`NẠN ĐÓI HOÀNH HÀNH! Kho lương cạn kiệt khiến Dân Tâm toàn quốc tụt -15, quân đoàn ngừng hồi quân và hao hụt 12% quân số!`, 'bm');
          for (const c of this.cities) {
            if (c.owner === pf) {
              this.ensureCityFields(c);
              c.publicOrder = Math.max(0, c.publicOrder - 15);
            }
          }
          for (const a of this.armies) {
            if (a.faction === pf) {
              for (const sq of a.squads) {
                sq.currentHp = Math.max(120, Math.round(sq.currentHp * 0.88));
              }
            }
          }
        }

        // Local Military Supplies per Army (0-100) (Giai đoạn 16)
        const seaSup = this.getSeason();
        const isWintSup = seaSup.id === 'winter';
        const refSupSave = (this.unlockedReforms || []).includes('thuy_loi') ? 5 : 0;
        const besiegingIds = new Set(Object.values(this.sieges || {}).map(s => s.attackerArmyId));
        (this.armies || []).filter(a => a.faction === pf).forEach(a => {
          if (typeof a.supplies !== 'number') a.supplies = 100;
          const curCity = this.cities.find(c => c.id === a.cityId);
          const inFriendly = curCity && (curCity.owner === pf || this.diplo[curCity.owner] === 'ally') && !besiegingIds.has(a.id);
          const resSup = this.getOwnedResources(pf);
          const grainSupBonus = (resSup.grain || 0) * 6 + (this.getMartialBoardBonuses().supplyBonus || 0) + (this.getJuBeiFourGatesStatus(pf).supplyBonus || 0);
          const bmStarveExtra = (pf === 'BM' && (this.factionMeter || 0) < 40) ? 5 : 0;
          if (inFriendly) {
            a.supplies = Math.min(100, a.supplies + 25 + grainSupBonus);
          } else if (this.lootSuppliesMode) {
            a.supplies = Math.min(100, a.supplies + 20);
            const lootGold = (this.banditNetworkUnlocked || []).includes('on_hoa_moc_kiem') ? 75 : 65;
            this.gold += lootGold;
            this.imperialFavor = Math.max(0, (this.imperialFavor ?? 62) - 5);
            this.log(`DU HIỆP CƯỚP LƯƠNG! ${a.name} tự cấp +20 Quân Lương & +${lootGold} Bạc trên đất địch (-5 Uy Nghi).`, 'bl');
          } else {
            const winterNodeSave = (isWintSup && (this.banditNetworkUnlocked || []).includes('hong_tay_tuong_vo_dang')) ? 4 : 0;
            const drain = Math.max(8, (isWintSup ? 28 : 18) - refSupSave - winterNodeSave + bmStarveExtra);
            a.supplies = Math.max(0, a.supplies - drain);
            if (a.supplies <= 20) {
              (a.squads || []).forEach(sq => { sq.currentHp = Math.max(100, Math.round(sq.currentHp * 0.88)); });
              this.log(`THIẾU QUÂN LƯƠNG! ${a.name} còn ${a.supplies}/100 lương thảo, hao hụt 12% quân số!`, 'bm');
            }
          }
        });

        // Multi-Turn Siege Starvation & Surrender Tick (Giai đoạn 15)
        if (this.sieges) {
          for (const [cid, sg] of Object.entries({ ...this.sieges })) {
            const city = this.cities.find(c => c.id === cid);
            const atkArmy = this.armies.find(a => a.id === sg.attackerArmyId && a.faction === pf);
            if (!city || !atkArmy || city.owner === pf) {
              delete this.sieges[cid];
              continue;
            }
            sg.turns = (sg.turns || 1) + 1;
            sg.buildPoints = (sg.buildPoints || 0) + 1;
            sg.starvationPct = Math.min(60, sg.turns * 18);
            const defArmy = this.armies.find(a => a.faction !== pf && a.cityId === cid);
            if (defArmy) {
              defArmy.squads.forEach(sq => {
                sq.currentHp = Math.max(80, Math.round(sq.currentHp * 0.82));
              });
            }
            if (sg.turns >= (sg.maxTurns || 3)) {
              const prevOwner = city.owner;
              city.owner = pf;
              atkArmy.cityId = city.id;
              if (defArmy) this.armies = this.armies.filter(a => a.id !== defArmy.id);
              delete this.sieges[cid];
              this.log(`ĐẦU HÀNG DO CẠN LƯƠNG! ${city.name} bị vây trọn 3 lượt, thủ quân đói khát mở cổng quy hàng ${atkArmy.name}!`, 'bl');
              this.checkImperialSealTransfer(city, pf, prevOwner);
              this.checkCampaignEnd();
            } else {
              this.log(`BAO VÂY ${city.name} (Lượt ${sg.turns}/${sg.maxTurns || 3}): Địch hao -${sg.starvationPct}% quân số (+1 điểm đóng Khí Cụ)!`, 'bl');
              if (sg.turns === 2 && defArmy && !this.finished) {
                const defHp = (defArmy.squads || []).reduce((s, sq) => s + (sq.currentHp || 0), 0);
                const atkHp = (atkArmy.squads || []).reduce((s, sq) => s + (sq.currentHp || 0), 0);
                if (defHp >= atkHp * 0.55 && Math.random() < 0.45) {
                  this.triggerAiSallyOut(cid, atkArmy, defArmy);
                  break;
                }
              }
            }
          }
        }

        // Phase 31: Restoration Fervour Spread Tick
        for (const c of (this.cities || [])) {
          if ((c.restorationFervour || 0) >= 40) {
            this.ensureCityFields(c);
            c.publicOrder = Math.max(0, c.publicOrder - 6);
            (c.links || []).forEach(lid => {
              const nb = this.cities.find(x => x.id === lid);
              if (nb && nb.owner !== pf) nb.restorationFervour = Math.min(100, (nb.restorationFervour || 0) + 10);
            });
          }
        }

        // Phase 30: Stolen Tiger Tally Crisis trigger on Turn 8
        if (this.turn === 8 && this.stolenTally && !this.stolenTally.active && !this.stolenTally.resolved) {
          this.triggerStolenTallyCrisis();
        }

        // Phase 39: Momentum Peace-Streak Decay & Reckless Luck Clock Tick
        if (!this.turnHadBattle) {
          this.peaceStreak = (this.peaceStreak || 0) + 1;
          if (this.peaceStreak >= 2) {
            const decay = this.peaceStreak >= 3 ? 3 : 2;
            this.momentum = Math.max(0, (this.momentum ?? 3) - decay);
          }
        } else {
          this.peaceStreak = 0;
        }
        this.recklessLuck = Math.max(0, (this.recklessLuck ?? 65) - 4);

        // Phase 38: Mercenary Contract Countdown Tick
        if (this.mercenaryContract) {
          this.mercenaryContract.turnsLeft = (this.mercenaryContract.turnsLeft || 1) - 1;
          if (this.mercenaryContract.turnsLeft <= 0) {
            this.log(`HỢP ĐỒNG ĐÁNH THUÊ HẾT HẠN: Hợp đồng với ${FACTIONS[this.mercenaryContract.employer]?.shortName || this.mercenaryContract.employer} đã kết thúc.`, 'bm');
            this.mercenaryContract = null;
          }
        }

        // Phase 37: Lý Thuần Cương Phá Giáp Cooldown Tick
        if ((this.swordBreachCd || 0) > 0) this.swordBreachCd--;

        // Phase 35: Lò Rèn Kiếm Trủng Cooldown Tick
        if ((this.forgeCooldown || 0) > 0) this.forgeCooldown--;

        // Phase 34: Scheme Points Regen & Active Schemes Tick
        this.schemeUsedThisTurn = false;
        this.schemePoints = Math.min(100, (this.schemePoints ?? 35) + 6);
        if (Array.isArray(this.activeSchemes) && this.activeSchemes.length) {
          this.activeSchemes = this.activeSchemes.filter(sc => {
            sc.turnsLeft = (sc.turnsLeft || 1) - 1;
            return sc.turnsLeft > 0;
          });
        }

        // Phase 33: Enemy of the Han Edict & Cooldown Tick
        if (this.enemyOfHan) {
          if ((this.enemyOfHan.turnsLeft || 0) > 0) {
            this.enemyOfHan.turnsLeft--;
            if (this.enemyOfHan.turnsLeft <= 0) this.enemyOfHan.target = null;
          }
          if ((this.enemyOfHan.cooldown || 0) > 0) {
            this.enemyOfHan.cooldown--;
          }
        }

        // Phase 28: Per-Turn Diplomacy Deals & NAP Countdown
        if (this.perTurnDeals && this.perTurnDeals.length) {
          this.perTurnDeals = this.perTurnDeals.filter(d => {
            if (this.diplo[d.partnerId] === 'war') return false;
            d.turnsLeft = (d.turnsLeft || 1) - 1;
            if (d.turnsLeft <= 0) {
              this.log(`Hiệp ước định kỳ [${d.label || d.partnerId}] đã mãn hạn.`, 'info');
              return false;
            }
            return true;
          });
        }
        if (this.nonAggressionPacts) {
          for (const fid of Object.keys(this.nonAggressionPacts)) {
            if (this.diplo[fid] === 'war' || this.nonAggressionPacts[fid] <= 1) delete this.nonAggressionPacts[fid];
            else this.nonAggressionPacts[fid]--;
          }
        }

        // Phase 27: 5-Tier Tax Public Order Tick
        {
          const tTier = this.getTaxTier();
          if (tTier && tTier.poDelta !== 0) {
            this.cities.filter(c => c.owner === pf).forEach(c => {
              this.ensureCityFields(c);
              c.publicOrder = Math.max(0, Math.min(100, c.publicOrder + tTier.poDelta));
              if (c.publicOrder <= 15 && tTier.poDelta < 0) {
                this.log(`DÂN BIẾN TẠI ${c.name}! Sưu cao thuế nặng khiến Dân Tâm tụt xuống ${c.publicOrder}/100!`, 'bm');
              }
            });
          }
        }

        // Phase 20: Asymmetric Faction Meter Turn Tick
        {
          const fTierTurn = this.getFactionMechanicTier(pf);
          if (fTierTurn?.trustDelta) {
            this.courtTrust = Math.max(0, Math.min(100, (this.courtTrust || 60) + fTierTurn.trustDelta));
          }
          if (fTierTurn?.poDelta) {
            this.cities.filter(c => c.owner === pf).forEach(c => {
              this.ensureCityFields(c);
              c.publicOrder = Math.max(0, Math.min(100, c.publicOrder + fTierTurn.poDelta));
            });
          }
          const hasSiege = Object.keys(this.sieges || {}).length > 0;
          if (pf === 'BL') {
            this.adjustFactionMeter(-3, '');
          } else if (pf === 'LD') {
            const holdsThaiAn = this.cities.some(c => c.id === 'thaian' && c.owner === 'LD');
            this.adjustFactionMeter(holdsThaiAn ? 4 : -5, '');
          } else if (pf === 'BM') {
            if (hasSiege) this.adjustFactionMeter(8, 'Bao vây thành trì kích thích Huyết Khí');
            else if (!this.turnHadBattle) this.adjustFactionMeter(-6, 'Hòa bình kéo dài khiến Thảo Nguyên dao động');
          } else if (pf === 'TS') {
            const myC = this.cities.filter(c => c.owner === 'TS');
            const avgPo = myC.length ? myC.reduce((s, c) => s + (c.publicOrder || 70), 0) / myC.length : 70;
            this.adjustFactionMeter(avgPo >= 70 ? 3 : -3, '');
          } else {
            const allyCnt = Object.values(this.diplo || {}).filter(v => v === 'ally').length;
            this.adjustFactionMeter(allyCnt > 0 ? 3 : -2, '');
          }
          this.turnHadBattle = false;
        }

        // Population growth & Administrator Public Order bonus (Giai đoạn 14)
        const seaNow = this.getSeason();
        const adminsNow = this.courtPositions?.administrators || {};
        this.cities.forEach(c => {
          this.ensureCityFields(c);
          const hasAdmin = c.owner === pf && Boolean(adminsNow[c.id]);
          const growthRate = c.publicOrder < 30 ? -0.02 : (0.024 + ((c.farmLvl || 1) - 1) * 0.014 + (hasAdmin ? 0.012 : 0)) * (seaNow.id === 'winter' ? 0.45 : 1.0);
          c.population = Math.max(30000, Math.min(450000, Math.round(c.population * (1 + growthRate))));
          if (hasAdmin) c.publicOrder = Math.min(100, c.publicOrder + 6);
          else if (c.population > 180000) c.publicOrder = Math.max(0, c.publicOrder - 4);
        });

        this.turn++;
        this.processAgingAndSuccession();
        this.spyUsedThisTurn = false;
        (this.spies || []).forEach(sp => {
          const isCunning = this.getGeneralTraits(sp.generalId).includes('cunning');
          sp.network = Math.min(100, sp.network + (isCunning ? 35 : 25));
          sp.cover = Math.min(100, sp.cover + 10);
        });
        this.diploCooldown = {};
        const sea = this.getSeason();
        this.processAssignmentsTurn();
        this.processMusteringTurn();
        if ((this.councilCorrBuffTurns || 0) > 0) this.councilCorrBuffTurns--;
        // Phase 22: Tam Giáo & Imperial Favor Turn Tick
        if ((this.sectInfluence?.long_ho || 0) >= 60) {
          this.imperialFavor = Math.min(100, (this.imperialFavor ?? 62) + 4);
          this.cities.filter(c => c.owner === pf).forEach(c => { this.ensureCityFields(c); c.publicOrder = Math.min(100, c.publicOrder + 4); });
        }
        if ((this.sectInfluence?.lan_da || 0) >= 60) {
          this.armies.filter(a => a.faction === pf).forEach(a => { a.supplies = Math.min(100, (a.supplies ?? 100) + 10); });
        }
        if (pf !== 'LD' && this.diplo?.LD === 'war') {
          this.imperialFavor = Math.max(0, (this.imperialFavor ?? 62) - 4);
        }
        if (!this.juBeiTriggered && (this.turn >= 10 || this.cities.filter(c => c.owner === pf).length >= 6)) {
          this.triggerJuBeiCrisis();
        }
        if (sea.id === 'spring') {
          this.reformPoints++;
          this.generateSpringCouncil();
          this.log('Mùa Xuân sang năm mới: nhận +1 Điểm Quốc Sách & triệu tập Hội Đồng Triều Chính Mùa Xuân!', 'bl');
        }
        // Update Public Order (Trị An) for player cities (includes war exhaustion)
        const activeWarCount = Object.entries(this.diplo || {}).filter(([f, st]) => f !== pf && st === 'war' && this.cities.some(ct => ct.owner === f)).length;
        const warExhaustion = Math.min(6, activeWarCount * 2);
        const diffCfgTurn = this.getDifficultyConfig();
        const prevSeasonId = (this.turn > 1) ? ['spring', 'summer', 'autumn', 'winter'][(this.turn - 2) % 4] : sea.id;
        if (sea.id !== prevSeasonId && typeof TW3KAudioMixerV94 !== 'undefined' && typeof TW3KAudioMixerV94.playEventCue === 'function') {
          try { TW3KAudioMixerV94.playEventCue('season_change'); } catch (_) {}
        }
        for (const c of this.cities) {
          if (c.owner !== pf) continue;
          this.ensureCityFields(c);
          const hasGarrison = this.armies.some(a => a.faction === pf && a.cityId === c.id);
          const delta = 1 + (c.wallLvl - 1) * 4 + (c.postLvl - 1) * 3 + (hasGarrison ? 6 : 0) + (this.unlockedReforms.includes('thuong_dao') ? 4 : 0) - (sea.id === 'winter' ? 4 : 0) - warExhaustion + (diffCfgTurn.playerPoDelta || 0);
          c.publicOrder = Math.max(0, Math.min(100, c.publicOrder + delta));
          if (c.publicOrder < 25) {
            this.gold = Math.max(0, this.gold - 100);
            this.food = Math.max(0, this.food - 80);
            this.log(`BẤT ỔN TRỊ AN tại ${c.name} (${c.publicOrder}/100)! Hao hụt -100 Bạc, -80 Lương — hãy nâng Tường Thành/Dịch Trạm hoặc đóng quân!`, 'bm');
          }
        }
        // Real Rebellion Spawn: any city with publicOrder < 20 spawns a live REBEL army
        for (const c of this.cities) {
          this.ensureCityFields(c);
          if (c.publicOrder < 20 && c.owner !== 'REBEL') {
            const hasRebel = this.armies.some(a => a.faction === 'REBEL' && (a.targetCityId === c.id || a.cityId === c.id));
            if (!hasRebel) {
              const rebelArmy = {
                id: `army_rebel_${c.id}_${this.turn}`,
                name: `Quân Khởi Nghĩa ${c.name}`,
                faction: 'REBEL',
                cityId: c.id,
                targetCityId: c.id,
                spawnTurn: this.turn,
                moved: true,
                movesLeft: 0,
                stance: 'march',
                squads: [
                  { id: `reb_sq1_${c.id}_${this.turn}`, name: 'Nghĩa Binh Đao Khiên', type: 'infantry', general: 'none', gambit: 'charge', currentHp: 900, countScale: 0.9 },
                  { id: `reb_sq2_${c.id}_${this.turn}`, name: 'Nghĩa Binh Trường Thương', type: 'spear', general: 'none', gambit: 'hold', currentHp: 850, countScale: 0.85 },
                  { id: `reb_sq3_${c.id}_${this.turn}`, name: 'Nghĩa Binh Cung Thủ', type: 'archer', general: 'none', gambit: 'hold', currentHp: 620, countScale: 0.8 }
                ]
              };
              this.armies.push(rebelArmy);
              c.publicOrder = Math.min(100, c.publicOrder + 18);
              this.log(`🔥 NỔI LOẠN TẠI ${c.name}! Dân Tâm tụt dưới 20% — Đạo [${rebelArmy.name}] đã nổi dậy sát thành và sẽ công kích ở lượt sau!`, 'bm');
              if (typeof TW3KAudioMixerV94 !== 'undefined' && typeof TW3KAudioMixerV94.playEventCue === 'function') {
                try { TW3KAudioMixerV94.playEventCue('rebellion'); } catch (_) {}
              }
            }
          }
        }
        for (const a of this.armies) {
          const st = a.stanceV64 || a.stance || 'normal';
          a.movesLeft = (st === 'forced_march') ? 2 : ((st === 'encampment' || st === 'encamp') ? 0 : 1);
          a.moved = (a.movesLeft <= 0);
          if (a.faction === pf && isFamine) continue;
          const curC = this.cities.find(c => c.id === a.cityId);
          if (curC && curC.owner === a.faction) {
            const tiersV61 = (typeof window !== 'undefined' && window.TW3KDiploCivicV61?.getCityTiers) ? window.TW3KDiploCivicV61.getCityTiers()?.[curC.id] : null;
            const milTier = tiersV61
              ? Math.max(0, ((tiersV61.military || 1) - 1) + ((tiersV61.fortress || 1) - 1))
              : Math.max(0, ((curC.barrackLvl || 1) - 1) + ((curC.wallLvl || 1) - 1));
            const encampBonus = (st === 'encampment' || st === 'encamp' || st === 'fortify') ? 0.08 : 0;
            const foodBonus = (a.faction === pf ? (this.food > 0) : true) ? 0.05 : 0;
            const repRate = 0.12 + milTier * 0.04 + encampBonus + foodBonus;
            let allFull = true;
            for (const sq of (a.squads || [])) {
              const maxH = Math.round((UNIT_TYPES[sq.type]?.maxHp || 1000) * (sq.countScale || 1));
              sq.currentHp = Math.min(maxH, Math.round((sq.currentHp || 0) + maxH * repRate));
              if (sq.currentHp >= maxH) {
                sq.mustering = false;
                sq.musteringTurns = 0;
              } else {
                allFull = false;
              }
            }
            if (allFull) a.mustering = false;
          } else if (curC && curC.owner !== a.faction && sea.id === 'winter' && (a.supplies ?? 100) < 25) {
            for (const sq of (a.squads || [])) {
              const maxH = Math.round((UNIT_TYPES[sq.type]?.maxHp || 1000) * (sq.countScale || 1));
              const floorHp = Math.max(1, Math.round(maxH * 0.10));
              sq.currentHp = Math.max(floorHp, Math.round((sq.currentHp || maxH) * 0.92));
            }
            this.log(`HAO HỤT MÙA ĐÔNG: ${a.name} đóng trên lãnh thổ địch với quân lương thấp (${Math.round(a.supplies ?? 0)}/100), hao hụt -8% quân số!`, 'bm');
          }
        }

        this.log(`Sang Năm ${this.getYear()} — ${sea.name}. ${sea.rule}`, 'info');

        // Rebel Armies attack their target city on the next turn
        const activeRebels = this.armies.filter(a => a.faction === 'REBEL' && (a.spawnTurn || 0) < this.turn);
        for (const rb of activeRebels) {
          const tCity = this.cities.find(c => c.id === (rb.targetCityId || rb.cityId));
          if (!tCity || tCity.owner === 'REBEL') continue;
          const atkPow = (rb.squads || []).reduce((s, sq) => s + (sq.currentHp || 0), 0);
          const defArmy = this.armies.find(a => a.faction === tCity.owner && a.cityId === tCity.id);
          if (tCity.owner === pf) {
            if (defArmy) {
              const hasBattleUI = typeof App !== 'undefined' && typeof App.launchCampaignBattle === 'function'
                && typeof document !== 'undefined' && document.getElementById('battleModal');
              if (hasBattleUI) {
                this.log(`🔥 ${rb.name} công kích ${tCity.name}! Quân đồn trú xuất chiến trấn áp!`, 'bm');
                App.launchCampaignBattle({
                  turn: this.turn,
                  title: `Trấn Áp Khởi Nghĩa Tại ${tCity.name}`,
                  playerFaction: pf,
                  attackerFaction: 'REBEL',
                  enemyFaction: 'REBEL',
                  blArmyId: defArmy.id,
                  bmArmyId: rb.id,
                  cityId: tCity.id,
                  weather: sea.weather,
                  terrains: CITY_TERRAINS[tCity.terrainKey] || CITY_TERRAINS.hill_fort,
                  blSquads: this.enrichSquadsForBattle(defArmy.squads),
                  bmSquads: rb.squads.map(sq => ({ ...sq }))
                });
                return;
              }
              const defPow = (defArmy.squads || []).reduce((s, sq) => s + (sq.currentHp || 0), 0);
              if (atkPow > defPow * 1.1) {
                this.armies = this.armies.filter(a => a.id !== defArmy.id);
                tCity.owner = 'REBEL';
                rb.cityId = tCity.id;
                this.log(`🔥 QUÂN KHỞI NGHĨA CHIẾM THÀNH! ${rb.name} đánh bại đồn trú, chiếm giữ ${tCity.name}!`, 'bm');
              } else {
                this.armies = this.armies.filter(a => a.id !== rb.id);
                defArmy.squads.forEach(sq => { sq.currentHp = Math.max(120, Math.round(sq.currentHp * 0.85)); });
                this.log(`Đã dẹp tan ${rb.name} tại ${tCity.name}!`, 'bl');
              }
            } else {
              tCity.owner = 'REBEL';
              rb.cityId = tCity.id;
              this.log(`🔥 QUÂN KHỞI NGHĨA CHIẾM THÀNH! ${tCity.name} bỏ trống phòng thủ nên rơi vào tay ${rb.name}!`, 'bm');
            }
          } else {
            const defPow = defArmy ? (defArmy.squads || []).reduce((s, sq) => s + (sq.currentHp || 0), 0) : 1600;
            if (atkPow >= defPow) {
              if (defArmy) this.armies = this.armies.filter(a => a.id !== defArmy.id);
              tCity.owner = 'REBEL';
              rb.cityId = tCity.id;
              this.log(`🔥 KHỞI NGHĨA THÀNH CÔNG: ${rb.name} đánh chiếm ${tCity.name}!`, 'info');
            } else {
              this.armies = this.armies.filter(a => a.id !== rb.id);
            }
          }
        }

        // Autonomous AI Turn (Reinforce, AI-vs-AI Expansion & Player Counter-Attack)
        const aiFactions = Object.keys(FACTIONS).filter(fid => fid !== pf);
        for (const fid of aiFactions) {
          const fInfo = FACTIONS[fid];
          const ownedCities = this.cities.filter(c => c.owner === fid);
          if (ownedCities.length === 0) continue;
          const fArmies = this.armies.filter(a => a.faction === fid);

          // 1. AI Auto-Recruit / Respawn Garrison at Capital if wiped out (scaled by difficulty)
          const aiScale = diffCfgTurn.aiIncomeMult || 1.0;
          const capCity = ownedCities.find(c => c.id === fInfo.capitalId) || ownedCities[0];
          if (fArmies.length === 0 && capCity && !this.armies.some(a => a.cityId === capCity.id)) {
            this.armies.push({
              id: `army_ai_${fid}_${Date.now()}`,
              name: `${fInfo.shortName} Cứu Viện Quân`,
              faction: fid,
              cityId: capCity.id,
              moved: false,
              stance: 'march',
              squads: [
                { id: `ai_sq1_${Date.now()}`, name: `Bộ Binh ${fInfo.shortName}`, type: 'infantry', general: 'none', gambit: 'charge', currentHp: Math.round(1350 * aiScale), countScale: 1.0 },
                { id: `ai_sq2_${Date.now()}`, name: `Trường Thương ${fInfo.shortName}`, type: 'spear', general: 'none', gambit: 'hold', currentHp: Math.round(1250 * aiScale), countScale: 1.0 },
                { id: `ai_sq3_${Date.now()}`, name: `Kỵ Binh ${fInfo.shortName}`, type: 'heavy_cav', general: 'none', gambit: 'flank', currentHp: Math.round(1150 * aiScale), countScale: 1.0 }
              ]
            });
            this.log(`TIN TÌNH BÁO: ${fInfo.shortName} vừa chiêu mộ tân quân tại ${capCity.name}!`, 'info');
            continue;
          } else if (fArmies.length > 0 && fArmies[0].squads.length < (aiScale >= 1.3 ? 5 : 4) && this.turn % 2 === 0) {
            fArmies[0].squads.push({
              id: `ai_rep_${fid}_${Date.now()}`,
              name: `Tăng Viện ${fInfo.shortName}`,
              type: this.turn % 4 === 0 ? 'heavy_cav' : 'infantry',
              general: 'none',
              gambit: 'charge',
              currentHp: Math.round(1250 * aiScale),
              countScale: 1.0
            });
          }

          // 2. AI Movement: 4-tier strategic AI (coalition containment, capital retreat, pincer, dynamic attack)
          const strat = (typeof TW3KAINarrativeAdvisorV71 !== 'undefined' && typeof TW3KAINarrativeAdvisorV71.computeStrategicOrders === 'function')
            ? TW3KAINarrativeAdvisorV71.computeStrategicOrders(this, fid)
            : null;
          if (strat?.shouldCoalition && strat.hegemonFactionId && this.aiHegemonTarget !== strat.hegemonFactionId) {
            this.aiHegemonTarget = strat.hegemonFactionId;
            const hName = FACTIONS[strat.hegemonFactionId]?.shortName || strat.hegemonFactionId;
            this.log(`⚖ LIÊN MINH KÌM CHÂN! ${hName} dẫn đầu thiên hạ — các phe AI lân cận tạm hòa hoãn để kiềm chế ${hName}!`, 'info');
          }
          if (strat?.shouldCoalition && strat.hegemonFactionId) {
            this.aiWars = this.aiWars || {};
            this.aiWars[fid] = strat.hegemonFactionId;
          }

          // Priority A: retreat to defend threatened capital or last <= 2 cities
          if (strat?.retreatCityId) {
            const retCity = this.cities.find(c => c.id === strat.retreatCityId);
            const helperArmy = retCity && fArmies.find(a => a.cityId !== retCity.id && (retCity.links || []).includes(a.cityId));
            if (helperArmy && retCity && !fArmies.some(a => a.cityId === retCity.id)) {
              helperArmy.cityId = retCity.id;
              this.log(`🛡 ${fInfo.shortName} điều ${helperArmy.name} hồi quân về cứu viện ${retCity.name}!`, 'info');
              continue;
            }
          }

          // Priority B: coordinate pincer onto weakest reachable city when >= 2 armies
          let activeArmy = fArmies.find(a => a.cityId !== fInfo.capitalId) || fArmies[0];
          if (strat?.pincerTargetId && fArmies.length >= 2) {
            const pTarget = this.cities.find(c => c.id === strat.pincerTargetId);
            const adjArmies = pTarget ? fArmies.filter(a => (pTarget.links || []).includes(a.cityId)) : [];
            if (adjArmies.length >= 1) {
              activeArmy = adjArmies[0];
            }
          }
          if (!activeArmy) continue;
          const fromCity = this.cities.find(c => c.id === activeArmy.cityId);
          if (!fromCity) continue;
          const neighbors = fromCity.links.map(id => this.cities.find(c => c.id === id)).filter(Boolean);

          const playerNeighbor = (this.diplo[fid] !== 'ally' && (this.diplo[fid] === 'war' || this.turn % 2 === 1))
            ? ((strat?.pincerTargetId && neighbors.find(c => c.id === strat.pincerTargetId && c.owner === pf)) || neighbors.find(c => c.owner === pf))
            : null;

          if (playerNeighbor) {
            const defArmy = this.armies.find(a => a.faction === pf && a.cityId === playerNeighbor.id);
            if (defArmy) {
              const isAmbush = defArmy.stanceV64 === 'ambush' || defArmy.stance === 'ambush';
              const isFortify = defArmy.stanceV64 === 'encampment' || defArmy.stanceV64 === 'encamp' || defArmy.stance === 'fortify';
              this.log(
                isAmbush
                  ? `Phục kích thành công! ${defArmy.name} bất ngờ tập kích ${activeArmy.name} (${fInfo.shortName}) tại ${playerNeighbor.name}!`
                  : `BÁO ĐỘNG: ${activeArmy.name} của ${fInfo.shortName} tiến đánh ${playerNeighbor.name}${isFortify ? ' (Quân ta đang Cố Thủ +15% Thủ)' : ''}!`,
                isAmbush ? 'bl' : 'bm'
              );
              SoundFX.playHorn();
              App.launchCampaignBattle({
                turn: this.turn,
                title: isAmbush ? `Phục Kích Tại ${playerNeighbor.name}` : `Phòng Thủ ${playerNeighbor.name}`,
                playerFaction: pf,
                attackerFaction: fid,
                enemyFaction: fid,
                blArmyId: defArmy.id,
                bmArmyId: activeArmy.id,
                cityId: playerNeighbor.id,
                weather: sea.weather,
                terrains: CITY_TERRAINS[playerNeighbor.terrainKey] || CITY_TERRAINS.hill_fort,
                campaignAmbush: isAmbush,
                fortifyBonus: isFortify,
                blSquads: this.enrichSquadsForBattle(defArmy.squads),
                bmSquads: activeArmy.squads.map(sq => ({ ...sq }))
              });
              defArmy.stance = 'march';
              return;
            } else {
              playerNeighbor.owner = fid;
              activeArmy.cityId = playerNeighbor.id;
              this.log(`TIN DỮ: ${playerNeighbor.name} bỏ trống phòng thủ nên bị ${activeArmy.name} (${fInfo.shortName}) chiếm đóng!`, 'bm');
              SoundFX.playHorn();
              continue;
            }
          }

          // AI-vs-AI dynamic warfare between rival NPC factions (prioritize call-to-arms target)
          const warTargetFid = this.aiWars?.[fid];
          const warTargetCity = warTargetFid ? neighbors.find(c => c.owner === warTargetFid) : null;
          const rivalAiCity = warTargetCity || neighbors.find(c => c.owner !== fid && c.owner !== pf);
          if (rivalAiCity && (warTargetCity || this.turn % 2 === 0)) {
            const rivalDef = this.armies.find(a => a.faction === rivalAiCity.owner && a.cityId === rivalAiCity.id);
            const atkPower = activeArmy.squads.reduce((acc, sq) => acc + sq.currentHp, 0);
            const defPower = rivalDef ? rivalDef.squads.reduce((acc, sq) => acc + sq.currentHp, 0) : 2600;
            const prevOwnerName = rivalAiCity.owner === 'REBEL' ? 'Quân Khởi Nghĩa' : (FACTIONS[rivalAiCity.owner] || FACTIONS.BM).shortName;
            if (atkPower >= defPower * 0.95) {
              if (rivalDef) this.armies = this.armies.filter(a => a.id !== rivalDef.id);
              rivalAiCity.owner = fid;
              activeArmy.cityId = rivalAiCity.id;
              activeArmy.squads.forEach(sq => sq.currentHp = Math.max(200, Math.round(sq.currentHp * 0.78)));
              this.log(`THIÊN HẠ BIẾN ĐỘNG: ${fInfo.shortName} xuất quân đánh chiếm ${rivalAiCity.name} từ tay ${prevOwnerName}!`, 'info');
            }
          }
        }

        if (this.turn % 2 === 0) this.refreshRecruitPool();
        if (typeof TW3KCourtOathswornV75 !== 'undefined' && typeof TW3KCourtOathswornV75.syncCampaignTurn === 'function') {
          TW3KCourtOathswornV75.syncCampaignTurn(this);
        }
        if (typeof TW3KSpyFamilyV65 !== 'undefined' && typeof TW3KSpyFamilyV65.processTurn === 'function') {
          TW3KSpyFamilyV65.processTurn(this.turn);
        }
        this.processDefections();
        this.checkCampaignEnd();
        this.renderAll();
        if (!this.finished) if (!this.coalitionTarget && this.eraId === 'xuanthu') {
          const hegemon = this.getActiveFactions().find(f => this.cities.filter(c => c.owner === f).length >= 6);
          if (hegemon) this.triggerCoalitionAgainst(hegemon, 'Lục Quốc Xuân Thu');
        }
        this.checkStoryEvents();
        if (!this.finished) this.generateAiDiplomaticOffer(false);
        if (diffCfgTurn.autoSaveEachTurn && typeof TW3KUnifiedSaveFinaleV85 !== 'undefined' && typeof TW3KUnifiedSaveFinaleV85.saveUnifiedSlot === 'function') {
          try { TW3KUnifiedSaveFinaleV85.saveUnifiedSlot('legendary_autosave'); } catch (_) {}
        }
      },

      showToast(msg) {
        const el = document.getElementById('campToast');
        el.textContent = msg;
        el.classList.remove('hidden');
        clearTimeout(this._toastTimer);
        this._toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
      },

      saveCampaign() {
        try {
          const payload = {
            eraId: this.eraId, factionMeter: this.factionMeter, imperialSealOwner: this.imperialSealOwner, enemyOfHan: this.enemyOfHan, imperialRestoration: this.imperialRestoration, schemePoints: this.schemePoints, activeSchemes: this.activeSchemes, banishedGenerals: this.banishedGenerals, forgeCooldown: this.forgeCooldown, forgedItems: this.forgedItems, captainArmouryLvl: this.captainArmouryLvl, navalFleetActive: this.navalFleetActive, riverChains: this.riverChains, swordBreachCd: this.swordBreachCd, banditNetworkUnlocked: this.banditNetworkUnlocked, mercenaryContract: this.mercenaryContract, mercenaryFame: this.mercenaryFame, lootSuppliesMode: this.lootSuppliesMode, subjugatedTribes: this.subjugatedTribes, momentum: this.momentum, peaceStreak: this.peaceStreak, recklessLuck: this.recklessLuck, claimedLuckMissions: this.claimedLuckMissions, alignments: this.alignments, completedFinale: this.completedFinale, recalledArmies: this.recalledArmies, taxLevel: this.taxLevel, generalTitles: this.generalTitles, executedGenerals: this.executedGenerals, perTurnDeals: this.perTurnDeals, vassalGuarantees: this.vassalGuarantees, nonAggressionPacts: this.nonAggressionPacts, allianceTier: this.allianceTier, generalRealms: this.generalRealms, dragonQiShift: this.dragonQiShift, lastDragonQiYear: this.lastDragonQiYear, wudichengStage: this.wudichengStage, wudichengCleared: this.wudichengCleared, tingchaoUnlocked: this.tingchaoUnlocked, stolenTally: this.stolenTally, beimangBalance: this.beimangBalance, fifthSectInfluence: this.fifthSectInfluence, chronicle: this.chronicle, assignments: this.assignments, activeCouncilDecree: this.activeCouncilDecree, councilCorrBuffTurns: this.councilCorrBuffTurns, lastCouncilYear: this.lastCouncilYear, sectInfluence: this.sectInfluence, imperialFavor: this.imperialFavor, juBeiTriggered: this.juBeiTriggered, juBeiChoice: this.juBeiChoice, battleMode: this.battleMode, defeatedMasters: this.defeatedMasters, generalTraits: this.generalTraits, coalitionTarget: this.coalitionTarget, coalitionMembers: this.coalitionMembers, trustworthiness: this.trustworthiness, tradePartners: this.tradePartners, vassals: this.vassals, spies: this.spies, spyGateSabotage: this.spyGateSabotage, dynamicBonds: this.dynamicBonds, battlePairCounts: this.battlePairCounts, courtPositions: this.courtPositions, emperorState: this.emperorState, battlesWon: this.battlesWon, sieges: this.sieges, recruitPool: this.recruitPool, lastAiDiploTurn: this.lastAiDiploTurn, generalAges: this.generalAges, familyTree: this.familyTree, playerFaction: this.playerFaction, diplo: this.diplo, generalStats: this.generalStats, ownedItems: this.ownedItems, unlockedReforms: this.unlockedReforms, reformPoints: this.reformPoints,
            turn: this.turn, gold: this.gold, food: this.food, courtTrust: this.courtTrust,
            recruitedGuests: this.recruitedGuests, resolvedBachY: this.resolvedBachY,
            triggeredEvents: this.triggeredEvents, cities: this.cities, armies: this.armies, logs: this.logs
          };
          localStorage.setItem('tuyet_trung_campaign_v4', JSON.stringify(payload));
          this.showToast('Đã lưu tiến độ chiến dịch!');
        } catch (e) {
          this.showToast('Không thể lưu trong môi trường hiện tại.');
        }
      },

      loadCampaign() {
        try {
          const raw = localStorage.getItem('tuyet_trung_campaign_v4');
          if (!raw) { this.showToast('Chưa có bản lưu chiến dịch nào.'); return; }
          const d = JSON.parse(raw);
          this.eraId = d.eraId && START_DATES[d.eraId] ? d.eraId : 'culocdo';
          const loadMech = FACTION_MECHANICS[d.playerFaction] || FACTION_MECHANICS.DEFAULT;
          this.factionMeter = typeof d.factionMeter === 'number' ? d.factionMeter : loadMech.start;
          this.assignments = d.assignments || {};
          this.activeCouncilDecree = d.activeCouncilDecree || null;
          this.councilCorrBuffTurns = d.councilCorrBuffTurns || 0;
          this.lastCouncilYear = d.lastCouncilYear || 0;
          this.sectInfluence = d.sectInfluence || { long_ho: 45, vo_dang: 50, thuong_am: 50, lan_da: 38 };
          this.imperialFavor = typeof d.imperialFavor === 'number' ? d.imperialFavor : 62;
          this.juBeiTriggered = Boolean(d.juBeiTriggered);
          this.juBeiChoice = d.juBeiChoice || null;
          this.battleMode = d.battleMode === 'records' ? 'records' : 'romance';
          this.defeatedMasters = d.defeatedMasters || [];
          this.generalTraits = d.generalTraits || {};
          this.selectedPickerEra = this.eraId;
          this.coalitionTarget = d.coalitionTarget || null;
          this.coalitionMembers = d.coalitionMembers || [];
          this.trustworthiness = d.trustworthiness ?? 100;
          this.tradePartners = d.tradePartners || [];
          this.vassals = d.vassals || [];
          this.spies = d.spies || [];
          this.spyGateSabotage = d.spyGateSabotage || {};
          this.dynamicBonds = d.dynamicBonds || [];
          this.battlePairCounts = d.battlePairCounts || {};
          this.courtPositions = d.courtPositions || { primeMinister: null, grandCommandant: null, administrators: {} };
          if (!this.courtPositions.administrators) this.courtPositions.administrators = {};
          this.emperorState = d.emperorState || { proclaimed: false, seats: [] };
          this.battlesWon = d.battlesWon || 0;
          this.sieges = d.sieges || {}; this.recalledArmies = d.recalledArmies || [];
          this.taxLevel = typeof d.taxLevel === 'number' ? d.taxLevel : 2;
          this.generalTitles = d.generalTitles || {};
          this.executedGenerals = d.executedGenerals || [];
          this.pendingCaptive = null;
          this.perTurnDeals = d.perTurnDeals || [];
          this.vassalGuarantees = d.vassalGuarantees || [];
          this.nonAggressionPacts = d.nonAggressionPacts || {};
          this.allianceTier = d.allianceTier || 1;
          this.generalRealms = d.generalRealms || {};
          this.dragonQiShift = d.dragonQiShift || 0;
          this.lastDragonQiYear = d.lastDragonQiYear || 0;
          this.wudichengStage = d.wudichengStage || 0;
          this.wudichengCleared = Boolean(d.wudichengCleared);
          this.tingchaoUnlocked = d.tingchaoUnlocked || [];
          this.stolenTally = d.stolenTally || { active: false, resolved: false, choice: null };
          this.beimangBalance = d.beimangBalance || 0;
          this.fifthSectInfluence = d.fifthSectInfluence ?? 40;
          this.imperialSealOwner = d.imperialSealOwner || 'LD';
          this.enemyOfHan = d.enemyOfHan || { target: null, turnsLeft: 0, cooldown: 0 };
          this.imperialRestoration = Boolean(d.imperialRestoration);
          this.schemePoints = typeof d.schemePoints === 'number' ? d.schemePoints : 35;
          this.schemeUsedThisTurn = false;
          this.activeSchemes = d.activeSchemes || [];
          this.banishedGenerals = d.banishedGenerals || [];
          this.forgeCooldown = d.forgeCooldown || 0;
          this.forgedItems = d.forgedItems || [];
          this.forgedItems.forEach(it => { if (it && it.id) ANCILLARIES[it.id] = it; });
          this.captainArmouryLvl = d.captainArmouryLvl || 0;
          this.navalFleetActive = Boolean(d.navalFleetActive);
          this.riverChains = d.riverChains || {};
          this.swordBreachCd = d.swordBreachCd || 0;
          this.banditNetworkUnlocked = d.banditNetworkUnlocked || [];
          this.mercenaryContract = d.mercenaryContract || null;
          this.mercenaryFame = d.mercenaryFame || 0;
          this.lootSuppliesMode = Boolean(d.lootSuppliesMode);
          this.subjugatedTribes = d.subjugatedTribes || [];
          this.momentum = typeof d.momentum === 'number' ? d.momentum : 3;
          this.peaceStreak = d.peaceStreak || 0;
          this.recklessLuck = typeof d.recklessLuck === 'number' ? d.recklessLuck : 65;
          this.claimedLuckMissions = d.claimedLuckMissions || [];
          this.alignments = d.alignments || { spirit: 40, mind: 40, might: 40, wealth: 40 };
          this.completedFinale = d.completedFinale || null;
          this.chronicle = d.chronicle || [];
          this.recruitPool = d.recruitPool || [];
          this.lastAiDiploTurn = d.lastAiDiploTurn || 0;
          this.generalAges = d.generalAges || {};
          this.familyTree = d.familyTree || { rulerId: null, heirId: null, generation: 1, marriages: [] };
          if (!this.familyTree.rulerId) this.initFamilyTree();
          (this.armies || []).forEach(a => { if (typeof a.supplies !== 'number') a.supplies = 100; });
          this.playerFaction = d.playerFaction && FACTIONS[d.playerFaction] ? d.playerFaction : 'BL';
          this.diplo = { ...this.initDiploFor(this.playerFaction, this.eraId), ...(d.diplo || {}) };
          this.diploCooldown = {};
          this.generalStats = d.generalStats || {};
          this.ownedItems = d.ownedItems || ['tu_dong'];
          this.unlockedReforms = d.unlockedReforms || [];
          this.reformPoints = d.reformPoints ?? 1;
          this.turn = d.turn; this.gold = d.gold; this.food = d.food;
          this.courtTrust = d.courtTrust ?? 60;
          this.recruitedGuests = d.recruitedGuests || [];
          this.resolvedBachY = Boolean(d.resolvedBachY);
          this.triggeredEvents = d.triggeredEvents || [];
          this.cities = d.cities; this.armies = d.armies; this.logs = d.logs || [];
          this.finished = false;
          document.getElementById('campEndModal').classList.add('hidden');
          this.renderAll();
          this.showToast(`Đã tải chiến dịch (Năm ${this.getYear()} • Lượt ${this.turn})!`);
        } catch (e) {
          this.showToast('Lỗi đọc bản lưu chiến dịch.');
        }
      },

      checkStoryEvents() {
        const pf = this.playerFaction || 'BL';
        const ev = STORY_EVENTS.find(e => {
          const ef = e.faction || 'BL';
          const key = `${ef}_${e.turn}`;
          return ef === pf && e.turn === this.turn && !this.triggeredEvents.includes(key) && !this.triggeredEvents.includes(e.turn);
        });
        if (!ev) return;
        this.triggeredEvents.push(`${ev.faction || 'BL'}_${ev.turn}`);
        const fInfo = FACTIONS[pf] || FACTIONS.BL;
        const badge = document.getElementById('eventFactionBadge');
        if (badge) {
          badge.textContent = fInfo.shortName;
          badge.className = `text-[10px] font-bold px-2 py-0.5 rounded border ${fInfo.badgeCls}`;
        }
        document.getElementById('eventTitle').textContent = ev.title;
        document.getElementById('eventDesc').textContent = ev.desc;
        const box = document.getElementById('eventChoices');
        box.innerHTML = ev.choices.map((ch, idx) => `
          <button data-cidx="${idx}" type="button" class="ev-choice-btn w-full text-left px-3 py-2 rounded border border-[#d6cbb8] bg-[#f3ede0] hover:bg-amber-100 hover:border-amber-500 text-xs font-semibold text-stone-800 transition">
            ${idx + 1}. ${ch.label}
          </button>
        `).join('');
        box.querySelectorAll('.ev-choice-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            ev.choices[parseInt(btn.dataset.cidx, 10)].effect(this);
            document.getElementById('storyEventModal').classList.add('hidden');
            this.renderAll();
          });
        });
        document.getElementById('storyEventModal').classList.remove('hidden');
      },

      openCourtModal() {
        // Render Quán Trọ Cầu Hiền (Giai đoạn 16)
        const poolEl = document.getElementById('recruitPoolList');
        if (poolEl) {
          if (!this.recruitPool || this.recruitPool.length === 0) this.refreshRecruitPool();
          poolEl.innerHTML = (this.recruitPool || []).map(gid => {
            const g = GENERALS[gid];
            if (!g) return '';
            const el = getGeneralElement(gid);
            return `
              <div class="bg-[#f3ede0] p-2 rounded border border-[#d6cbb8] flex flex-col justify-between gap-1.5">
                <div class="flex items-center gap-2">
                  ${getGeneralPortraitSVG(gid, 38)}
                  <div class="min-w-0">
                    <div class="font-bold text-xs text-stone-900 truncate">${g.name}</div>
                    <span class="inline-block px-1 py-0.2 rounded border text-[9px] font-bold ${el.badge}">${el.name.split(' ')[0]}</span>
                    <span class="text-[10px] text-stone-600">Vũ ${g.martial}/Th ${g.cmd}</span>
                  </div>
                </div>
                <button type="button" data-recruit-pool="${gid}" class="w-full py-1 rounded bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-[10px] font-bold" ${this.gold < 160 ? 'disabled' : ''}>
                  Chiêu Mộ (160 Bạc)
                </button>
              </div>
            `;
          }).join('') || '<div class="text-xs text-stone-500 col-span-3">Hiện chưa có danh tướng tự do ghé quán trọ.</div>';
          poolEl.querySelectorAll('[data-recruit-pool]').forEach(btn => {
            btn.addEventListener('click', () => {
              if (this.recruitFromPool(btn.dataset.recruitPool)) this.openCourtModal();
            });
          });
        }

        const guests = Object.values(GENERALS).filter(g => g.guest);
        const ghEl = document.getElementById('giangHoList');
        ghEl.innerHTML = guests.map(g => {
          const owned = this.recruitedGuests.includes(g.id);
          return `
            <div class="bg-[#f3ede0] p-2.5 rounded border border-[#d6cbb8] flex flex-col justify-between gap-2">
              <div>
                <div class="flex items-center gap-2 mb-1">
                  ${getGeneralPortraitSVG(g.id, 44)}
                  <div>
                    <div class="font-bold text-stone-900">${g.name}</div>
                    <div class="text-[10px] text-amber-800 font-semibold">${g.title} &bull; ${g.realm}</div>
                  </div>
                </div>
                <p class="text-[10px] text-stone-600 mt-1">${g.skillDesc}</p>
              </div>
              ${owned
                ? `<div class="text-center py-1 rounded bg-emerald-100 text-emerald-800 font-bold text-[11px]">Đã Chiêu Mộ (Gán tại Quân Đoàn)</div>`
                : `<button data-gid="${g.id}" type="button" class="hire-guest-btn w-full py-1.5 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] disabled:opacity-45 text-white font-semibold text-[11px] transition" ${this.gold < g.cost ? 'disabled' : ''}>Mời Xuất Sơn (${g.cost} Bạc)</button>`
              }
            </div>
          `;
        }).join('');

        ghEl.querySelectorAll('.hire-guest-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const g = GENERALS[btn.dataset.gid];
            if (!g || this.gold < g.cost || this.recruitedGuests.includes(g.id)) return;
            this.gold -= g.cost;
            this.recruitedGuests.push(g.id);
            this.log(`Chiêu mộ thành công Khách Khanh Giang Hồ: ${g.name} (${g.realm})!`, 'bl');
            this.renderAll();
            this.openCourtModal();
          });
        });

        const pf = this.playerFaction || 'BL';
        const pInfo = FACTIONS[pf] || FACTIONS.BL;
        const myTroops = this.getFactionTroops(pf);
        const activeIds = this.getActiveFactions();
        const otherFactions = activeIds.filter(id => id !== pf).map(id => this.getFactionInfo(id));

        const diploRowsHtml = otherFactions.map(f => {
          const st = this.diplo[f.id] || 'truce';
          const citiesCnt = this.cities.filter(c => c.owner === f.id).length;
          const troops = this.getFactionTroops(f.id);
          const defeated = citiesCnt === 0 && troops === 0;
          const stBadge = defeated
            ? '<span class="px-2 py-0.5 rounded bg-stone-200 text-stone-600 font-bold text-[10px]">Đã Diệt Vong</span>'
            : st === 'ally'
              ? '<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-[10px]">Đồng Minh (+60 Bạc, +100 Lương)</span>'
              : st === 'war'
                ? '<span class="px-2 py-0.5 rounded bg-red-100 text-[#9b1c1c] border border-red-300 font-bold text-[10px]">Đang Giao Chiến</span>'
                : '<span class="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[10px]">Trung Lập</span>';

          const willSucceed = myTroops >= troops * 0.75 || this.courtTrust >= 70;
          const threatChance = willSucceed ? 'Cao' : 'Thấp';
          const cdUsed = Boolean(this.diploCooldown[f.id]);

          const allyBtnLabel = st === 'ally' ? 'Đã Kết Minh' : st === 'war' ? 'Cầu Hòa (260 Bạc)' : 'Kết Minh (220 Bạc)';
          const allyDisabled = defeated || st === 'ally' || (st === 'war' ? this.gold < 260 : this.gold < 220);
          const threatDisabled = defeated || st === 'ally' || cdUsed;
          const warBtnLabel = st === 'ally' ? 'Phá Minh & Khai Chiến' : 'Khai Chiến';
          const warDisabled = defeated || st === 'war';

          return `
            <div class="bg-[#faf6ed] p-2.5 rounded border border-[#d6cbb8] flex flex-col gap-2">
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <div class="flex items-center gap-2">
                  ${getGeneralPortraitSVG(f.leaderId, 38)}
                  <div>
                    <div class="font-bold text-xs" style="color:${f.color}">${f.name}</div>
                    <div class="text-[10px] text-stone-600">${f.leaderTitle} &bull; ${citiesCnt} thành &bull; ${troops} quân</div>
                  </div>
                </div>
                ${stBadge}
              </div>
              <div class="grid grid-cols-3 gap-1.5">
                <button type="button" data-diplo-act="ally" data-fid="${f.id}" class="diplo-act-btn py-1.5 px-2 rounded bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white font-semibold text-[10px] transition" ${allyDisabled ? 'disabled' : ''}>
                  ${allyBtnLabel}
                </button>
                <button type="button" data-diplo-act="threaten" data-fid="${f.id}" class="diplo-act-btn py-1.5 px-2 rounded bg-amber-700 hover:bg-amber-800 disabled:opacity-40 text-white font-semibold text-[10px] transition" ${threatDisabled ? 'disabled' : ''}>
                  ${cdUsed ? 'Đã Đe Dọa Lượt Này' : `Đe Dọa (${threatChance})`}
                </button>
                <button type="button" data-diplo-act="war" data-fid="${f.id}" class="diplo-act-btn py-1.5 px-2 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] disabled:opacity-40 text-white font-semibold text-[10px] transition" ${warDisabled ? 'disabled' : ''}>
                  ${warBtnLabel}
                </button>
              </div>
            </div>
          `;
        }).join('');

        const courtEl = document.getElementById('courtActionsBody');
        courtEl.innerHTML = `
          <div class="bg-[#f3ede0] p-2.5 rounded border border-[#d6cbb8] flex flex-col justify-between gap-2">
            <div>
              <div class="font-bold text-stone-900">Phái Mật Thám ${pInfo.shortName}</div>
              <p class="text-[10px] text-stone-600 mt-0.5">Tung tin giả vào doanh trại địch: giảm -16 sĩ khí toàn bộ quân địch ở trận đánh kế tiếp.</p>
            </div>
            <button id="actSpyBtn" type="button" class="w-full py-1.5 rounded bg-stone-800 hover:bg-stone-700 disabled:opacity-45 text-amber-100 font-semibold text-[11px] transition" ${this.spyUsedThisTurn || this.gold < 140 ? 'disabled' : ''}>
              ${this.spyActiveForNextBattle ? 'Mật Thám Đã Cài Sẵn' : 'Phái Mật Thám (140 Bạc)'}
            </button>
          </div>
          <div class="bg-[#f3ede0] p-2.5 rounded border border-[#d6cbb8] flex flex-col justify-between gap-2">
            <div>
              <div class="font-bold text-stone-900">Củng Cố Uy Tín Triều Chính (${this.courtTrust}/100)</div>
              <p class="text-[10px] text-stone-600 mt-0.5">Uy Tín ≥ 75 nhận +150 Bạc/lượt &amp; tăng tỷ lệ Đe Dọa thành công; dưới 30 bị giảm -15% thu nhập Bạc.</p>
            </div>
            <button id="actCourtBtn" type="button" class="w-full py-1.5 rounded bg-amber-700 hover:bg-amber-800 disabled:opacity-45 text-white font-semibold text-[11px] transition" ${this.spyUsedThisTurn || this.gold < 160 || this.courtTrust >= 100 ? 'disabled' : ''}>
              An Dân &amp; Khao Thưởng (+15 Uy Tín / 160 Bạc)
            </button>
          </div>
          <!-- Phase 34: Mưu Kế Triều Chính (Cao Cao Schemes — Kinh Thành Bạch Y Án) -->
          <div class="bg-[#faf6ed] p-3 rounded border-2 border-[#9b1c1c]/40 sm:col-span-2 space-y-2">
            <div class="flex items-center justify-between flex-wrap gap-1.5">
              <div class="font-bold text-[#9b1c1c] text-xs">♟ Mưu Kế Triều Chính &amp; Kinh Thành Bạch Y Án (v34)</div>
              <div class="flex items-center gap-1.5">
                <span class="px-2 py-0.5 rounded bg-amber-100 text-amber-950 border border-amber-300 font-mono font-bold text-[10px]">Mưu Lược: ${this.schemePoints ?? 35}/100</span>
                <select id="schemeTargetSelect" class="text-[10.5px] bg-white border border-stone-300 rounded px-1.5 py-0.5">
                  ${Object.keys(FACTIONS).filter(f => f !== pf && this.cities.some(c => c.owner === f)).map(f => `<option value="${f}">Đích: ${FACTIONS[f].shortName}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px]">
              ${COURT_SCHEMES.map(sch => {
                const disabled = this.schemeUsedThisTurn || (sch.cost > 0 && (this.schemePoints ?? 35) < sch.cost) || (sch.id === 'khai_kho_chan_tai' && this.gold < 180);
                return `<div class="bg-white p-2 rounded border border-[#d6cbb8] flex flex-col justify-between gap-1">
                  <div>
                    <div class="flex items-center justify-between gap-1">
                      <span class="font-bold text-stone-900">${sch.name}</span>
                      <span class="px-1.5 py-0.2 rounded text-[9px] font-bold ${sch.type === 'self' ? 'bg-emerald-100 text-emerald-900' : 'bg-red-100 text-[#9b1c1c]'}">${sch.cost > 0 ? `-${sch.cost} ML` : `+${sch.gainPts} ML`}</span>
                    </div>
                    <div class="text-[9.5px] text-stone-600 mt-0.5 leading-snug">${sch.desc}</div>
                  </div>
                  <button type="button" data-scheme-id="${sch.id}" class="scheme-exec-btn w-full py-1 rounded ${sch.type === 'self' ? 'bg-stone-800 hover:bg-stone-900 text-amber-100' : 'bg-[#9b1c1c] hover:bg-[#7f1d1d] text-white'} disabled:opacity-40 font-bold text-[9.5px] transition" ${disabled ? 'disabled' : ''}>
                    ${this.schemeUsedThisTurn ? 'Đã dùng lượt này' : 'Thi Triển Mưu Kế'}
                  </button>
                </div>`;
              }).join('')}
            </div>
          </div>

          <!-- Phase 31: Nam-Bắc Viện, Tông Môn Thứ 5, Phục Quốc & Niên Sử Chiến Dịch -->
          <div class="bg-[#faf6ed] p-3 rounded border-2 border-teal-800/40 sm:col-span-2 space-y-2">
            <div class="flex items-center justify-between flex-wrap gap-1">
              <div class="font-bold text-teal-950 text-xs">🧭 Nam–Bắc Viện, Đông Hải Kiếm Trì, Phục Quốc &amp; Niên Sử</div>
              <span class="px-2 py-0.5 rounded bg-teal-100 text-teal-900 border border-teal-300 font-bold text-[10px]">${this.getBeimangCourtState().name} (${this.beimangBalance || 0})</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10.5px]">
              <div class="bg-white p-2 rounded border border-[#d6cbb8] space-y-1.5">
                <div class="font-bold text-stone-900">Trục Nam–Bắc Viện &amp; Du Mục Cướp Bóc</div>
                <div class="text-[9.5px] text-stone-600">${this.getBeimangCourtState().desc}</div>
                <div class="flex flex-wrap gap-1">
                  <button type="button" id="shiftNorthCourtBtn" class="px-2 py-1 rounded bg-stone-800 hover:bg-stone-900 text-amber-100 font-bold text-[9.5px]" ${this.gold < 130 ? 'disabled' : ''}>← Bắc Viện (130B)</button>
                  <button type="button" id="shiftSouthCourtBtn" class="px-2 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[9.5px]" ${this.gold < 130 ? 'disabled' : ''}>Nam Viện → (130B)</button>
                  ${(() => {
                    const enemyCity = this.cities.find(c => c.owner !== pf);
                    return enemyCity && this.getBeimangCourtState().id === 'north'
                      ? `<button type="button" id="nomadRaidBtn" data-city="${enemyCity.id}" class="px-2 py-1 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] text-white font-bold text-[9.5px]">Cướp Bóc ${enemyCity.name}</button>`
                      : '';
                  })()}
                </div>
              </div>
              <div class="bg-white p-2 rounded border border-[#d6cbb8] space-y-1.5">
                <div class="font-bold text-stone-900">Đông Hải Kiếm Trì (${this.fifthSectInfluence ?? 40}/100) &amp; Phục Quốc</div>
                <div class="text-[9.5px] text-stone-600">${FIFTH_SECT.desc}</div>
                <div class="flex flex-wrap gap-1">
                  <button type="button" id="boostFifthSectBtn" class="px-2 py-1 rounded bg-teal-800 hover:bg-teal-900 text-white font-bold text-[9.5px]" ${this.gold < FIFTH_SECT.cost ? 'disabled' : ''}>Kết Giao Kiếm Trì (170B)</button>
                  ${(() => {
                    const ec = this.cities.find(c => c.owner !== pf);
                    return ec ? `<button type="button" id="spreadRestBtn" data-city="${ec.id}" class="px-2 py-1 rounded bg-purple-800 hover:bg-purple-900 text-white font-bold text-[9.5px]" ${this.gold < 140 ? 'disabled' : ''}>Gieo Phục Quốc ${ec.name} (140B)</button>` : '';
                  })()}
                  <button type="button" id="exportChronicleBtn" class="px-2 py-1 rounded bg-amber-700 hover:bg-amber-800 text-white font-bold text-[9.5px]">📜 Sao Chép Niên Sử (${(this.chronicle || []).length})</button>
                </div>
              </div>
            </div>
            <div id="chronicleTimelineWrap" class="mt-2 pt-2 border-t border-[#d6cbb8] max-h-48 overflow-y-auto pr-1">
              <div class="flex items-center justify-between mb-1.5">
                <span class="font-serif-vn font-bold text-[11px] text-stone-800">📜 Trục Thời Gian Biên Niên Sử Minh Họa</span>
                <span class="text-[9.5px] text-stone-500">${(this.chronicle || []).length} cột mốc</span>
              </div>
              ${this.buildChronicleTimelineHTML(14)}
            </div>
          </div>

          <!-- Phase 30: Thính Triều Võ Khố & Biến Cố Binh Phù -->
          <div class="bg-[#faf6ed] p-3 rounded border-2 border-amber-800/40 sm:col-span-2 space-y-2">
            <div class="flex items-center justify-between flex-wrap gap-1">
              <div class="font-bold text-amber-950 text-xs">📜 Thính Triều Võ Khố (4 Tầng Mật Tịch) &amp; Hổ Phù Điều Binh</div>
              <span class="px-2 py-0.5 rounded bg-stone-800 text-amber-200 font-bold text-[10px]">Đã mở: ${(this.tingchaoUnlocked || []).length}/4 tầng</span>
            </div>
            ${this.stolenTally && this.stolenTally.active ? `
              <div class="bg-red-50 border border-red-400 rounded p-2 space-y-1.5 text-[11px]">
                <div class="font-bold text-red-900">⚠ BIẾN CỐ: BINH PHÙ BỊ CƯỚP (+20% Chi Phí Chiêu Binh)!</div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  <button type="button" data-tally-act="reclaim_force" class="tally-act-btn py-1 px-2 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] text-white font-bold text-[10px]">Thiết Kỵ Đoạt Lại (180 Bạc)</button>
                  <button type="button" data-tally-act="negotiate_court" class="tally-act-btn py-1 px-2 rounded bg-amber-700 hover:bg-amber-800 text-white font-bold text-[10px]">Tấu Trình Thái An (240 Bạc)</button>
                  <button type="button" data-tally-act="purge_traitors" class="tally-act-btn py-1 px-2 rounded bg-stone-800 hover:bg-stone-900 text-amber-100 font-bold text-[10px]">Truy Sát Nội Gián (0 Bạc)</button>
                </div>
              </div>
            ` : ''}
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px]">
              ${Object.values(TINGCHAO_PAVILION).map(sec => {
                const done = (this.tingchaoUnlocked || []).includes(sec.id);
                const locked = !done && (this.tingchaoUnlocked || []).length < (sec.reqCount || 0);
                return `<div class="bg-white p-2 rounded border ${done ? 'border-emerald-400 bg-emerald-50/50' : 'border-[#d6cbb8]'} flex items-center justify-between gap-2">
                  <div>
                    <div class="font-bold text-stone-900">${sec.name}</div>
                    <div class="text-[9.5px] text-stone-600">${sec.desc}</div>
                  </div>
                  ${done
                    ? '<span class="shrink-0 px-2 py-0.5 rounded bg-emerald-700 text-white font-bold text-[9px]">Đã Lĩnh Ngộ</span>'
                    : `<button type="button" data-tc-sec="${sec.id}" class="tc-sec-btn shrink-0 px-2 py-1 rounded bg-amber-800 hover:bg-amber-900 disabled:opacity-40 text-white font-bold text-[9.5px]" ${locked || this.gold < sec.cost ? 'disabled' : ''}>${sec.cost} Bạc</button>`}
                </div>`;
              }).join('')}
            </div>
          </div>

          <!-- Phase 29: Khí Vận Trung Nguyên & Đông Hải Vũ Đế Thành -->
          <div class="bg-[#faf6ed] p-3 rounded border-2 border-indigo-800/40 sm:col-span-2 space-y-2">
            <div class="flex items-center justify-between flex-wrap gap-1">
              <div class="font-bold text-indigo-950 text-xs">✦ Khí Vận Trung Nguyên &amp; Đông Hải Vũ Đế Thành (Vấn Kiếm Vương Tiên Chi)</div>
              <span class="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[10px]">Long Khí: ${this.getDragonQiTier().qi}/100 (${this.getDragonQiTier().name})</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              <div class="bg-white p-2 rounded border border-[#d6cbb8] flex flex-col justify-between gap-1.5">
                <div>
                  <div class="font-bold text-stone-900">Tế Thiên Tụ Khí (Chuyển Dịch Long Khí)</div>
                  <div class="text-[10px] text-stone-600">Lập đàn tụ khí Trung Nguyên: +15 Long Khí &amp; +8 Uy Nghi Thiên Tử (1 lần/năm).</div>
                </div>
                <button type="button" id="channelDragonQiBtn" class="py-1 px-2.5 rounded bg-amber-700 hover:bg-amber-800 disabled:opacity-40 text-white font-bold text-[10px]" ${this.gold < 200 || this.lastDragonQiYear === this.getYear() ? 'disabled' : ''}>Tế Thiên Tụ Khí (200 Bạc)</button>
              </div>
              <div class="bg-white p-2 rounded border border-[#d6cbb8] flex flex-col justify-between gap-1.5">
                ${(() => {
                  if (this.wudichengCleared) {
                    return '<div class="font-bold text-emerald-800">👑 Đã Vấn Kiếm Thắng Vương Tiên Chi!</div><div class="text-[10px] text-stone-600">Danh chấn Đông Hải — Long Khí &amp; Lục Địa Thần Tiên trường tồn.</div>';
                  }
                  const tr = WUDICHENG_TRIALS[this.wudichengStage || 0];
                  const activeGens = [];
                  this.armies.filter(a => a.faction === pf).forEach(a => a.squads.forEach(sq => {
                    if (sq.general && sq.general !== 'none' && !activeGens.includes(sq.general)) activeGens.push(sq.general);
                  }));
                  return `<div>
                    <div class="font-bold text-indigo-950">${tr.name}</div>
                    <div class="text-[10px] text-stone-600">${tr.desc} (Yêu cầu Chiến Lực ≥ ${tr.reqPower})</div>
                  </div>
                  <div class="flex items-center gap-1.5">
                    <select id="wdcGenSelect" class="flex-1 px-1.5 py-1 rounded border border-[#d6cbb8] text-[10px] bg-[#faf6ed]">
                      ${activeGens.map(gid => `<option value="${gid}">${GENERALS[gid]?.name || gid}</option>`).join('')}
                    </select>
                    <button type="button" id="challengeWdcBtn" class="shrink-0 py-1 px-2.5 rounded bg-indigo-800 hover:bg-indigo-900 disabled:opacity-40 text-white font-bold text-[10px]" ${this.gold < 180 || !activeGens.length ? 'disabled' : ''}>Vấn Kiếm (180 Bạc)</button>
                  </div>`;
                })()}
              </div>
            </div>
          </div>

          <!-- TW:3K Quick Deal Multi-Clause Diplomacy Composer -->
          <div class="bg-[#faf6ed] p-3 rounded border-2 border-[#a16207]/60 sm:col-span-2 space-y-2">
            <div class="flex items-center justify-between flex-wrap gap-1">
              <div class="font-bold text-[#9b1c1c] text-xs">Mặc Cả Ngoại Giao Đa Điều Khoản (Kiểu Total War: 3K)</div>
              <span class="px-2 py-0.5 rounded bg-stone-800 text-amber-200 font-bold text-[10px]">Độ Tin Cậy: ${this.trustworthiness ?? 100}/100</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
              <label class="flex flex-col gap-0.5">
                <span class="text-[10px] font-semibold text-stone-600">Thế Lực Đàm Phán</span>
                <select id="qdTargetSelect" class="px-2 py-1 rounded border border-[#d6cbb8] bg-white text-stone-800 text-[11px]">
                  ${otherFactions.filter(f => this.cities.some(c => c.owner === f.id)).map(f => `<option value="${f.id}">${f.shortName} (${this.cities.filter(c => c.owner === f.id).length} thành)</option>`).join('')}
                </select>
              </label>
              <label class="flex flex-col gap-0.5">
                <span class="text-[10px] font-semibold text-stone-600">Hiệp Ước Chính</span>
                <select id="qdTreatySelect" class="px-2 py-1 rounded border border-[#d6cbb8] bg-white text-stone-800 text-[11px]">
                  <option value="trade">Thông Thương (+75 Bạc/lượt)</option>
                  <option value="peace">Cầu Hòa / Ngừng Chiến</option>
                  <option value="ally">Kết Minh Quân Sự (+60 Bạc, +100 Lương)</option>
                  <option value="vassal">Ép Làm Chư Hầu (+90 Bạc cống nạp)</option>
                  <option value="swap_city">Yêu Cầu Nhượng 1 Thành Biên Giới</option>
                  <option value="food_for_gold">Bán Lương 10 Lượt (-80 Lương → +140 Bạc/lượt)</option>
                  <option value="non_aggression">Hiệp Ước Bất Xâm Phạm (10 Lượt)</option>
                  <option value="buy_ancillary">Thu Mua Thần Binh / Bảo Vật Địch</option>
                </select>
              </label>
              <label class="flex flex-col gap-0.5">
                <span class="text-[10px] font-semibold text-stone-600">Thêm Bạc Đánh Đổi</span>
                <select id="qdGoldSelect" class="px-2 py-1 rounded border border-[#d6cbb8] bg-white text-stone-800 text-[11px]">
                  <option value="0">0 Bạc</option>
                  <option value="150">150 Bạc (+8 điểm)</option>
                  <option value="300">300 Bạc (+17 điểm)</option>
                  <option value="500">500 Bạc (+28 điểm)</option>
                </select>
              </label>
              <label class="flex flex-col gap-0.5">
                <span class="text-[10px] font-semibold text-stone-600">Thêm Quân Lương</span>
                <select id="qdFoodSelect" class="px-2 py-1 rounded border border-[#d6cbb8] bg-white text-stone-800 text-[11px]">
                  <option value="0">0 Lương</option>
                  <option value="200">200 Lương (+8 điểm)</option>
                  <option value="400">400 Lương (+17 điểm)</option>
                </select>
              </label>
              <label class="flex flex-col gap-0.5">
                <span class="text-[10px] font-semibold text-stone-600">Tặng Thần Binh / Danh Mã</span>
                <select id="qdItemSelect" class="px-2 py-1 rounded border border-[#d6cbb8] bg-white text-stone-800 text-[11px]">
                  <option value="">Không tặng bảo vật</option>
                  ${(this.ownedItems || []).map(id => ANCILLARIES[id] ? `<option value="${id}">${ANCILLARIES[id].name} (+22 điểm)</option>` : '').join('')}
                </select>
              </label>
              <label class="flex flex-col gap-0.5">
                <span class="text-[10px] font-semibold text-stone-600">Nhượng Thành Đổi Ước</span>
                <select id="qdCitySelect" class="px-2 py-1 rounded border border-[#d6cbb8] bg-white text-stone-800 text-[11px]">
                  <option value="">Không nhượng thành</option>
                  ${this.cities.filter(c => c.owner === pf && !c.isCapital).map(c => `<option value="${c.id}">${c.name} (+36 điểm)</option>`).join('')}
                </select>
              </label>
            </div>
            <div class="tw3k-diplo-balance-wrap mt-1 flex items-center gap-3">
              <div class="flex-1 min-w-0 space-y-1.5">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <div class="text-[11px] font-semibold text-stone-700">Cân Bằng Thỏa Thuận: <span id="qdScoreBadge" class="px-2 py-0.5 rounded font-bold text-[10px] bg-stone-200 text-stone-700">--</span></div>
                  <span id="qdBalanceHint" class="text-[10px] text-stone-500 font-mono">Ngưỡng ký kết: ≥ 0</span>
                </div>
                <div id="qdBalanceBar" class="tw3k-diplo-bar-shell">
                  <div class="tw3k-diplo-bar-mid" title="Ngưỡng Chấp Thuận (0)"></div>
                  <div id="qdBalanceFill" class="tw3k-diplo-bar-fill" style="width:50%;background-color:#d97706"></div>
                </div>
                <div class="flex items-center justify-between gap-1.5 pt-0.5 flex-wrap">
                  <span class="text-[9.5px] text-stone-500">← Cự tuyệt (-40) &bull; (0) &bull; Thuận ý (+40) →</span>
                  <div class="flex items-center gap-1.5">
                    <button type="button" id="qdExecuteBtn" class="px-3 py-1.5 rounded bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white font-bold text-[11px] transition">Ký Kết &amp; Đóng Ấn</button>
                    <button type="button" id="qdUltimatumBtn" title="Cộng +28 điểm uy hiếp để ép ký ngay (-18 Tín Nghĩa); nếu vẫn bị từ chối sẽ bùng nổ chiến tranh!" class="px-2.5 py-1.5 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] text-amber-100 font-bold text-[11px] transition">⚡ Tối Hậu Thư</button>
                  </div>
                </div>
              </div>
              <div id="qdSealStamp" class="tw3k-seal-stamp rejected" title="Ấn Tín Ngoại Giao"><span>拒</span><span style="font-size:9px;letter-spacing:0">絶</span></div>
            </div>
            ${(this.tradePartners.length || this.vassals.length || (this.perTurnDeals || []).length) ? `<div class="text-[10px] text-stone-600 pt-1.5 border-t border-[#e5dac3] space-y-1">
              ${this.tradePartners.length ? `<div><strong>Thông Thương:</strong> ${this.tradePartners.map(f => FACTIONS[f]?.shortName).join(', ')} (+${this.tradePartners.length * 75} Bạc/lượt)</div>` : ''}
              ${(this.perTurnDeals || []).length ? `<div><strong>Hợp Đồng Định Kỳ:</strong> ${(this.perTurnDeals || []).map(d => `${d.label} (${d.turnsLeft} lượt)`).join(' • ')}</div>` : ''}
              ${this.vassals.length ? `<div class="space-y-1"><strong>Quản Lý Chư Hầu:</strong> ${this.vassals.map(f => {
                const guar = (this.vassalGuarantees || []).includes(f);
                return `<span class="inline-flex items-center gap-1 bg-white px-1.5 py-0.5 rounded border border-[#d6cbb8] mr-1">
                  <strong>${FACTIONS[f]?.shortName}</strong> (${guar ? '+120 Bạc • Bảo Hộ' : '+90 Bạc'})
                  ${!guar ? `<button type="button" data-guar-vassal="${f}" class="guar-vassal-btn px-1.5 py-0.2 rounded bg-emerald-700 text-white text-[9px] font-bold">Bảo Hộ</button>` : ''}
                  <button type="button" data-annex-vassal="${f}" class="annex-vassal-btn px-1.5 py-0.2 rounded bg-red-800 text-white text-[9px] font-bold">Thôn Tính</button>
                </span>`;
              }).join('')}</div>` : ''}
            </div>` : ''}
          </div>

          <!-- TW:3K Undercover Spy Network Panel -->
          <div class="bg-[#f3ede0] p-3 rounded border border-[#d6cbb8] sm:col-span-2 space-y-2">
            <div class="flex items-center justify-between flex-wrap gap-1">
              <div class="font-bold text-stone-900 text-xs">Mạng Lưới Gián Điệp Ngầm (Cài Tướng Làm Nội Gián)</div>
              <span class="text-[10px] text-stone-600">Tối đa 2 Nội Gián &bull; +25 Điểm Mạng Lưới mỗi lượt</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
              <select id="spyGenSelect" class="px-2 py-1 rounded border border-[#d6cbb8] bg-white text-stone-800 text-[11px]">
                ${Object.values(GENERALS).filter(g => g.id !== 'none').slice(0, 12).map(g => `<option value="${g.id}">${g.name} (${g.title})</option>`).join('')}
              </select>
              <select id="spyTargetSelect" class="px-2 py-1 rounded border border-[#d6cbb8] bg-white text-stone-800 text-[11px]">
                ${otherFactions.filter(f => this.cities.some(c => c.owner === f.id)).map(f => `<option value="${f.id}">Thâm nhập ${f.shortName}</option>`).join('')}
              </select>
              <button type="button" id="deploySpyBtn" class="px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-900 disabled:opacity-40 text-amber-100 font-bold text-[11px]" ${this.gold < 120 || this.spies.length >= 2 ? 'disabled' : ''}>Cài Nội Gián (120 Bạc)</button>
            </div>
            <div class="space-y-1.5">
              ${this.spies.length === 0 ? '<div class="text-[11px] text-stone-500 italic">Chưa có Nội Gián nào nằm vùng trong triều đình địch.</div>' : this.spies.map(sp => `
                <div class="bg-[#faf6ed] p-2 rounded border border-[#d6cbb8] flex flex-col gap-1.5">
                  <div class="flex items-center justify-between text-[11px]">
                    <span><strong>${sp.generalName}</strong> nằm vùng tại <strong style="color:${FACTIONS[sp.targetFaction]?.color || '#333'}">${FACTIONS[sp.targetFaction]?.shortName}</strong></span>
                    <span class="font-mono font-bold text-emerald-800">Mạng Lưới: ${sp.network}/100 &bull; <span class="${(sp.cover ?? 80) <= 25 ? 'text-red-700' : 'text-stone-700'}">Ngụy Trang: ${sp.cover ?? 80}</span></span>
                  </div>
                  <div class="grid grid-cols-2 sm:grid-cols-3 gap-1">
                    <button type="button" data-spy-id="${sp.id}" data-spy-act="poison" class="spy-act-btn py-1 px-1.5 rounded bg-amber-700 hover:bg-amber-800 disabled:opacity-40 text-white font-semibold text-[10px]" ${sp.network < 40 ? 'disabled' : ''}>Đầu Độc Lương (40)</button>
                    <button type="button" data-spy-id="${sp.id}" data-spy-act="revolt" class="spy-act-btn py-1 px-1.5 rounded bg-rose-700 hover:bg-rose-800 disabled:opacity-40 text-white font-semibold text-[10px]" ${sp.network < 45 ? 'disabled' : ''}>Bạo Loạn Trị An (45)</button>
                    <button type="button" data-spy-id="${sp.id}" data-spy-act="sow_discord" class="spy-act-btn py-1 px-1.5 rounded bg-purple-800 hover:bg-purple-900 disabled:opacity-40 text-white font-semibold text-[10px]" ${sp.network < 50 ? 'disabled' : ''}>Ly Gián Địch (50)</button>
                    <button type="button" data-spy-id="${sp.id}" data-spy-act="steal_item" class="spy-act-btn py-1 px-1.5 rounded bg-indigo-800 hover:bg-indigo-900 disabled:opacity-40 text-white font-semibold text-[10px]" ${sp.network < 55 ? 'disabled' : ''}>Trộm Thần Binh (55)</button>
                    <button type="button" data-spy-id="${sp.id}" data-spy-act="open_gate" class="spy-act-btn py-1 px-1.5 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] disabled:opacity-40 text-white font-semibold text-[10px]" ${sp.network < 60 ? 'disabled' : ''}>Mở Cổng Thành (60)</button>
                    <button type="button" data-spy-id="${sp.id}" data-spy-act="admin_defection" class="spy-act-btn py-1 px-1.5 rounded bg-emerald-800 hover:bg-emerald-900 disabled:opacity-40 text-white font-semibold text-[10px]" ${sp.network < 85 ? 'disabled' : ''}>Phản Biến Thứ Sử (85)</button>
                    <button type="button" data-spy-id="${sp.id}" data-spy-act="military_revolt" class="spy-act-btn py-1 px-1.5 rounded bg-orange-800 hover:bg-orange-900 disabled:opacity-40 text-white font-semibold text-[10px]" ${sp.network < 85 ? 'disabled' : ''}>Binh Biến Quân (85)</button>
                    <button type="button" data-spy-id="${sp.id}" data-spy-act="assassinate_leader" class="spy-act-btn py-1 px-1.5 rounded bg-stone-900 hover:bg-black disabled:opacity-40 text-amber-200 font-semibold text-[10px]" ${sp.network < 90 ? 'disabled' : ''}>Ám Sát Chủ Soái (90)</button>
                    <button type="button" data-spy-id="${sp.id}" data-spy-act="recall" class="spy-act-btn py-1 px-1.5 rounded bg-stone-500 hover:bg-stone-600 text-white font-semibold text-[10px]">Rút Về</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="bg-[#f3ede0] p-2.5 rounded border border-[#d6cbb8] sm:col-span-2 space-y-2">
            <div class="flex items-center justify-between flex-wrap gap-1">
              <div class="font-bold text-stone-900">Ngoại Giao Nhanh &amp; Hợp Tung — Quan Hệ Của ${pInfo.shortName}</div>
              <span class="text-[10px] text-stone-500">Đồng Minh: +60 Bạc/+100 Lương &bull; Thông Thương: +75 Bạc &bull; Chư Hầu: +90 Bạc</span>
            </div>
            <div class="space-y-2">${(() => {
            const topRival = otherFactions
              .map(f => ({ f, cnt: this.cities.filter(c => c.owner === f.id).length }))
              .sort((a, b) => b.cnt - a.cnt)[0];
            const canLaunch = topRival && topRival.cnt >= 2 && otherFactions.length >= 2 && this.coalitionTarget !== topRival.f.id;
            const activeBanner = this.coalitionTarget
              ? `<div class="bg-rose-50 border border-rose-300 rounded p-2 text-[11px] text-rose-900 mb-2"><strong>Liên Minh Hợp Tung đang hoạt động:</strong> ${this.coalitionMembers.map(m => FACTIONS[m]?.shortName).join(' + ')} hợp sức chống <strong>${FACTIONS[this.coalitionTarget]?.shortName}</strong>!</div>`
              : '';
            const launchBox = canLaunch
              ? `<div class="bg-amber-50 border border-amber-300 rounded p-2 flex items-center justify-between gap-2 mb-2 text-[11px]">
                   <div><strong class="text-amber-900">Hợp Tung Kháng Bá:</strong> Hiệu triệu các nước khác cùng kết minh đánh <strong style="color:${topRival.f.color}">${topRival.f.shortName}</strong> (${topRival.cnt} thành).</div>
                   <button type="button" id="launchCoalitionBtn" data-target="${topRival.f.id}" class="shrink-0 px-2.5 py-1 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] disabled:opacity-40 text-white font-bold text-[10px]" ${this.gold < 150 ? 'disabled' : ''}>Phát Động Hợp Tung (150 Bạc)</button>
                 </div>`
              : '';
            const aTier = this.getAllianceTierInfo();
            const nextTier = ALLIANCE_TIERS[aTier.tier] || null;
            const tierBar = `<div class="bg-[#faf6ed] border border-[#d6cbb8] rounded p-2 flex items-center justify-between gap-2 mb-2 text-[11px]">
              <div><strong class="text-purple-900">Đẳng Cấp Liên Minh: ${aTier.name}</strong> <span class="text-stone-600">(${aTier.desc})</span></div>
              ${nextTier ? `<button type="button" id="upgradeAllianceBtn" class="shrink-0 px-2.5 py-1 rounded bg-purple-800 hover:bg-purple-900 text-white font-bold text-[10px]">Thăng ${nextTier.name} (${nextTier.cost} Bạc)</button>` : '<span class="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px]">Tối Đa</span>'}
            </div>`;
            return tierBar + activeBanner + launchBox;
          })()}${diploRowsHtml}</div>
          </div>
        `;

        document.getElementById('actSpyBtn').addEventListener('click', () => {
          if (this.spyUsedThisTurn || this.gold < 140) return;
          this.gold -= 140;
          this.spyUsedThisTurn = true;
          this.spyActiveForNextBattle = true;
          this.log(`Điệp báo ${pInfo.shortName} xâm nhập doanh trại địch! Trận chiến tới quân địch giảm -16 sĩ khí đầu trận.`, 'bl');
          this.renderAll();
          this.openCourtModal();
        });

        document.getElementById('actCourtBtn').addEventListener('click', () => {
          if (this.spyUsedThisTurn || this.gold < 160) return;
          this.gold -= 160;
          this.spyUsedThisTurn = true;
          this.courtTrust = Math.min(100, this.courtTrust + 15);
          this.log(`${pInfo.shortName} củng cố uy tín triều chính thành công (+15 Uy Tín, hiện tại ${this.courtTrust}/100).`, 'info');
          this.renderAll();
          this.openCourtModal();
        });

        const coalBtn = document.getElementById('launchCoalitionBtn');
        if (coalBtn) {
          coalBtn.addEventListener('click', () => {
            if (this.gold < 150) return;
            this.gold -= 150;
            this.triggerCoalitionAgainst(coalBtn.dataset.target, pInfo.shortName);
            this.renderAll();
            this.openCourtModal();
          });
        }
        const updateQDPreview = () => {
          const tEl = document.getElementById('qdTargetSelect');
          if (!tEl || !tEl.value) return;
          const opts = {
            targetId: tEl.value,
            treaty: document.getElementById('qdTreatySelect').value,
            offerGold: parseInt(document.getElementById('qdGoldSelect').value, 10) || 0,
            offerFood: parseInt(document.getElementById('qdFoodSelect').value, 10) || 0,
            offerItem: document.getElementById('qdItemSelect').value || '',
            offerCityId: document.getElementById('qdCitySelect').value || ''
          };
          const ev = this.evaluateQuickDeal(opts);
          const badge = document.getElementById('qdScoreBadge');
          const exBtn = document.getElementById('qdExecuteBtn');
          const barFill = document.getElementById('qdBalanceFill');
          const seal = document.getElementById('qdSealStamp');
          if (badge) {
            badge.textContent = ev.accepted ? `Chấp Thuận (+${ev.score})` : `Từ Chối (${ev.score})`;
            badge.className = `px-2 py-0.5 rounded font-bold text-[10px] ${ev.accepted ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-red-100 text-[#9b1c1c] border border-red-300'}`;
          }
          if (barFill) {
            const pct = Math.max(4, Math.min(100, Math.round(((ev.score + 40) / 80) * 100)));
            barFill.style.width = `${pct}%`;
            barFill.style.backgroundColor = ev.accepted ? '#15803d' : (ev.score >= -12 ? '#d97706' : '#b91c1c');
          }
          if (seal) {
            seal.className = `tw3k-seal-stamp ${ev.accepted ? 'accepted tw3k-seal-stamp-slam' : 'rejected'}`;
            seal.innerHTML = ev.accepted ? '<span>允</span><span style="font-size:9px;letter-spacing:0">諾</span>' : '<span>拒</span><span style="font-size:9px;letter-spacing:0">絶</span>';
          }
          if (exBtn) exBtn.disabled = !ev.accepted || opts.offerGold > this.gold || opts.offerFood > this.food;
        };
        ['qdTargetSelect', 'qdTreatySelect', 'qdGoldSelect', 'qdFoodSelect', 'qdItemSelect', 'qdCitySelect'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.addEventListener('change', updateQDPreview);
        });
        updateQDPreview();
        document.getElementById('shiftNorthCourtBtn')?.addEventListener('click', () => {
          if (this.shiftBeimangCourt('north')) this.openCourtModal();
        });
        document.getElementById('shiftSouthCourtBtn')?.addEventListener('click', () => {
          if (this.shiftBeimangCourt('south')) this.openCourtModal();
        });
        document.getElementById('nomadRaidBtn')?.addEventListener('click', (e) => {
          if (this.nomadRaid(e.target.dataset.city)) this.openCourtModal();
        });
        document.getElementById('boostFifthSectBtn')?.addEventListener('click', () => {
          if (this.boostFifthSect()) this.openCourtModal();
        });
        document.getElementById('spreadRestBtn')?.addEventListener('click', (e) => {
          if (this.spreadRestoration(e.target.dataset.city)) this.openCourtModal();
        });
        document.getElementById('exportChronicleBtn')?.addEventListener('click', () => {
          const md = this.exportChronicleMarkdown();
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(md).catch(() => {});
          this.showToast(`Đã sao chép Niên Sử Chiến Dịch (${(this.chronicle || []).length} cột mốc)!`);
        });
        document.querySelectorAll('.tc-sec-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            if (this.studyTingchaoSecret(btn.dataset.tcSec)) this.openCourtModal();
          });
        });
        document.querySelectorAll('.tally-act-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            if (this.resolveStolenTally(btn.dataset.tallyAct)) this.openCourtModal();
          });
        });
        document.getElementById('channelDragonQiBtn')?.addEventListener('click', () => {
          if (this.channelDragonQi()) this.openCourtModal();
        });
        document.getElementById('challengeWdcBtn')?.addEventListener('click', () => {
          const sel = document.getElementById('wdcGenSelect');
          if (sel && sel.value) {
            this.challengeWudicheng(sel.value);
            this.openCourtModal();
          }
        });
        const qdUltBtn = document.getElementById('qdUltimatumBtn');
        if (qdUltBtn) {
          qdUltBtn.addEventListener('click', () => {
            const tEl = document.getElementById('qdTargetSelect');
            if (!tEl || !tEl.value) return;
            this.issueUltimatum({
              targetId: tEl.value,
              treaty: document.getElementById('qdTreatySelect').value,
              offerGold: parseInt(document.getElementById('qdGoldSelect').value, 10) || 0,
              offerFood: parseInt(document.getElementById('qdFoodSelect').value, 10) || 0,
              offerItem: document.getElementById('qdItemSelect').value || '',
              offerCityId: document.getElementById('qdCitySelect').value || ''
            });
            this.openCourtModal();
          });
        }
        document.querySelectorAll('.guar-vassal-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            if (this.guaranteeVassal(btn.dataset.guarVassal)) this.openCourtModal();
          });
        });
        document.querySelectorAll('.annex-vassal-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            if (this.annexVassal(btn.dataset.annexVassal)) this.openCourtModal();
          });
        });
        document.getElementById('upgradeAllianceBtn')?.addEventListener('click', () => {
          if (this.upgradeAllianceTier()) this.openCourtModal();
        });
        const qdBtn = document.getElementById('qdExecuteBtn');
        if (qdBtn) {
          qdBtn.addEventListener('click', () => {
            const tEl = document.getElementById('qdTargetSelect');
            if (!tEl || !tEl.value) return;
            const ok = this.executeQuickDeal({
              targetId: tEl.value,
              treaty: document.getElementById('qdTreatySelect').value,
              offerGold: parseInt(document.getElementById('qdGoldSelect').value, 10) || 0,
              offerFood: parseInt(document.getElementById('qdFoodSelect').value, 10) || 0,
              offerItem: document.getElementById('qdItemSelect').value || '',
              offerCityId: document.getElementById('qdCitySelect').value || ''
            });
            if (ok) this.openCourtModal();
          });
        }
        const depSpyBtn = document.getElementById('deploySpyBtn');
        if (depSpyBtn) {
          depSpyBtn.addEventListener('click', () => {
            const gId = document.getElementById('spyGenSelect')?.value;
            const tId = document.getElementById('spyTargetSelect')?.value;
            if (gId && tId && this.deploySpy(gId, tId)) this.openCourtModal();
          });
        }
        courtEl.querySelectorAll('.scheme-exec-btn').forEach(scBtn => {
          scBtn.addEventListener('click', () => {
            const tFac = document.getElementById('schemeTargetSelect')?.value || null;
            if (this.executeCourtScheme(scBtn.dataset.schemeId, tFac)) this.openCourtModal();
          });
        });
        courtEl.querySelectorAll('.spy-act-btn').forEach(sbtn => {
          sbtn.addEventListener('click', () => {
            if (this.runSpyAction(sbtn.dataset.spyId, sbtn.dataset.spyAct)) this.openCourtModal();
          });
        });
        courtEl.querySelectorAll('.diplo-act-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const act = btn.dataset.diploAct;
            const fid = btn.dataset.fid;
            const target = FACTIONS[fid];
            if (!target || fid === pf) return;
            const cur = this.diplo[fid] || 'truce';

            if (act === 'ally') {
              if (cur === 'truce' && this.gold >= 220) {
                this.gold -= 220;
                this.diplo[fid] = 'ally';
                this.log(`${pInfo.shortName} và ${target.shortName} chính thức ký minh ước! Nhận viện trợ +60 Bạc & +100 Lương mỗi lượt.`, 'bl');
              } else if (cur === 'war' && this.gold >= 260) {
                this.gold -= 260;
                this.diplo[fid] = 'truce';
                this.log(`${pInfo.shortName} ký hòa ước đình chiến với ${target.shortName} (-260 Bạc). Hai bên chuyển sang Trung Lập.`, 'info');
              }
            } else if (act === 'threaten' && cur !== 'ally' && !this.diploCooldown[fid]) {
              this.diploCooldown[fid] = true;
              const myT = this.getFactionTroops(pf);
              const enT = this.getFactionTroops(fid);
              if (myT >= enT * 0.75 || this.courtTrust >= 70) {
                this.gold += 180;
                this.food += 140;
                this.courtTrust = Math.max(0, this.courtTrust - 8);
                this.log(`ĐE DỌA THÀNH CÔNG! ${target.shortName} khiếp sợ uy thế ${pInfo.shortName}, phải cống nạp +180 Bạc & +140 Lương (-8 Uy Tín).`, 'bl');
              } else {
                this.diplo[fid] = 'war';
                this.courtTrust = Math.max(0, this.courtTrust - 5);
                this.log(`ĐE DỌA THẤT BẠI! ${target.shortName} khước từ yêu sách và lập tức tuyên chiến với ${pInfo.shortName}!`, 'bm');
                SoundFX.playHorn();
              }
            } else if (act === 'war' && cur !== 'war') {
              const penalty = cur === 'ally' ? 20 : 5;
              this.diplo[fid] = 'war';
              this.courtTrust = Math.max(0, this.courtTrust - penalty);
              this.log(`${pInfo.shortName} ${cur === 'ally' ? 'xé bỏ minh ước và ' : ''}chính thức KHAI CHIẾN với ${target.shortName} (-${penalty} Uy Tín)!`, 'bm');
              SoundFX.playDrum();
            }

            this.renderAll();
            this.openCourtModal();
          });
        });

        // Render General Roster (XP, Satisfaction & Equipped Thần Binh/Danh Mã) + Armory Shop (Giai đoạn 8)
        const myGenIds = [];
        for (const a of this.armies) {
          if (a.faction !== pf) continue;
          for (const sq of a.squads) {
            if (sq.general && sq.general !== 'none' && !myGenIds.includes(sq.general)) myGenIds.push(sq.general);
          }
        }
        const rosterEl = document.getElementById('generalRosterBody');
        const ownedWeapons = this.ownedItems.map(id => ANCILLARIES[id]).filter(it => it && it.slot === 'weapon');
        const ownedMounts = this.ownedItems.map(id => ANCILLARIES[id]).filter(it => it && it.slot === 'mount');

        rosterEl.innerHTML = myGenIds.length === 0
          ? '<p class="text-stone-500 text-[11px]">Chưa có danh tướng nào trong các quân đoàn hiện tại.</p>'
          : myGenIds.map(gid => {
              const g = GENERALS[gid];
              const st = this.getGenStat(gid);
              const satColor = st.satisfaction >= 75 ? 'text-emerald-700' : st.satisfaction < 40 ? 'text-red-700' : 'text-amber-800';
              const satLabel = st.satisfaction >= 75 ? 'Trung Thành (+6% Công)' : st.satisfaction < 40 ? 'Bất Mãn (-10 Sĩ Khí)' : 'Ổn Định';
              const gTitle = this.getGeneralTitle(gid);
              const gSalary = this.getGeneralSalary(gid);
              const gRealm = this.getGeneralRealm(gid);
              const nextRealm = MARTIAL_REALMS[gRealm.rank + 1] || null;
              return `
                <div class="bg-[#f3ede0] p-2.5 rounded border border-[#d6cbb8] flex flex-col gap-2">
                  <div class="flex items-center justify-between gap-2 flex-wrap">
                    <div class="flex items-center gap-2">
                      ${getGeneralPortraitSVG(gid, 40)}
                      <div>
                        <div class="font-bold text-stone-900 flex flex-wrap items-center gap-1">${g.name} <span class="px-1.5 py-0.2 rounded border text-[9px] font-bold ${gTitle.badgeCls}">${gTitle.name}</span> <span class="px-1.5 py-0.2 rounded border text-[9px] font-bold ${gRealm.badgeCls}">✦ ${gRealm.name}</span> <span class="text-amber-800 font-mono text-[10px]">Lv.${st.level} (${st.xp}/${st.level * 100} XP)</span></div>
                        <div class="text-[10px] ${satColor} font-semibold">Hài Lòng: ${st.satisfaction}/100 — ${satLabel} &bull; <span class="text-stone-700">Bổng lộc: ${gSalary} Bạc/lượt</span></div>
                        ${(() => { const des = this.getGeneralOfficeDesire(gid); return des.hasDesire ? `<div class="text-[9.5px] text-[#9b1c1c] font-semibold">⚠ ${des.label}</div>` : ''; })()}
                        ${(() => { const sb = getAncillarySetBonus(st.weapon, st.mount); return sb ? `<div class="text-[9.5px] text-amber-800 font-bold">✦ Bộ Trang Bị: ${sb.name} (${sb.desc})</div>` : ''; })()}
                        <div class="flex flex-wrap gap-1 mt-0.5">${this.getGeneralTraits(gid).map(tid => {
                          const tr = CHARACTER_TRAITS[tid];
                          return tr ? `<span title="${tr.desc}" class="px-1.5 py-0.2 rounded border text-[9px] font-bold ${tr.badgeCls}">${tr.name}</span>` : '';
                        }).join('')}</div>
                      </div>
                    </div>
                    <div class="flex items-center gap-1.5 flex-wrap">
                      ${nextRealm ? `<button type="button" data-breakthrough-gen="${gid}" class="breakthrough-gen-btn px-2 py-1 rounded bg-indigo-800 hover:bg-indigo-900 disabled:opacity-45 text-white text-[10px] font-semibold transition" ${this.gold < nextRealm.cost ? 'disabled' : ''}>Đột Phá ${nextRealm.name} (${nextRealm.cost} Bạc)</button>` : '<span class="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 text-[9px] font-bold">✦ Đỉnh Phong</span>'}
                      <button type="button" data-reward-gen="${gid}" class="reward-gen-btn px-2.5 py-1 rounded bg-amber-700 hover:bg-amber-800 disabled:opacity-45 text-white text-[10px] font-semibold transition" ${this.gold < 90 || st.satisfaction >= 100 ? 'disabled' : ''}>
                        Ban Thưởng (+20 / 90 Bạc)
                      </button>
                      ${this.familyTree?.rulerId !== gid ? `<button type="button" data-banish-gen="${gid}" class="banish-gen-btn px-2 py-1 rounded bg-stone-700 hover:bg-red-900 text-amber-100 text-[10px] font-semibold transition">Trục Xuất (+Bạc)</button>` : ''}
                    </div>
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px]">
                    <label class="flex items-center gap-1.5 bg-[#faf6ed] px-2 py-1 rounded border border-[#d6cbb8]">
                      <span class="font-semibold text-stone-600 shrink-0">⚔ Thần Binh:</span>
                      <select data-equip-slot="weapon" data-equip-gen="${gid}" class="equip-sel flex-1 bg-transparent font-semibold text-stone-800 focus:outline-none">
                        <option value="">-- Chưa trang bị --</option>
                        ${ownedWeapons.map(w => `<option value="${w.id}" ${st.weapon === w.id ? 'selected' : ''}>${w.name}</option>`).join('')}
                      </select>
                    </label>
                    <label class="flex items-center gap-1.5 bg-[#faf6ed] px-2 py-1 rounded border border-[#d6cbb8]">
                      <span class="font-semibold text-stone-600 shrink-0">🐎 Danh Mã:</span>
                      <select data-equip-slot="mount" data-equip-gen="${gid}" class="equip-sel flex-1 bg-transparent font-semibold text-stone-800 focus:outline-none">
                        <option value="">-- Chưa trang bị --</option>
                        ${ownedMounts.map(m => `<option value="${m.id}" ${st.mount === m.id ? 'selected' : ''}>${m.name}</option>`).join('')}
                      </select>
                    </label>
                    <label class="sm:col-span-2 flex items-center gap-1.5 bg-[#faf6ed] px-2 py-1 rounded border border-[#d6cbb8]">
                      <span class="font-semibold text-stone-600 shrink-0">👑 Phong Tước:</span>
                      <select data-title-gen="${gid}" class="title-sel flex-1 bg-transparent font-semibold text-stone-800 focus:outline-none">
                        ${Object.values(NOBLE_TITLES).map(nt => `<option value="${nt.id}" ${gTitle.id === nt.id ? 'selected' : ''}>${nt.name} (Phí ${nt.cost} Bạc • Bổng ${nt.salary}/lượt • +${nt.satBonus} Hài Lòng • +${nt.cmdBonus} Thống Soái)</option>`).join('')}
                      </select>
                    </label>
                  </div>
                </div>
              `;
            }).join('');

        rosterEl.querySelectorAll('.breakthrough-gen-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            if (this.breakthroughRealm(btn.dataset.breakthroughGen)) this.openCourtModal();
          });
        });

        rosterEl.querySelectorAll('.banish-gen-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            if (this.banishGeneral(btn.dataset.banishGen)) this.openCourtModal();
          });
        });

        rosterEl.querySelectorAll('.reward-gen-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const gid = btn.dataset.rewardGen;
            const st = this.getGenStat(gid);
            if (!st || this.gold < 90 || st.satisfaction >= 100) return;
            this.gold -= 90;
            st.satisfaction = Math.min(100, st.satisfaction + 20);
            this.log(`Ban thưởng cho ${GENERALS[gid].name} (-90 Bạc, Hài Lòng tăng lên ${st.satisfaction}/100).`, 'info');
            this.renderAll();
            this.openCourtModal();
          });
        });

        rosterEl.querySelectorAll('.title-sel').forEach(sel => {
          sel.addEventListener('change', () => {
            const gid = sel.dataset.titleGen;
            if (this.grantNobleTitle(gid, sel.value)) {
              this.openCourtModal();
            } else {
              sel.value = this.getGeneralTitle(gid).id;
            }
          });
        });

        rosterEl.querySelectorAll('.equip-sel').forEach(sel => {
          sel.addEventListener('change', () => {
            const gid = sel.dataset.equipGen;
            const slot = sel.dataset.equipSlot;
            const val = sel.value || null;
            // Unequip from any other general holding the same unique item
            if (val) {
              for (const [otherId, ost] of Object.entries(this.generalStats)) {
                if (otherId !== gid && ost[slot] === val) ost[slot] = null;
              }
            }
            const st = this.getGenStat(gid);
            st[slot] = val;
            if (val) {
              st.satisfaction = Math.min(100, st.satisfaction + 8);
              this.log(`Trang bị ${ANCILLARIES[val].name} cho ${GENERALS[gid].name} (+8 Hài Lòng)!`, 'bl');
            }
            this.renderAll();
            this.openCourtModal();
          });
        });

        const shopEl = document.getElementById('armoryShopBody');
        const forgeCost = this.getForgeCost();
        const forgeReady = (this.forgeCooldown || 0) <= 0 && this.gold >= forgeCost;
        const forgeBarHtml = `
          <div class="sm:col-span-2 bg-amber-50 border border-amber-300 rounded p-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
            <div>
              <div class="font-bold text-amber-950">⚒ Lò Rèn Kiếm Trủng (Đặt Rèn Thần Binh / Danh Mã — ${forgeCost} Bạc)</div>
              <div class="text-[9.5px] text-stone-600">${(this.forgeCooldown || 0) > 0 ? `Đang nguội lò: còn ${this.forgeCooldown} lượt.` : 'Sẵn sàng rèn báu vật hoàn thiện Bộ Trang Bị (Set Bonus).'}</div>
            </div>
            <div class="flex gap-1.5">
              <button type="button" id="forgeWeaponBtn" class="px-2 py-1 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] disabled:opacity-40 text-white font-bold text-[10px]" ${forgeReady ? '' : 'disabled'}>Rèn Vũ Khí (${forgeCost})</button>
              <button type="button" id="forgeMountBtn" class="px-2 py-1 rounded bg-stone-800 hover:bg-stone-900 disabled:opacity-40 text-amber-100 font-bold text-[10px]" ${forgeReady ? '' : 'disabled'}>Rèn Chiến Mã (${forgeCost})</button>
            </div>
          </div>
        `;
        shopEl.innerHTML = forgeBarHtml + Object.values(ANCILLARIES).map(it => {
          const owned = this.ownedItems.includes(it.id);
          return `
            <div class="bg-[#faf6ed] px-2.5 py-1.5 rounded border border-[#d6cbb8] flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="font-bold text-[11px] text-stone-900 truncate">${it.slot === 'weapon' ? '⚔' : '🐎'} ${it.name}</div>
                <div class="text-[10px] text-stone-600 truncate">${it.desc}</div>
              </div>
              ${owned
                ? '<span class="text-[10px] font-bold text-emerald-700 shrink-0">Đã Sở Hữu</span>'
                : `<button type="button" data-buy-item="${it.id}" class="buy-item-btn px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 disabled:opacity-45 text-amber-100 text-[10px] font-semibold shrink-0 transition" ${this.gold < it.cost ? 'disabled' : ''}>Mua (${it.cost})</button>`
              }
            </div>
          `;
        }).join('');

        shopEl.querySelectorAll('.buy-item-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const it = ANCILLARIES[btn.dataset.buyItem];
            if (!it || this.gold < it.cost || this.ownedItems.includes(it.id)) return;
            this.gold -= it.cost;
            this.ownedItems.push(it.id);
            this.log(`Thu mua ${it.name} vào Quân Khố (-${it.cost} Bạc)!`, 'bl');
            this.renderAll();
            this.openCourtModal();
          });
        });
        document.getElementById('forgeWeaponBtn')?.addEventListener('click', () => {
          if (this.commissionForgeItem('weapon')) this.openCourtModal();
        });
        document.getElementById('forgeMountBtn')?.addEventListener('click', () => {
          if (this.commissionForgeItem('mount')) this.openCourtModal();
        });

        // Render Three Teachings & Imperial Favor (Giai đoạn 22)
        const tgEl = document.getElementById('tamGiaoBody');
        if (tgEl) {
          const impSt = this.getImperialFavorStatus();
          const totalJH = this.getTotalJianghuInfluence();
          const sectCards = Object.values(THREE_TEACHINGS_SECTS).map(s => {
            const val = this.sectInfluence?.[s.id] ?? 45;
            const activePassive = val >= 60;
            return `
              <div class="bg-[#f3ede0] p-2.5 rounded border border-[#d6cbb8] space-y-1.5">
                <div class="flex items-center justify-between gap-1">
                  <span class="font-bold text-stone-900">${s.name}</span>
                  <span class="px-1.5 py-0.5 rounded border text-[9px] font-bold ${s.badgeCls}">${s.tradition}</span>
                </div>
                <div class="flex items-center gap-2">
                  <div class="flex-1 h-2 bg-stone-300 rounded overflow-hidden"><div class="h-full ${activePassive ? 'bg-emerald-600' : 'bg-amber-600'}" style="width:${val}%"></div></div>
                  <span class="font-mono text-[10px] font-bold">${val}/100</span>
                </div>
                <div class="text-[10px] ${activePassive ? 'text-emerald-800 font-semibold' : 'text-stone-600'}">${activePassive ? '✓ ' : ''}${s.passiveDesc}</div>
                <div class="flex gap-1.5 pt-0.5">
                  <button type="button" data-sect-befriend="${s.id}" class="flex-1 py-1 rounded bg-amber-700 hover:bg-amber-800 disabled:opacity-40 text-white text-[10px] font-bold" ${this.gold < 120 ? 'disabled' : ''}>Kết Giao (120B)</button>
                  <button type="button" data-sect-boon="${s.id}" title="${s.boonDesc}" class="flex-1 py-1 rounded bg-indigo-800 hover:bg-indigo-900 disabled:opacity-40 text-white text-[10px] font-bold" ${val < 35 ? 'disabled' : ''}>${s.boonName}</button>
                </div>
              </div>
            `;
          }).join('');
          tgEl.innerHTML = `
            <div class="bg-[#ebe3d2] p-2.5 rounded border border-[#cbbda3] flex flex-wrap items-center justify-between gap-2">
              <div class="text-[11px]">
                <div>Thiên Tử Uy Nghi: <strong class="font-mono ${impSt.cls}">${impSt.val}/100 — ${impSt.label}</strong> &bull; Tổng Tam Giáo: <strong class="font-mono text-indigo-900">${totalJH}/400</strong></div>
                <div class="text-[10px] text-stone-600">Duy trì Uy Nghi ≥75 nhận +10% Thuế; dưới 30 bị phong Nghịch Tặc (-12% Thuế, +6% Tham Nhũng).</div>
              </div>
              <div class="flex gap-1.5">
                <button type="button" id="tributeEmperorBtn" class="px-2.5 py-1 rounded bg-amber-700 hover:bg-amber-800 disabled:opacity-40 text-white text-[10px] font-bold" ${this.gold < 150 ? 'disabled' : ''}>Dâng Cống Thái An (150B)</button>
                <button type="button" id="openJuBeiBtn" class="px-2.5 py-1 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] text-amber-50 text-[10px] font-bold">${this.juBeiTriggered ? 'Xem Cự Bắc Thành' : 'Khởi Phát Cự Bắc Thành'}</button>
              </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${sectCards}</div>
          `;
          tgEl.querySelectorAll('[data-sect-befriend]').forEach(btn => {
            btn.addEventListener('click', () => { if (this.befriendSect(btn.dataset.sectBefriend)) this.openCourtModal(); });
          });
          tgEl.querySelectorAll('[data-sect-boon]').forEach(btn => {
            btn.addEventListener('click', () => { if (this.invokeSectBoon(btn.dataset.sectBoon)) this.openCourtModal(); });
          });
          document.getElementById('tributeEmperorBtn')?.addEventListener('click', () => {
            if (this.tributeToEmperor()) this.openCourtModal();
          });
          document.getElementById('openJuBeiBtn')?.addEventListener('click', () => {
            document.getElementById('courtModal')?.classList.add('hidden');
            this.triggerJuBeiCrisis(true);
          });
        }

        // Render Võ Bình Bảng (Giai đoạn 23)
        const mbEl = document.getElementById('martialBoardBody');
        if (mbEl) {
          const defSet = new Set(this.defeatedMasters || []);
          mbEl.innerHTML = `
            <div class="text-[11px] text-stone-700 bg-[#ebe3d2] px-2.5 py-1.5 rounded border border-[#cbbda3] flex items-center justify-between">
              <span>Danh tướng đã đánh bại: <strong class="font-mono text-[#9b1c1c]">${defSet.size}/${MARTIAL_RANKING_BOARD.length}</strong></span>
              <span class="text-[10px] text-stone-600">Đánh bại trên sa bàn hoặc gửi chiến thư luận võ (100 Bạc)</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              ${MARTIAL_RANKING_BOARD.map(m => {
                const g = GENERALS[m.id] || { name: m.id, martial: 90 };
                const beaten = defSet.has(m.id);
                return `
                  <div class="p-2 rounded border ${beaten ? 'bg-emerald-50 border-emerald-400' : 'bg-[#f3ede0] border-[#d6cbb8]'} flex items-center justify-between gap-2">
                    <div class="min-w-0">
                      <div class="font-bold text-[11px] text-stone-900">#${m.rank} ${g.name} <span class="text-[10px] font-normal text-amber-800">(${m.title})</span></div>
                      <div class="text-[10px] ${beaten ? 'text-emerald-800 font-semibold' : 'text-stone-600'}">${beaten ? '✓ Đã kích hoạt: ' : ''}${m.buffDesc}</div>
                    </div>
                    ${beaten
                      ? '<span class="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-bold shrink-0">Đã Bại</span>'
                      : `<button type="button" data-challenge-master="${m.id}" class="px-2 py-1 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] disabled:opacity-40 text-white text-[10px] font-bold shrink-0" ${this.gold < 100 ? 'disabled' : ''}>Luận Võ</button>`}
                  </div>
                `;
              }).join('')}
            </div>
          `;
          const pfB = this.playerFaction;
          const peaceFactions = Object.keys(FACTIONS).filter(f => f !== pfB && this.diplo[f] !== 'war' && this.cities.some(c => c.owner === f));
          const allRivals = Object.keys(FACTIONS).filter(f => f !== pfB && this.cities.some(c => c.owner === f));
          const mc = this.mercenaryContract;
          mbEl.innerHTML += `
            <div class="mt-3 pt-3 border-t-2 border-[#cbbda3] space-y-2">
              <div class="flex items-center justify-between flex-wrap gap-1">
                <span class="font-serif-vn font-bold text-stone-900">⚔ Mạng Lưới Du Hiệp (Tam Tiến Tam Xuất) &amp; Hợp Đồng Đánh Thuê (v38)</span>
                <div class="flex items-center gap-1.5">
                  <span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-950 font-mono font-bold text-[10px]">Danh Vọng: ${this.mercenaryFame || 0}</span>
                  <button type="button" id="toggleLootSuppliesBtn" class="px-2 py-0.5 rounded ${this.lootSuppliesMode ? 'bg-[#9b1c1c] text-white' : 'bg-stone-700 text-amber-100'} text-[10px] font-bold">
                    ${this.lootSuppliesMode ? 'Cướp Lương: BẬT' : 'Cướp Lương: Tắt'}
                  </button>
                </div>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px]">
                ${BANDIT_NETWORK_NODES.map(nd => {
                  const done = (this.banditNetworkUnlocked || []).includes(nd.id);
                  return `<div class="p-2 rounded border ${done ? 'bg-emerald-50 border-emerald-400' : 'bg-[#f3ede0] border-[#d6cbb8]'} flex items-center justify-between gap-2">
                    <div class="min-w-0">
                      <div class="font-bold text-stone-900">${nd.name}</div>
                      <div class="text-[9.5px] text-stone-600">${nd.desc}</div>
                    </div>
                    ${done
                      ? '<span class="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-bold shrink-0">Đã Mở</span>'
                      : `<button type="button" data-bandit-node="${nd.id}" class="bandit-node-btn px-2 py-1 rounded bg-stone-800 hover:bg-stone-900 disabled:opacity-40 text-amber-100 text-[9.5px] font-bold shrink-0" ${this.gold < nd.cost ? 'disabled' : ''}>Mở (${nd.cost}B)</button>`}
                  </div>`;
                }).join('')}
              </div>
              <div class="bg-[#faf6ed] p-2 rounded border border-[#d6cbb8] text-[10.5px] space-y-1.5">
                <div class="font-bold text-stone-900">Hợp Đồng Lính Đánh Thuê Giang Hồ (Cấm gộp Cầu Hòa + Đánh Thuê)</div>
                ${mc
                  ? `<div class="text-emerald-900 font-semibold">Đang thực thi: Đánh thuê cho <strong>${FACTIONS[mc.employer]?.shortName}</strong> thảo phạt <strong>${FACTIONS[mc.target]?.shortName}</strong> (còn ${mc.turnsLeft} lượt • Thưởng +${mc.rewardGold} Bạc khi hạ thành).</div>`
                  : `<div class="flex flex-wrap gap-1.5 items-center">
                      <select id="mercEmployerSel" class="flex-1 bg-white border border-stone-300 rounded px-1.5 py-1 text-[10px]">
                        ${peaceFactions.map(f => `<option value="${f}">Chủ thuê: ${FACTIONS[f].shortName}</option>`).join('')}
                      </select>
                      <select id="mercTargetSel" class="flex-1 bg-white border border-stone-300 rounded px-1.5 py-1 text-[10px]">
                        ${allRivals.map(f => `<option value="${f}">Mục tiêu: ${FACTIONS[f].shortName}</option>`).join('')}
                      </select>
                      <button type="button" id="signMercContractBtn" class="px-2.5 py-1 rounded bg-amber-700 hover:bg-amber-800 disabled:opacity-40 text-white font-bold text-[10px]" ${peaceFactions.length === 0 || allRivals.length < 2 ? 'disabled' : ''}>Ký (+180B)</button>
                    </div>`}
              </div>
            </div>
          `;
          mbEl.querySelectorAll('[data-challenge-master]').forEach(btn => {
            btn.addEventListener('click', () => {
              if (this.challengeMartialMaster(btn.dataset.challengeMaster)) this.openCourtModal();
            });
          });
          mbEl.querySelectorAll('.bandit-node-btn').forEach(btn => {
            btn.addEventListener('click', () => {
              if (this.unlockBanditNode(btn.dataset.banditNode)) this.openCourtModal();
            });
          });
          document.getElementById('toggleLootSuppliesBtn')?.addEventListener('click', () => {
            this.toggleLootSuppliesMode();
            this.openCourtModal();
          });
          const momInfo = this.getMomentumInfo();
          const luckInfo = this.getRecklessLuckStatus();
          const tribInfo = this.getTribeTributeTotals();
          mbEl.innerHTML += `
            <div class="mt-3 pt-3 border-t-2 border-[#cbbda3] space-y-2">
              <div class="flex items-center justify-between flex-wrap gap-1">
                <span class="font-serif-vn font-bold text-stone-900">🏔 Quy Phục Bộ Tộc Tây Vực &bull; Chiến Ý &bull; Đồng Hồ Vận Mệnh (v39)</span>
                <span class="text-[10px] font-mono font-bold text-amber-900">Bộ tộc: ${tribInfo.count}/${tribInfo.total} (+${tribInfo.gold}B/+${tribInfo.food}L)</span>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px]">
                <div class="p-2 rounded bg-[#faf6ed] border border-[#d6cbb8]">
                  <div class="flex justify-between font-bold text-stone-900"><span>Chiến Ý (Đề Binh Sơn)</span><span class="font-mono text-[#9b1c1c]">${momInfo.val}/10</span></div>
                  <div class="text-[9.5px] text-stone-600 mt-0.5">${momInfo.label} (Hòa bình liên tiếp: ${this.peaceStreak || 0} lượt).</div>
                </div>
                <div class="p-2 rounded bg-[#faf6ed] border border-[#d6cbb8]">
                  <div class="flex justify-between font-bold text-stone-900"><span>Đồng Hồ Vận Mệnh</span><span class="font-mono ${luckInfo.cls}">${luckInfo.val}/100</span></div>
                  <div class="text-[9.5px] text-stone-600 mt-0.5">${luckInfo.label} (-4/lượt; hoàn thành mốc dưới để kéo dài vận mệnh).</div>
                </div>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px]">
                ${WESTERN_TRIBES.map(tr => {
                  const done = (this.subjugatedTribes || []).includes(tr.id);
                  return `<div class="p-2 rounded border ${done ? 'bg-emerald-50 border-emerald-400' : 'bg-[#f3ede0] border-[#d6cbb8]'} flex items-center justify-between gap-2">
                    <div class="min-w-0">
                      <div class="font-bold text-stone-900">${tr.name}</div>
                      <div class="text-[9.5px] text-stone-600">${tr.desc}</div>
                    </div>
                    ${done
                      ? '<span class="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-bold shrink-0">Quy Phục</span>'
                      : `<button type="button" data-subjugate-tribe="${tr.id}" class="subjugate-tribe-btn px-2 py-1 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] disabled:opacity-40 text-white text-[9.5px] font-bold shrink-0" ${this.gold < tr.cost ? 'disabled' : ''}>Thu Phục (${tr.cost}B)</button>`}
                  </div>`;
                }).join('')}
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px]">
                ${RECKLESS_MISSIONS.map(rm => {
                  const claimed = (this.claimedLuckMissions || []).includes(rm.id);
                  const ready = this.canClaimLuckMission(rm.id);
                  return `<div class="p-1.5 rounded border ${claimed ? 'bg-emerald-50 border-emerald-300' : 'bg-white border-[#d6cbb8]'} flex items-center justify-between gap-1.5">
                    <div class="min-w-0">
                      <div class="font-bold text-stone-900">${rm.name}</div>
                      <div class="text-[9px] text-stone-600">${rm.desc}</div>
                    </div>
                    ${claimed
                      ? '<span class="text-[9px] font-bold text-emerald-700 shrink-0">Đã Nhận ✓</span>'
                      : `<button type="button" data-luck-mission="${rm.id}" class="luck-mission-btn px-2 py-1 rounded bg-amber-700 hover:bg-amber-800 disabled:opacity-40 text-white text-[9.5px] font-bold shrink-0" ${ready ? '' : 'disabled'}>Nhận (+${rm.luckGain})</button>`}
                  </div>`;
                }).join('')}
              </div>
            </div>
          `;
          mbEl.querySelectorAll('[data-challenge-master]').forEach(btn => {
            btn.onclick = () => { if (this.challengeMartialMaster(btn.dataset.challengeMaster)) this.openCourtModal(); };
          });
          mbEl.querySelectorAll('.bandit-node-btn').forEach(btn => {
            btn.onclick = () => { if (this.unlockBanditNode(btn.dataset.banditNode)) this.openCourtModal(); };
          });
          const lootBtn = document.getElementById('toggleLootSuppliesBtn');
          if (lootBtn) lootBtn.onclick = () => { this.toggleLootSuppliesMode(); this.openCourtModal(); };
          const signBtn = document.getElementById('signMercContractBtn');
          if (signBtn) signBtn.onclick = () => {
            const emp = document.getElementById('mercEmployerSel')?.value;
            const tgt = document.getElementById('mercTargetSel')?.value;
            if (emp && tgt && this.signMercenaryContract(emp, tgt, false).ok) this.openCourtModal();
          };
          mbEl.querySelectorAll('.subjugate-tribe-btn').forEach(btn => {
            btn.onclick = () => { if (this.subjugateTribe(btn.dataset.subjugateTribe)) this.openCourtModal(); };
          });
          mbEl.querySelectorAll('.luck-mission-btn').forEach(btn => {
            btn.onclick = () => { if (this.claimRecklessMission(btn.dataset.luckMission)) this.openCourtModal(); };
          });
          // Phase 40 UI: Tứ Đại Khuynh Hướng chữ U (0-250) & 3 Kết Cục Đại Tần / Khai Thiên Môn
          const alObj = this.ensureAlignments();
          const alBon = this.getAlignmentBonuses();
          const finDone = this.completedFinale ? ENDGAME_FINALES.find(f => f.id === this.completedFinale) : null;
          const p40Wrap = document.createElement('div');
          p40Wrap.className = 'mt-3 pt-3 border-t border-[#d6cbb8] space-y-2';
          p40Wrap.innerHTML = `
            <div class="flex items-center justify-between flex-wrap gap-2">
              <div class="text-xs font-bold text-[#9b1c1c] uppercase tracking-wide">⚖️ Tứ Đại Khuynh Hướng Chữ U (0–250) & 3 Kết Cục Khai Thiên Môn (v40.0)</div>
              <span class="text-[10px] font-semibold px-2 py-0.5 rounded bg-stone-200 text-stone-800">Thuế ×${alBon.taxMult.toFixed(2)} • Lương ×${alBon.foodMult.toFixed(2)} • Duy Trì ×${alBon.upkeepMult.toFixed(2)}</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px]">
              ${FOUR_ALIGNMENTS.map(a => {
                const ti = this.getAlignmentTier(a.id);
                const pct = Math.min(100, Math.round((ti.val / 250) * 100));
                return `<div class="p-2 rounded border border-[#d6cbb8] bg-[#f8f4ea] space-y-1">
                  <div class="flex items-center justify-between gap-1">
                    <span class="font-bold ${a.color}">${a.name}</span>
                    <span class="font-mono text-stone-800">${ti.val}/250 • ${ti.label}</span>
                  </div>
                  <div class="w-full h-1.5 rounded bg-stone-200 overflow-hidden"><div class="${a.bar} h-full" style="width:${pct}%"></div></div>
                  <div class="flex items-center justify-between gap-1.5">
                    <span class="text-[9.5px] text-stone-600">${a.desc}</span>
                    <button type="button" data-align-decree="${a.id}" class="align-decree-btn px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-900 disabled:opacity-40 text-amber-100 text-[9.5px] font-bold shrink-0" ${this.gold < 120 ? 'disabled' : ''}>Định Hướng +35 (120B)</button>
                  </div>
                </div>`;
              }).join('')}
            </div>
            <div class="pt-1 space-y-1.5">
              <div class="text-[10.5px] font-bold text-stone-900">📜 3 Kết Cục Đại Tần Kiếp Trước & Khai Thiên Môn ${finDone ? `<span class="ml-1 px-1.5 py-0.5 rounded bg-emerald-700 text-white text-[9px]">Đã Đạt: ${finDone.title}</span>` : ''}</div>
              <div class="grid grid-cols-1 gap-1.5 text-[10px]">
                ${ENDGAME_FINALES.map(f => {
                  const isDone = this.completedFinale === f.id;
                  const ready = this.canTriggerEndgameFinale(f.id);
                  return `<div class="p-2 rounded border ${isDone ? 'bg-emerald-50 border-emerald-500' : 'bg-white border-[#d6cbb8]'} flex items-center justify-between gap-2">
                    <div class="min-w-0">
                      <div class="font-bold text-stone-900">${f.name}</div>
                      <div class="text-[9.5px] text-stone-600">${f.reqText} → <b>${f.rewardText}</b></div>
                    </div>
                    ${isDone
                      ? '<span class="px-2 py-0.5 rounded bg-emerald-700 text-white text-[9px] font-bold shrink-0">Hoàn Thành ✓</span>'
                      : `<button type="button" data-finale-id="${f.id}" class="finale-trigger-btn px-2.5 py-1 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] disabled:opacity-40 text-white text-[9.5px] font-bold shrink-0" ${ready ? '' : 'disabled'}>Khai Mở</button>`}
                  </div>`;
                }).join('')}
              </div>
            </div>
          `;
          // Phase 46: Move Phase 38/39 frontier blocks cleanly into #frontierBody & Phase 40 into #alignmentsBody
          const frontierHost = document.getElementById('frontierBody');
          if (frontierHost && mbEl.children && mbEl.children.length >= 2) {
            frontierHost.innerHTML = '';
            // Move the trailing Phase 38 (Du Hiệp) and Phase 39 (Tây Vực/Chiến Ý/Vận Mệnh) divs out of martialBoardBody
            const kids = Array.from(mbEl.children);
            const frontierKids = kids.filter(k => (k.innerHTML || '').includes('Mạng Lưới Du Hiệp') || (k.innerHTML || '').includes('Quy Phục Bộ Tộc'));
            frontierKids.forEach(k => frontierHost.appendChild(k));
          }
          const alignHost = document.getElementById('alignmentsBody');
          if (alignHost) {
            alignHost.innerHTML = '';
            p40Wrap.className = 'space-y-2.5';
            alignHost.appendChild(p40Wrap);
          } else {
            mbEl.appendChild(p40Wrap);
          }
          p40Wrap.querySelectorAll('.align-decree-btn').forEach(btn => {
            btn.onclick = () => { if (this.invokeAlignmentDecree(btn.dataset.alignDecree)) this.openCourtModal(); };
          });
          p40Wrap.querySelectorAll('.finale-trigger-btn').forEach(btn => {
            btn.onclick = () => { if (this.triggerEndgameFinale(btn.dataset.finaleId)) this.openCourtModal(); };
          });
        }

        // Render Imperial Court Cabinet (Giai đoạn 14)
        const impEl = document.getElementById('imperialCourtBody');
        if (impEl) {
          const availGens = this.getAvailableCourtGenerals();
          const pmId = this.courtPositions?.primeMinister || '';
          const gcId = this.courtPositions?.grandCommandant || '';
          const corrPct = this.calcCorruption();
          const rank = this.getRankInfo();
          const pct = Math.min(100, Math.round((rank.prestige / 300) * 100));
          const genOpts = (sel) => `<option value="">-- Chưa bổ nhiệm --</option>` + availGens.map(gid => {
            const g = GENERALS[gid];
            return `<option value="${gid}" ${sel === gid ? 'selected' : ''}>${g.name} (Thống ${g.cmd} / Vũ ${g.martial})</option>`;
          }).join('');
          const pfCur = this.playerFaction;
          const sealHolder = this.imperialSealOwner || 'LD';
          const sealHeldByPlayer = sealHolder === pfCur;
          const isGov = this.isGovernorFaction(pfCur);
          const eoh = this.enemyOfHan || { target: null, turnsLeft: 0, cooldown: 0 };
          const activeRivals = Object.keys(FACTIONS).filter(f => f !== pfCur && this.cities.some(c => c.owner === f));
          const canRestore = !this.imperialRestoration && ((this.cities || []).some(c => c.id === 'thaian' && c.owner === pfCur) || sealHeldByPlayer) && (this.imperialFavor ?? 62) >= 75;

          const seatsHtml = this.emperorState?.proclaimed
            ? `<div class="mt-2 p-2 rounded bg-amber-50 border border-amber-300 text-[11px] space-y-2">
                <div class="font-bold text-amber-950">★ THIÊN HẠ TAM PHÂN — 3 HOÀNG ĐÔ &amp; BỨC THOÁI VỊ:</div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  ${(this.emperorState.seats || []).map(s => {
                    const cObj = this.cities.find(c => c.id === s.cityId);
                    const held = cObj && cObj.owner === pfCur;
                    const rivalId = cObj?.owner;
                    const abd = (!held && rivalId) ? this.canDemandAbdication(rivalId) : null;
                    return `<div class="px-2 py-1.5 rounded border ${held ? 'bg-emerald-50 border-emerald-400 text-emerald-900' : 'bg-white border-amber-300 text-stone-800'} flex flex-col justify-between gap-1">
                      <div>
                        <div class="font-bold">${s.cityName}</div>
                        <div class="text-[10px]">${held ? 'Đã kiểm soát ✓' : `Chủ: ${FACTIONS[rivalId]?.shortName || '?'}`}</div>
                      </div>
                      ${(!held && rivalId) ? `<button type="button" data-abdicate-fac="${rivalId}" class="px-2 py-1 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] disabled:opacity-40 text-white text-[10px] font-bold transition" ${abd?.ok ? '' : 'disabled'}>Bức Thoái Vị ${abd?.ok ? '✓' : `(${abd?.targetCities || 0} thành)`}</button>` : ''}
                    </div>`;
                  }).join('')}
                </div>
              </div>`
            : `<div class="mt-2 flex flex-wrap items-center justify-between gap-2 bg-[#f3ede0] p-2 rounded border border-[#d6cbb8]">
                <div class="flex-1 min-w-[180px]">
                  <div class="flex justify-between text-[11px] font-semibold text-stone-800 mb-0.5">
                    <span>Tước vị: <strong class="text-purple-900">${rank.name}</strong></span>
                    <span class="font-mono">${rank.prestige}/300 Uy Danh</span>
                  </div>
                  <div class="w-full h-2 bg-stone-300 rounded overflow-hidden"><div class="h-full bg-purple-700" style="width:${pct}%"></div></div>
                  ${isGov && !rank.canProclaim && rank.claimCheck?.reason === 'governor_lock' ? `<div class="text-[10px] text-[#9b1c1c] mt-1 font-semibold">⚠ ${rank.claimCheck.label}</div>` : ''}
                </div>
                <button type="button" id="modalProclaimBtn" class="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white text-xs font-bold" ${rank.canProclaim ? '' : 'disabled'}>
                  ★ Xưng Đế (Tam Phân)
                </button>
              </div>`;

          const phase33Html = `
            <div class="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              <div class="p-2.5 rounded border ${sealHeldByPlayer ? 'bg-amber-50 border-amber-400' : 'bg-[#f3ede0] border-[#d6cbb8]'} space-y-1">
                <div class="flex items-center justify-between gap-1">
                  <span class="font-bold text-stone-900">Ngọc Tỷ Đại Tần</span>
                  <span class="px-1.5 py-0.5 rounded text-[9px] font-bold ${sealHeldByPlayer ? 'bg-amber-700 text-amber-50' : 'bg-stone-200 text-stone-700'}">Chủ: ${FACTIONS[sealHolder]?.shortName || sealHolder}</span>
                </div>
                <div class="text-[10px] text-stone-600">Hiệu lực: +120 Uy Danh, +10 Sĩ Khí &amp; phá Hạn Chế Châu Mục. Chiếm kinh đô chủ Ngọc Tỷ để đoạt lấy.</div>
                <button type="button" id="restoreLyDuongBtn" class="w-full mt-1 px-2 py-1 rounded ${this.imperialRestoration ? 'bg-emerald-700 text-white' : 'bg-amber-800 hover:bg-amber-900 text-amber-50'} disabled:opacity-45 text-[10px] font-bold transition" ${canRestore ? '' : 'disabled'}>
                  ${this.imperialRestoration ? '✓ Đã Phục Hưng Hoàng Thất Ly Dương (+15% Thuế)' : 'Phục Hưng Hoàng Thất Ly Dương (≥75 Uy Nghi + Thái An/Ngọc Tỷ)'}
                </button>
              </div>
              <div class="p-2.5 rounded border bg-[#f3ede0] border-[#d6cbb8] space-y-1.5">
                <div class="flex items-center justify-between gap-1">
                  <span class="font-bold text-stone-900">Chiếu Chỉ Kẻ Thù (Thái An)</span>
                  <span class="text-[10px] font-mono ${eoh.target ? 'text-[#9b1c1c] font-bold' : 'text-stone-600'}">${eoh.target ? `Mục tiêu: ${FACTIONS[eoh.target]?.shortName || eoh.target} (${eoh.turnsLeft}L)` : (eoh.cooldown > 0 ? `Hồi: ${eoh.cooldown}L` : 'Sẵn sàng')}</span>
                </div>
                <div class="text-[10px] text-stone-600">Tốn 25 Uy Nghi (CD 10 lượt): +15% Công/Sĩ Khí &amp; miễn phạt Uy Nghi khi thảo phạt mục tiêu.</div>
                <div class="flex gap-1.5">
                  <select id="enemyOfHanSelect" class="flex-1 text-[11px] bg-white border border-stone-300 rounded px-1.5 py-1">
                    ${activeRivals.map(rf => `<option value="${rf}">${FACTIONS[rf]?.shortName || rf}</option>`).join('')}
                  </select>
                  <button type="button" id="declareEnemyOfHanBtn" class="px-2.5 py-1 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] disabled:opacity-45 text-white text-[10px] font-bold shrink-0" ${(eoh.cooldown > 0 || (this.imperialFavor ?? 62) < 25 || activeRivals.length === 0) ? 'disabled' : ''}>
                    Phát Chiếu (-25)
                  </button>
                </div>
              </div>
            </div>
          `;

          impEl.innerHTML = `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div class="bg-[#f3ede0] p-2.5 rounded border border-[#d6cbb8]">
                <div class="text-xs font-bold text-stone-900 mb-1">Thừa Tướng <span class="text-[10px] font-normal text-emerald-700">(-15% Tham Nhũng, +12% Thuế)</span></div>
                <select id="selectPrimeMinister" class="w-full text-xs bg-white border border-stone-300 rounded px-2 py-1">${genOpts(pmId)}</select>
              </div>
              <div class="bg-[#f3ede0] p-2.5 rounded border border-[#d6cbb8]">
                <div class="text-xs font-bold text-stone-900 mb-1">Tướng Quốc <span class="text-[10px] font-normal text-amber-800">(-18% Phí Quân, +8 Sĩ Khí)</span></div>
                <select id="selectGrandCommandant" class="w-full text-xs bg-white border border-stone-300 rounded px-2 py-1">${genOpts(gcId)}</select>
              </div>
            </div>
            <div class="text-[11px] text-stone-600 flex flex-wrap justify-between gap-2 px-1">
              <span>Tham nhũng hiện tại: <strong class="${corrPct > 15 ? 'text-[#9b1c1c]' : 'text-emerald-700'}">${corrPct}%</strong> (tăng từ thành thứ 4 trở đi; bổ nhiệm Thái Thú tại bảng Thành Trì để giảm thêm).</span>
              <span>Giới hạn Quân Đoàn: <strong class="text-stone-900">${rank.maxArmies}</strong></span>
            </div>
            ${seatsHtml}
            ${phase33Html}
          `;
          document.getElementById('selectPrimeMinister')?.addEventListener('change', (e) => {
            this.appointCourtPosition('primeMinister', e.target.value);
            this.openCourtModal();
          });
          document.getElementById('selectGrandCommandant')?.addEventListener('change', (e) => {
            this.appointCourtPosition('grandCommandant', e.target.value);
            this.openCourtModal();
          });
          document.getElementById('modalProclaimBtn')?.addEventListener('click', () => {
            if (this.proclaimEmperor()) this.openCourtModal();
          });
          document.getElementById('restoreLyDuongBtn')?.addEventListener('click', () => {
            if (this.restoreLyDuongHouse()) this.openCourtModal();
          });
          document.getElementById('declareEnemyOfHanBtn')?.addEventListener('click', () => {
            const sel = document.getElementById('enemyOfHanSelect');
            if (sel && sel.value && this.declareEnemyOfHan(sel.value)) this.openCourtModal();
          });
          impEl.querySelectorAll('[data-abdicate-fac]').forEach(btn => {
            btn.addEventListener('click', () => {
              if (this.demandAbdication(btn.dataset.abdicateFac)) this.openCourtModal();
            });
          });
          document.querySelectorAll('#courtTabBar .court-tab-btn').forEach(btn => {
            btn.onclick = () => this.setCourtTab(btn.dataset.courtTab);
          });
          this.setCourtTab(this.activeCourtTab || 'court');
        }

        // Render Family Tree, Aging & Diplomatic Marriage (Giai đoạn 18)
        const famEl = document.getElementById('familyTreeBody');
        if (famEl) {
          if (!this.familyTree?.rulerId) this.initFamilyTree();
          const ft = this.familyTree;
          const rGen = GENERALS[ft.rulerId] || { name: ft.rulerId, title: 'Quân Chủ' };
          const hGen = ft.heirId ? GENERALS[ft.heirId] : null;
          const rAge = this.getGeneralAge(ft.rulerId);
          const hAge = ft.heirId ? this.getGeneralAge(ft.heirId) : null;
          const availHeirs = this.getAvailableCourtGenerals().filter(id => id !== ft.rulerId);
          const pf = this.playerFaction;
          const marriageTargets = Object.keys(FACTIONS).filter(f =>
            f !== pf && this.cities.some(c => c.owner === f) && !(ft.marriages || []).some(m => m.faction === f)
          );
          const marriagesDoneHtml = (ft.marriages || []).length
            ? (ft.marriages || []).map(m => `<span class="inline-block px-2 py-0.5 rounded bg-rose-100 border border-rose-300 text-rose-900 text-[10px] font-bold">Thông gia: ${FACTIONS[m.faction]?.shortName || m.faction} (Lượt ${m.turn})</span>`).join(' ')
            : '<span class="text-[10px] text-stone-500">Chưa có quan hệ hòa thân với nước nào.</span>';

          famEl.innerHTML = `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div class="bg-[#f3ede0] p-2.5 rounded border border-[#d6cbb8] flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  ${getGeneralPortraitSVG(ft.rulerId, 42)}
                  <div>
                    <div class="text-[10px] font-bold uppercase text-amber-800">Quân Chủ Đời ${ft.generation || 1}</div>
                    <div class="font-bold text-xs text-stone-900">${rGen.name} <span class="font-mono text-[10px] text-stone-600">(${rAge} tuổi)</span></div>
                    <div class="text-[10px] text-stone-500">${rAge >= 65 ? 'Tuổi cao — sắp đến kỳ kế vị!' : 'Đang tại vị'}</div>
                  </div>
                </div>
                <button type="button" id="abdicateSuccessionBtn" class="px-2.5 py-1.5 rounded bg-amber-700 hover:bg-amber-800 disabled:opacity-40 text-white text-[10px] font-bold shrink-0" ${hGen ? '' : 'disabled'}>
                  Truyền Ngôi
                </button>
              </div>
              <div class="bg-[#f3ede0] p-2.5 rounded border border-[#d6cbb8] space-y-1">
                <div class="flex items-center justify-between text-[10px]">
                  <span class="font-bold uppercase text-emerald-800">Thế Tử / Người Kế Vị</span>
                  <span class="font-mono text-stone-600">${hGen ? `${hGen.name} (${hAge} tuổi)` : 'Chưa lập'}</span>
                </div>
                <select id="selectHeirDropdown" class="w-full text-xs bg-white border border-stone-300 rounded px-2 py-1">
                  <option value="">-- Chỉ định Thế Tử (+20 Hài Lòng) --</option>
                  ${availHeirs.map(gid => `<option value="${gid}" ${ft.heirId === gid ? 'selected' : ''}>${GENERALS[gid]?.name || gid} (${this.getGeneralAge(gid)} tuổi)</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="bg-[#f3ede0] p-2.5 rounded border border-[#d6cbb8] space-y-1.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-bold text-stone-800">Hòa Thân / Hôn Nhân Ngoại Giao (200 Bạc — Mở Thông Thương &amp; Đồng Minh/Đình Chiến)</span>
              </div>
              <div class="flex flex-wrap gap-1.5">${marriagesDoneHtml}</div>
              ${marriageTargets.length ? `
                <div class="flex flex-wrap gap-1.5 pt-1">
                  ${marriageTargets.slice(0, 5).map(fid => `
                    <button type="button" data-marry-fac="${fid}" class="px-2.5 py-1 rounded bg-rose-700 hover:bg-rose-800 disabled:opacity-40 text-white text-[10px] font-bold" ${this.gold < 200 ? 'disabled' : ''}>
                      Hòa Thân ${FACTIONS[fid]?.shortName || fid} (200B)
                    </button>
                  `).join('')}
                </div>
              ` : ''}
            </div>
          `;
          document.getElementById('selectHeirDropdown')?.addEventListener('change', (e) => {
            if (e.target.value && this.designateHeir(e.target.value)) this.openCourtModal();
          });
          document.getElementById('abdicateSuccessionBtn')?.addEventListener('click', () => {
            if (this.triggerSuccession('abdicate')) this.openCourtModal();
          });
          famEl.querySelectorAll('[data-marry-fac]').forEach(btn => {
            btn.addEventListener('click', () => {
              if (this.proposeMarriage(btn.dataset.marryFac)) this.openCourtModal();
            });
          });
        }

        const gxEl = document.getElementById('guanxiList');
        const dynHtml = (this.dynamicBonds || []).map(b => {
          const badge = b.type === 'sworn' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-[#9b1c1c]';
          const tag = b.type === 'sworn' ? 'Kim Lan Động' : 'Tử Thù Động';
          return `<div class="bg-[#faf6ed] px-2.5 py-1.5 rounded border border-amber-300 flex flex-wrap items-center justify-between gap-1">
            <div><span class="font-bold text-stone-900">${b.label}</span></div>
            <span class="text-[10px] font-bold px-1.5 py-0.5 rounded ${badge}">${tag}</span>
          </div>`;
        }).join('');
        gxEl.innerHTML = GUANXI_BONDS.map(b => {
          const resolvedTag = (b.id === 'bach_y_nghi_ky' && this.resolvedBachY) ? ' <span class="text-emerald-700 font-bold">(Đã hóa giải)</span>' : '';
          const badge = b.type === 'ally' ? 'bg-emerald-100 text-emerald-800' : b.type === 'rival' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800';
          return `
            <div class="bg-[#f3ede0] px-2.5 py-1.5 rounded border border-[#d6cbb8] flex flex-wrap items-center justify-between gap-1">
              <div><span class="font-bold text-stone-900">${b.name}</span>${resolvedTag} <span class="text-stone-600">— ${b.desc}</span></div>
              <span class="text-[10px] font-bold px-1.5 py-0.5 rounded ${badge}">${b.type === 'ally' ? 'Hiệp Đồng' : b.type === 'rival' ? 'Thâm Thù' : 'Nghi Kỵ'}</span>
            </div>
          `;
        }).join('') + dynHtml;

        document.getElementById('courtModal').classList.remove('hidden');
      },

      assignGuestToArmy(armyId, guestId) {
        const army = this.armies.find(a => a.id === armyId && a.faction === this.playerFaction);
        if (!army) return;
        // Remove guest from any other squad first
        for (const a of this.armies) {
          for (const sq of a.squads) {
            if (sq.general === guestId) sq.general = 'none';
          }
        }
        const emptySlot = army.squads.find(sq => sq.general === 'none') || army.squads[0];
        if (emptySlot) {
          emptySlot.general = guestId;
          this.log(`Đã điều động Khách Khanh ${GENERALS[guestId].name} dẫn đầu ${emptySlot.name} (${army.name})!`, 'bl');
          this.renderAll();
        }
      },

      checkCampaignEnd() {
        const pf = this.playerFaction;
        const fInfo = FACTIONS[pf] || FACTIONS.BL;
        const targetCity = this.cities.find(c => c.id === fInfo.targetCityId);
        const myCount = this.cities.filter(c => c.owner === pf).length;
        const modal = document.getElementById('campEndModal');
        const title = document.getElementById('campEndTitle');
        const desc = document.getElementById('campEndDesc');

        const empWon = this.emperorState?.proclaimed && (this.emperorState.seats || []).length >= 2 &&
          this.emperorState.seats.every(s => this.cities.find(c => c.id === s.cityId)?.owner === pf);
        if (empWon) {
          this.finished = true;
          title.textContent = `${fInfo.upper} NHẤT THỐNG THIÊN HẠ!`;
          title.className = 'font-serif-vn text-2xl font-bold mb-1 text-amber-700';
          desc.textContent = `Bạn đã thu phục trọn vẹn cả ${(this.emperorState.seats || []).length} Hoàng Đô trong cục diện Thiên Hạ Tam Phân ở Năm ${this.getYear()}, đăng cơ Thiên Tử chấm dứt loạn thế Tuyết Trung!`;
          modal.classList.remove('hidden');
        } else if (targetCity && targetCity.owner === pf) {
          this.finished = true;
          title.textContent = `${fInfo.upper} ĐẠI THẮNG CHIẾN DỊCH!`;
          title.className = 'font-serif-vn text-2xl font-bold mb-1 text-[#9b1c1c]';
          desc.textContent = `Bạn đã đánh chiếm ${fInfo.targetCityName} ở Năm ${this.getYear()} (${this.getSeason().name}), viết lại cục diện thiên hạ Tuyết Trung!`;
          modal.classList.remove('hidden');
        } else if (myCount === 0) {
          this.finished = true;
          title.textContent = `${fInfo.upper} THẤT THỦ`;
          title.className = 'font-serif-vn text-2xl font-bold mb-1 text-[#1e3a5f]';
          desc.textContent = `Toàn bộ thành trì ${fInfo.shortName} đã thất thủ ở Năm ${this.getYear()}. Hãy chọn lại thế lực hoặc điều chỉnh chiến thuật.`;
          modal.classList.remove('hidden');
        }
      },

      recruitSquad(armyId, unitType) {
        const army = this.armies.find(a => a.id === armyId);
        const cost = RECRUIT_COSTS[unitType];
        if (!army || army.squads.length >= 5) return;
        const tallyMult = (this.stolenTally && this.stolenTally.active) ? 1.20 : 1.0;
        const recGold = Math.round(cost.gold * tallyMult);
        const recFood = Math.round(cost.food * tallyMult);
        if (this.gold < recGold || this.food < recFood) return;

        this.gold -= recGold;
        this.food -= recFood;
        const base = UNIT_TYPES[unitType];
        const recCity = this.cities.find(c => c.id === army.cityId);
        const fastM = Boolean((recCity && this.assignments?.[recCity.id]?.element === 'fire') || (recCity && this.getCityResource(recCity)?.id === 'warhorses'));
        const initMuster = fastM ? 2 : 3;
        army.squads.push({
          id: `sq_${Date.now()}_${Math.floor(Math.random() * 999)}`,
          name: cost.name,
          type: unitType,
          general: 'none',
          gambit: unitType === 'heavy_cav' ? 'flank' : 'hold',
          currentHp: Math.round(base.maxHp * 0.30),
          musteringTurns: initMuster,
          mustering: true,
          countScale: 1.0
        });
        army.mustering = true;
        this.log(`CHIÊU BINH TẬP KẾT: Tuyển 1 đạo ${cost.name} vào ${army.name} (30% quân số ban đầu, tập kết đủ sau ${initMuster} lượt${fastM ? ' — tăng tốc nhờ Hỏa/Chiến Mã' : ''}).`, 'bl');
        this.renderAll();
      },

      replenishArmy(armyId) {
        const army = this.armies.find(a => a.id === armyId);
        if (!army || this.gold < 120 || this.food < 100) return;
        this.gold -= 120;
        this.food -= 100;
        for (const sq of army.squads) {
          sq.currentHp = Math.round(UNIT_TYPES[sq.type].maxHp * (sq.countScale || 1));
        }
        this.log(`Bổ sung đầy đủ quân số cho ${army.name} (-120 Bạc, -100 Lương).`, 'bl');
        this.renderAll();
      },

      upgradeCity(cityId, kind) {
        const city = this.cities.find(c => c.id === cityId && c.owner === this.playerFaction);
        if (!city) return;
        this.ensureCityFields(city);
        const disc = this.assignments?.[cityId]?.element === 'metal' ? 0.80 : 1.0;
        const cFarm = Math.round(260 * disc), cBar = Math.round(280 * disc), cMkt = Math.round(270 * disc), cWall = Math.round(300 * disc), cPost = Math.round(240 * disc);
        if (kind === 'farm' && this.gold >= cFarm) {
          this.gold -= cFarm;
          city.farmLvl++;
          this.log(`Nâng cấp Nông Điền tại ${city.name} lên Cấp ${city.farmLvl} (-${cFarm} Bạc, +90 Lương/lượt).`, 'bl');
        } else if (kind === 'barrack' && this.gold >= cBar) {
          this.gold -= cBar;
          city.barrackLvl++;
          city.goldYield += 45;
          this.log(`Nâng cấp Quân Doanh tại ${city.name} lên Cấp ${city.barrackLvl} (-${cBar} Bạc, +45 Bạc/lượt & tăng quân đồn trú).`, 'bl');
        } else if (kind === 'market' && this.gold >= cMkt) {
          this.gold -= cMkt;
          city.marketLvl++;
          this.log(`Nâng cấp Thương Quán tại ${city.name} lên Cấp ${city.marketLvl} (-${cMkt} Bạc, +95 Bạc/lượt).`, 'bl');
        } else if (kind === 'wall' && this.gold >= cWall) {
          this.gold -= cWall;
          city.wallLvl++;
          city.publicOrder = Math.min(100, city.publicOrder + 12);
          this.log(`Gia cố Tường Thành tại ${city.name} lên Cấp ${city.wallLvl} (-${cWall} Bạc, +12 Trị An & +4 Trị An/lượt).`, 'bl');
        } else if (kind === 'post' && this.gold >= cPost) {
          this.gold -= cPost;
          city.postLvl++;
          city.publicOrder = Math.min(100, city.publicOrder + 8);
          this.log(`Mở rộng Dịch Trạm tại ${city.name} lên Cấp ${city.postLvl} (-${cPost} Bạc, +8% hồi quân & +3 Trị An/lượt).`, 'bl');
        }
        this.renderAll();
      },

      raiseNewArmy(cityId) {
        const pf = this.playerFaction;
        const fInfo = FACTIONS[pf] || FACTIONS.BL;
        const myArmies = this.armies.filter(a => a.faction === pf);
        if (myArmies.length >= this.getMaxArmies() || this.gold < 320 || this.food < 160) return;
        if (this.armies.some(a => a.cityId === cityId)) return;
        this.gold -= 320;
        this.food -= 160;
        const rCity = this.cities.find(c => c.id === cityId);
        const fastM = Boolean((rCity && this.assignments?.[rCity.id]?.element === 'fire') || (rCity && this.getCityResource(rCity)?.id === 'warhorses'));
        const initMuster = fastM ? 2 : 3;
        const newId = `army_${pf.toLowerCase()}_${Date.now()}`;
        this.armies.push({
          id: newId,
          name: `${fInfo.shortName} Tân Quân #${myArmies.length + 1}`,
          faction: pf,
          cityId,
          moved: true,
          supplies: 100,
          mustering: true,
          squads: [
            { id: `sq_n1_${Date.now()}`, name: 'Trường Thương Tân Quân', type: 'spear', general: 'none', gambit: 'hold', currentHp: Math.round(1350 * 0.35), musteringTurns: initMuster, countScale: 1.0 },
            { id: `sq_n2_${Date.now()}`, name: 'Đao Thuẫn Tân Quân', type: 'infantry', general: 'none', gambit: 'charge', currentHp: Math.round(1450 * 0.35), musteringTurns: initMuster, countScale: 1.0 }
          ]
        });
        this.selectedArmyId = newId;
        this.log(`CHIÊU BINH TẬP KẾT: Thành lập tân quân tại ${rCity?.name || cityId} (35% quân số, tập kết đủ trong ${initMuster} lượt${fastM ? ' — tăng tốc Hỏa/Chiến Mã' : ''}).`, 'bl');
        this.renderAll();
      },

      renderAll() {
        const sea = this.getSeason();
        if (typeof SoundFX !== 'undefined' && SoundFX.setSeasonTheme) SoundFX.setSeasonTheme(sea.id);
        const eco = this.calcEconomy();
        const pf = this.playerFaction;
        const fInfo = FACTIONS[pf] || FACTIONS.BL;
        const myCitiesCount = this.cities.filter(c => c.owner === pf).length;

        const pfBadge = document.getElementById('campPlayerFactionBadge');
        if (pfBadge) {
          pfBadge.textContent = fInfo.shortName;
          pfBadge.className = `px-2.5 py-0.5 rounded-full font-bold border ${fInfo.badgeCls}`;
        }
        const objEl = document.getElementById('campObjectiveText');
        if (objEl) objEl.innerHTML = fInfo.objectiveHtml;

        const sb = document.getElementById('campSeasonBadge');
        sb.textContent = sea.name;
        sb.className = `px-2.5 py-0.5 rounded-full font-bold border ${sea.badge}`;
        document.getElementById('campTurnText').textContent = `Năm ${this.getYear()} • Lượt ${this.turn}`;
        document.getElementById('campSeasonRule').textContent = sea.rule;

        document.getElementById('campGold').textContent = this.gold;
        const gNet = document.getElementById('campGoldNet');
        gNet.textContent = `(${eco.goldNet >= 0 ? '+' : ''}${eco.goldNet})`;
        gNet.className = `text-[11px] font-mono ${eco.goldNet >= 0 ? 'text-emerald-700' : 'text-red-700'}`;
        gNet.title = `Thu: +${eco.goldIn} | Duy trì & Bổng lộc tướng (${eco.generalSalaries || 0}): -${eco.goldIn - eco.goldNet}`;
        const taxSel = document.getElementById('campTaxSelect');
        if (taxSel) taxSel.value = String(this.taxLevel ?? 2);
        const dqEl = document.getElementById('campDragonQi');
        if (dqEl) {
          const dq = this.getDragonQiTier();
          dqEl.textContent = `${dq.qi} (${dq.name})`;
          dqEl.className = `font-mono ${dq.color}`;
        }

        document.getElementById('campFood').textContent = this.food;
        const fNet = document.getElementById('campFoodNet');
        fNet.textContent = `(${eco.foodNet >= 0 ? '+' : ''}${eco.foodNet})`;
        fNet.className = `text-[11px] font-mono ${eco.foodNet >= 0 ? 'text-emerald-700' : 'text-red-700'}`;

        document.getElementById('campCitiesCount').textContent = `${myCitiesCount}/${this.cities.length}`;
        document.getElementById('campCourtTrust').textContent = this.courtTrust;
        const impElHud = document.getElementById('campImperialFavor');
        if (impElHud) {
          const impSt = this.getImperialFavorStatus();
          impElHud.textContent = `${impSt.val} (${impSt.label})`;
          impElHud.className = `font-mono ${impSt.cls}`;
        }
        const corrEl = document.getElementById('campCorruptionVal');
        if (corrEl) {
          const cPct = this.calcCorruption();
          corrEl.textContent = `${cPct}%`;
          corrEl.className = `font-mono ${cPct >= 20 ? 'text-[#9b1c1c]' : cPct > 0 ? 'text-amber-700' : 'text-emerald-700'}`;
        }
        const prestEl = document.getElementById('campPrestigeVal');
        const rankInfo = this.getRankInfo();
        if (prestEl) prestEl.textContent = `${rankInfo.prestige} (${rankInfo.name})`;
        const pBtn = document.getElementById('proclaimEmperorBtn');
        const sBadge = document.getElementById('emperorSeatsBadge');
        if (pBtn) pBtn.classList.toggle('hidden', !rankInfo.canProclaim || Boolean(this.emperorState?.proclaimed));
        if (sBadge) {
          if (this.emperorState?.proclaimed) {
            const held = (this.emperorState.seats || []).filter(s => this.cities.find(c => c.id === s.cityId)?.owner === pf).length;
            sBadge.textContent = `★ Tam Phân: ${held}/${(this.emperorState.seats || []).length} Hoàng Đô`;
            sBadge.classList.remove('hidden');
          } else {
            sBadge.classList.add('hidden');
          }
        }
        const eraObj = START_DATES[this.eraId] || START_DATES.culocdo;
        const eraBadge = document.getElementById('campEraBadge');
        if (eraBadge) eraBadge.textContent = eraObj.shortBadge;
        const bmBadge = document.getElementById('campBattleModeBadge');
        if (bmBadge) {
          const mInfo = CAMPAIGN_MODES[this.battleMode || 'romance'];
          bmBadge.textContent = mInfo.short;
          bmBadge.className = this.battleMode === 'records'
            ? 'px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-100 text-[10px] font-bold transition'
            : 'px-2 py-0.5 rounded bg-purple-900 hover:bg-purple-800 text-amber-100 text-[10px] font-bold transition';
        }
        const coalBadge = document.getElementById('campCoalitionBadge');
        if (coalBadge) {
          if (this.coalitionTarget) {
            coalBadge.textContent = `Hợp Tung vs ${FACTIONS[this.coalitionTarget]?.shortName || ''}`;
            coalBadge.classList.remove('hidden');
          } else {
            coalBadge.classList.add('hidden');
          }
        }
        const eraObjEl = document.getElementById('campObjectiveText');
        if (eraObjEl) eraObjEl.innerHTML = this.getFactionInfo(pf).objectiveHtml;
        const rBadge = document.getElementById('reformPointBadge');
        if (rBadge) {
          rBadge.textContent = this.reformPoints;
          rBadge.classList.toggle('hidden', this.reformPoints <= 0);
        }
        const cBadge = document.getElementById('councilBadge');
        if (cBadge) {
          const curY = this.getYear();
          const needsCouncil = !this.activeCouncilDecree || this.activeCouncilDecree.year !== curY;
          cBadge.textContent = needsCouncil ? 'Họp' : '✓';
          cBadge.classList.toggle('hidden', false);
          cBadge.className = needsCouncil
            ? 'ml-1 px-1.5 py-0.5 rounded-full bg-amber-300 text-stone-900 text-[10px] font-bold animate-pulse'
            : 'ml-1 px-1.5 py-0.5 rounded-full bg-emerald-300 text-emerald-950 text-[10px] font-bold';
        }
        document.getElementById('campArmyCountTag').textContent = `Quân đoàn: ${this.armies.filter(a => a.faction === pf).length}/${this.getMaxArmies()}`;

        const logEl = document.getElementById('campLog');
        const seasonColors = { 'Xuân': '#23704b', 'Hạ': '#c53024', 'Thu': '#b47b09', 'Đông': '#1d4ed8' };
        logEl.innerHTML = [...this.logs].reverse().map(l => {
          const color = l.type === 'bl' ? 'text-[#9b1c1c]' : l.type === 'bm' ? 'text-[#1e3a5f] font-semibold' : 'text-stone-600';
          const sc = seasonColors[l.season] || '#78716c';
          return `<div class="tw3k-log-entry ${color}" style="border-left-color:${sc}"><span class="font-mono text-[10px] px-1 py-0.2 rounded mr-1" style="background:${sc}18;color:${sc}">L${l.turn} ${l.season}</span>${l.text}</div>`;
        }).join('');

        // Phase 20: Update Asymmetric Faction Mechanic Bar & Strategic Resources Strip
        const mech = this.getFactionMechanic(pf);
        const fVal = typeof this.factionMeter === 'number' ? this.factionMeter : mech.start;
        const fTier = this.getFactionMechanicTier(pf);
        const fmTitle = document.getElementById('factionMeterTitle');
        const fmVal = document.getElementById('factionMeterVal');
        const fmFill = document.getElementById('factionMeterFill');
        const fmTier = document.getElementById('factionMeterTier');
        if (fmTitle) fmTitle.textContent = `${mech.name}:`;
        if (fmVal) fmVal.textContent = `${fVal}/100`;
        if (fmFill) {
          fmFill.style.width = `${fVal}%`;
          fmFill.style.backgroundColor = mech.barColor;
        }
        if (fmTier) fmTier.textContent = fTier.label;
        const eb1 = document.getElementById('factionEdictBtn1');
        const eb2 = document.getElementById('factionEdictBtn2');
        if (eb1 && mech.edicts[0]) {
          eb1.textContent = mech.edicts[0].label;
          eb1.title = mech.edicts[0].tip;
          eb1.disabled = fVal < mech.edicts[0].cost;
        }
        if (eb2 && mech.edicts[1]) {
          eb2.textContent = mech.edicts[1].label;
          eb2.title = mech.edicts[1].tip;
          eb2.disabled = fVal < mech.edicts[1].cost;
        }
        const resStrip = document.getElementById('ownedResourcesStrip');
        if (resStrip) {
          const rCounts = this.getOwnedResources(pf);
          const ownedList = Object.entries(rCounts).filter(([, cnt]) => cnt > 0);
          resStrip.innerHTML = ownedList.length
            ? `<span class="text-stone-500 font-semibold mr-0.5">Tài nguyên:</span>` + ownedList.map(([rid, cnt]) => {
                const r = STRATEGIC_RESOURCES[rid];
                return `<span title="${r.name}: ${r.desc}" class="px-1.5 py-0.5 rounded border font-semibold ${r.badgeCls}">${r.icon} ${r.name}${cnt > 1 ? ` ×${cnt}` : ''}</span>`;
              }).join('')
            : `<span class="text-stone-500">Chưa kiểm soát tài nguyên đặc sản</span>`;
        }

        this.renderCityPanel();
        this.renderArmyPanel();
        this.renderMap();
        if (this.syncFloatingHud) this.syncFloatingHud();
      },

      // Phase 43: Sync Map-First Floating HUD (Faction Seal, Momentum/Luck Pill & Bronze End-Turn Wheel)
      syncFloatingHud() {
        const pf = this.playerFaction || 'BL';
        const fInfo = FACTIONS[pf] || { color: '#9b1c1c', shortName: 'Bắc Lương' };
        const glyphMap = {
          BL: '涼', BM: '莽', LD: '離', TS: '楚',
          TH: '蜀', DV: '越', ND: '唐', BH: '漢', DN: '魏', HT: '宋'
        };
        const sealEl = document.getElementById('tw3kFactionSealGlyph');
        if (sealEl) {
          sealEl.textContent = glyphMap[pf] || (fInfo.shortName ? fInfo.shortName[0] : '雪');
          sealEl.style.background = `radial-gradient(circle at 35% 30%, ${fInfo.color || '#9b1c1c'} 0%, #1b1613 100%)`;
        }
        const momEl = document.getElementById('hudMomentumVal');
        if (momEl) momEl.textContent = `${this.momentum ?? 3}/10`;
        const luckEl = document.getElementById('hudLuckVal');
        if (luckEl) luckEl.textContent = `${this.recklessLuck ?? 65}`;
        const unmoved = (this.armies || []).filter(a => a.faction === pf && !a.moved).length;
        const unmEl = document.getElementById('hudUnmovedVal');
        if (unmEl) unmEl.textContent = `${unmoved}`;

        const sea = this.getSeason ? this.getSeason() : { id: 'spring', name: 'Mùa Xuân' };
        const seaIcons = { spring: '🌸', summer: '☀️', autumn: '🍁', winter: '❄️' };
        const icon = seaIcons[sea.id] || '🌸';
        const iconEl = document.getElementById('hudBronzeSeasonIcon');
        if (iconEl) iconEl.textContent = icon;
        const wheelName = document.getElementById('hudSeasonWheelName');
        if (wheelName) wheelName.textContent = `${icon} ${sea.name}`;
        const wheelHint = document.getElementById('hudSeasonWheelHint');
        if (wheelHint) wheelHint.textContent = unmoved > 0 ? `Còn ${unmoved} quân chưa đi` : 'Sẵn sàng Qua Lượt ✓';
        const bronzeBtn = document.getElementById('tw3kBronzeEndTurnBtn');
        if (bronzeBtn && bronzeBtn.classList) {
          if (unmoved === 0) bronzeBtn.classList.add('tw3k-ready');
          else bronzeBtn.classList.remove('tw3k-ready');
        }
        return { pf, glyph: glyphMap[pf] || '雪', season: sea.id, icon, unmoved };
      },

      renderCityPanel() {
        const city = this.cities.find(c => c.id === this.selectedCityId) || this.cities[0];
        const gpCity = this.getGatePassInfo(city);
        document.getElementById('campCityTitle').textContent = `${city.name}${city.isCapital ? ' ★' : ''}${gpCity ? ` [${gpCity.name} • Ải Khẩu]` : ''}`;
        const badge = document.getElementById('campCityOwnerBadge');
        const oFac = FACTIONS[city.owner] || FACTIONS.BM;
        badge.textContent = oFac.shortName;
        badge.className = `text-[10px] font-bold px-2 py-0.5 rounded border ${oFac.badgeCls}`;

        this.ensureCityFields(city);
        const totalGold = city.goldYield + (city.marketLvl - 1) * 95;
        const totalFood = city.foodYield + (city.farmLvl - 1) * 90;
        const po = city.publicOrder;
        const poColor = po >= 75 ? 'bg-emerald-600' : po < 35 ? 'bg-red-600' : 'bg-amber-600';
        const poTag = po >= 75 ? 'An Cư (+10% Thu)' : po < 35 ? 'Nguy Cơ Bạo Loạn!' : 'Ổn Định';
        const popK = ((city.population || 88000) / 1000).toFixed(1);
        const curAdmin = (this.courtPositions?.administrators || {})[city.id] || '';
        const adminBoxHtml = city.owner === this.playerFaction ? `
          <div class="bg-[#ebe3d2] p-2 rounded border border-[#d6cbb8] space-y-1">
            <div class="flex items-center justify-between text-[10px]">
              <span class="font-bold text-stone-800">Nhân Khẩu: <span class="font-mono text-purple-900">${popK}k</span></span>
              <span class="text-stone-600">${curAdmin ? 'Thái Thú: +18% Thu & +6 Trị An' : 'Chưa có Thái Thú'}</span>
            </div>
            <div class="flex items-center gap-1.5">
              <span class="text-[10px] font-semibold text-stone-700 shrink-0">Thái Thú:</span>
              <select id="cityAdminSelect" class="flex-1 text-[11px] bg-white border border-stone-300 rounded px-1.5 py-0.5">
                <option value="">-- Tự quản --</option>
                ${this.getAvailableCourtGenerals().map(gid => `<option value="${gid}" ${curAdmin === gid ? 'selected' : ''}>${GENERALS[gid]?.name || gid}</option>`).join('')}
              </select>
            </div>
            ${(() => {
              const curAsgn = this.getCityAssignment(city.id);
              const asgnSpec = curAsgn ? WUXING_ASSIGNMENTS[curAsgn.element] : null;
              const availAsgn = this.getAvailableAssignmentGenerals(city.id);
              return `
                <div class="pt-1 border-t border-[#d6cbb8]/80 space-y-1">
                  <div class="flex items-center justify-between text-[10px]">
                    <span class="font-semibold text-indigo-900">Điều Phái (Ngũ Hành):</span>
                    <span class="font-mono text-[10px] ${curAsgn ? 'text-indigo-800 font-bold' : 'text-stone-500'}">${curAsgn ? `${asgnSpec.name} (${curAsgn.turnsLeft}/${curAsgn.totalTurns}L)` : 'Trống'}</span>
                  </div>
                  <select id="cityAssignSelect" class="w-full text-[11px] bg-white border border-indigo-300 rounded px-1.5 py-0.5">
                    <option value="">-- Không điều phái --</option>
                    ${availAsgn.map(gid => {
                      const el = getGeneralElement(gid);
                      const sp = WUXING_ASSIGNMENTS[el.id] || WUXING_ASSIGNMENTS.earth;
                      return `<option value="${gid}" ${curAsgn?.genId === gid ? 'selected' : ''}>${GENERALS[gid]?.name || gid} [${el.name.split(' ')[0]}: ${sp.name}]</option>`;
                    }).join('')}
                  </select>
                  ${curAsgn ? `<div class="text-[9px] text-indigo-900 bg-indigo-50/80 px-1.5 py-0.5 rounded border border-indigo-200">${asgnSpec.desc}</div>` : ''}
                </div>
              `;
            })()}
          </div>
        ` : `<div class="text-[10px] text-stone-600 bg-[#ebe3d2] px-2 py-1 rounded border border-[#d6cbb8]">Nhân Khẩu thành: <strong class="font-mono text-stone-900">${popK}k</strong></div>`;
        const activeSiegeHere = (this.sieges || {})[city.id];
        const eqRam = activeSiegeHere?.equipment?.ram || 0;
        const eqTow = activeSiegeHere?.equipment?.tower || 0;
        const eqPts = activeSiegeHere?.buildPoints || 0;
        const siegeBannerHtml = activeSiegeHere ? `
          <div class="bg-red-50 border border-[#9b1c1c] rounded p-2 space-y-1.5">
            <div class="flex items-center justify-between text-[11px] font-bold text-[#9b1c1c]">
              <span>Đang Bao Vây (Lượt ${activeSiegeHere.turns}/${activeSiegeHere.maxTurns || 3})</span>
              <span>Địch hao -${activeSiegeHere.starvationPct}%</span>
            </div>
            <div class="text-[10px] text-stone-700 flex justify-between">
              <span>Khí cụ: <strong>Xung Xa ${eqRam}</strong> &bull; <strong>Tháp Công ${eqTow}</strong></span>
              <span class="font-mono text-amber-800 font-bold">Điểm đóng: ${eqPts}</span>
            </div>
            <div class="grid grid-cols-2 gap-1">
              <button type="button" id="buildRamBtn" class="py-1 px-1.5 rounded bg-amber-700 hover:bg-amber-800 disabled:opacity-40 text-white text-[10px] font-bold" ${(eqPts < 1 || this.gold < 40) ? 'disabled' : ''}>+Xung Xa (40B)</button>
              <button type="button" id="buildTowerBtn" class="py-1 px-1.5 rounded bg-amber-700 hover:bg-amber-800 disabled:opacity-40 text-white text-[10px] font-bold" ${(eqPts < 1 || this.gold < 40) ? 'disabled' : ''}>+Tháp Công (40B)</button>
            </div>
            <div class="flex gap-1.5">
              <button type="button" id="citySiegeAssaultBtn" class="flex-1 py-1 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] text-white text-[11px] font-bold">Công Phá Ngay</button>
              <button type="button" id="citySiegeLiftBtn" class="px-2.5 py-1 rounded bg-stone-200 hover:bg-stone-300 text-stone-800 text-[11px] font-semibold">Rút Vây</button>
            </div>
          </div>
        ` : '';
        const cityRes = this.getCityResource(city);
        const resCardHtml = `
          <div class="px-2 py-1.5 rounded border ${cityRes.badgeCls} text-[10px]">
            <div class="flex items-center justify-between font-bold">
              <span>${cityRes.icon} Đặc sản: ${cityRes.name}</span>
              <span class="text-[9px] uppercase opacity-80">${city.owner === this.playerFaction ? 'Đang khai thác ✓' : 'Thuộc nước khác'}</span>
            </div>
            <div class="mt-0.5 opacity-90">${cityRes.desc}</div>
          </div>
        `;
        const body = document.getElementById('campCityBody');
        body.innerHTML = `
          ${siegeBannerHtml}
          ${resCardHtml}
          ${adminBoxHtml}
          <div class="bg-[#f3ede0] p-2 rounded border border-[#d6cbb8] space-y-1.5 text-[11px]">
            <div class="grid grid-cols-2 gap-1">
              <div>Bạc/lượt: <strong>+${totalGold}</strong></div>
              <div>Lương/lượt: <strong>+${totalFood}</strong></div>
            </div>
            <div>
              <div class="flex items-center justify-between text-[10px] mb-0.5">
                <span class="font-semibold text-stone-700">Trị An: <strong>${po}/100</strong></span>
                <span class="font-semibold ${po >= 75 ? 'text-emerald-700' : po < 35 ? 'text-red-700' : 'text-amber-800'}">${poTag}</span>
              </div>
              <div class="w-full h-1.5 bg-stone-300 rounded-full overflow-hidden">
                <div class="${poColor} h-full transition-all" style="width:${po}%"></div>
              </div>
            </div>
            <div class="grid grid-cols-3 gap-1 text-[10px] text-stone-700 pt-0.5 border-t border-[#d6cbb8]">
              <span>Nông: <strong>C${city.farmLvl}</strong></span>
              <span>Doanh: <strong>C${city.barrackLvl}</strong></span>
              <span>Thương: <strong>C${city.marketLvl}</strong></span>
              <span>Tường: <strong>C${city.wallLvl}</strong></span>
              <span>Trạm: <strong>C${city.postLvl}</strong></span>
            </div>
          </div>
          ${city.owner === this.playerFaction ? `
            <div class="grid grid-cols-2 gap-1">
              <button id="upgFarmBtn" type="button" class="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 disabled:opacity-45 text-amber-100 text-[10px] font-semibold transition" ${this.gold < 260 ? 'disabled' : ''}>+Nông Điền (260)</button>
              <button id="upgBarrackBtn" type="button" class="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 disabled:opacity-45 text-amber-100 text-[10px] font-semibold transition" ${this.gold < 280 ? 'disabled' : ''}>+Quân Doanh (280)</button>
              <button id="upgMarketBtn" type="button" class="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 disabled:opacity-45 text-amber-100 text-[10px] font-semibold transition" ${this.gold < 270 ? 'disabled' : ''}>+Thương Quán (270)</button>
              <button id="upgWallBtn" type="button" class="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 disabled:opacity-45 text-amber-100 text-[10px] font-semibold transition" ${this.gold < 300 ? 'disabled' : ''}>+Tường Thành (300)</button>
              <button id="upgPostBtn" type="button" class="col-span-2 px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 disabled:opacity-45 text-amber-100 text-[10px] font-semibold transition" ${this.gold < 240 ? 'disabled' : ''}>+Dịch Trạm (240 Bạc — Hồi Quân &amp; Trị An)</button>
            </div>
          ` : `<p class="text-[11px] text-stone-600">Thành trì do ${oFac.shortName} kiểm soát. Đưa quân đoàn phe bạn tới thành kế cận rồi nhấp vào đây để Khai Chiến.</p>`}
          ${(() => {
            const ctrl = this.getCommanderyControl(city);
            const jb = this.getJuBeiFourGatesStatus(this.playerFaction);
            return `
              <div class="mt-2 pt-2 border-t border-[#d6cbb8] space-y-1.5 text-[10px]">
                <div class="flex items-center justify-between">
                  <span class="font-bold text-stone-800">Huyện Vệ Tinh (${ctrl.owned}/${ctrl.total} ${ctrl.unified ? '• Thống Nhất +10%' : `• Chia Cắt ${Math.round(ctrl.yieldMult * 100)}%`})</span>
                  ${jb.complete ? '<span class="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-900 font-bold text-[9px]">Tứ Môn +15 Lương</span>' : ''}
                </div>
                <div class="space-y-1">
                  ${city.counties.map(ct => {
                    const cFac = FACTIONS[ct.owner] || FACTIONS.BM;
                    const mine = ct.owner === this.playerFaction;
                    return `<div class="flex items-center justify-between gap-1 bg-[#f3ede0] px-2 py-1 rounded border border-[#d6cbb8]">
                      <div class="min-w-0 truncate">
                        <span class="font-semibold text-stone-900">${ct.name}</span>
                        <span class="ml-1 px-1 py-0.2 rounded text-[9px] font-bold border ${cFac.badgeCls}">${cFac.shortName}</span>
                      </div>
                      ${!mine ? `<button type="button" data-seize-county="${ct.id}" class="seize-county-btn px-1.5 py-0.5 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] disabled:opacity-40 text-white text-[9px] font-bold shrink-0" ${this.gold < 80 ? 'disabled' : ''}>Đoạt (80B)</button>` : '<span class="text-[9px] text-emerald-700 font-bold shrink-0">Kiểm soát ✓</span>'}
                    </div>`;
                  }).join('')}
                </div>
              </div>
            `;
          })()}
        `;

        if (city.owner === this.playerFaction) {
          document.getElementById('upgFarmBtn').addEventListener('click', () => this.upgradeCity(city.id, 'farm'));
          document.getElementById('upgBarrackBtn').addEventListener('click', () => this.upgradeCity(city.id, 'barrack'));
          document.getElementById('upgMarketBtn').addEventListener('click', () => this.upgradeCity(city.id, 'market'));
          document.getElementById('upgWallBtn').addEventListener('click', () => this.upgradeCity(city.id, 'wall'));
          document.getElementById('upgPostBtn').addEventListener('click', () => this.upgradeCity(city.id, 'post'));
        }
        document.getElementById('cityAdminSelect')?.addEventListener('change', (e) => {
          this.appointCourtPosition('administrator', e.target.value, city.id);
        });
        document.getElementById('cityAssignSelect')?.addEventListener('change', (e) => {
          this.assignGeneralToCity(city.id, e.target.value);
        });
        document.getElementById('citySiegeAssaultBtn')?.addEventListener('click', () => {
          const sg = (this.sieges || {})[city.id];
          const atkArmy = sg && this.armies.find(a => a.id === sg.attackerArmyId);
          if (atkArmy) this.executeAssault(atkArmy, city);
        });
        document.getElementById('citySiegeLiftBtn')?.addEventListener('click', () => {
          this.liftSiege(city.id);
        });
        document.getElementById('buildRamBtn')?.addEventListener('click', () => this.buildSiegeEquipment(city.id, 'ram'));
        document.getElementById('buildTowerBtn')?.addEventListener('click', () => this.buildSiegeEquipment(city.id, 'tower'));
        document.querySelectorAll('.seize-county-btn').forEach(btn => {
          btn.addEventListener('click', () => this.seizeCounty(city.id, btn.dataset.seizeCounty));
        });
      },

      renderArmyPanel() {
        const city = this.cities.find(c => c.id === this.selectedCityId) || this.cities[0];
        const armyHere = this.armies.find(a => a.cityId === city.id);
        const body = document.getElementById('campArmyBody');

        const pf = this.playerFaction;
        if (!armyHere) {
          const canRaise = city.owner === pf && this.armies.filter(a => a.faction === pf).length < this.getMaxArmies() && this.gold >= 320 && this.food >= 160;
          const recList = (this.recalledArmies || []);
          const recHtml = (city.owner === pf && recList.length > 0) ? `
            <div class="pt-2 border-t border-[#d6cbb8] space-y-1.5">
              <div class="text-[11px] font-bold text-indigo-900">Quân Đoàn Chờ Tái Triển Khai (${recList.length}):</div>
              ${recList.map(r => {
                const rCost = this.getRedeployCost(r);
                const ready = this.turn >= (r.recalledAtTurn || 0) + 1 && this.gold >= rCost;
                return `<button data-redeploy-id="${r.id}" type="button" class="redeploy-btn w-full px-2 py-1.5 rounded bg-indigo-800 hover:bg-indigo-900 disabled:opacity-45 text-indigo-50 text-[10px] font-semibold text-left transition" ${!ready ? 'disabled' : ''}>
                  <div>↩ Tái Triển Khai: ${r.name} (${r.squads.length} đạo)</div>
                  <div class="text-indigo-200">Phí 50%: ${rCost} Bạc ${this.turn < (r.recalledAtTurn || 0) + 1 ? '• Chờ lượt sau' : '• Sẵn sàng'}</div>
                </button>`;
              }).join('')}
            </div>
          ` : '';
          body.innerHTML = `
            <p class="text-stone-500">Hiện không có quân đoàn nào đóng tại ${city.name}.</p>
            ${city.owner === pf ? `
              <button id="raiseArmyBtn" type="button" class="w-full py-2 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] disabled:opacity-45 text-white font-semibold transition" ${!canRaise ? 'disabled' : ''}>
                Lập Quân Đoàn Mới (320 Bạc, 160 Lương)
              </button>
            ` : ''}
            ${recHtml}
          `;
          if (city.owner === pf) {
            document.getElementById('raiseArmyBtn').addEventListener('click', () => this.raiseNewArmy(city.id));
            body.querySelectorAll('.redeploy-btn').forEach(btn => {
              btn.addEventListener('click', () => this.redeployArmy(btn.dataset.redeployId, city.id));
            });
          }
          return;
        }

        const isBL = armyHere.faction === pf;
        const totalTroops = armyHere.squads.reduce((s, sq) => s + sq.currentHp, 0);
        const retinueGens = [...new Set(armyHere.squads.map(sq => sq.general).filter(g => g && g !== 'none'))].slice(0, 3);
        const retinueHtml = `
          <div class="bg-[#ebe3d2] p-2 rounded border border-[#d6cbb8]">
            <div class="flex items-center justify-between text-[10px] font-bold text-stone-700 mb-1">
              <span>Bộ Khúc 3 Tướng Ngũ Hành (${retinueGens.length}/3)</span>
              <span class="text-stone-500">Kim • Mộc • Thủy • Hỏa • Thổ</span>
            </div>
            <div class="grid grid-cols-3 gap-1">
              ${[0, 1, 2].map(idx => {
                const gid = retinueGens[idx];
                if (!gid || !GENERALS[gid]) {
                  return '<div class="bg-[#f5efe2] border border-dashed border-[#c7ba9e] rounded p-1 text-center text-[9px] text-stone-400">Trống (Gán tướng)</div>';
                }
                const g = GENERALS[gid];
                const el = getGeneralElement(gid);
                const role = idx === 0 ? 'Chủ Tướng' : `Phó Tướng ${idx}`;
                return `<div class="bg-[#faf6ed] border border-[#d6cbb8] rounded p-1 text-center" title="${el.perk}">
                  <div class="text-[8px] text-stone-500">${role}</div>
                  <div class="font-bold text-[10px] text-stone-900 truncate">${g.name}</div>
                  <span class="inline-block mt-0.5 px-1 py-0.2 rounded border text-[8px] font-bold ${el.badge}">${el.name.split(' ')[0]}</span>
                </div>`;
              }).join('')}
            </div>
            ${(() => {
              const maxM = Math.max(0, ...(armyHere.squads || []).map(sq => sq.musteringTurns || 0));
              const syn = this.calcArmyTraitSynergy ? this.calcArmyTraitSynergy(armyHere) : { label: '' };
              const mHtml = maxM > 0 ? `<div class="mt-1 px-1.5 py-0.5 rounded bg-amber-100 border border-amber-400 text-amber-950 text-[9px] font-bold">⏳ Đang Tập Kết Quân (Mustering): còn ${maxM} lượt đầy quân số</div>` : '';
              const sHtml = syn.label ? `<div class="mt-1 px-1.5 py-0.5 rounded border text-[9px] font-bold ${syn.clashPenalty ? 'bg-red-50 border-red-300 text-red-900' : 'bg-emerald-50 border-emerald-300 text-emerald-900'}">${syn.label}</div>` : '';
              return mHtml + sHtml;
            })()}
          </div>
        `;
        const needsHeal = armyHere.squads.some(sq => sq.currentHp < Math.round(UNIT_TYPES[sq.type].maxHp * (sq.countScale || 1)));

        const curStance = armyHere.stance || 'march';
        const supVal = typeof armyHere.supplies === 'number' ? armyHere.supplies : 100;
        const supClr = supVal <= 20 ? 'bg-[#9b1c1c]' : supVal <= 50 ? 'bg-amber-600' : 'bg-emerald-600';
        const supplyBarHtml = isBL ? `
          <div class="bg-[#ebe3d2] px-2 py-1.5 rounded border border-[#d6cbb8]">
            <div class="flex items-center justify-between text-[10px] mb-0.5">
              <span class="font-bold text-stone-700">Quân Lương Hành Quân</span>
              <span class="font-mono font-bold ${supVal <= 20 ? 'text-[#9b1c1c]' : 'text-stone-800'}">${supVal}/100 ${supVal <= 20 ? '(Thiếu Lương!)' : ''}</span>
            </div>
            <div class="w-full h-1.5 bg-stone-300 rounded overflow-hidden"><div class="h-full ${supClr}" style="width:${supVal}%"></div></div>
          </div>
        ` : '';
        body.innerHTML = `
          ${supplyBarHtml}
          ${retinueHtml}
          <div class="flex items-center justify-between">
            <div>
              <div class="font-bold text-sm ${isBL ? 'text-[#9b1c1c]' : 'text-[#1e3a5f]'}">${armyHere.name}</div>
              <div class="text-[11px] text-stone-500">Tổng quân: <strong>${totalTroops}</strong> &bull; ${armyHere.squads.length}/5 đạo</div>
            </div>
            ${isBL ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded ${armyHere.moved ? 'bg-stone-200 text-stone-600' : 'bg-emerald-100 text-emerald-800'}">${armyHere.moved ? 'Đã hành quân' : 'Sẵn sàng đi'}</span>` : ''}
          </div>
          ${isBL ? `
            <div class="bg-[#f3ede0] p-2 rounded border border-[#d6cbb8] space-y-1">
              <div class="flex items-center justify-between text-[10px] font-bold text-stone-700">
                <span>Thế Hành Quân:</span>
                <span class="text-amber-900">${ARMY_STANCES[curStance].icon} ${ARMY_STANCES[curStance].name}</span>
              </div>
              <div class="grid grid-cols-3 gap-1">
                ${Object.values(ARMY_STANCES).map(st => `
                  <button type="button" data-set-stance="${st.id}" class="stance-btn py-1 px-1.5 rounded text-[10px] font-semibold border transition ${curStance === st.id ? 'bg-[#9b1c1c] text-white border-[#7f1d1d]' : 'bg-white text-stone-700 border-[#d6cbb8] hover:bg-amber-50'}">
                    ${st.icon} ${st.name}
                  </button>
                `).join('')}
              </div>
              <p class="text-[10px] text-stone-600 leading-snug">${ARMY_STANCES[curStance].desc}</p>
            </div>
          ` : ''}

          <div class="space-y-1">
            ${armyHere.squads.map(sq => {
              const maxH = Math.round(UNIT_TYPES[sq.type].maxHp * (sq.countScale || 1));
              const pct = Math.round((sq.currentHp / maxH) * 100);
              const gen = GENERALS[sq.general];
              return `
                <div class="flex items-center justify-between bg-[#f3ede0] px-2 py-1.5 rounded border border-[#d6cbb8] text-[11px]">
                  <div class="truncate">
                    <span class="font-semibold">${sq.name}</span>
                    ${gen && gen.id !== 'none' ? `<span class="text-amber-800 ml-1">★ ${gen.name}</span>` : ''}
                  </div>
                  <span class="font-mono font-semibold ${pct < 60 ? 'text-red-700' : 'text-stone-700'}">${pct}%</span>
                </div>
              `;
            }).join('')}
          </div>

          ${isBL ? `
            <div class="pt-1 border-t border-[#d6cbb8] space-y-1.5">
              ${(() => {
                const onRiver = this.isRiverPort(armyHere.cityId);
                const reach = onRiver ? this.getRiverReachableCities(armyHere.cityId, 2) : [];
                const lockedTargets = reach.filter(r => this.riverChains?.[r.cityId] && (this.cities.find(c => c.id === r.cityId)?.owner !== pf));
                return `
                  <div class="pt-1 border-t border-[#d6cbb8] space-y-1 text-[10px]">
                    <div class="flex items-center justify-between gap-1">
                      <span class="font-bold text-cyan-950">⚓ Thủy Lộ Quảng Lăng Giang</span>
                      <button type="button" id="toggleNavalFleetBtn" class="px-1.5 py-0.5 rounded ${this.navalFleetActive ? 'bg-cyan-800 text-white' : 'bg-stone-700 text-amber-100'} text-[9.5px] font-bold">
                        ${this.navalFleetActive ? 'Thủy Sư: BẬT (-45B/L)' : 'Lập Thủy Sư (140B)'}
                      </button>
                    </div>
                    ${onRiver ? `
                      <div class="flex gap-1">
                        <select id="riverTargetSelect" class="flex-1 bg-white border border-stone-300 rounded px-1.5 py-0.5 text-[10px]">
                          ${reach.map(r => {
                            const tc = this.cities.find(c => c.id === r.cityId);
                            const locked = this.riverChains?.[r.cityId] && tc?.owner !== pf;
                            return `<option value="${r.cityId}">${tc?.name || r.cityId} (${r.hops} chặng${locked ? ' • Thiết Tỏa!' : ''})</option>`;
                          }).join('')}
                        </select>
                        <button type="button" id="riverEmbarkBtn" class="px-2 py-0.5 rounded bg-cyan-700 hover:bg-cyan-800 disabled:opacity-40 text-white font-bold text-[9.5px]" ${!this.navalFleetActive || armyHere.moved || reach.length === 0 ? 'disabled' : ''}>Đổ Bộ</button>
                      </div>
                      <div class="flex flex-wrap gap-1">
                        ${city.owner === pf && !this.riverChains?.[city.id] ? `<button type="button" id="deployIronChainBtn" class="px-1.5 py-0.5 rounded bg-stone-800 hover:bg-stone-900 disabled:opacity-40 text-amber-100 text-[9.5px] font-bold" ${this.gold < 110 ? 'disabled' : ''}>Giăng Thiết Tỏa (110B)</button>` : ''}
                        ${lockedTargets.length > 0 ? `<button type="button" id="breachSwordBtn" data-city="${lockedTargets[0].cityId}" class="px-1.5 py-0.5 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] disabled:opacity-40 text-white text-[9.5px] font-bold" ${(this.swordBreachCd || 0) > 0 || this.gold < 150 ? 'disabled' : ''}>Lý Thuần Cương Phá Giáp (150B)</button>` : ''}
                      </div>
                    ` : '<div class="text-[9.5px] text-stone-500">Đưa quân đến bến cảng ven sông (nét đứt xanh) để đổ bộ 2 chặng.</div>'}
                  </div>
                `;
              })()}
              <div class="pt-1 border-t border-[#d6cbb8] space-y-1">
                <div class="flex items-center justify-between text-[10.5px]">
                  <span class="font-bold text-stone-800">Đồn Binh Đội Trưởng (0 Slot Tướng)</span>
                  <button type="button" id="upgCaptainArmouryBtn" class="px-1.5 py-0.5 rounded bg-amber-700 hover:bg-amber-800 disabled:opacity-40 text-white text-[9.5px] font-bold" ${(this.captainArmouryLvl || 0) >= 3 || this.gold < (180 + (this.captainArmouryLvl || 0) * 80) ? 'disabled' : ''}>Võ Khố C${this.captainArmouryLvl || 0}→${Math.min(3, (this.captainArmouryLvl || 0) + 1)}</button>
                </div>
                <div class="grid grid-cols-3 gap-1">
                  ${CAPTAIN_RETINUES.map(cr => `<button type="button" data-cap-ret="${cr.id}" class="cap-ret-btn px-1.5 py-1 rounded border border-[#d6cbb8] bg-[#faf6ed] hover:bg-amber-50 disabled:opacity-40 text-[9.5px] font-semibold text-stone-800" ${armyHere.squads.length >= 6 || this.gold < cr.cost || this.food < cr.food ? 'disabled' : ''}>+ ${cr.unitType === 'infantry' ? 'Bộ' : cr.unitType === 'archer' ? 'Cung' : 'Kỵ'} (${cr.cost}B)</button>`).join('')}
                </div>
              </div>
              <div class="text-[11px] font-semibold text-stone-700">Tuyển thêm đạo quân (${armyHere.squads.length}/5):</div>
              <div class="grid grid-cols-2 gap-1.5">
                ${Object.entries(RECRUIT_COSTS).map(([k, c]) => {
                  const disabled = armyHere.squads.length >= 5 || this.gold < c.gold || this.food < c.food;
                  return `<button data-rec="${k}" type="button" class="rec-btn px-2 py-1.5 rounded border border-[#d6cbb8] bg-white hover:bg-amber-50 disabled:opacity-45 text-[10px] text-left transition" ${disabled ? 'disabled' : ''}>
                    <div class="font-bold text-stone-800">+ ${UNIT_TYPES[k].name}</div>
                    <div class="text-stone-500">${c.gold} Bạc • ${c.food} Lương</div>
                  </button>`;
                }).join('')}
              </div>
              ${this.recruitedGuests.length > 0 ? `
                <div class="pt-1 border-t border-[#d6cbb8] space-y-1">
                  <div class="text-[11px] font-semibold text-amber-900">Điều động Khách Khanh vào quân đoàn này:</div>
                  <div class="flex flex-wrap gap-1">
                    ${this.recruitedGuests.map(gid => `<button data-assign-guest="${gid}" type="button" class="assign-guest-btn px-2 py-1 rounded bg-amber-100 hover:bg-amber-200 border border-amber-400 text-amber-950 text-[10px] font-bold transition">★ Gán ${GENERALS[gid].name}</button>`).join('')}
                  </div>
                </div>
              ` : ''}
              ${armyHere.squads.length < 5 ? `
                <div class="pt-1 border-t border-[#d6cbb8] space-y-1">
                  <div class="text-[10.5px] font-bold text-amber-950">★ Tinh Binh Nguyên Tác (1.18x Quân Số):</div>
                  <div class="grid grid-cols-2 gap-1">
                    ${Object.values(ELITE_REGIMENTS)
                      .filter(r => r.faction === pf || this.getTingchaoBonuses().crossFactionElites)
                      .map(r => `<button type="button" data-rec-elite="${r.id}" class="rec-elite-btn px-2 py-1 rounded bg-amber-800 hover:bg-amber-900 disabled:opacity-40 text-amber-50 text-[10px] font-semibold transition text-left" title="${r.desc}" ${this.gold < r.gold || this.food < r.food ? 'disabled' : ''}>★ ${r.name} (${r.gold}B/${r.food}L)</button>`).join('')}
                  </div>
                </div>
              ` : ''}
              ${needsHeal ? `
                <button id="replenishBtn" type="button" class="w-full py-1.5 rounded bg-emerald-700 hover:bg-emerald-800 disabled:opacity-45 text-white text-[11px] font-semibold transition" ${this.gold < 120 || this.food < 100 ? 'disabled' : ''}>
                  Bổ Sung Đầy Quân Số (120 Bạc, 100 Lương)
                </button>
              ` : ''}
              <button id="recallArmyBtn" type="button" class="w-full py-1.5 rounded bg-indigo-800 hover:bg-indigo-900 text-indigo-50 text-[11px] font-semibold transition" title="Rút quân đoàn về triều để tiết kiệm quân phí và tái triển khai ở thành khác từ lượt sau với 50% phí">
                ↩ Triệu Hồi Về Triều (Tái Triển Khai 50% Phí)
              </button>
            </div>
          ` : ''}
        `;

        if (isBL) {
          body.querySelectorAll('.stance-btn').forEach(btn => {
            btn.addEventListener('click', () => {
              const stId = btn.dataset.setStance;
              if (!ARMY_STANCES[stId]) return;
              armyHere.stance = stId;
              if (stId !== 'march') armyHere.moved = true;
              this.log(`${armyHere.name} chuyển sang thế ${ARMY_STANCES[stId].name}.`, 'info');
              this.renderAll();
            });
          });
          document.getElementById('toggleNavalFleetBtn')?.addEventListener('click', () => this.toggleNavalFleet());
        document.getElementById('riverEmbarkBtn')?.addEventListener('click', () => {
          const tid = document.getElementById('riverTargetSelect')?.value;
          if (tid) this.riverEmbarkMove(armyHere.id, tid);
        });
        document.getElementById('deployIronChainBtn')?.addEventListener('click', () => this.deployIronChainBlockade(city.id));
        document.getElementById('breachSwordBtn')?.addEventListener('click', (e) => {
          const cid = e.currentTarget.dataset.city;
          if (cid) this.breachRiverWithSword(cid);
        });
        document.getElementById('upgCaptainArmouryBtn')?.addEventListener('click', () => this.upgradeCaptainArmoury());
        body.querySelectorAll('.cap-ret-btn').forEach(btn => {
          btn.addEventListener('click', () => this.recruitCaptainRetinue(armyHere.id, btn.dataset.capRet));
        });
        body.querySelectorAll('.rec-btn').forEach(btn => {
            btn.addEventListener('click', () => this.recruitSquad(armyHere.id, btn.dataset.rec));
          });
          body.querySelectorAll('.rec-elite-btn').forEach(btn => {
            btn.addEventListener('click', () => this.recruitEliteSquad(armyHere.id, btn.dataset.recElite));
          });
          const repBtn = document.getElementById('replenishBtn');
          if (repBtn) repBtn.addEventListener('click', () => this.replenishArmy(armyHere.id));
          const recBtn = document.getElementById('recallArmyBtn');
          if (recBtn) recBtn.addEventListener('click', () => this.recallArmy(armyHere.id));
          body.querySelectorAll('.assign-guest-btn').forEach(btn => {
            btn.addEventListener('click', () => this.assignGuestToArmy(armyHere.id, btn.dataset.assignGuest));
          });
        }
      },

      resizeCanvas() {
        const wrap = document.getElementById('campaignCanvasWrap');
        const canvas = document.getElementById('campaignCanvas');
        if (!wrap || !canvas || wrap.clientWidth === 0) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(300, wrap.clientWidth * dpr);
        canvas.height = Math.max(240, wrap.clientHeight * dpr);
        this.renderMap();
      },

      // Phase 42: 4-Season Shan-Shui Map Palettes (Xuân – Hạ – Thu – Đông)
      getSeasonMapPalette(seasonId) {
        const id = seasonId || (this.getSeason ? this.getSeason().id : 'spring');
        const palettes = {
          spring: {
            id: 'spring', name: 'Xuân',
            bgStops: ['#f2efe2', '#e6e8d8', '#d7e0cc'],
            mtnBack: 'rgba(71, 96, 82, 0.16)', mtnFront: 'rgba(52, 78, 65, 0.24)', mtnCap: 'rgba(244, 248, 242, 0.35)',
            riverOuter: 'rgba(42, 118, 138, 0.36)', riverInner: 'rgba(186, 232, 240, 0.52)',
            roadBed: 'rgba(128, 108, 78, 0.30)', roadInk: 'rgba(92, 74, 52, 0.56)',
            cloud: 'rgba(248, 246, 238, 0.34)', particle: 'rgba(244, 143, 177, 0.55)',
            vignette: 'rgba(34, 48, 38, 0.16)'
          },
          summer: {
            id: 'summer', name: 'Hạ',
            bgStops: ['#f2ebd8', '#e6ddc2', '#d7ccac'],
            mtnBack: 'rgba(65, 88, 62, 0.18)', mtnFront: 'rgba(46, 68, 48, 0.25)', mtnCap: 'rgba(236, 242, 224, 0.20)',
            riverOuter: 'rgba(30, 108, 138, 0.40)', riverInner: 'rgba(165, 226, 242, 0.55)',
            roadBed: 'rgba(134, 106, 68, 0.32)', roadInk: 'rgba(88, 68, 44, 0.58)',
            cloud: 'rgba(255, 250, 236, 0.28)', particle: 'rgba(217, 170, 62, 0.32)',
            vignette: 'rgba(45, 34, 20, 0.18)'
          },
          autumn: {
            id: 'autumn', name: 'Thu',
            bgStops: ['#f3e7d2', '#e7d4b5', '#d9bf99'],
            mtnBack: 'rgba(122, 82, 54, 0.19)', mtnFront: 'rgba(94, 56, 38, 0.27)', mtnCap: 'rgba(220, 118, 72, 0.24)',
            riverOuter: 'rgba(54, 98, 128, 0.36)', riverInner: 'rgba(196, 220, 232, 0.48)',
            roadBed: 'rgba(120, 88, 56, 0.32)', roadInk: 'rgba(84, 58, 36, 0.58)',
            cloud: 'rgba(248, 234, 214, 0.30)', particle: 'rgba(198, 66, 42, 0.52)',
            vignette: 'rgba(58, 32, 16, 0.20)'
          },
          winter: {
            id: 'winter', name: 'Đông',
            bgStops: ['#e8eef3', '#dce5ed', '#cbd7e4'],
            mtnBack: 'rgba(78, 96, 118, 0.20)', mtnFront: 'rgba(54, 70, 92, 0.28)', mtnCap: 'rgba(255, 255, 255, 0.68)',
            riverOuter: 'rgba(100, 132, 158, 0.42)', riverInner: 'rgba(232, 242, 250, 0.68)',
            roadBed: 'rgba(100, 112, 126, 0.28)', roadInk: 'rgba(68, 80, 96, 0.54)',
            cloud: 'rgba(241, 245, 249, 0.44)', particle: 'rgba(255, 255, 255, 0.78)',
            vignette: 'rgba(24, 38, 56, 0.22)'
          }
        };
        return palettes[id] || palettes.spring;
      },

      renderMap() {
        const canvas = document.getElementById('campaignCanvas');
        const ctx = canvas?.getContext('2d');
        if (!ctx || this.cities.length === 0) return;

        const sx = canvas.width / FIELD_W;
        const sy = canvas.height / FIELD_H;
        const seasonObj = this.getSeason ? this.getSeason() : { id: 'spring', name: 'Xuân' };
        const pal = this.getSeasonMapPalette(seasonObj.id);
        const phaseT = ((this.turn || 1) * 1.15);

        ctx.save();
        ctx.scale(sx, sy);

        // === PHASE 48: 60 FPS OFFSCREEN BACKDROP CACHE (LAYERS 1 & 2) ===
        const drawTerrainLayers = (targetCtx) => {
        // === LAYER 1: 4-Season Parchment, Cartography Grid & Edge Vignette ===
        const bg = targetCtx.createLinearGradient(0, FIELD_H, FIELD_W, 0);
        bg.addColorStop(0, pal.bgStops[0]);
        bg.addColorStop(0.5, pal.bgStops[1]);
        bg.addColorStop(1, pal.bgStops[2]);
        targetCtx.fillStyle = bg;
        targetCtx.fillRect(0, 0, FIELD_W, FIELD_H);

        // Subtle meridian cartography grid
        targetCtx.save();
        targetCtx.strokeStyle = 'rgba(72, 58, 42, 0.05)';
        targetCtx.lineWidth = 1;
        for (let gx = 100; gx < FIELD_W; gx += 100) {
          targetCtx.beginPath(); targetCtx.moveTo(gx, 0); targetCtx.lineTo(gx, FIELD_H); targetCtx.stroke();
        }
        for (let gy = 100; gy < FIELD_H; gy += 100) {
          targetCtx.beginPath(); targetCtx.moveTo(0, gy); targetCtx.lineTo(FIELD_W, gy); targetCtx.stroke();
        }
        targetCtx.restore();

        // === LAYER 2: Multi-Layer Shan-Shui Ink-Wash Mountain Ranges ===
        const drawMountainRange = (pts, fillStyle, capStyle, invertTop) => {
          targetCtx.save();
          targetCtx.fillStyle = fillStyle;
          targetCtx.beginPath();
          targetCtx.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length; i++) targetCtx.lineTo(pts[i][0], pts[i][1]);
          targetCtx.closePath();
          targetCtx.fill();
          // Ridge ink accent & snow/mist cap
          targetCtx.strokeStyle = capStyle;
          targetCtx.lineWidth = 1.6;
          targetCtx.beginPath();
          const startI = invertTop ? 0 : 1;
          const endI = invertTop ? pts.length - 2 : pts.length - 1;
          targetCtx.moveTo(pts[startI][0], pts[startI][1]);
          for (let i = startI + 1; i < endI; i++) targetCtx.lineTo(pts[i][0], pts[i][1]);
          targetCtx.stroke();
          targetCtx.restore();
        };

        // Northern Frontier Peaks (Bắc Lương – Bắc Mãng, 2 depth layers)
        drawMountainRange([
          [0, 112], [75, 48], [160, 92], [255, 34], [355, 96], [465, 44],
          [575, 86], [690, 26], [815, 78], [925, 36], [FIELD_W, 64], [FIELD_W, 0], [0, 0]
        ], pal.mtnBack, pal.mtnCap, true);
        drawMountainRange([
          [0, 82], [110, 32], [215, 72], [320, 24], [435, 78], [545, 38],
          [665, 68], [785, 20], [905, 62], [FIELD_W, 38], [FIELD_W, 0], [0, 0]
        ], pal.mtnFront, pal.mtnCap, true);

        // Southwestern Kiếm Các – Tây Thục Mountain Range (2 layers)
        drawMountainRange([
          [0, FIELD_H], [0, FIELD_H - 96], [62, FIELD_H - 138], [132, FIELD_H - 84],
          [208, FIELD_H - 118], [285, FIELD_H - 58], [340, FIELD_H]
        ], pal.mtnBack, pal.mtnCap, false);
        drawMountainRange([
          [0, FIELD_H], [0, FIELD_H - 64], [82, FIELD_H - 102], [156, FIELD_H - 58],
          [228, FIELD_H - 84], [295, FIELD_H - 34], [320, FIELD_H]
        ], pal.mtnFront, pal.mtnCap, false);

        
        };
        const cacheTheme = document.documentElement?.getAttribute?.('data-tw3k-theme') || 'parchment';
        const backdropKey = `${seasonObj.id}_${cacheTheme}`;
        if (!this._mapBackdropCache || this._mapBackdropCache.key !== backdropKey) {
          const off = document.createElement('canvas');
          off.width = FIELD_W;
          off.height = FIELD_H;
          const offCtx = off.getContext ? off.getContext('2d') : null;
          if (offCtx) {
            drawTerrainLayers(offCtx);
            this._mapBackdropCache = { key: backdropKey, canvas: off };
          }
        }
        if (this._mapBackdropCache?.canvas && typeof ctx.drawImage === 'function') {
          ctx.drawImage(this._mapBackdropCache.canvas, 0, 0, FIELD_W, FIELD_H);
        } else {
          drawTerrainLayers(ctx);
        }

        // === LAYER 3: Faction Territory Watercolor Wash, Rivers & Imperial Roads ===
        this.cities.forEach(c => {
          const hex = (FACTIONS[c.owner] && FACTIONS[c.owner].color) || '#64748b';
          const rad = c.isCapital ? 122 : 94;
          const grad = ctx.createRadialGradient(c.x, c.y, 14, c.x, c.y, rad);
          grad.addColorStop(0, hex + '34');
          grad.addColorStop(0.58, hex + '18');
          grad.addColorStop(1, hex + '00');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(c.x, c.y, rad, 0, Math.PI * 2);
          ctx.fill();
        });

        // Great Ink-Wash River (Giang Hoài / Quảng Lăng Giang) with shimmer
        ctx.save();
        ctx.strokeStyle = pal.riverOuter;
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, FIELD_H * 0.68);
        ctx.bezierCurveTo(FIELD_W * 0.28, FIELD_H * 0.56, FIELD_W * 0.58, FIELD_H * 0.78, FIELD_W, FIELD_H * 0.62);
        ctx.stroke();

        ctx.strokeStyle = pal.riverInner;
        ctx.lineWidth = 4;
        ctx.stroke();

        // Shimmering current dashes
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([14, 22]);
        ctx.lineDashOffset = -(phaseT * 10) % 36;
        ctx.stroke();
        ctx.setLineDash([]);

        // Phase 37: Tuyến Thủy Lộ Quảng Lăng Giang (Navigable River Corridors)
        const activeRivers = this.getActiveRiverRoutes ? this.getActiveRiverRoutes() : [];
        ctx.setLineDash([7, 5]);
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = this.navalFleetActive ? 'rgba(14, 116, 144, 0.88)' : 'rgba(14, 116, 144, 0.44)';
        activeRivers.forEach(([aId, bId]) => {
          const ca = this.cities.find(c => c.id === aId);
          const cb = this.cities.find(c => c.id === bId);
          if (!ca || !cb) return;
          ctx.beginPath();
          ctx.moveTo(ca.x, ca.y);
          ctx.quadraticCurveTo((ca.x + cb.x) / 2, (ca.y + cb.y) / 2 + 16, cb.x, cb.y);
          ctx.stroke();
        });
        ctx.setLineDash([]);
        ctx.restore();

        // Subtle regional calligraphy watermarks
        ctx.save();
        ctx.font = 'bold 28px "Spectral", "Noto Serif", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(155, 28, 28, 0.10)';
        ctx.fillText('BẮC LƯƠNG', 175, 82);
        ctx.fillStyle = 'rgba(30, 58, 95, 0.10)';
        ctx.fillText('BẮC MÃNG', 735, 76);
        ctx.fillStyle = 'rgba(107, 33, 168, 0.10)';
        ctx.fillText('TÂY SỞ', 145, 574);
        ctx.fillStyle = 'rgba(146, 64, 14, 0.10)';
        ctx.fillText('LY DƯƠNG', 845, 582);
        ctx.restore();

        // Frontier border ink line (Bắc Lương – Bắc Mãng)
        ctx.save();
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.24)';
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.moveTo(395, 25);
        ctx.quadraticCurveTo(475, 260, 445, 575);
        ctx.stroke();
        ctx.restore();

        // Imperial Roads (doubled parchment roadbed + ink centerline)
        const drawn = new Set();
        for (const c of this.cities) {
          for (const lid of c.links) {
            const key = [c.id, lid].sort().join('-');
            if (drawn.has(key)) continue;
            drawn.add(key);
            const other = this.cities.find(x => x.id === lid);
            if (!other) continue;
            ctx.save();
            ctx.strokeStyle = pal.roadBed;
            ctx.lineWidth = 5.5;
            ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(other.x, other.y); ctx.stroke();
            ctx.strokeStyle = pal.roadInk;
            ctx.lineWidth = 1.8;
            ctx.setLineDash([6, 4]);
            ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(other.x, other.y); ctx.stroke();
            ctx.restore();
          }
        }

        // === LAYER 4: Tiered City Fortresses, Gate Passes & Split-County Satellites ===
        const pf = this.playerFaction;
        const selArmy = this.armies.find(a => a.id === this.selectedArmyId && a.faction === pf);
        const reachableIds = new Set();
        if (selArmy && !selArmy.moved) {
          const fromC = this.cities.find(c => c.id === selArmy.cityId);
          if (fromC) fromC.links.forEach(id => reachableIds.add(id));
        }

        for (const c of this.cities) {
          const isMine = c.owner === pf;
          const isSel = c.id === this.selectedCityId;
          const isReachable = reachableIds.has(c.id);
          const armyHere = this.armies.find(a => a.cityId === c.id);
          const fColor = (FACTIONS[c.owner] && FACTIONS[c.owner].color) || '#1e3a5f';
          const gpInfo = this.getGatePassInfo ? this.getGatePassInfo(c) : null;
          const r = c.isCapital ? 21 : 17;

          // Reachable movement ring
          if (isReachable) {
            const isHostile = !isMine || (armyHere && armyHere.faction !== pf);
            ctx.save();
            ctx.strokeStyle = isHostile ? '#dc2626' : '#15803d';
            ctx.lineWidth = 3;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.arc(c.x, c.y, r + 12, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Selected city golden halo
          if (isSel) {
            ctx.save();
            ctx.strokeStyle = '#d97706';
            ctx.lineWidth = 3.2;
            ctx.shadowColor = 'rgba(217, 119, 6, 0.55)';
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(c.x, c.y, r + 6.5, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Split-County satellite diamonds (Phase 36 visual clarity)
          if (Array.isArray(c.counties) && c.counties.length > 0) {
            c.counties.forEach((ct, idx) => {
              const ang = Math.PI * 0.78 + idx * 0.48;
              const cx2 = c.x + Math.cos(ang) * (r + 12);
              const cy2 = c.y + Math.sin(ang) * (r + 12);
              const ctCol = (FACTIONS[ct.owner] && FACTIONS[ct.owner].color) || '#64748b';
              ctx.save();
              ctx.translate(cx2, cy2);
              ctx.rotate(Math.PI / 4);
              ctx.fillStyle = ctCol;
              ctx.strokeStyle = '#faf6ed';
              ctx.lineWidth = 1.2;
              ctx.fillRect(-3.8, -3.8, 7.6, 7.6);
              ctx.strokeRect(-3.8, -3.8, 7.6, 7.6);
              ctx.restore();
            });
          }

          // Fortress crenelation / Gate Pass outer bastion
          if (gpInfo || (c.wallLvl || 1) >= 3) {
            ctx.save();
            ctx.strokeStyle = gpInfo ? '#b45309' : 'rgba(28, 25, 23, 0.45)';
            ctx.lineWidth = gpInfo ? 3 : 2;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.arc(c.x, c.y, r + 3.5, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Main City Citadel Medallion
          ctx.save();
          ctx.shadowColor = 'rgba(15, 12, 10, 0.30)';
          ctx.shadowBlur = 6;
          ctx.shadowOffsetY = 2;
          ctx.fillStyle = fColor;
          ctx.strokeStyle = c.isCapital ? '#f59e0b' : '#faf6ed';
          ctx.lineWidth = c.isCapital ? 3.2 : 2.2;
          ctx.beginPath();
          ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          // Inner antique gold ring for capitals
          if (c.isCapital) {
            ctx.save();
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(c.x, c.y, r - 4, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Siege Ring
          const sgMap = (this.sieges || {})[c.id];
          if (sgMap) {
            const sr = r + 9;
            ctx.save();
            ctx.strokeStyle = '#ea580c';
            ctx.lineWidth = 3;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.arc(c.x, c.y, sr, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = '#9a3412';
            ctx.font = 'bold 10px "Plus Jakarta Sans", Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`VÂY ${sgMap.turns}/${sgMap.maxTurns || 3}`, c.x, c.y - sr - 6);
            ctx.restore();
          }

          // City Glyph (Capital ★ / Gate 關 / City 城)
          ctx.fillStyle = '#faf6ed';
          ctx.font = 'bold 12px "Spectral", "Noto Serif", serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(c.isCapital ? '★' : (gpInfo ? '關' : '城'), c.x, c.y + 0.5);

          // Local Strategic Resource Badge
          const cRes = this.getCityResource(c);
          if (cRes) {
            const rx = c.x + (c.isCapital ? 18 : 15);
            const ry = c.y - (c.isCapital ? 15 : 13);
            ctx.save();
            ctx.fillStyle = '#faf5e9';
            ctx.strokeStyle = cRes.color || '#78716c';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(rx, ry, 9.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.font = '10px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(cRes.icon, rx, ry + 0.5);
            ctx.restore();
          }

          // === LAYER 5: Calligraphic Obsidian-Lacquer City Plaque & Army Banner ===
          ctx.save();
          ctx.font = 'bold 11.5px "Plus Jakarta Sans", Inter, sans-serif';
          const tw = Math.max(48, ctx.measureText(c.name).width + 14);
          ctx.fillStyle = isSel ? 'rgba(155, 28, 28, 0.92)' : 'rgba(22, 18, 15, 0.84)';
          ctx.strokeStyle = c.isCapital || isSel ? 'rgba(250, 204, 21, 0.85)' : 'rgba(212, 160, 44, 0.42)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(c.x - tw / 2, c.y + r + 5, tw, 18, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#f8f3e6';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(c.name, c.x, c.y + r + 14);
          ctx.restore();

          if (armyHere) {
            const troops = armyHere.squads.reduce((s, sq) => s + sq.currentHp, 0);
            const isSelArmy = armyHere.id === this.selectedArmyId;
            const aCol = (FACTIONS[armyHere.faction] && FACTIONS[armyHere.faction].color) || '#172554';
            ctx.save();
            ctx.shadowColor = 'rgba(0,0,0,0.35)';
            ctx.shadowBlur = 5;
            ctx.fillStyle = aCol;
            ctx.strokeStyle = isSelArmy ? '#fbbf24' : '#f3ead8';
            ctx.lineWidth = isSelArmy ? 2.2 : 1.5;
            ctx.beginPath();
            ctx.roundRect(c.x - 45, c.y - r - 27, 90, 21, 5);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fef3c7';
            ctx.font = 'bold 10.5px "IBM Plex Mono", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const stIcon = armyHere.stance === 'ambush' ? '🌿' : armyHere.stance === 'fortify' ? '🛡' : '⚔';
            ctx.fillText(`${stIcon} ${troops} (${armyHere.squads.length})`, c.x, c.y - r - 16.5);
            ctx.restore();
          }
        }

        // === LAYER 6: Drifting Ink-Wash Clouds, Seasonal Particles & Antique Compass ===
        ctx.save();
        // Border mist clouds
        const clouds = [
          [55 + (phaseT * 6) % 24, 34, 68, 22],
          [FIELD_W - 70 - (phaseT * 5) % 20, 40, 74, 24],
          [85, FIELD_H - 28, 78, 20],
          [FIELD_W - 95, FIELD_H - 34, 72, 20]
        ];
        ctx.fillStyle = pal.cloud;
        clouds.forEach(([cx, cy, rx, ry]) => {
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        });

        // Subtle seasonal atmosphere specks (deterministic by turn)
        ctx.fillStyle = pal.particle;
        for (let i = 0; i < 18; i++) {
          const px = ((i * 67 + Math.round(phaseT * 19)) % (FIELD_W - 40)) + 20;
          const py = ((i * 43 + Math.round(phaseT * 13)) % (FIELD_H - 40)) + 20;
          ctx.beginPath();
          ctx.arc(px, py, seasonObj.id === 'winter' ? 2.1 : 1.7, 0, Math.PI * 2);
          ctx.fill();
        }

        // Antique Compass Rose (Bottom-Right)
        const cmpX = FIELD_W - 36, cmpY = FIELD_H - 36;
        ctx.strokeStyle = 'rgba(125, 89, 24, 0.55)';
        ctx.fillStyle = 'rgba(22, 18, 15, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(cmpX, cmpY, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 9.5px "Spectral", serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('北', cmpX, cmpY - 12);
        ctx.fillText('南', cmpX, cmpY + 12);
        ctx.fillText('西', cmpX - 12, cmpY);
        ctx.fillText('東', cmpX + 12, cmpY);
        ctx.fillStyle = '#d93829';
        ctx.beginPath(); ctx.arc(cmpX, cmpY, 2.5, 0, Math.PI * 2); ctx.fill();

        // Soft antique parchment edge vignette
        const vig = ctx.createRadialGradient(FIELD_W / 2, FIELD_H / 2, FIELD_H * 0.42, FIELD_W / 2, FIELD_H / 2, FIELD_W * 0.62);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, pal.vignette);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, FIELD_W, FIELD_H);
        ctx.restore();

        ctx.restore();
      }
    };


    // =========================================================================
    // 7. QA & META BALANCE SUITE (GIAI ĐOẠN 6)
    // =========================================================================

