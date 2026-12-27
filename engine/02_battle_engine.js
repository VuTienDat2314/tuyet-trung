    function createBattleState(config) {
      const rand = createPRNG(config.seed);
      const formation = FORMATIONS[config.formationId] || FORMATIONS.nhanhanh;
      const isSnow = config.weather === 'snow';

      const buildUnit = (u, faction) => {
        const base = UNIT_TYPES[u.type];
        const gen = GENERALS[u.general] || GENERALS.none;
        const fMod = faction === 'BL' ? formation : ENEMY_BASE_FORM;
        const gElem = u.general && u.general !== 'none' ? getGeneralElement(u.general).id : null;
        const isRecMode = config.battleMode === 'records';
        const recordsBodyguardMult = (isRecMode && u.general && u.general !== 'none') ? 1.18 : 1.0;
        const maxHp = Math.round(base.maxHp * (u.countScale || 1) * (gElem === 'wood' ? 1.12 : 1.0) * recordsBodyguardMult);
        const gLvl = u.genLevel || 1;
        const gSat = u.genSatisfaction ?? 75;
        const gWep = u.genWeapon ? ANCILLARIES[u.genWeapon] : null;
        const gArm = u.genArmour ? ANCILLARIES[u.genArmour] : null;
        const gMnt = u.genMount ? ANCILLARIES[u.genMount] : null;
        const gFol = u.genFollower ? ANCILLARIES[u.genFollower] : null;
        const gAcc = u.genAccessory ? ANCILLARIES[u.genAccessory] : null;
        const gearList5 = [gWep, gArm, gMnt, gFol, gAcc].filter(Boolean);
        const gearSets5 = typeof getActiveAncillarySets === 'function'
          ? getActiveAncillarySets({ weapon: u.genWeapon, armour: u.genArmour, mount: u.genMount, follower: u.genFollower, accessory: u.genAccessory })
          : [];
        const bonusCmd = (gLvl - 1) * 3 + gearList5.reduce((s, it) => s + (it.cmd || 0), 0) + gearSets5.reduce((s, st) => s + (st.cmd || 0), 0);
        const extraDef5 = gearList5.reduce((s, it) => s + (it.def || 0), 0) + gearSets5.reduce((s, st) => s + (st.def || 0), 0);
        const extraMorale5 = gearList5.reduce((s, it) => s + (it.morale || 0), 0) + gearSets5.reduce((s, st) => s + (st.morale || 0), 0);
        const satMorale = (gSat >= 75 ? 6 : gSat < 40 ? -10 : 0) + extraMorale5 + Math.round(extraDef5 * 0.25);
        const spyPen = (faction === 'BM' && config.spyDebuff) ? 16 : 0;
        const ambushPen = (faction === 'BM' && config.campaignAmbush) ? 18 : 0;
        const nightPen = (faction === 'BM' && config.nightBattle) ? 15 : 0;
        const fortifyMorale = (faction === 'BL' && config.fortifyBonus) ? 8 : 0;
        const gatePassDef = (faction === 'BM' && config.gatePassBonus) ? config.gatePassBonus : 0;
        const reformMorale = (faction === 'BL' && config.reforms?.includes('luyen_quan')) ? 8 : 0;
        const masterMorale = (faction === 'BL' && config.masterMoraleBonus) ? config.masterMoraleBonus : 0;
        const initMorale = Math.max(15, Math.min(100, base.morale + (faction === 'BL' ? fMod.moraleBonus : 0) + (isSnow && faction === 'BL' ? 6 : 0) + fortifyMorale + reformMorale + masterMorale + satMorale + Math.round((gen.cmd + bonusCmd - 60) * 0.15) - spyPen - ambushPen - nightPen));

        return {
          id: u.id,
          name: u.name,
          faction,
          type: u.type,
          general: u.general,
          genLevel: gLvl,
          genSatisfaction: gSat,
          genWeapon: u.genWeapon || null,
          genMount: u.genMount || null,
          gambit: u.gambit,
          x: u.x !== undefined ? u.x : u.rx * FIELD_W,
          y: u.y !== undefined ? u.y : u.ry * FIELD_H,
          startX: u.x !== undefined ? u.x : u.rx * FIELD_W,
          startY: u.y !== undefined ? u.y : u.ry * FIELD_H,
          vx: 0,
          vy: 0,
          facing: faction === 'BL' ? 0 : Math.PI,
          hp: u.currentHp !== undefined ? Math.max(1, Math.min(maxHp, Math.round(u.currentHp))) : maxHp,
          maxHp,
          morale: initMorale,
          fatigue: 0,
          fatigueTier: 0,
          caltropsSlowTimer: 0,
          stakesHit: false,
          gatePassDefBonus: gatePassDef,
          charged: false,
          routed: false,
          duelDone: false,
          duelTimer: 0,
          duelOpponentId: null,
          flankTimer: 0,
          quansatLevel: 0,
          attackCooldown: 0,
          damageDealt: 0,
          kills: 0,
          statusLabel: 'Sẵn sàng',
          targetId: null,
          intentX: null,
          intentY: null,
          flankSide: (u.y !== undefined ? u.y : u.ry * FIELD_H) < FIELD_H / 2 ? -1 : 1,
          flankPhase: 0,
          terrainType: getTerrainAt(config.terrains, u.x !== undefined ? u.x : u.rx * FIELD_W, u.y !== undefined ? u.y : u.ry * FIELD_H)?.type || 'plain',
          hidden: getTerrainAt(config.terrains, u.x !== undefined ? u.x : u.rx * FIELD_W, u.y !== undefined ? u.y : u.ry * FIELD_H)?.type === 'forest',
          ambushBoost: false,
          ambushFlashTimer: 0,
          skillCd: gen.activeSkill ? 3.5 : 0,
          skillBannerTimer: 0,
          skillBannerText: '',
          element: gElem,
          buffTimer: gElem ? 999 : 0,
          buffAtk: gElem === 'fire' ? 1.08 : 1,
          buffDef: gElem === 'metal' ? 1.12 : 1,
          buffSpeed: gElem === 'water' ? 1.08 : 1,
          buffFlank: 1,
          moraleImmune: false,
          armorBreakTimer: 0
        };
      };

      const units = [
        ...config.blSquads.map(u => buildUnit(u, 'BL')),
        ...config.bmSquads.map(u => buildUnit(u, 'BM'))
      ];

      return {
        seed: config.seed,
        rand,
        weather: config.weather,
        battleMode: config.battleMode || 'romance',
        masterDuelMult: config.masterDuelMult || 1.0,
        formationId: config.formationId,
        terrains: (config.terrains || []).map((t, idx) => t.type === 'wall' ? { ...t, hp: (idx === 0 && config.reforms?.includes('noi_gian')) ? 0 : (t.hp ?? 1000), maxHp: t.maxHp ?? 1000, breached: Boolean(idx === 0 && config.reforms?.includes('noi_gian')) } : { ...t }),
        time: 0,
        finished: false,
        winner: null,
        units,
        projectiles: [],
        effects: [],
        sparks: [],
        fires: [],
        fortifyBonus: Boolean(config.fortifyBonus),
        campaignAmbush: Boolean(config.campaignAmbush),
        nightBattle: Boolean(config.nightBattle),
        deployableId: config.deployableId && PRE_BATTLE_DEPLOYABLES[config.deployableId] ? config.deployableId : 'none',
        deployableTriggered: false,
        windDirection: config.windDirection && WIND_DIRECTIONS[config.windDirection] ? config.windDirection : 'calm',
        gatePassBonus: config.gatePassBonus || 0,
        reforms: config.reforms || [],
        history: [],
        lastHistTime: -2,
        logs: [],
        stats: {
          blFlanks: 0,
          bmFlanks: 0,
          blDuels: 0,
          bmDuels: 0,
          blAmbushes: 0,
          bmAmbushes: 0,
          blSkills: 0,
          bmSkills: 0,
          deployableHits: 0,
          pursuitHits: 0,
          windSpreads: 0,
          nightBattle: Boolean(config.nightBattle)
        }
      };
    }

    function addLog(state, text, type = 'info') {
      const mm = String(Math.floor(state.time / 60)).padStart(2, '0');
      const ss = String(Math.floor(state.time % 60)).padStart(2, '0');
      state.logs.push({ time: `${mm}:${ss}`, text, type });
      if (state.logs.length > 80) state.logs.shift();
    }

    function stepBattle(state, dt, emitAudio = false) {
      if (state.finished) return;
      state.time += dt;

      const isSnow = state.weather === 'snow';
      const blForm = FORMATIONS[state.formationId] || FORMATIONS.nhanhanh;

      // Record force timeline snapshot every 1.5s for post-battle chart
      if (state.time - state.lastHistTime >= 1.5) {
        state.lastHistTime = state.time;
        const blH = state.units.filter(u => u.faction === 'BL' && !u.routed).reduce((a, u) => a + u.hp, 0);
        const bmH = state.units.filter(u => u.faction === 'BM' && !u.routed).reduce((a, u) => a + u.hp, 0);
        state.history.push({ t: state.time, blHp: blH, bmHp: bmH });
        if (state.history.length > 140) state.history.shift();
      }

      // Update sparks & dust particles
      for (let i = state.sparks.length - 1; i >= 0; i--) {
        const sp = state.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) state.sparks.splice(i, 1);
      }

      // Update visual effects
      for (let i = state.effects.length - 1; i >= 0; i--) {
        state.effects[i].life -= dt;
        if (state.effects[i].life <= 0) state.effects.splice(i, 1);
      }

      // Update Hỏa Công (Fire Spread & Burn Damage)
      if (state.fires && state.fires.length > 0) {
        const decayMult = isSnow ? 1.45 : 1.0;
        const newFires = [];
        for (const f of state.fires) {
          f.life -= dt * decayMult;
          f.age = (f.age || 0) + dt;
          const windCfg = WIND_DIRECTIONS[state.windDirection || 'calm'] || WIND_DIRECTIONS.calm;
          if (!f.spreadDone && f.age >= windCfg.spreadAge && state.fires.length + newFires.length < 8) {
            const tHere = getTerrainAt(state.terrains, f.x, f.y);
            if ((tHere && tHere.type === 'forest') || (windCfg.dx !== 0 && (f.fromOilSlick || f.age >= windCfg.spreadAge))) {
              f.spreadDone = true;
              const ang = state.rand() * Math.PI * 2;
              const sx = windCfg.dx !== 0
                ? Math.max(50, Math.min(FIELD_W - 50, f.x + windCfg.dx * 48))
                : Math.max(50, Math.min(FIELD_W - 50, f.x + Math.cos(ang) * 46));
              const sy = windCfg.dx !== 0
                ? Math.max(50, Math.min(FIELD_H - 50, f.y + (state.rand() - 0.5) * 24))
                : Math.max(50, Math.min(FIELD_H - 50, f.y + Math.sin(ang) * 42));
              newFires.push({ x: sx, y: sy, r: 48, life: 10, maxLife: 10, age: 0, spreadDone: false });
              if (windCfg.dx !== 0 && state.stats) state.stats.windSpreads = (state.stats.windSpreads || 0) + 1;
              addLog(state, windCfg.dx !== 0 ? `GIÓ THỔI HỎA CÔNG! ${windCfg.name} đẩy biển lửa cháy lan sang hướng ${windCfg.dx > 0 ? 'Đông' : 'Tây'}!` : `HỎA CÔNG CHÁY LAN! Ngọn lửa thiêu rụi ${tHere ? tHere.name : 'chiến địa'}!`, 'duel');
            }
          }
          for (const u of state.units) {
            if (u.hp <= 0 || u.routed) continue;
            if (Math.hypot(u.x - f.x, u.y - f.y) <= f.r + 12) {
              const forestMult = u.terrainType === 'forest' ? 1.4 : 1.0;
              u.hp = Math.max(0, u.hp - 24 * forestMult * windCfg.fireDpsMult * dt);
              u.morale = Math.max(0, u.morale - (u.moraleImmune ? 1.2 : 5.5) * dt);
              if (f.fromOilSlick) u.fatigue = Math.min(1, u.fatigue + 0.045 * dt);
              u.statusLabel = 'Bị Hỏa Công';
              if (state.rand() < 0.14) {
                state.sparks.push({ x: u.x, y: u.y, vx: (state.rand() - 0.5) * 28, vy: -22 - state.rand() * 26, life: 0.45, maxLife: 0.45, color: '#f97316', r: 2.3 });
              }
            }
          }
        }
        state.fires = state.fires.filter(f => f.life > 0).concat(newFires);
      }

      // Update projectiles (arrows)
      for (let i = state.projectiles.length - 1; i >= 0; i--) {
        const p = state.projectiles[i];
        p.progress += dt * p.speed;
        if (p.progress >= 1) {
          state.projectiles.splice(i, 1);
        }
      }

      const activeBL = state.units.filter(u => u.faction === 'BL' && !u.routed && u.hp > 0);
      const activeBM = state.units.filter(u => u.faction === 'BM' && !u.routed && u.hp > 0);

      if (activeBL.length === 0 || activeBM.length === 0 || state.time > 180) {
        state.finished = true;
        const blHp = activeBL.reduce((s, u) => s + u.hp, 0);
        const bmHp = activeBM.reduce((s, u) => s + u.hp, 0);
        state.winner = blHp >= bmHp ? 'BL' : 'BM';
        addLog(
          state,
          state.winner === 'BL'
            ? 'Chiến cục định đoạt: Quân Bắc Lương phá tan trận hình Bắc Mãng!'
            : 'Chiến cục định đoạt: Tuyến phòng ngự Bắc Lương tan vỡ trước Bắc Mãng!',
          state.winner === 'BL' ? 'bl' : 'bm'
        );
        if (emitAudio) SoundFX.playHorn();
        return;
      }

      // Evaluate each unit
      for (const u of state.units) {
        if (u.hp <= 0) continue;

        const base = UNIT_TYPES[u.type];
        const gen = GENERALS[u.general] || GENERALS.none;
        const fMod = u.faction === 'BL' ? blForm : ENEMY_BASE_FORM;
        const enemies = u.faction === 'BL' ? activeBM : activeBL;
        const allies = u.faction === 'BL' ? activeBL : activeBM;

        if (u.flankTimer > 0) u.flankTimer -= dt;
        if (u.attackCooldown > 0) u.attackCooldown -= dt;
        if (u.caltropsSlowTimer > 0) u.caltropsSlowTimer = Math.max(0, u.caltropsSlowTimer - dt);
        const ftObj = getFatigueTier(u.fatigue);
        u.fatigueTier = ftObj.tier;

        // Phase 26: Pre-Battle Deployables trigger on enemy units
        if (u.faction === 'BM' && !u.routed && state.deployableId && state.deployableId !== 'none') {
          const dep = PRE_BATTLE_DEPLOYABLES[state.deployableId];
          if (dep && Math.hypot(u.x - dep.x, u.y - dep.y) <= dep.r) {
            if (dep.id === 'caltrops' && u.caltropsSlowTimer <= 0) {
              u.caltropsSlowTimer = 4.5;
              u.fatigue = Math.min(1, u.fatigue + 0.12);
              if (u.type === 'heavy_cav') u.hp = Math.max(1, u.hp - 65);
              state.stats.deployableHits++;
              if (!state.deployableTriggered) {
                state.deployableTriggered = true;
                addLog(state, `BẪY CHÔNG SẮT! ${u.name} giẫm phải chông sắt trung tuyến — tốc độ & xung kích suy giảm mạnh!`, 'bl');
              }
            } else if (dep.id === 'stakes' && !u.stakesHit) {
              u.stakesHit = true;
              const dmg = u.type === 'heavy_cav' ? 140 : 75;
              u.hp = Math.max(1, u.hp - dmg);
              u.morale = Math.max(0, u.morale - 8);
              state.stats.deployableHits++;
              if (!state.deployableTriggered) {
                state.deployableTriggered = true;
                addLog(state, `CỌC GỖ CỰ MÃ! ${u.name} lao vào hàng cọc gỗ (-${dmg} binh lực, -8 sĩ khí)!`, 'bl');
              }
            } else if (dep.id === 'oil_slick' && !state.deployableTriggered) {
              state.deployableTriggered = true;
              state.stats.deployableHits++;
              state.fires.push({ x: dep.x, y: dep.y - 26, r: 58, life: 13, maxLife: 13, age: 0, spreadDone: false, fromOilSlick: true });
              state.fires.push({ x: dep.x + 18, y: dep.y + 30, r: 54, life: 13, maxLife: 13, age: 0, spreadDone: false, fromOilSlick: true });
              addLog(state, `VŨNG DẦU HỎA CÔNG BÙNG CHÁY! Biển lửa bủa vây ${u.name} tại trung tuyến!`, 'bl');
              if (emitAudio) SoundFX.playDrum();
            }
          }
        }
        if (u.ambushFlashTimer > 0) u.ambushFlashTimer -= dt;
        if (u.skillBannerTimer > 0) u.skillBannerTimer -= dt;
        if (u.skillCd > 0) u.skillCd = Math.max(0, u.skillCd - dt);
        if (u.armorBreakTimer > 0) u.armorBreakTimer = Math.max(0, u.armorBreakTimer - dt);
        if (u.buffTimer > 0) {
          u.buffTimer -= dt;
          if (u.buffTimer <= 0) {
            u.buffAtk = 1;
            u.buffDef = 1;
            u.buffSpeed = 1;
            u.buffFlank = 1;
            u.moraleImmune = false;
          }
        }

        // Update current terrain & stealth state
        const curTerrain = getTerrainAt(state.terrains, u.x, u.y);
        u.terrainType = curTerrain ? curTerrain.type : 'plain';

        // Routing behavior
        if (u.routed) {
          u.hidden = false;
          u.statusLabel = 'Vỡ trận!';
          const dir = u.faction === 'BL' ? -1 : 1;
          u.x += dir * base.speed * 1.15 * dt;
          u.facing = dir < 0 ? Math.PI : 0;
          continue;
        }

        // Forest stealth check: stay hidden in forest until enemy enters 88px or unit attacks
        if (u.terrainType !== 'forest') {
          u.hidden = false;
        } else if (u.hidden) {
          const spotted = enemies.some(e => Math.hypot(e.x - u.x, e.y - u.y) < 88);
          if (spotted && u.gambit !== 'ambush') {
            u.hidden = false;
            addLog(state, `PHÁT HIỆN: Quân địch đã phát giác ${u.name} ẩn trong rừng!`, 'info');
          }
        }

        // Check Quân Sát (Army Suppression) for martial masters when surrounded
        const nearbyEnemies = enemies.filter(e => Math.hypot(e.x - u.x, e.y - u.y) < 75);
        if (gen.martial >= 90 && nearbyEnemies.length >= 2) {
          const qsRate = state.battleMode === 'records' ? 0.28 : 0.14;
          u.quansatLevel = Math.min(1, u.quansatLevel + dt * qsRate * (nearbyEnemies.length - 1));
        } else {
          u.quansatLevel = Math.max(0, u.quansatLevel - dt * 0.08);
        }

        // General aura & Guanxi synergy checks
        u.guanxiAtk = 1.0;
        u.guanxiDef = 1.0;
        u.guanxiLabel = '';
        if (u.general === 'tu_phuong_nien') {
          for (const a of allies) {
            if (a.id !== u.id && Math.hypot(a.x - u.x, a.y - u.y) < 150) {
              a.morale = Math.min(100, a.morale + 1.6 * dt);
            }
          }
        }
        const nghiaTu = ['tran_chi_bao', 'tru_loc_son', 'vien_ta_tong', 'te_duong_quoc'];
        if (nghiaTu.includes(u.general)) {
          const nearBrother = allies.some(a => a.id !== u.id && nghiaTu.includes(a.general) && Math.hypot(a.x - u.x, a.y - u.y) < 190);
          if (nearBrother) {
            u.guanxiAtk *= 1.12;
            u.guanxiDef *= 1.10;
            u.guanxiLabel = 'Lục Nghĩa Tử';
          }
        }
        if (u.general === 'tu_phuong_nien' || u.general === 'ly_thuan_cuong') {
          const partner = u.general === 'tu_phuong_nien' ? 'ly_thuan_cuong' : 'tu_phuong_nien';
          if (allies.some(a => a.general === partner && Math.hypot(a.x - u.x, a.y - u.y) < 220)) {
            u.guanxiAtk *= 1.20;
            u.guanxiLabel = 'Sư Đồ Kiếm Tiên';
          }
        }

        // Handle active Auto-Duel
        if (u.duelTimer > 0) {
          u.duelTimer -= dt;
          u.statusLabel = 'Đấu Đơn!';
          if (u.duelTimer <= 0 && u.duelOpponentId) {
            const opp = state.units.find(x => x.id === u.duelOpponentId);
            if (opp && !opp.routed && opp.hp > 0) {
              resolveDuel(state, u, opp, emitAudio);
            }
            u.duelOpponentId = null;
          }
          continue;
        }

        // Visible enemies (ignore hidden units in forests unless all enemies are hidden)
        const visibleEnemies = enemies.filter(e => !e.hidden);
        const targetPool = visibleEnemies.length > 0 ? visibleEnemies : enemies;

        // Select target based on Gambit
        const target = pickTarget(u, targetPool);
        if (!target) continue;
        u.targetId = target.id;

        const dx = target.x - u.x;
        const dy = target.y - u.y;
        const dist = Math.hypot(dx, dy) || 1;

        // Compute effective range (Wall +40%, Hill +30% for archers, Siege +20% on Hill, Snow penalty)
        const isRanged = u.type === 'archer' || u.type === 'siege';
        let effRange = base.range;
        if (u.type === 'archer') {
          if (u.terrainType === 'wall') effRange *= 1.40;
          else if (u.terrainType === 'hill') effRange *= 1.30;
          if (isSnow) effRange *= 0.82;
        } else if (u.type === 'siege') {
          if (u.terrainType === 'hill') effRange *= 1.20;
          if (isSnow) effRange *= 0.90;
        }

        // Compute effective speed (Forest -25% / Gate -20% for heavy_cav, Snow -15%, Skill buff)
        let effSpeed = base.speed * fMod.speedMult * u.buffSpeed;
        const uMnt = u.genMount ? ANCILLARIES[u.genMount] : null;
        if (uMnt?.speedMult) effSpeed *= uMnt.speedMult;
        if (u.type === 'heavy_cav' && isSnow && !uMnt?.snowImmune) effSpeed *= 0.85;
        if (u.type === 'heavy_cav' && u.terrainType === 'forest') effSpeed *= 0.75;
        if (u.type === 'heavy_cav' && u.terrainType === 'gate') effSpeed *= 0.80;
        if (u.general === 'ho_lac_khoi') effSpeed *= 1.15;
        if (u.faction === 'BM' && state.campaignAmbush && state.time < 25) effSpeed *= 0.88;
        effSpeed *= Math.max(0.65, 1 - u.fatigue * 0.35) * (u.caltropsSlowTimer > 0 ? 0.65 : 1.0);

        // Auto-trigger General Active Skill when ready
        if (gen.activeSkill && u.skillCd <= 0 && !u.hidden) {
          tryTriggerActiveSkill(state, u, target, dist, enemies, allies, emitAudio);
        }

        // Ambush gambit: stay hidden in forest until enemy enters ambush radius
        const ambushRadius = u.type === 'archer' ? effRange : 112;
        if (u.gambit === 'ambush' && u.hidden && dist > ambushRadius && state.time < 55) {
          u.statusLabel = 'Ẩn thân phục kích';
          u.facing = Math.atan2(dy, dx);
          u.intentX = u.x;
          u.intentY = u.y;
          continue;
        }
        if (u.gambit === 'ambush' && u.hidden && dist <= ambushRadius) {
          u.hidden = false;
          u.ambushBoost = true;
          u.ambushFlashTimer = 2.4;
          if (u.faction === 'BL') state.stats.blAmbushes++;
          else state.stats.bmAmbushes++;
          addLog(state, `PHỤC KÍCH! ${u.name} từ trong rừng bất ngờ tập kích ${target.name}!`, u.faction === 'BL' ? 'bl' : 'bm');
          state.effects.push({ type: 'ambush', x: u.x, y: u.y, life: 1.8, maxLife: 1.8, color: '#15803d', text: 'PHỤC KÍCH!' });
          if (emitAudio) SoundFX.playDrum();
        }

        // Hold gambit behavior: wait until enemy is within engagement zone
        const holdTriggerDist = isRanged ? effRange : 135;
        if (u.gambit === 'hold' && dist > holdTriggerDist && state.time < 35) {
          u.statusLabel = u.hidden ? 'Ẩn thân giữ trận' : (u.type === 'archer' ? (u.terrainType === 'hill' ? 'Cao điểm xạ kích' : 'Chờ tầm bắn') : 'Giữ trận');
          u.facing = Math.atan2(dy, dx);
          u.intentX = u.x;
          u.intentY = u.y;
          continue;
        }

        // Flank gambit waypoint logic
        let moveX = target.x;
        let moveY = target.y;
        if (u.gambit === 'flank' && u.flankPhase === 0) {
          const edgeY = u.flankSide < 0 ? 58 : FIELD_H - 58;
          const flankX = u.faction === 'BL' ? Math.min(FIELD_W - 120, target.x + 70) : Math.max(120, target.x - 70);
          const distToTurn = Math.hypot(flankX - u.x, edgeY - u.y);
          if (distToTurn < 65 || dist < 95) {
            u.flankPhase = 1;
          } else {
            moveX = flankX;
            moveY = edgeY;
            u.statusLabel = 'Vòng bọc hậu';
          }
        }

        u.intentX = moveX;
        u.intentY = moveY;

        // Move if outside attack range (funnel through Gatehouse if Wall blocks path)
        if (dist > effRange) {
          const walls = state.terrains.filter(t => t.type === 'wall' && !t.breached);
          const gate = state.terrains.find(t => t.type === 'gate');
          if (gate && walls.length > 0 && u.terrainType !== 'wall') {
            const wallX = walls[0].x;
            const crossesWall = (u.x < wallX - 18 && moveX > wallX + 18) || (u.x > wallX + 18 && moveX < wallX - 18);
            const gateHalfH = (gate.h || 136) / 2 - 14;
            if (crossesWall && Math.abs(u.y - gate.y) > gateHalfH) {
              moveX = gate.x;
              moveY = gate.y;
            }
          }
          const mdx = moveX - u.x;
          const mdy = moveY - u.y;
          const mdist = Math.hypot(mdx, mdy) || 1;
          const nextX = Math.max(28, Math.min(FIELD_W - 28, u.x + (mdx / mdist) * effSpeed * dt));
          const nextY = Math.max(36, Math.min(FIELD_H - 36, u.y + (mdy / mdist) * effSpeed * dt));
          if (u.terrainType !== 'wall' && isPointInWall(state.terrains, nextX, nextY, 8)) {
            if (gate) {
              const gdir = Math.sign(gate.y - u.y) || 1;
              u.y = Math.max(36, Math.min(FIELD_H - 36, u.y + gdir * effSpeed * dt));
            }
          } else {
            u.x = nextX;
            u.y = nextY;
          }
          u.facing = Math.atan2(mdy, mdx);
          u.fatigue = Math.min(1, u.fatigue + dt * (isSnow ? 0.010 : 0.008));
          if (u.gambit !== 'flank' || u.flankPhase === 1) {
            u.statusLabel = u.type === 'heavy_cav' ? 'Xung kích' : 'Tiến quân';
          }
        } else {
          // Engage in combat
          u.facing = Math.atan2(dy, dx);
          u.statusLabel = u.type === 'siege' ? 'Pháo kích công thành' : u.type === 'archer' ? 'Xạ kích' : (u.quansatLevel > 0.35 ? 'Bị Quân Sát' : 'Giao tranh');

          // Check Auto-Duel trigger (melee only, both have real generals, neither dueled yet)
          if (
            !isRanged &&
            target.type !== 'archer' &&
            target.type !== 'siege' &&
            u.general !== 'none' &&
            target.general !== 'none' &&
            !u.duelDone &&
            !target.duelDone &&
            target.duelTimer <= 0 &&
            dist <= 38
          ) {
            u.duelDone = true;
            target.duelDone = true;
            u.duelTimer = 2.6;
            target.duelTimer = 2.6;
            u.duelOpponentId = target.id;
            target.duelOpponentId = u.id;
            if (emitAudio) SoundFX.playSwordClash();
            addLog(
              state,
              `ĐẤU ĐƠN: ${GENERALS[u.general].name} khiêu chiến ${GENERALS[target.general].name} giữa chiến trường!`,
              'duel'
            );
            state.effects.push({ type: 'duel', x: (u.x + target.x) / 2, y: (u.y + target.y) / 2, life: 2.6, maxLife: 2.6 });
            if (emitAudio) SoundFX.playClash();
            continue;
          }

          // Attack tick
          if (u.attackCooldown <= 0) {
            u.attackCooldown = u.type === 'siege' ? 2.45 : u.type === 'archer' ? 1.35 : 0.85;
            if (u.type === 'siege') {
              // Siege engines also hammer nearby intact enemy walls to breach them
              const intactWalls = state.terrains
                .filter(t => t.type === 'wall' && !t.breached)
                .map(w => ({ w, d: Math.hypot(w.x - u.x, w.y - u.y) }))
                .filter(item => item.d <= effRange + 60)
                .sort((a, b) => a.d - b.d);
              if (intactWalls.length > 0 && u.faction === 'BL') {
                const wall = intactWalls[0].w;
                const wallDmg = Math.round(270 * (0.55 + 0.45 * (u.hp / u.maxHp)));
                wall.hp = Math.max(0, wall.hp - wallDmg);
                state.projectiles.push({
                  x1: u.x, y1: u.y, x2: wall.x, y2: wall.y,
                  progress: 0, speed: 1.45, color: '#ea580c', isSiege: true
                });
                state.effects.push({ type: 'aoe', x: wall.x, y: wall.y, life: 1.1, maxLife: 1.1, color: '#ea580c', text: `-${wallDmg} Tường` });
                if (wall.hp <= 0) {
                  wall.breached = true;
                  addLog(state, `PHÁ VỠ TƯỜNG THÀNH! ${u.name} đánh sập ${wall.name}, mở toang đường tiến quân!`, 'bl');
                  state.effects.push({ type: 'skill', x: wall.x, y: wall.y, life: 2.0, maxLife: 2.0, color: '#dc2626', text: 'PHÁ VỠ TƯỜNG THÀNH!' });
                  if (emitAudio) SoundFX.playDrum();
                }
              }
            }
            performAttack(state, u, target, fMod, isSnow, emitAudio);
          }
        }
      }

      // Soft separation to prevent total overlap
      for (let i = 0; i < state.units.length; i++) {
        const a = state.units[i];
        if (a.hp <= 0 || a.routed) continue;
        for (let j = i + 1; j < state.units.length; j++) {
          const b = state.units[j];
          if (b.hp <= 0 || b.routed) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 0.1;
          const minDist = a.faction === b.faction ? 38 : 26;
          if (d < minDist) {
            const push = (minDist - d) * 0.35;
            const nx = dx / d;
            const ny = dy / d;
            a.x = Math.max(24, Math.min(FIELD_W - 24, a.x - nx * push));
            a.y = Math.max(30, Math.min(FIELD_H - 30, a.y - ny * push));
            b.x = Math.max(24, Math.min(FIELD_W - 24, b.x + nx * push));
            b.y = Math.max(30, Math.min(FIELD_H - 30, b.y + ny * push));
          }
        }
      }
    }

    function pickTarget(u, enemies) {
      if (enemies.length === 0) return null;
      if (u.gambit === 'hunt_ranged') {
        const ranged = enemies.filter(e => e.type === 'archer');
        if (ranged.length > 0) return closestOf(u, ranged);
      }
      if (u.gambit === 'duel_seek') {
        const withGen = enemies.filter(e => e.general !== 'none' && !e.duelDone);
        if (withGen.length > 0) return closestOf(u, withGen);
      }
      return closestOf(u, enemies);
    }

    function closestOf(u, list) {
      let best = list[0];
      let bestD = Infinity;
      for (const e of list) {
        const d = Math.hypot(e.x - u.x, e.y - u.y);
        if (d < bestD) {
          bestD = d;
          best = e;
        }
      }
      return best;
    }

    function angleDiff(a, b) {
      let d = Math.abs(a - b) % (Math.PI * 2);
      return d > Math.PI ? Math.PI * 2 - d : d;
    }

    function performAttack(state, atkU, defU, fMod, isSnow, emitAudio) {
      const aBase = UNIT_TYPES[atkU.type];
      const dBase = UNIT_TYPES[defU.type];
      const aGen = GENERALS[atkU.general] || GENERALS.none;
      const dGen = GENERALS[defU.general] || GENERALS.none;
      const dForm = defU.faction === 'BL' ? (FORMATIONS[state.formationId] || FORMATIONS.nhanhanh) : FORMATIONS.nhanhanh;

      const counterMult = aBase.counters[defU.type] || 1.0;

      // Check flanking angle (approach vector vs defender facing)
      const approachAngle = Math.atan2(atkU.y - defU.y, atkU.x - defU.x);
      const diff = angleDiff(approachAngle, defU.facing);
      const isFlank = atkU.type !== 'archer' && diff > 1.32; // > ~75 degrees off front

      let flankMult = 1.0;
      if (isFlank) {
        flankMult = 1.55 * fMod.flankMult * (state.battleMode === 'records' ? 1.25 : 1.0);
        if (atkU.general === 'tru_loc_son') flankMult += 0.12;
        if (defU.flankTimer <= 0) {
          defU.flankTimer = 2.0;
          if (atkU.faction === 'BL') state.stats.blFlanks++;
          else state.stats.bmFlanks++;
          addLog(state, `BỌC HẬU: ${atkU.name} đánh thọc sườn ${defU.name}!`, atkU.faction === 'BL' ? 'bl' : 'bm');
        }
      }

      // Reveal attacker if striking from forest stealth
      let isAmbushStrike = false;
      if (atkU.hidden || atkU.ambushBoost) {
        if (atkU.hidden) {
          atkU.hidden = false;
          if (atkU.faction === 'BL') state.stats.blAmbushes++;
          else state.stats.bmAmbushes++;
          addLog(state, `PHỤC KÍCH! ${atkU.name} đánh úp ${defU.name} từ rừng rậm!`, atkU.faction === 'BL' ? 'bl' : 'bm');
          state.effects.push({ type: 'ambush', x: atkU.x, y: atkU.y, life: 1.6, maxLife: 1.6, color: '#15803d', text: 'PHỤC KÍCH!' });
        }
        atkU.ambushBoost = false;
        isAmbushStrike = true;
      }

      // Gatehouse shields defender's flanks
      if (defU.terrainType === 'gate' && flankMult > 1.20) {
        flankMult = 1.20;
      }

      // First charge bonus
      let chargeBonus = 0;
      if (!atkU.charged && atkU.type !== 'archer') {
        atkU.charged = true;
        chargeBonus = aBase.chargeBonus * fMod.chargeMult;
        if (atkU.general === 'vien_ta_tong') chargeBonus *= 1.25;
        if (atkU.type === 'heavy_cav' && (atkU.terrainType === 'forest' || defU.terrainType === 'forest')) chargeBonus *= 0.65;
        if (atkU.type === 'heavy_cav' && (atkU.terrainType === 'gate' || defU.terrainType === 'gate')) chargeBonus *= 0.55;
        if (defU.type === 'spear' && defU.gambit === 'hold') chargeBonus *= 0.25;
      }

      // Terrain modifiers: Hill, Forest, Wall & Gatehouse siege bonuses
      let terrainAtkMult = 1.0;
      let terrainDefMult = 1.0;
      if (atkU.terrainType === 'wall' && defU.terrainType !== 'wall') {
        terrainAtkMult = atkU.type === 'archer' ? 1.25 : 1.15;
      } else if (defU.terrainType === 'wall' && atkU.terrainType !== 'wall') {
        terrainAtkMult = 0.72;
        terrainDefMult = 1.35;
      } else if (atkU.terrainType === 'hill' && defU.terrainType !== 'hill') {
        terrainAtkMult = atkU.type === 'archer' ? 1.18 : 1.15;
      } else if (defU.terrainType === 'hill' && atkU.terrainType !== 'hill') {
        terrainAtkMult = 0.88;
        terrainDefMult = 1.15;
      }
      if (defU.terrainType === 'gate') {
        terrainDefMult *= 1.22; // Fortified gatehouse choke-point defense
      }
      if (defU.faction === 'BL' && state.fortifyBonus) {
        terrainDefMult *= 1.15; // Fortify stance defense bonus
      }
      if (atkU.faction === 'BL' && state.reforms?.includes('luyen_quan')) {
        terrainAtkMult *= 1.10;
      }
      if (defU.faction === 'BL' && state.reforms?.includes('tinh_nhue')) {
        terrainDefMult *= 1.12;
      }
      if (atkU.type === 'archer' && defU.terrainType === 'forest') {
        terrainAtkMult *= 0.80; // Forest canopy shields from arrows
      }

      const ambushMult = isAmbushStrike ? 1.45 : 1.0;

      // Martial bonus (including General Level + Thần Binh + Satisfaction) reduced by Quân Sát
      const aWep = atkU.genWeapon ? ANCILLARIES[atkU.genWeapon] : null;
      const aMnt = atkU.genMount ? ANCILLARIES[atkU.genMount] : null;
      const aSet = getAncillarySetBonus(atkU.genWeapon, atkU.genMount);
      const dSet = getAncillarySetBonus(defU.genWeapon, defU.genMount);
      const bonusMartial = ((atkU.genLevel || 1) - 1) * 3 + (aWep?.martial || 0) + (aMnt?.martial || 0);
      const satAtkMult = (atkU.genSatisfaction ?? 75) >= 75 ? 1.06 : (atkU.genSatisfaction ?? 75) < 40 ? 0.94 : 1.0;
      const wepAtkMult = (aWep?.atkMult || 1.0) * (defU.type === 'heavy_cav' && aWep?.vsCavMult ? aWep.vsCavMult : 1.0) * (aSet?.atkMult || 1.0);
      const martialFactor = (1 + ((aGen.martial + bonusMartial - 50) / 250) * (1 - atkU.quansatLevel * 0.55)) * satAtkMult * wepAtkMult;
      const hpRatio = 0.45 + 0.55 * (atkU.hp / atkU.maxHp);

      // Phase 35: Wind archer modifier (calm = 1.0)
      const windCfg = WIND_DIRECTIONS[state.windDirection || 'calm'] || WIND_DIRECTIONS.calm;
      let windArchMult = 1.0;
      if (atkU.type === 'archer' && windCfg.dx !== 0) {
        const shotDir = defU.x >= atkU.x ? 1 : -1;
        windArchMult = (shotDir === windCfg.dx) ? 1.12 : 0.90;
      }

      const rivalMult = ((atkU.general === 'tu_phuong_nien' || atkU.general === 'tran_chi_bao') && defU.general === 'thac_bat_bo_tat') ? 1.25 : 1.0;
      const setChargeBonus = aSet && chargeBonus > 0 ? chargeBonus * ((aSet.chargeMult || 1.0) - 1.0) : 0;
      let rawAtk = (aBase.atk + chargeBonus + setChargeBonus) * counterMult * (flankMult * atkU.buffFlank) * martialFactor * hpRatio * terrainAtkMult * ambushMult * atkU.buffAtk * (atkU.guanxiAtk || 1.0) * rivalMult * windArchMult;
      if (atkU.general === 'tran_chi_bao') rawAtk *= 1.15;

      // Defender armor
      let effDef = dBase.def * dForm.defMult * terrainDefMult * defU.buffDef * (defU.guanxiDef || 1.0) * (dSet?.defMult || 1.0);
      if (defU.gambit === 'hold') effDef *= 1.22;
      if (defU.general === 'te_duong_quoc') effDef *= 1.25;
      if (defU.general === 'dong_trac') effDef *= 1.15;
      if (defU.armorBreakTimer > 0) effDef *= 0.70;

      const dmgScale = 100 / (100 + effDef * 1.8);
      const jitter = 0.92 + state.rand() * 0.16;
      // Phase 35 (TW:3K Patch 1.7.0): 2x pursuit damage strictly on already-routed units
      const pursuitMult = defU.routed ? 2.0 : 1.0;
      if (defU.routed && state.stats) state.stats.pursuitHits = (state.stats.pursuitHits || 0) + 1;
      const finalDmg = Math.max(8, Math.round(rawAtk * dmgScale * 2.45 * jitter * pursuitMult));

      defU.hp = Math.max(0, defU.hp - finalDmg);
      atkU.damageDealt += finalDmg;

      // Ink & steel clash sparks
      if (state.sparks.length < 70) {
        for (let k = 0; k < 3; k++) {
          const ang = state.rand() * Math.PI * 2;
          const spd = 24 + state.rand() * 38;
          state.sparks.push({
            x: defU.x, y: defU.y,
            vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
            life: 0.35 + state.rand() * 0.25, maxLife: 0.6,
            color: isFlank || isAmbushStrike ? '#f59e0b' : (atkU.faction === 'BL' ? '#dc2626' : '#3b82f6'),
            r: isFlank ? 2.8 : 1.9
          });
        }
      }

      // Ranged visual arrow arc (Fire Arrows can ignite Forests/Gates) or Siege flaming boulder + AoE
      if (atkU.type === 'archer') {
        const canIgnite = (defU.terrainType === 'forest' || defU.terrainType === 'gate') && state.fires.length < 7 && state.rand() < (isSnow ? 0.14 : 0.28);
        state.projectiles.push({
          x1: atkU.x,
          y1: atkU.y,
          x2: defU.x,
          y2: defU.y,
          progress: 0,
          speed: 2.2,
          color: canIgnite ? '#ea580c' : (atkU.faction === 'BL' ? '#9b1c1c' : '#1e3a5f')
        });
        if (canIgnite) {
          const tooClose = state.fires.some(f => Math.hypot(f.x - defU.x, f.y - defU.y) < 42);
          if (!tooClose) {
            state.fires.push({ x: defU.x, y: defU.y, r: 50, life: 12, maxLife: 12, age: 0, spreadDone: false });
            addLog(state, `HỎA TIỄN! ${atkU.name} phóng tên lửa đốt cháy ${defU.terrainType === 'forest' ? 'rừng rậm' : 'Cửa Ải'}!`, atkU.faction === 'BL' ? 'bl' : 'bm');
          }
        }
      } else if (atkU.type === 'siege') {
        if (state.fires.length < 7 && (defU.terrainType === 'forest' || defU.terrainType === 'gate' || state.rand() < 0.45)) {
          const tooClose = state.fires.some(f => Math.hypot(f.x - defU.x, f.y - defU.y) < 44);
          if (!tooClose) {
            state.fires.push({ x: defU.x, y: defU.y, r: 56, life: 14, maxLife: 14, age: 0, spreadDone: false });
          }
        }
        state.projectiles.push({
          x1: atkU.x,
          y1: atkU.y,
          x2: defU.x,
          y2: defU.y,
          progress: 0,
          speed: 1.45,
          color: '#ea580c',
          isSiege: true
        });
        const gateBonus = defU.terrainType === 'gate' ? 1.28 : 1.0;
        const splashDmg = Math.round(finalDmg * 0.58 * gateBonus);
        let hitCount = 0;
        for (const other of state.units) {
          if (other.id === defU.id || other.faction !== defU.faction || other.hp <= 0 || other.routed) continue;
          if (Math.hypot(other.x - defU.x, other.y - defU.y) <= 78) {
            other.hp = Math.max(0, other.hp - splashDmg);
            other.morale = Math.max(0, other.morale - (other.moraleImmune ? 2 : 9));
            hitCount++;
          }
        }
        state.effects.push({
          type: 'aoe',
          x: defU.x,
          y: defU.y,
          life: 1.15,
          maxLife: 1.15,
          color: '#ea580c',
          text: hitCount > 0 ? `PHÁO KÍCH (${hitCount + 1} đạo)` : 'PHÁO KÍCH!'
        });
        for (let k = 0; k < 7; k++) {
          const ang = (k / 7) * Math.PI * 2;
          state.sparks.push({
            x: defU.x, y: defU.y,
            vx: Math.cos(ang) * 48, vy: Math.sin(ang) * 48,
            life: 0.45, maxLife: 0.45, color: '#f97316', r: 3.1
          });
        }
      }

      // Morale shock calculation
      let moraleDrop = (finalDmg / defU.maxHp) * 58;
      if (isFlank) moraleDrop *= 1.85;
      if (isAmbushStrike) moraleDrop += 16;
      if (atkU.general === 'tran_chi_bao') moraleDrop += 2.8;
      if (aWep?.moraleShock) moraleDrop += aWep.moraleShock;
      if (defU.general === 'tru_loc_son') moraleDrop *= 0.72;
      if (defU.moraleImmune) moraleDrop *= 0.2;
      defU.morale = Math.max(0, defU.morale - moraleDrop);
      atkU.fatigue = Math.min(1, atkU.fatigue + 0.015);

      // Check Rout or Wipeout
      if (defU.hp <= 0) {
        defU.routed = true;
        defU.morale = 0;
        addLog(state, `TIÊU DIỆT: ${defU.name} đã bị đánh tan hoàn toàn!`, atkU.faction === 'BL' ? 'bl' : 'bm');
        shockNearbyAllies(state, defU, 14);
        if (emitAudio) SoundFX.playHorn();
      } else if (defU.morale < 16 && !defU.routed) {
        defU.routed = true;
        addLog(state, `VỠ TRẬN: Sĩ khí ${defU.name} sụp đổ, toàn quân tháo chạy!`, atkU.faction === 'BL' ? 'bl' : 'bm');
        shockNearbyAllies(state, defU, 10);
        if (emitAudio) SoundFX.playHorn();
      }
    }

    function tryTriggerActiveSkill(state, u, target, dist, enemies, allies, emitAudio) {
      if (state.battleMode === 'records') return;
      const gen = GENERALS[u.general];
      if (!gen || !gen.activeSkill) return;
      const sk = gen.activeSkill;
      let triggered = false;
      let logMsg = '';

      if (u.general === 'tran_chi_bao' && dist <= 52) {
        triggered = true;
        for (const e of enemies) {
          if (Math.hypot(e.x - u.x, e.y - u.y) <= 105) {
            e.hp = Math.max(0, e.hp - 160);
            e.morale = Math.max(0, e.morale - 14);
            u.damageDealt += 160;
          }
        }
        logMsg = `TUYỆT KỸ: Trần Chi Báo tung [Hàn Thương Phá Trận], quét thương băng phá sĩ khí địch!`;
      } else if (u.general === 'vien_ta_tong' && dist <= 145) {
        triggered = true;
        u.charged = false;
        u.buffTimer = 5.0;
        u.buffSpeed = 1.35;
        u.buffAtk = 1.30;
        logMsg = `TUYỆT KỸ: Viên Tả Tông hô [Thiết Kỵ Xung Trận], toàn đạo tăng tốc chuẩn bị đòn xung kích mới!`;
      } else if (u.general === 'tru_loc_son' && dist <= 65) {
        triggered = true;
        target.armorBreakTimer = 6.0;
        target.morale = Math.max(0, target.morale - 12);
        logMsg = `TUYỆT KỸ: Trử Lộc Sơn dùng [Ám Sát Phá Giáp], xé toạc giáp ${target.name} (-30% giáp)!`;
      } else if (u.general === 'tu_phuong_nien' && (dist <= 130 || allies.some(a => a.morale < 78))) {
        triggered = true;
        u.quansatLevel = Math.max(0, u.quansatLevel - 0.3);
        for (const a of allies) {
          if (Math.hypot(a.x - u.x, a.y - u.y) <= 220) {
            a.morale = Math.min(100, a.morale + 16);
            a.buffTimer = Math.max(a.buffTimer, 5.0);
            a.buffAtk = Math.max(a.buffAtk, 1.20);
          }
        }
        logMsg = `TUYỆT KỸ: Từ Phượng Niên phát [Đại Tuyết Hiệu Lệnh], sĩ khí quân Bắc Lương bùng cháy (+16)!`;
      } else if (u.general === 'te_duong_quoc' && (u.hp / u.maxHp < 0.88 || dist <= 65)) {
        triggered = true;
        u.buffTimer = 6.0;
        u.buffDef = 1.50;
        u.moraleImmune = true;
        u.morale = Math.min(100, u.morale + 10);
        logMsg = `TUYỆT KỸ: Tề Đương Quốc dựng [Thiết Bích Bất Động], +50% giáp & miễn sốc sĩ khí!`;
      } else if (u.general === 'thac_bat_bo_tat' && dist <= 115) {
        triggered = true;
        const power = Math.round(190 * (1 - u.quansatLevel * 0.45));
        for (const e of enemies) {
          if (Math.hypot(e.x - u.x, e.y - u.y) <= 115) {
            e.hp = Math.max(0, e.hp - power);
            e.morale = Math.max(0, e.morale - Math.round(16 * (1 - u.quansatLevel * 0.35)));
            u.damageDealt += power;
          }
        }
        logMsg = `TUYỆT KỸ: Thác Bạt Bồ Tát phóng [Quân Thần Uy Áp], chấn nhiếp quân Bắc Lương!`;
      } else if (u.general === 'dong_trac' && dist <= 90) {
        triggered = true;
        for (const a of allies) {
          if (Math.hypot(a.x - u.x, a.y - u.y) <= 180) {
            a.buffTimer = Math.max(a.buffTimer, 6.0);
            a.buffDef = Math.max(a.buffDef, 1.25);
            a.morale = Math.min(100, a.morale + 10);
          }
        }
        logMsg = `TUYỆT KỸ: Đổng Trác mở [Thiết Giáp Liên Doanh], củng cố giáp trận Bắc Mãng!`;
      } else if (u.general === 'ho_lac_khoi' && (u.gambit === 'flank' || dist <= 150)) {
        triggered = true;
        u.buffTimer = 5.0;
        u.buffSpeed = 1.40;
        u.buffFlank = 1.25;
        logMsg = `TUYỆT KỸ: Hồ Lạc Khôi tung [Lang Kỵ Đột Tập], tăng tốc bọc hậu cực nhanh!`;
      } else if (u.general === 'ly_thuan_cuong' && dist <= 125) {
        triggered = true;
        const pwr = Math.round(220 * (1 - u.quansatLevel * 0.45));
        for (const e of enemies) {
          if (Math.hypot(e.x - u.x, e.y - u.y) <= 130) {
            e.hp = Math.max(0, e.hp - pwr);
            e.morale = Math.max(0, e.morale - 20);
            u.damageDealt += pwr;
          }
        }
        logMsg = `KIẾM TIÊN XUẤT THỦ: Lý Thuần Cương hô [Kiếm Lai — Nhất Kiếm Khai Thiên Môn], kiếm khí quét nát đội hình địch!`;
      } else if (u.general === 'dang_thai_a' && dist <= 165) {
        triggered = true;
        const pwr = Math.round(195 * (1 - u.quansatLevel * 0.4));
        target.hp = Math.max(0, target.hp - pwr);
        target.armorBreakTimer = 6.0;
        target.morale = Math.max(0, target.morale - 14);
        u.damageDealt += pwr;
        logMsg = `PHI KIẾM: Đặng Thái A phóng [Thập Nhị Phi Kiếm] xuyên phá ${target.name} (-30% giáp)!`;
      } else if (u.general === 'tu_yen_binh' && dist <= 65) {
        triggered = true;
        u.buffTimer = 6.0;
        u.buffDef = 1.45;
        u.buffAtk = 1.25;
        u.morale = Math.min(100, u.morale + 12);
        logMsg = `THƯƠNG TIÊN: Từ Yển Binh thi triển [Nhất Thương Phá Giáp], +45% giáp & +25% công!`;
      } else if (u.general === 'co_kiem_duong' && dist <= 130) {
        triggered = true;
        for (const a of allies) {
          if (Math.hypot(a.x - u.x, a.y - u.y) <= 200) {
            a.buffTimer = Math.max(a.buffTimer, 6.0);
            a.buffAtk = Math.max(a.buffAtk, 1.25);
            a.buffDef = Math.max(a.buffDef, 1.25);
          }
        }
        logMsg = `BINH THÁNH: Cố Kiếm Đường phát [Binh Thánh Điều Độ], toàn quân Ly Dương +25% công & giáp!`;
      } else if (u.general === 'han_dieu_tu' && dist <= 95) {
        triggered = true;
        const pwr = Math.round(210 * (1 - u.quansatLevel * 0.45));
        target.hp = Math.max(0, target.hp - pwr);
        target.armorBreakTimer = 6.0;
        target.morale = Math.max(0, target.morale - 18);
        u.damageDealt += pwr;
        logMsg = `NHÂN MIÊU: Hàn Điêu Tự tung [Nhân Miêu Chỉ Huyền Sát], xé giáp ${target.name} (-18 sĩ khí)!`;
      } else if (u.general === 'tao_truong_khanh' && dist <= 125) {
        triggered = true;
        const pwr = Math.round(215 * (1 - u.quansatLevel * 0.45));
        for (const e of enemies) {
          if (Math.hypot(e.x - u.x, e.y - u.y) <= 120) {
            e.hp = Math.max(0, e.hp - pwr);
            e.morale = Math.max(0, e.morale - 16);
            u.damageDealt += pwr;
          }
        }
        for (const a of allies) a.morale = Math.min(100, a.morale + 15);
        logMsg = `NHO THÁNH: Tào Trường Khanh xuất [Nhất Khí Phá Cửu Châu], chấn động toàn trường!`;
      } else if (u.general === 'khuong_ne' && dist <= 145) {
        triggered = true;
        for (const a of allies) {
          if (Math.hypot(a.x - u.x, a.y - u.y) <= 210) {
            a.morale = Math.min(100, a.morale + 18);
            a.buffTimer = Math.max(a.buffTimer, 5.5);
            a.buffAtk = Math.max(a.buffAtk, 1.22);
          }
        }
        logMsg = `TÂY SỞ CÔNG CHÚA: Khương Nê phát [Thần Phù Kiếm Ý], cổ vũ toàn quân Tây Sở (+18 sĩ khí)!`;
      }

      if (triggered) {
        u.skillCd = sk.cooldown;
        u.skillBannerTimer = 2.4;
        u.skillBannerText = sk.name;
        if (u.faction === 'BL') state.stats.blSkills++;
        else state.stats.bmSkills++;
        addLog(state, logMsg, u.faction === 'BL' ? 'bl' : 'bm');
        state.effects.push({ type: 'skill', x: u.x, y: u.y, life: 1.4, maxLife: 1.4, color: sk.color, text: sk.name.toUpperCase() });
        if (emitAudio) SoundFX.playSkill();
      }
    }

    function shockNearbyAllies(state, routedUnit, amount) {
      for (const a of state.units) {
        if (a.faction === routedUnit.faction && !a.routed && a.id !== routedUnit.id) {
          if (Math.hypot(a.x - routedUnit.x, a.y - routedUnit.y) < 170) {
            a.morale = Math.max(0, a.morale - amount);
          }
        }
      }
    }

    function resolveDuel(state, u1, u2, emitAudio) {
      const g1 = GENERALS[u1.general];
      const g2 = GENERALS[u2.general];
      const wx1 = getWuxingDuelMult(u1.general, u2.general);
      const wx2 = getWuxingDuelMult(u2.general, u1.general);
      const romMult = state.battleMode === 'records' ? 0.92 : 1.10;
      const blDuelMult = (u1.faction === 'BL' ? (state.masterDuelMult || 1.0) : 1.0);
      const bmDuelMult = (u2.faction === 'BL' ? (state.masterDuelMult || 1.0) : 1.0);
      const s1 = g1.martial * wx1.mult * romMult * blDuelMult * (1 - u1.quansatLevel * 0.45) + state.rand() * 14;
      const s2 = g2.martial * wx2.mult * romMult * bmDuelMult * (1 - u2.quansatLevel * 0.45) + state.rand() * 14;
      const wxNote = wx1.label ? ` [${wx1.label}]` : (wx2.label ? ` [${wx2.label}]` : '');

      const winner = s1 >= s2 ? u1 : u2;
      const loser = s1 >= s2 ? u2 : u1;
      const wGen = GENERALS[winner.general];
      const lGen = GENERALS[loser.general];

      if (emitAudio) SoundFX.playSwordClash();
      if (winner.faction === 'BL') state.stats.blDuels++;
      else state.stats.bmDuels++;

      winner.morale = Math.min(100, winner.morale + 18);
      loser.morale = Math.max(0, loser.morale - 26);
      loser.hp = Math.max(0, loser.hp - Math.round(loser.maxHp * 0.14));

      addLog(
        state,
        `KẾT QUẢ ĐẤU ĐƠN: ${wGen.name} (${wGen.realm}) đánh bại ${lGen.name}${wxNote}! Quân địch chấn động sĩ khí (-26).`,
        'duel'
      );
      if (emitAudio) SoundFX.playDrum();
    }

    // =========================================================================
    // 4. UI STATE & INTERACTION CONTROLLER
    // =========================================================================

