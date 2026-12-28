// =========================================================================
// PHASE 62 (v62.0): 3D THREE.JS INSTANCED-REGIMENT AUTO-BATTLER ENGINE
// - Strictly Pre-Battle Formation Deployment + Tactical Auto-Battler
// - ZERO real-time unit micro & ZERO manual RPG general control
// - 36 Regiments (18 Player vs 18 Enemy) x 30 soldiers = 1,080 InstancedMesh
// - Parabolic Arrow Volleys, Cavalry Snow-Dust Plumes, Speed 1x/2x/4x
// =========================================================================

const TW3KBattle3DV62 = (function createTw3kBattle3DV62() {
  const BATTLE_BG = './assets/battle3d/battlefield_terrain_2k.webp';
  const MICRO_ALLOWED = false;
  const REGIMENTS_PER_SIDE = 18;
  const SOLDIERS_PER_REGIMENT = 30; // 36 * 30 = 1,080 3D instanced soldiers!

  const FORMATIONS_6 = [
    { id: 'truy_hinh',   name: 'Trùy Hình (Mũi Tên)',  atkMod: 1.18, defMod: 0.92, chargeMod: 1.30, desc: 'Thiết kỵ mũi nhọn đột phá trung quân địch.' },
    { id: 'phuong_vien', name: 'Phương Viên (Khiên)',  atkMod: 0.94, defMod: 1.24, chargeMod: 0.85, desc: 'Tường khiên vuông vức chống kỵ binh xung phong.' },
    { id: 'ngan_hanh',   name: 'Nhạn Hành (Đôi Cánh)', atkMod: 1.10, defMod: 1.02, chargeMod: 1.15, desc: 'Hai cánh vây ép bọc sườn làm suy sụp sĩ khí.' },
    { id: 'hau_ky',      name: 'Hậu Kỵ (Phục Binh)',   atkMod: 1.14, defMod: 1.00, chargeMod: 1.25, desc: 'Giữ trọng kỵ hậu tuyến tung đòn kết liễu.' },
    { id: 'yen_nguyet',  name: 'Yển Nguyệt (Cung Nỏ)', atkMod: 1.16, defMod: 0.96, chargeMod: 0.95, desc: 'Bán nguyệt hỏa lực nỏ liên châu tập trung.' },
    { id: 'bat_quai',    name: 'Bát Quái (Ngũ Hành)',  atkMod: 1.08, defMod: 1.12, chargeMod: 1.08, desc: 'Cân bằng công thủ, cộng hưởng 5 hành.' },
  ];

  const STANDING_ORDERS_4 = {
    hold_firm:     { id: 'hold_firm',     name: 'Thủ Chặt',       defMult: 1.20, spdMult: 0.45, chargeBonus: 1.0,  desc: '+20% phòng thủ, giữ vị trí, chặn kỵ binh.' },
    flank_charge:  { id: 'flank_charge',  name: 'Đột Kích Cánh',  defMult: 0.96, spdMult: 1.18, chargeBonus: 1.18, desc: '+18% tốc độ & xung phong vòng sườn.' },
    snipe_general: { id: 'snipe_general', name: 'Bắn Tỉa Tướng',  defMult: 1.00, spdMult: 0.95, chargeBonus: 1.0,  desc: 'Ưu tiên hỏa lực vào chủ tướng / cánh yếu.' },
    guard_rear:    { id: 'guard_rear',    name: 'Giữ Hậu Quân',   defMult: 1.12, spdMult: 0.72, chargeBonus: 1.0,  desc: 'Bọc hậu chống kỵ binh & giảm tụt sĩ khí dây chuyền.' },
  };

  const WING_LABELS_VN = { left: 'Tả Dực', center: 'Trung Quân', right: 'Hữu Dực' };
  const WX_COUNTERS = { metal: 'wood', wood: 'earth', earth: 'water', water: 'fire', fire: 'metal' };

  const CAMERA_PRESETS = {
    overview: { x: 0,   y: 56, z: 86, lx: 0, ly: 0, lz: 0 },
    cavalry:  { x: -34, y: 18, z: 32, lx: 6, ly: 2, lz: 0 },
    center:   { x: 0,   y: 22, z: 36, lx: 0, ly: 3, lz: -4 },
  };

  let _open = false;
  let _phase = 'deploy'; // 'deploy' | 'fighting' | 'finished'
  let _formationId = 'truy_hinh';
  let _speed = 1;
  let _camPreset = 'overview';
  let _simTime = 0;
  let _arenaOpts = null;
  let _battleGenerals = [];
  let _rageTriggered = new Set();

  function resolveFactionLabel(fid, fallback) {
    if (!fid) return fallback;
    if (typeof Campaign !== 'undefined' && typeof Campaign.getFactionInfo === 'function') {
      const info = Campaign.getFactionInfo(fid, Campaign.eraId);
      if (info && (info.shortName || info.name)) return info.shortName || info.name;
    }
    if (typeof FACTIONS !== 'undefined' && FACTIONS[fid]) {
      return FACTIONS[fid].shortName || FACTIONS[fid].name || fallback;
    }
    return fallback;
  }

  function resolveBattleFactionNames() {
    const pf = (_arenaOpts && _arenaOpts.playerFaction)
      || (typeof Campaign !== 'undefined' && Campaign.playerFaction)
      || 'BL';
    let ef = (_arenaOpts && _arenaOpts.enemyFaction)
      || (typeof Campaign !== 'undefined' && Campaign.pendingBattle && (Campaign.pendingBattle.enemyFaction || Campaign.pendingBattle.defenderFaction))
      || null;
    if (!ef && typeof Campaign !== 'undefined') {
      if (Array.isArray(Campaign.cities) && Campaign.selectedCityId) {
        const selCity = Campaign.cities.find((c) => c.id === Campaign.selectedCityId);
        if (selCity && selCity.owner && selCity.owner !== pf) ef = selCity.owner;
      }
      if (!ef && Array.isArray(Campaign.armies)) {
        const foeArmy = Campaign.armies.find((a) => a.faction && a.faction !== pf);
        if (foeArmy) ef = foeArmy.faction;
      }
      if (!ef && typeof START_DATES !== 'undefined' && Campaign.eraId && START_DATES[Campaign.eraId]?.factions) {
        ef = START_DATES[Campaign.eraId].factions.find((id) => id !== pf) || null;
      }
    }
    return {
      playerFaction: pf,
      enemyFaction: ef,
      playerName: resolveFactionLabel(pf, 'Quân Ta'),
      enemyName: resolveFactionLabel(ef, 'Địch Quân'),
    };
  }

  let _regiments = [];   // 36 regiments (18 player + 18 enemy)
  let _soldiers = [];    // 1,080 soldier instance records
  let _arrows = [];      // 180 parabolic arrow records
  let _dust = [];        // 240 cavalry snow-dust particles

  let _renderer = null;
  let _scene = null;
  let _camera = null;
  let _playerInstMesh = null;
  let _enemyInstMesh = null;
  let _arrowLines = null;
  let _dustPoints = null;
  let _animId = 0;
  let _prevScreen = 'CHIEN_DICH';
  let _initialPlayerAlive = REGIMENTS_PER_SIDE * SOLDIERS_PER_REGIMENT;
  let _initialEnemyAlive = REGIMENTS_PER_SIDE * SOLDIERS_PER_REGIMENT;
  let _hasEngaged = false;
  let _campaignOutcomeApplied = false;
  let _wingSlots = ['left', 'center', 'right'];
  let _wingOrders = { left: 'flank_charge', center: 'hold_firm', right: 'guard_rear' };
  let _battleLog = [];
  let _logCooldowns = {};
  let _wingRouted = { player: new Set(), enemy: new Set() };
  let _siegeTickAccum = 0;

  function pushBattleLog(key, msg) {
    const last = _logCooldowns[key];
    if (last !== undefined && (_simTime - last) < 4.0) return;
    _logCooldowns[key] = _simTime;
    _battleLog.push(msg);
    if (_battleLog.length > 2) _battleLog = _battleLog.slice(-2);
    if (typeof document !== 'undefined') {
      const logEl = document.getElementById('tw3kV62BattleLog');
      if (logEl) {
        logEl.innerHTML = _battleLog.map((line) => `<div class="tw3k-v62-log-line">${line}</div>`).join('');
      }
    }
  }

  function getActiveBattlefieldId() {
    if (typeof TW3KBattle3DOverhaulV69 !== 'undefined' && typeof TW3KBattle3DOverhaulV69.getBattlefield === 'function') {
      return TW3KBattle3DOverhaulV69.getBattlefield()?.id || 'northern_snow';
    }
    return 'northern_snow';
  }

  function getBattleElevation(x, z, bfId) {
    if (bfId === 'central_plains') return Math.max(0, Math.sin(x * 0.04) * 0.5);
    if (bfId === 'mountain_ambush') return (Math.abs(x) > 20 ? 2.4 : 0.3) + (z > 10 ? 0.9 : 0);
    if (bfId === 'siege_fortress') return z >= -8 ? 2.2 : 0.0;
    return (z > 16 ? 1.5 : 0) + (x < -22 ? 1.2 : 0);
  }

  function isInBattleForest(x, z, bfId) {
    if (bfId === 'central_plains' || bfId === 'siege_fortress') return false;
    return Math.abs(x) > 20 && Math.abs(z) < 22;
  }

  function swapWings(wingA, wingB) {
    if (_phase !== 'deploy') return { ok: false, reason: 'LOCKED_0_MICRO' };
    const order = ['left', 'center', 'right'];
    const iA = order.indexOf(wingA);
    const iB = order.indexOf(wingB);
    if (iA < 0 || iB < 0 || iA === iB) return { ok: false, reason: 'invalid_wings' };
    const tmpSlot = _wingSlots[iA];
    _wingSlots[iA] = _wingSlots[iB];
    _wingSlots[iB] = tmpSlot;
    const tmpOrd = _wingOrders[wingA];
    _wingOrders[wingA] = _wingOrders[wingB];
    _wingOrders[wingB] = tmpOrd;
    buildArmies(_formationId);
    syncHud();
    return { ok: true, wingSlots: [..._wingSlots], wingOrders: { ..._wingOrders } };
  }

  function setWingOrder(wing, orderId) {
    if (_phase !== 'deploy') return { ok: false, reason: 'LOCKED_0_MICRO' };
    if (!['left', 'center', 'right'].includes(wing) || !STANDING_ORDERS_4[orderId]) {
      return { ok: false, reason: 'invalid_order' };
    }
    _wingOrders[wing] = orderId;
    for (const r of _regiments) {
      if (r.side === 'player' && r.wing === wing) {
        r.order = orderId;
      }
    }
    syncHud();
    return { ok: true, wing, orderId };
  }

  function isEncampStance(st) {
    return st === 'encamp' || st === 'encampment' || st === 'fortify';
  }

  function computeArmyStrengthRatio(army) {
    if (!army) return 1.0;
    if (Array.isArray(army.squads) && army.squads.length > 0) {
      let cur = 0;
      let max = 0;
      for (const sq of army.squads) {
        const baseMax = (typeof UNIT_TYPES !== 'undefined' && UNIT_TYPES[sq.type]?.maxHp) ? UNIT_TYPES[sq.type].maxHp : 1000;
        const sqMax = Math.max(1, Math.round(baseMax * (sq.countScale || 1)));
        const sqCur = Math.max(0, Number.isFinite(sq.currentHp) ? sq.currentHp : sqMax);
        cur += Math.min(sqMax, sqCur);
        max += sqMax;
      }
      if (max <= 0) return 0;
      if (cur <= 0) return 0;
      return Math.max(0.05, Math.min(1.0, cur / max));
    }
    if (typeof army.troops === 'number' && typeof army.maxTroops === 'number' && army.maxTroops > 0) {
      if (army.troops <= 0) return 0;
      return Math.max(0.05, Math.min(1.0, army.troops / army.maxTroops));
    }
    if (typeof RetinueEngineV52 !== 'undefined' && typeof RetinueEngineV52.getArmyStrengthRatio === 'function') {
      const r = Number(RetinueEngineV52.getArmyStrengthRatio(army));
      if (Number.isFinite(r)) return r <= 0 ? 0 : Math.max(0.05, Math.min(1.0, r));
    }
    return 1.0;
  }

  function computeDeploymentAnchor(side, idx, formationId) {
    const dir = side === 'player' ? -1 : 1; // Player deploys on -Z / left-front, Enemy on +Z
    const row = Math.floor(idx / 6);        // 0=front, 1=mid, 2=rear
    const col = (idx % 6) - 2.5;            // -2.5 .. +2.5
    let x = col * 13.5;
    let z = dir * (16 + row * 9.5);

    if (formationId === 'truy_hinh') {
      z += dir * Math.abs(col) * 2.8;
    } else if (formationId === 'phuong_vien') {
      x *= 0.82;
      z = dir * (15 + row * 7.2);
    } else if (formationId === 'ngan_hanh') {
      z -= dir * Math.abs(col) * 2.5;
      x *= 1.15;
    } else if (formationId === 'hau_ky') {
      if (row === 2) z += dir * 6;
    } else if (formationId === 'yen_nguyet') {
      z += dir * (col * col) * 0.9;
    } else if (formationId === 'bat_quai') {
      x += (row % 2 === 0 ? 3 : -3);
    }
    return { x, z };
  }

  function buildArmies(formationId = _formationId) {
    _formationId = formationId;
    _regiments = [];
    _soldiers = [];
    const roles = ['infantry', 'infantry', 'halberd', 'archer', 'cavalry', 'cavalry'];
    const wxList = ['earth', 'metal', 'wood', 'water', 'fire', 'fire'];
    const pRatio = (_arenaOpts && _arenaOpts.playerArmy) ? computeArmyStrengthRatio(_arenaOpts.playerArmy) : 1.0;
    const eRatio = (_arenaOpts && _arenaOpts.enemyArmy) ? computeArmyStrengthRatio(_arenaOpts.enemyArmy) : 1.0;
    const pStance = (_arenaOpts && _arenaOpts.playerStance) || (_arenaOpts && _arenaOpts.playerArmy && (_arenaOpts.playerArmy.stanceV64 || _arenaOpts.playerArmy.stance)) || 'normal';
    const eStance = (_arenaOpts && _arenaOpts.enemyStance) || (_arenaOpts && _arenaOpts.enemyArmy && (_arenaOpts.enemyArmy.stanceV64 || _arenaOpts.enemyArmy.stance)) || 'normal';
    const isAmbush = Boolean(_arenaOpts && _arenaOpts.isAmbush);
    _initialPlayerAlive = 0;
    _initialEnemyAlive = 0;

    ['player', 'enemy'].forEach((side) => {
      const form = side === 'player' ? _formationId : 'bat_quai';
      const ratio = side === 'player' ? pRatio : eRatio;
      const st = side === 'player' ? pStance : eStance;
      const initAlive = ratio <= 0 ? 0 : Math.max(1, Math.round(SOLDIERS_PER_REGIMENT * ratio));
      const initHp = ratio <= 0 ? 0 : Math.max(1, Math.round(100 * ratio));
      let initMorale = 100;
      let defMult = 1.0;
      if (st === 'forced_march') initMorale -= 15;
      if (isEncampStance(st)) defMult *= 1.15;
      if (side === 'player' && typeof TW3KCourtOathswornV75 !== 'undefined' && typeof TW3KCourtOathswornV75.getCourtBonuses === 'function') {
        initMorale += (TW3KCourtOathswornV75.getCourtBonuses().armyMoralePct || 0);
      }
      if (side === 'enemy' && isAmbush) {
        initMorale -= 20;
        defMult *= 0.75;
      }
      if (side === 'enemy' && typeof Campaign !== 'undefined' && typeof Campaign.getDifficultyConfig === 'function') {
        initMorale += (Campaign.getDifficultyConfig().aiBattleMorale || 0);
      }
      const finalMorale = Math.max(15, Math.min(130, initMorale));

      if (side === 'player') {
        const gIds = [];
        if (_arenaOpts?.playerArmy?.squads) {
          for (const sq of _arenaOpts.playerArmy.squads) {
            if (sq.general && sq.general !== 'none' && !gIds.includes(sq.general)) gIds.push(sq.general);
          }
        }
        if (gIds.length === 0) {
          const pf = (typeof Campaign !== 'undefined' && Campaign.playerFaction) ? Campaign.playerFaction : 'BL';
          const leaderId = (typeof Campaign !== 'undefined' && typeof Campaign.getFactionInfo === 'function')
            ? Campaign.getFactionInfo(pf)?.leaderId
            : null;
          if (leaderId) gIds.push(leaderId);
          if (typeof GENERALS !== 'undefined' && GENERALS) {
            for (const cand of Object.values(GENERALS)) {
              if (cand && cand.id !== 'none' && cand.faction === pf && !gIds.includes(cand.id)) {
                gIds.push(cand.id);
                if (gIds.length >= 3) break;
              }
            }
          }
        }
        _battleGenerals = gIds.slice(0, 3);
        _rageTriggered = new Set();
      }

      for (let i = 0; i < REGIMENTS_PER_SIDE; i++) {
        const colIdx = i % 6;
        const baseWing = colIdx < 2 ? 'left' : (colIdx < 4 ? 'center' : 'right');
        const wingSlotIdx = baseWing === 'left' ? 0 : (baseWing === 'center' ? 1 : 2);
        const mappedWing = side === 'player' ? (_wingSlots[wingSlotIdx] || baseWing) : baseWing;
        const mappedCol = side === 'player'
          ? ((mappedWing === 'left' ? 0 : (mappedWing === 'center' ? 2 : 4)) + (colIdx % 2))
          : colIdx;
        const mappedIdx = Math.floor(i / 6) * 6 + mappedCol;
        const anc = computeDeploymentAnchor(side, mappedIdx, form);
        const role = roles[i % roles.length];
        const enemyAiOrd = baseWing === 'center' ? 'hold_firm' : (baseWing === 'left' ? 'flank_charge' : 'guard_rear');
        const cmdSlot = (i === 0 ? 0 : (i === 6 ? 1 : (i === 12 ? 2 : -1)));
        const assignedGenId = (side === 'player' && cmdSlot >= 0 && _battleGenerals[cmdSlot]) ? _battleGenerals[cmdSlot] : null;
        const reg = {
          id: `${side}_reg_${i}`,
          side,
          index: i,
          wing: mappedWing,
          order: side === 'player' ? (_wingOrders[mappedWing] || 'hold_firm') : enemyAiOrd,
          isCommander: (i === 2 || i === 3 || Boolean(assignedGenId)),
          generalId: assignedGenId,
          enraged: false,
          unbreakable: false,
          role,
          wx: wxList[i % wxList.length],
          x: anc.x,
          z: anc.z,
          homeX: anc.x,
          homeZ: anc.z,
          hp: initHp,
          maxHp: 100,
          morale: finalMorale,
          aliveCount: initAlive,
          defMult,
          routed: initAlive <= 0,
        };
        _regiments.push(reg);
        if (side === 'player') _initialPlayerAlive += initAlive;
        else _initialEnemyAlive += initAlive;

        for (let s = 0; s < SOLDIERS_PER_REGIMENT; s++) {
          const sx = ((s % 6) - 2.5) * 1.45;
          const sz = (Math.floor(s / 6) - 2.0) * 1.45;
          _soldiers.push({
            side,
            regIdx: _regiments.length - 1,
            localIdx: s,
            offX: sx,
            offZ: sz,
            x: anc.x + sx,
            y: s < initAlive ? 0.7 : 0.12,
            z: anc.z + sz,
            alive: s < initAlive,
            phase: (i * 0.7 + s * 0.31) % 6.28,
          });
        }
      }
    });

    initArrows(180);
    initDust(240);
    return { regiments: _regiments.length, soldiers: _soldiers.length };
  }

  function initArrows(count = 180) {
    _arrows = [];
    for (let i = 0; i < count; i++) {
      const fromPlayer = i % 2 === 0;
      const sx = (Math.random() - 0.5) * 62;
      const sz = fromPlayer ? -28 : 28;
      const tx = (Math.random() - 0.5) * 62;
      const tz = fromPlayer ? 18 : -18;
      _arrows.push({
        t: Math.random(),
        speed: 0.55 + Math.random() * 0.45,
        sx, sz, tx, tz,
        arcH: 10 + Math.random() * 8,
        x: sx, y: 2, z: sz,
      });
    }
    return _arrows;
  }

  function initDust(count = 240) {
    _dust = [];
    for (let i = 0; i < count; i++) {
      _dust.push({
        x: (Math.random() - 0.5) * 85,
        y: 0.3 + Math.random() * 2.8,
        z: (Math.random() - 0.5) * 56,
        vx: (Math.random() - 0.5) * 1.8,
        vy: 0.35 + Math.random() * 0.65,
        vz: (Math.random() - 0.5) * 1.8,
      });
    }
    return _dust;
  }

  function setFormation(formationId) {
    if (_phase !== 'deploy') return _formationId;
    const valid = FORMATIONS_6.some((f) => f.id === formationId);
    if (!valid) return _formationId;
    _formationId = formationId;
    buildArmies(_formationId);
    syncHud();
    return _formationId;
  }

  function setSpeed(mult) {
    _speed = [0, 1, 2, 4].includes(mult) ? mult : 1;
    syncHud();
    return _speed;
  }

  function setCameraPreset(preset) {
    if (CAMERA_PRESETS[preset]) {
      _camPreset = preset;
      if (_camera) {
        const c = CAMERA_PRESETS[preset];
        _camera.position.set(c.x, c.y, c.z);
        _camera.lookAt(c.lx, c.ly, c.lz);
      }
    }
    return _camPreset;
  }

  function startBattle() {
    if (_regiments.length === 0) buildArmies(_formationId);
    _phase = 'fighting';
    _hasEngaged = true;
    _wingRouted = { player: new Set(), enemy: new Set() };
    _siegeTickAccum = 0;
    _battleLog = [];
    _logCooldowns = {};
    pushBattleLog('start', '⚔ Khai chiến! Đội hình đã khóa hoàn toàn (Tự Động).');
    if (getActiveBattlefieldId() === 'siege_fortress' && typeof TW3KBattle3DOverhaulV69 !== 'undefined') {
      const sg = TW3KBattle3DOverhaulV69.getSiegeState?.();
      if (!sg || !sg.active) {
        TW3KBattle3DOverhaulV69.initSiegeBattle?.({
          targetCityId: _arenaOpts?.targetCity?.id || null,
          enemyFaction: _arenaOpts?.enemyFaction || _arenaOpts?.enemyArmy?.faction || null,
        });
      }
      pushBattleLog('siege_init', '🏰 Hồi Hồi Pháo bắt đầu nã vào Cổng Thành & Chòi Canh!');
    }
    syncHud();
    return _phase;
  }

  function applyBattleOutcomeToCampaign() {
    if (_campaignOutcomeApplied) return { ok: false, skipped: true, reason: 'already_applied' };
    if (!_arenaOpts || (!_arenaOpts.playerArmy && !_arenaOpts.enemyArmy && !_arenaOpts.targetCity)) {
      return { ok: false, skipped: true, reason: 'custom_battle' };
    }
    if (typeof Campaign === 'undefined' || !Campaign) {
      return { ok: false, skipped: true, reason: 'no_campaign' };
    }
    if (!_hasEngaged && _phase !== 'ended' && _phase !== 'finished') {
      return { ok: false, skipped: true, reason: 'not_engaged' };
    }
    _campaignOutcomeApplied = true;

    const tel = getTelemetry();
    const pSurvive = Math.max(0, Math.min(1, tel.playerAlive / Math.max(1, _initialPlayerAlive)));
    const eSurvive = Math.max(0, Math.min(1, tel.enemyAlive / Math.max(1, _initialEnemyAlive)));

    const applyCasualties = (armyRef, surviveRatio) => {
      if (!armyRef) return false;
      const army = (Array.isArray(Campaign.armies) && armyRef.id)
        ? (Campaign.armies.find((a) => a.id === armyRef.id) || armyRef)
        : armyRef;
      let wiped = false;
      if (Array.isArray(army.squads)) {
        army.squads = army.squads.map((sq) => ({
          ...sq,
          currentHp: surviveRatio <= 0.01 ? 0 : Math.round((Number.isFinite(sq.currentHp) ? sq.currentHp : 0) * surviveRatio),
        })).filter((sq) => sq.currentHp > 0);
        if (army.squads.length === 0) wiped = true;
      }
      if (typeof army.troops === 'number') {
        army.troops = surviveRatio <= 0.01 ? 0 : Math.round(army.troops * surviveRatio);
        if (army.troops <= 0) wiped = true;
      }
      if (wiped && Array.isArray(Campaign.armies)) {
        Campaign.armies = Campaign.armies.filter((a) => a.id !== army.id && a !== army);
      }
      return wiped;
    };

    const pWiped = applyCasualties(_arenaOpts.playerArmy, pSurvive);
    const eWiped = applyCasualties(_arenaOpts.enemyArmy, eSurvive);
    const playerWon = tel.playerAlive > 0 && (tel.enemyAlive === 0 || pSurvive >= eSurvive);
    const pf = _arenaOpts.playerFaction || (_arenaOpts.playerArmy && _arenaOpts.playerArmy.faction) || Campaign.playerFaction;
    const ef = _arenaOpts.enemyFaction || (_arenaOpts.enemyArmy && _arenaOpts.enemyArmy.faction) || null;
    const winnerFaction = playerWon ? pf : (ef || pf);

    if (_arenaOpts.targetCity && Array.isArray(Campaign.cities)) {
      const city = Campaign.cities.find((c) => c.id === _arenaOpts.targetCity.id) || _arenaOpts.targetCity;
      const attackerFaction = _arenaOpts.attackerFaction || pf;
      if (city && winnerFaction === attackerFaction && city.owner !== winnerFaction) {
        city.owner = winnerFaction;
        if (Campaign.sieges && Campaign.sieges[city.id]) delete Campaign.sieges[city.id];
        const winArmyRef = playerWon ? _arenaOpts.playerArmy : _arenaOpts.enemyArmy;
        const winWiped = playerWon ? pWiped : eWiped;
        if (winArmyRef && !winWiped) {
          const liveWinArmy = (Array.isArray(Campaign.armies) && winArmyRef.id)
            ? Campaign.armies.find((a) => a.id === winArmyRef.id)
            : winArmyRef;
          if (liveWinArmy) {
            liveWinArmy.cityId = city.id;
            if (winnerFaction === Campaign.playerFaction) Campaign.selectedCityId = city.id;
          }
        }
        if (typeof Campaign.log === 'function') {
          const wName = (typeof FACTIONS !== 'undefined' && FACTIONS[winnerFaction]?.shortName) || winnerFaction;
          Campaign.log(`CHIẾN THẮNG 3D! ${wName} đã chiếm giữ ${city.name}!`, playerWon ? 'bl' : 'bm');
        }
      }
    }

    // Oathsworn Brotherhood tracking & defeat satisfaction penalty
    if (Array.isArray(_battleGenerals) && _battleGenerals.length > 0) {
      if (!Campaign.battlePairCounts) Campaign.battlePairCounts = {};
      if (!Campaign.generalStats) Campaign.generalStats = {};
      if (playerWon && _battleGenerals.length >= 2) {
        for (let i = 0; i < _battleGenerals.length; i++) {
          for (let j = i + 1; j < _battleGenerals.length; j++) {
            const gA = _battleGenerals[i];
            const gB = _battleGenerals[j];
            const pairKey = gA < gB ? `${gA}|${gB}` : `${gB}|${gA}`;
            Campaign.battlePairCounts[pairKey] = (Campaign.battlePairCounts[pairKey] || 0) + 1;
            if (typeof TW3KCourtOathswornV75 !== 'undefined' && typeof TW3KCourtOathswornV75.recordBattleTogether === 'function') {
              const rec = TW3KCourtOathswornV75.recordBattleTogether(gA, gB);
              if (rec && rec.newlyForged && typeof Campaign.log === 'function') {
                const nA = (typeof GENERALS !== 'undefined' && GENERALS[gA]?.name) || gA;
                const nB = (typeof GENERALS !== 'undefined' && GENERALS[gB]?.name) || gB;
                Campaign.log(`🤝 KẾT NGHĨA KIM LAN! ${nA} & ${nB} cùng thắng 3 trận sinh tử, chính thức kết nghĩa huynh đệ!`, 'bl');
              }
            }
          }
        }
      } else if (!playerWon) {
        for (const gid of _battleGenerals) {
          if (!Campaign.generalStats[gid]) Campaign.generalStats[gid] = { level: 1, xp: 0, satisfaction: 75, item: null, recentDefeats: 0 };
          Campaign.generalStats[gid].recentDefeats = (Campaign.generalStats[gid].recentDefeats || 0) + 1;
          if (typeof TW3KCourtOathswornV75 !== 'undefined' && typeof TW3KCourtOathswornV75.adjustSatisfaction === 'function') {
            TW3KCourtOathswornV75.adjustSatisfaction(gid, -8);
          }
        }
      }
    }

    // Consume spy gate sabotage after siege battle finishes
    if (Campaign.spyGateSabotage && typeof Campaign.spyGateSabotage === 'object') {
      if (_arenaOpts.targetCity?.id) delete Campaign.spyGateSabotage[_arenaOpts.targetCity.id];
      if (ef) delete Campaign.spyGateSabotage[ef];
    }

    if (typeof Campaign.checkCampaignEnd === 'function') Campaign.checkCampaignEnd();
    if (typeof Campaign.renderAll === 'function') Campaign.renderAll();
    if (typeof window !== 'undefined') {
      window.TW3KHudV58?.sync?.();
      window.TW3KMap3DV59?.syncEntities3D?.();
    }
    return {
      ok: true,
      playerWon,
      playerSurviveRatio: Number(pSurvive.toFixed(3)),
      enemySurviveRatio: Number(eSurvive.toFixed(3)),
      playerWiped: pWiped,
      enemyWiped: eWiped,
    };
  }

  function stepSimulation(dt = 0.05) {
    const step = dt * Math.max(0, _speed);
    if (step <= 0) return getTelemetry();
    _simTime += step;

    const formObj = FORMATIONS_6.find((f) => f.id === _formationId) || FORMATIONS_6[0];
    const pRegs = _regiments.filter((r) => r.side === 'player' && r.aliveCount > 0 && !r.routed);
    const eRegs = _regiments.filter((r) => r.side === 'enemy' && r.aliveCount > 0 && !r.routed);

    if (_phase === 'fighting') {
      const bfId = getActiveBattlefieldId();
      const isSiege = bfId === 'siege_fortress';
      let siegeState = null;
      if (isSiege && typeof TW3KBattle3DOverhaulV69 !== 'undefined') {
        siegeState = TW3KBattle3DOverhaulV69.getSiegeState?.();
        if (!siegeState || !siegeState.active) {
          siegeState = TW3KBattle3DOverhaulV69.initSiegeBattle?.({
            targetCityId: _arenaOpts?.targetCity?.id || null,
            enemyFaction: _arenaOpts?.enemyFaction || _arenaOpts?.enemyArmy?.faction || null,
          });
        }
        if (siegeState && !siegeState.breached) {
          _siegeTickAccum += step;
          if (_siegeTickAccum >= 1.4) {
            _siegeTickAccum -= 1.4;
            siegeState = TW3KBattle3DOverhaulV69.stepSiegeTick?.() || siegeState;
            if (siegeState.breached) {
              pushBattleLog('siege_breach', '🔥 Cổng Thành đã sập! Bộ binh tràn qua lỗ hổng!');
            } else {
              pushBattleLog('siege_fire', `💥 Hồi Hồi Pháo khai hỏa (Tường ${siegeState.wallHP}/${siegeState.maxWallHP} · Cổng ${siegeState.gateHP}/${siegeState.maxGateHP}).`);
            }
          }
        }
      }

      if (pRegs.length === 0 || eRegs.length === 0) {
        _phase = 'ended';
        applyBattleOutcomeToCampaign();
      } else {
        // Autonomous tactical march & clash (zero player micro)
        for (const r of _regiments) {
          if (r.aliveCount <= 0 || r.routed) continue;
          const foes = r.side === 'player' ? eRegs : pRegs;
          const ord = STANDING_ORDERS_4[r.order] || STANDING_ORDERS_4.hold_firm;

          // Target selection driven by Standing Order
          let nearest = foes[0];
          let minD = 9999;
          if (r.order === 'snipe_general') {
            const cmdFoes = foes.filter((f) => f.isCommander && f.aliveCount > 0 && !f.routed);
            const pool = cmdFoes.length ? cmdFoes : [...foes].sort((a, b) => a.hp - b.hp);
            nearest = pool[0];
            minD = nearest ? Math.hypot(nearest.x - r.x, nearest.z - r.z) : 9999;
          } else if (r.order === 'guard_rear') {
            const cavFoes = foes.filter((f) => f.role === 'cavalry' && f.aliveCount > 0 && !f.routed);
            const pool = cavFoes.length ? cavFoes : foes;
            for (const f of pool) {
              const d = Math.hypot(f.x - r.x, f.z - r.z);
              if (d < minD) { minD = d; nearest = f; }
            }
          } else {
            for (const f of foes) {
              const d = Math.hypot(f.x - r.x, f.z - r.z);
              if (d < minD) { minD = d; nearest = f; }
            }
          }
          if (!nearest) continue;

          const attElev = getBattleElevation(r.x, r.z, bfId);
          const defElev = getBattleElevation(nearest.x, nearest.z, bfId);
          const highGround = attElev > defElev + 0.8;
          const defInForest = isInBattleForest(nearest.x, nearest.z, bfId);

          const baseSpd = r.role === 'cavalry' ? 7.2 : (r.role === 'archer' ? 2.4 : 4.1);
          const moveSpd = baseSpd * ord.spdMult;
          const baseEngage = r.role === 'archer' ? 22.0 : 5.5;
          const engageDist = (r.role === 'archer' && highGround) ? baseEngage * 1.2 : baseEngage;

          // Siege arrow tower fire if attackers advance before breach
          if (isSiege && r.side === 'player' && siegeState && !siegeState.breached && r.z > -12) {
            const towerDmg = Math.max(0, (siegeState.arrowTowers || 0) * 2.2) * step;
            if (towerDmg > 0) {
              r.hp = Math.max(0, r.hp - towerDmg);
              r.aliveCount = Math.ceil((r.hp / r.maxHp) * SOLDIERS_PER_REGIMENT);
              pushBattleLog('tower_fire', '🏹 Chòi canh bắn tên xối xả vào quân tiến sớm dưới chân thành!');
              if (r.aliveCount <= 0) { r.routed = true; continue; }
            }
          }

          if (minD > engageDist) {
            let tx = nearest.x;
            let tz = nearest.z;
            if (r.order === 'flank_charge' && minD > 16) {
              tx += (r.wing === 'left' ? -10 : (r.wing === 'right' ? 10 : 0));
            }
            if (isSiege && r.side === 'player' && siegeState && siegeState.breached && r.z < -4 && Math.abs(r.x) > 10) {
              // Funnel infantry through central breached gatehouse
              tx = 0;
              tz = -2;
            }
            const td = Math.max(0.01, Math.hypot(tx - r.x, tz - r.z));
            r.x += ((tx - r.x) / td) * moveSpd * step;
            r.z += ((tz - r.z) / td) * moveSpd * step;
            if (isSiege && r.side === 'player' && siegeState && !siegeState.breached && r.role !== 'archer' && r.z > -8) {
              r.z = -8;
            }
          } else {
            const defOrd = STANDING_ORDERS_4[nearest.order] || STANDING_ORDERS_4.hold_firm;
            const antiCavWall = r.role === 'cavalry' && (nearest.role === 'halberd' || nearest.order === 'hold_firm');
            let atk = (r.side === 'player' ? formObj.atkMod : 1.0) * (r.role === 'cavalry' ? (antiCavWall ? 1.0 : 1.25 * ord.chargeBonus) : 1.0);
            if (r.order === 'snipe_general' && nearest.isCommander) atk *= 1.15;
            if (r.order === 'guard_rear' && nearest.role === 'cavalry') atk *= 1.20;
            if (r.enraged) atk *= 1.30;
            if (highGround) {
              atk *= 1.20;
              pushBattleLog(`hg_${r.side}`, `⛰ ${r.side === 'player' ? 'Quân ta' : 'Quân địch'} chiếm đồi cao (+20% sát thương / tầm bắn).`);
            }
            if (defInForest && (r.role === 'archer' || r.role === 'cavalry')) {
              atk *= 0.75;
              pushBattleLog(`for_${nearest.side}`, '🌲 Rừng rậm che chắn (-25% sát thương tên bắn & kỵ binh).');
            }
            if (WX_COUNTERS[r.wx] === nearest.wx) {
              atk *= 1.15;
            }
            const def = (nearest.side === 'player' ? formObj.defMod : 1.0) * (nearest.defMult || 1.0) * defOrd.defMult;
            const dmg = (14.5 * atk / Math.max(0.3, def)) * step;
            nearest.hp = Math.max(0, nearest.hp - dmg);
            nearest.morale = Math.max(nearest.unbreakable ? 55 : 0, nearest.morale - dmg * 0.72);
            nearest.aliveCount = Math.ceil((nearest.hp / nearest.maxHp) * SOLDIERS_PER_REGIMENT);

            // Oathsworn Berserk Rage (+30% ATK & Unbreakable) when sworn brother < 25% HP or falls
            if (nearest.generalId && (nearest.hp / Math.max(1, nearest.maxHp) < 0.25 || nearest.aliveCount <= 0)) {
              for (const ally of _regiments) {
                if (ally.side !== nearest.side || !ally.generalId || ally.generalId === nearest.generalId || ally.aliveCount <= 0 || ally.routed) continue;
                if (_rageTriggered.has(ally.generalId)) continue;
                if (typeof TW3KCourtOathswornV75 !== 'undefined' && typeof TW3KCourtOathswornV75.isOathsworn === 'function' && TW3KCourtOathswornV75.isOathsworn(nearest.generalId, ally.generalId)) {
                  _rageTriggered.add(ally.generalId);
                  ally.enraged = true;
                  ally.unbreakable = true;
                  ally.morale = 100;
                  for (const wingUnit of _regiments) {
                    if (wingUnit.side === ally.side && wingUnit.wing === ally.wing && !wingUnit.routed) {
                      wingUnit.unbreakable = true;
                      wingUnit.morale = Math.min(100, wingUnit.morale + 20);
                    }
                  }
                  if (typeof TW3KCourtOathswornV75.triggerOathswornRage === 'function') {
                    TW3KCourtOathswornV75.triggerOathswornRage(nearest.generalId);
                  }
                  const aName = (typeof GENERALS !== 'undefined' && GENERALS[ally.generalId]?.name) || ally.generalId;
                  const fName = (typeof GENERALS !== 'undefined' && GENERALS[nearest.generalId]?.name) || nearest.generalId;
                  pushBattleLog(`rage_${ally.generalId}`, `🔥 KẾT NGHĨA CUỒNG NỘ! ${aName} thấy ${fName} lâm nguy — Cuồng Nộ (+30% Công, Bất Khuất)!`);
                }
              }
            }

            // Halberd / Hold-firm reflects x1.6 damage against charging cavalry
            if (antiCavWall) {
              const reflectDmg = (9.5 * 1.6) * step;
              r.hp = Math.max(0, r.hp - reflectDmg);
              r.morale = Math.max(0, r.morale - reflectDmg * 0.55);
              r.aliveCount = Math.ceil((r.hp / r.maxHp) * SOLDIERS_PER_REGIMENT);
              pushBattleLog(`pike_${nearest.side}`, '🛡 Tường giáo / Thủ chặt chặn kỵ binh (phản đòn ×1,6)!');
              if (r.morale <= 8 || r.aliveCount <= 0) r.routed = true;
            }

            const wasRouted = nearest.routed;
            if (nearest.morale <= 8 || nearest.aliveCount <= 0) {
              nearest.routed = true;
            }

            // Chain Rout when a commander falls OR an entire wing collapses
            if (!wasRouted && nearest.routed) {
              const sameSideAll = _regiments.filter((u) => u.side === nearest.side && !u.routed && u.aliveCount > 0);
              const wingLeft = sameSideAll.some((u) => u.wing === nearest.wing);
              const newlyCollapsedWing = !wingLeft && !_wingRouted[nearest.side].has(nearest.wing);
              if (newlyCollapsedWing) _wingRouted[nearest.side].add(nearest.wing);

              if (nearest.isCommander || newlyCollapsedWing) {
                const hasRearGuard = sameSideAll.some((u) => u.order === 'guard_rear' && Math.hypot(u.x - nearest.x, u.z - nearest.z) <= 30);
                const shock = hasRearGuard ? 10 : 22;
                let chained = 0;
                for (const ally of sameSideAll) {
                  if (Math.hypot(ally.x - nearest.x, ally.z - nearest.z) <= 28) {
                    ally.morale = Math.max(0, ally.morale - shock);
                    if (ally.morale <= 8) { ally.routed = true; chained++; }
                  }
                }
                const cause = nearest.isCommander ? 'Chủ tướng gục ngã' : `Cánh ${WING_LABELS_VN[nearest.wing] || nearest.wing} vỡ trận`;
                pushBattleLog(`rout_${nearest.side}`, `⚠ ${cause}! Sĩ khí đồng minh quanh đó -${shock}${chained ? ` (${chained} đội vỡ trận dây chuyền)` : ''}!`);
              }
            }
          }
        }
      }
    }

    // Update 1,080 soldier instance coordinates
    for (const s of _soldiers) {
      const reg = _regiments[s.regIdx];
      s.alive = reg && s.localIdx < reg.aliveCount;
      if (reg) {
        s.x = reg.x + s.offX;
        s.z = reg.z + s.offZ;
        s.y = s.alive ? (0.7 + Math.abs(Math.sin(_simTime * 6 + s.phase)) * 0.22) : 0.12;
      }
    }

    // Advance parabolic arrows
    for (const a of _arrows) {
      a.t += a.speed * step;
      if (a.t > 1.0) a.t -= 1.0;
      a.x = a.sx + (a.tx - a.sx) * a.t;
      a.z = a.sz + (a.tz - a.sz) * a.t;
      a.y = 1.6 + 4.0 * a.arcH * a.t * (1.0 - a.t);
    }

    // Advance cavalry snow-dust particles
    for (const d of _dust) {
      d.x += d.vx * step;
      d.y += d.vy * step;
      d.z += d.vz * step;
      if (d.y > 4.5) {
        d.y = 0.2;
        d.x = (Math.random() - 0.5) * 75;
        d.z = (Math.random() - 0.5) * 46;
      }
    }

    return getTelemetry();
  }

  function getTelemetry() {
    let pAlive = 0, eAlive = 0;
    for (const r of _regiments) {
      if (r.side === 'player') pAlive += r.aliveCount;
      else eAlive += r.aliveCount;
    }
    const total = Math.max(1, pAlive + eAlive);
    return {
      version: '62.0',
      microAllowed: MICRO_ALLOWED,
      open: _open,
      phase: _phase,
      formationId: _formationId,
      speed: _speed,
      camPreset: _camPreset,
      regimentsCount: _regiments.length,
      soldiersCount: _soldiers.length,
      playerAlive: pAlive,
      enemyAlive: eAlive,
      balancePct: Math.round((pAlive / total) * 100),
      arrowsCount: _arrows.length,
      dustCount: _dust.length,
      battleBg: BATTLE_BG,
    };
  }

  function initThreeBattleScene() {
    if (_renderer || typeof window === 'undefined' || !window.THREE) return false;
    const canvas = document.getElementById('tw3kBattle3DCanvas');
    if (!canvas) return false;
    const THREE = window.THREE;
    try {
      _renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      _renderer.setSize(window.innerWidth || 1920, window.innerHeight || 1080);
      _renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      _scene = new THREE.Scene();
      _scene.background = new THREE.Color(0x221e1a);
      _scene.fog = new THREE.FogExp2(0xc9bfa8, 0.0065);

      _camera = new THREE.PerspectiveCamera(45, (window.innerWidth || 1920) / (window.innerHeight || 1080), 0.5, 300);
      setCameraPreset(_camPreset);

      _scene.add(new THREE.AmbientLight(0xfff1d6, 0.78));
      const sun = new THREE.DirectionalLight(0xffdfad, 1.3);
      sun.position.set(-40, 55, 25);
      _scene.add(sun);

      // Ground plane textured with 2K Northern Liang battlefield
      const tex = new THREE.TextureLoader().load(BATTLE_BG);
      tex.colorSpace = THREE.SRGBColorSpace;
      _ground = new THREE.Mesh(
        new THREE.PlaneGeometry(180, 110),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 })
      );
      _ground.rotation.x = -Math.PI / 2;
      _scene.add(_ground);

      // 2 InstancedMesh draw calls for 1,080 soldiers (540 Player Crimson-Gold + 540 Enemy Obsidian-Azure)
      const sGeo = new THREE.CapsuleGeometry(0.32, 0.95, 4, 6);
      _playerInstMesh = new THREE.InstancedMesh(sGeo, new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.35, roughness: 0.55 }), REGIMENTS_PER_SIDE * SOLDIERS_PER_REGIMENT);
      _enemyInstMesh  = new THREE.InstancedMesh(sGeo, new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.35, roughness: 0.55 }), REGIMENTS_PER_SIDE * SOLDIERS_PER_REGIMENT);
      _scene.add(_playerInstMesh);
      _scene.add(_enemyInstMesh);

      const dummy = new THREE.Object3D();
      const renderLoop = () => {
        _animId = requestAnimationFrame(renderLoop);
        if (!_open) return;
        stepSimulation(0.016);
        let pi = 0, ei = 0;
        for (const s of _soldiers) {
          dummy.position.set(s.x, s.y, s.z);
          dummy.rotation.set(s.alive ? 0 : Math.PI / 2, 0, 0);
          dummy.scale.setScalar(s.alive ? 1 : 0.75);
          dummy.updateMatrix();
          if (s.side === 'player') _playerInstMesh.setMatrixAt(pi++, dummy.matrix);
          else _enemyInstMesh.setMatrixAt(ei++, dummy.matrix);
        }
        _playerInstMesh.instanceMatrix.needsUpdate = true;
        _enemyInstMesh.instanceMatrix.needsUpdate = true;
        if (typeof TW3KBattle3DOverhaulV69 !== 'undefined' && typeof TW3KBattle3DOverhaulV69.syncBillboardInstances === 'function') {
          TW3KBattle3DOverhaulV69.syncBillboardInstances((typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001);
        }
        _renderer.render(_scene, _camera);
        syncHud();
      };
      renderLoop();
      return true;
    } catch (e) {
      return false;
    }
  }

  function buildArenaHtml() {
    const fNames = resolveBattleFactionNames();
    const formBtns = FORMATIONS_6.map((f) =>
      `<button type="button" class="tw3k-v62-btn ${f.id === _formationId ? 'active' : ''}" data-v62-form="${f.id}" title="${f.desc}">${f.name}</button>`
    ).join('');
    const orderOpts = (cur) => Object.values(STANDING_ORDERS_4).map((o) =>
      `<option value="${o.id}" ${o.id === cur ? 'selected' : ''}>${o.name}</option>`
    ).join('');

    return `
      <canvas id="tw3kBattle3DCanvas"></canvas>
      <div id="tw3kV62BattleLog" class="tw3k-v62-battle-log" aria-live="polite"></div>
      <div class="tw3k-v62-hud-top">
        <div style="font-weight:800;font-size:15px;color:#f8e6be">⚔ CHIẾN TRƯỜNG 3D TỰ ĐỘNG (1.080 TINH BINH · TỰ ĐỘNG HOÀN TOÀN)</div>
        <div class="tw3k-v62-bop-wrap">
          <div style="width:100%;display:flex;justify-content:space-between;font-size:12px;font-weight:700">
            <span style="color:#fca5a5"><span id="tw3kV62PName">${fNames.playerName}</span>: <strong id="tw3kV62PAlive">540</strong></span>
            <span id="tw3kV62PhaseLbl" style="color:#f6d37b">Dàn Trận Tiền Chiến</span>
            <span style="color:#93c5fd"><span id="tw3kV62EName">${fNames.enemyName}</span>: <strong id="tw3kV62EAlive">540</strong></span>
          </div>
          <div class="tw3k-v62-bop-bar">
            <div id="tw3kV62BopFill" class="tw3k-v62-bop-player" style="width:50%"></div>
            <div class="tw3k-v62-bop-enemy"></div>
          </div>
        </div>
        <button type="button" class="tw3k-v62-btn" data-v62-close="1">✕ Trở Về Bản Đồ</button>
      </div>
      <div class="tw3k-v62-hud-bottom">
        <div style="min-width:0;flex:1;">
          <div id="tw3kV62WingBar" class="tw3k-v62-wing-bar">
            <span class="tw3k-v62-wing-tag">Tả:</span>
            <select class="tw3k-v62-wing-sel" data-v62-wing-order="left">${orderOpts(_wingOrders.left)}</select>
            <span class="tw3k-v62-wing-tag">Trung:</span>
            <select class="tw3k-v62-wing-sel" data-v62-wing-order="center">${orderOpts(_wingOrders.center)}</select>
            <span class="tw3k-v62-wing-tag">Hữu:</span>
            <select class="tw3k-v62-wing-sel" data-v62-wing-order="right">${orderOpts(_wingOrders.right)}</select>
            <button type="button" class="tw3k-v62-wing-swap" data-v62-swap="left,right">⇄ Tả↔Hữu</button>
            <button type="button" class="tw3k-v62-wing-swap" data-v62-swap="left,center">⇄ Tả↔Trung</button>
            <span id="tw3kV62LockBadge" class="tw3k-v62-lock-badge"></span>
          </div>
          <div class="tw3k-v62-formation-bar">${formBtns}</div>
        </div>
        <div style="display:flex;align-items:center;gap:5px;flex-wrap:nowrap;white-space:nowrap;flex-shrink:0;">
          <button type="button" class="tw3k-v62-btn" data-v62-cam="overview">🎥 Toàn Cảnh</button>
          <button type="button" class="tw3k-v62-btn" data-v62-cam="cavalry">🐎 Thiết Kỵ</button>
          <button type="button" class="tw3k-v62-btn" data-v62-spd="1">1×</button>
          <button type="button" class="tw3k-v62-btn" data-v62-spd="2">2×</button>
          <button type="button" class="tw3k-v62-btn" data-v62-spd="4">4×</button>
          <button type="button" class="tw3k-v62-btn-start" data-v62-start="1">🔥 KHAI CHIẾN</button>
        </div>
      </div>
    `;
  }

  function syncHud() {
    const t = getTelemetry();
    const fNames = resolveBattleFactionNames();
    const pNameEl = document.getElementById('tw3kV62PName');
    const eNameEl = document.getElementById('tw3kV62EName');
    const pEl = document.getElementById('tw3kV62PAlive');
    const eEl = document.getElementById('tw3kV62EAlive');
    const bEl = document.getElementById('tw3kV62BopFill');
    const phEl = document.getElementById('tw3kV62PhaseLbl');
    if (pNameEl) pNameEl.textContent = fNames.playerName;
    if (eNameEl) eNameEl.textContent = fNames.enemyName;
    if (pEl) pEl.textContent = String(t.playerAlive);
    if (eEl) eEl.textContent = String(t.enemyAlive);
    if (bEl && bEl.style) bEl.style.width = `${t.balancePct}%`;
    if (phEl) phEl.textContent = t.phase === 'deploy' ? 'Dàn Trận Tiền Chiến' : (t.phase === 'fighting' ? `Đang Giao Chiến (${t.speed}×)` : 'Trận Chiến Kết Thúc');
    const locked = t.phase !== 'deploy';
    if (typeof document !== 'undefined') {
      const bar = document.getElementById('tw3kV62WingBar');
      if (bar) bar.classList.toggle('locked-0-micro', locked);
      const badge = document.getElementById('tw3kV62LockBadge');
      if (badge) badge.textContent = locked ? '🔒 Đã Khóa Đội Hình (Tự Động)' : '';
      const ov = document.getElementById('tw3kBattle3DOverlayV62');
      if (ov && typeof ov.querySelectorAll === 'function') {
        ov.querySelectorAll('[data-v62-form], [data-v62-swap], [data-v62-wing-order]').forEach((ctrl) => {
          ctrl.disabled = locked;
        });
        ov.querySelectorAll('[data-v62-wing-order]').forEach((sel) => {
          const w = sel.getAttribute('data-v62-wing-order');
          if (w && _wingOrders[w] && sel.value !== _wingOrders[w]) sel.value = _wingOrders[w];
        });
      }
    }
  }

  function openArena(opts = null) {
    _arenaOpts = (opts && typeof opts === 'object') ? { ...opts } : null;
    if (_arenaOpts) {
      if (!_arenaOpts.playerStance && _arenaOpts.playerArmy) {
        _arenaOpts.playerStance = _arenaOpts.playerArmy.stanceV64 || _arenaOpts.playerArmy.stance || 'normal';
      }
      if (!_arenaOpts.enemyStance && _arenaOpts.enemyArmy) {
        _arenaOpts.enemyStance = _arenaOpts.enemyArmy.stanceV64 || _arenaOpts.enemyArmy.stance || 'normal';
      }
    }
    _hasEngaged = false;
    _campaignOutcomeApplied = false;
    if (typeof document !== 'undefined' && document.body && document.body.dataset) {
      const cur = document.body.dataset.uiScreen;
      if (cur && cur !== 'CHIEN_TRUONG') _prevScreen = cur;
      if (typeof TW3KUiStateMenusV106 !== 'undefined' && typeof TW3KUiStateMenusV106.setScreen === 'function') {
        TW3KUiStateMenusV106.setScreen('CHIEN_TRUONG');
      } else {
        document.body.dataset.uiScreen = 'CHIEN_TRUONG';
      }
    }
    _open = true;
    _phase = 'deploy';
    buildArmies((_arenaOpts && _arenaOpts.formationId) || _formationId);
    const el = document.getElementById('tw3kBattle3DOverlayV62');
    if (el) {
      el.classList.remove('hidden');
      el.innerHTML = buildArenaHtml();
      bindEvents(el);
    }
    initThreeBattleScene();
    syncHud();
    return true;
  }

  function closeArena() {
    if (_hasEngaged && !_campaignOutcomeApplied) {
      applyBattleOutcomeToCampaign();
    }
    _open = false;
    const el = document.getElementById('tw3kBattle3DOverlayV62');
    if (el && el.classList) el.classList.add('hidden');
    if (typeof document !== 'undefined' && document.body && document.body.dataset && document.body.dataset.uiScreen === 'CHIEN_TRUONG') {
      const next = _prevScreen === 'MENU_CHINH' ? 'MENU_CHINH' : 'CHIEN_DICH';
      if (typeof TW3KUiStateMenusV106 !== 'undefined' && typeof TW3KUiStateMenusV106.setScreen === 'function') {
        TW3KUiStateMenusV106.setScreen(next);
      } else {
        document.body.dataset.uiScreen = next;
      }
    }
    return true;
  }

  function bindEvents(el) {
    if (!el || el.__v62Bound) return;
    el.__v62Bound = true;
    el.addEventListener('click', (e) => {
      if (e.target.closest && e.target.closest('[data-v62-close]')) { closeArena(); return; }
      if (e.target.closest && e.target.closest('[data-v62-start]')) { startBattle(); return; }
      const fb = e.target.closest && e.target.closest('[data-v62-form]');
      if (fb) { setFormation(fb.getAttribute('data-v62-form')); return; }
      const sb = e.target.closest && e.target.closest('[data-v62-spd]');
      if (sb) { setSpeed(parseInt(sb.getAttribute('data-v62-spd'), 10) || 1); return; }
      const cb = e.target.closest && e.target.closest('[data-v62-cam]');
      if (cb) { setCameraPreset(cb.getAttribute('data-v62-cam')); return; }
      const sw = e.target.closest && e.target.closest('[data-v62-swap]');
      if (sw) {
        const [wA, wB] = (sw.getAttribute('data-v62-swap') || '').split(',');
        swapWings(wA, wB);
      }
    });
    el.addEventListener('change', (e) => {
      const sel = e.target && e.target.closest ? e.target.closest('[data-v62-wing-order]') : null;
      if (sel) setWingOrder(sel.getAttribute('data-v62-wing-order'), sel.value);
    });
  }

  function mount() {
    if (typeof document === 'undefined' || !document.body) return false;
    if (!document.getElementById('tw3kBattle3DOverlayV62')) {
      const ov = document.createElement('div');
      ov.id = 'tw3kBattle3DOverlayV62';
      ov.className = 'hidden';
      document.body.appendChild(ov);
    }
    const strip = document.querySelector && document.querySelector('.tw3k-v58-chamber-strip');
    if (strip && !document.getElementById('tw3kV62BattleBtn')) {
      const btn = document.createElement('button');
      btn.id = 'tw3kV62BattleBtn';
      btn.type = 'button';
      btn.className = 'tw3k-v58-chamber-btn tw3k-interactive';
      btn.innerHTML = '<span class="glyph">🔥</span> Diễn Trận 3D';
      btn.addEventListener('click', () => openArena());
      strip.appendChild(btn);
    }
    return true;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => setTimeout(mount, 150));
    } else {
      setTimeout(mount, 100);
    }
  }

  return {
    version: '62.0',
    MICRO_ALLOWED,
    FORMATIONS_6,
    STANDING_ORDERS_4,
    CAMERA_PRESETS,
    BATTLE_BG,
    mount,
    open: openArena,
    close: closeArena,
    openArena,
    closeArena,
    buildArmies,
    setFormation,
    swapWings,
    setWingOrder,
    setSpeed,
    setCameraPreset,
    startBattle,
    stepSimulation,
    applyBattleOutcomeToCampaign,
    getBattleLog: () => [..._battleLog],
    getTelemetry,
    getRegiments: () => _regiments,
    getArrows: () => _arrows,
    getDust: () => _dust,
    getScene: () => _scene,
    getRenderer: () => _renderer,
    getGround: () => _ground,
    getSoldiers: () => _soldiers,
    getPlayerInstMesh: () => _playerInstMesh,
    getEnemyInstMesh: () => _enemyInstMesh,
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KBattle3DV62 = TW3KBattle3DV62;
}
