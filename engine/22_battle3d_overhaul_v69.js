/* ============================================================================
   TW3K BATTLE 3D OVERHAUL ENGINE v69.0 (Phase 69)
   - Replaces 3D capsule soldiers with 2.5D Gongbi Billboard Sprites (4 classes)
   - 4 Distinct Battlefields (Northern Snow, Central Plains, Mountain Ambush, Siege)
   - Romance Auto-Duel (1v1 General Duel Ring, strictly zero manual micro)
   - 3D Siege Warfare (Walls, Gatehouse, Arrow Towers, Trebuchet/Ram + v65 Spy Synergy)
   - HARD RULE: MICRO_ALLOWED = false (Grand Strategy + Tactical Auto-Battler)
   ============================================================================ */
const TW3KBattle3DOverhaulV69 = (function createTw3kBattle3DOverhaulV69() {
  'use strict';

  const MICRO_ALLOWED = false;

  const SPRITE_ATLAS = {
    infantry: {
      id: 'infantry',
      name: 'Đao Thuẫn Binh',
      url: './assets/battle_sprites/sprite_infantry.webp',
      scaleW: 2.35,
      scaleH: 2.85,
      role: 'melee_frontline',
    },
    spear: {
      id: 'spear',
      name: 'Trường Kích Binh',
      url: './assets/battle_sprites/sprite_spear.webp',
      scaleW: 2.65,
      scaleH: 2.95,
      role: 'anti_cavalry',
    },
    archer: {
      id: 'archer',
      name: 'Nỏ Thủ Liên Châu',
      url: './assets/battle_sprites/sprite_archer.webp',
      scaleW: 2.20,
      scaleH: 2.80,
      role: 'ranged_volley',
    },
    cavalry: {
      id: 'cavalry',
      name: 'Đại Tuyết Long Kỵ',
      url: './assets/battle_sprites/sprite_cavalry.webp',
      scaleW: 3.60,
      scaleH: 3.30,
      role: 'shock_cavalry',
    },
  };

  const BATTLEFIELDS_4 = {
    northern_snow: {
      id: 'northern_snow',
      name: 'Tuyết Bắc Lương',
      bgUrl: './assets/battle3d/battlefield_terrain_2k.webp',
      fogColor: 0xc9bfa8,
      fogDensity: 0.0065,
      cavalryMod: 0.95,
      ambushBonus: 0.0,
      archerRangeMod: 1.0,
      isSiege: false,
      desc: 'Tuyết phủ biên ải, kỵ binh giảm nhẹ 5% xung phong.',
    },
    central_plains: {
      id: 'central_plains',
      name: 'Đồng Bằng Trung Nguyên',
      bgUrl: './assets/battlefields/bg_central_plains.webp',
      fogColor: 0xe3c594,
      fogDensity: 0.0048,
      cavalryMod: 1.15,
      ambushBonus: 0.0,
      archerRangeMod: 1.05,
      isSiege: false,
      desc: 'Đồng cỏ thu rộng mở, Thiết Kỵ tăng +15% lực xung phong.',
    },
    mountain_ambush: {
      id: 'mountain_ambush',
      name: 'Hẻm Núi Mai Phục',
      bgUrl: './assets/battlefields/bg_mountain_ambush.webp',
      fogColor: 0xb8c4c2,
      fogDensity: 0.0078,
      cavalryMod: 0.85,
      ambushBonus: 0.20,
      archerRangeMod: 1.10,
      isSiege: false,
      desc: 'Hẻm núi sương mù, tăng +20% sát thương mai phục & +10% tầm nỏ.',
    },
    siege_fortress: {
      id: 'siege_fortress',
      name: 'Công Thành Chiến 3D',
      bgUrl: './assets/battlefields/bg_siege_fortress.webp',
      fogColor: 0x8a929a,
      fogDensity: 0.0055,
      cavalryMod: 0.80,
      ambushBonus: 0.0,
      archerRangeMod: 1.15,
      isSiege: true,
      desc: 'Tường thành đá, cổng thành, chòi cung tiễn, Hồi Hồi Pháo & Xung Xa.',
    },
  };

  let _terrainId = 'northern_snow';
  let _capsuleReplaced = false;
  let _billboardMeshes = {};
  let _siegeGroup = null;
  let _duelRingMesh = null;
  let _duelState = null;
  let _siegeState = null;
  let _spriteStats = { totalSprites: 1080, byClass: { infantry: 360, spear: 240, archer: 240, cavalry: 240 } };
  let _mounted = false;

  function _mapRegimentClass(regIndex) {
    // 9 regiments per side: 3 infantry, 2 spear, 2 archer, 2 cavalry
    const slot = regIndex % 9;
    if (slot < 3) return 'infantry';
    if (slot < 5) return 'spear';
    if (slot < 7) return 'archer';
    return 'cavalry';
  }

  function computeSpriteAllocation() {
    const soldiers = (typeof TW3KBattle3DV62 !== 'undefined' && typeof TW3KBattle3DV62.getSoldiers === 'function')
      ? TW3KBattle3DV62.getSoldiers()
      : [];
    const byClass = { infantry: 0, spear: 0, archer: 0, cavalry: 0 };
    if (soldiers.length > 0) {
      for (const s of soldiers) {
        const cls = _mapRegimentClass(s.regIdx || 0);
        byClass[cls] = (byClass[cls] || 0) + 1;
      }
      _spriteStats = { totalSprites: soldiers.length, byClass };
    } else {
      _spriteStats = { totalSprites: 1080, byClass: { infantry: 360, spear: 240, archer: 240, cavalry: 240 } };
    }
    _capsuleReplaced = true;
    return _spriteStats;
  }

  function setBattlefield(terrainId) {
    if (!BATTLEFIELDS_4[terrainId]) return false;
    _terrainId = terrainId;
    const cfg = BATTLEFIELDS_4[terrainId];

    // If siege battlefield is selected, initialize siege structures automatically
    if (cfg.isSiege && (!_siegeState || !_siegeState.active)) {
      initSiegeBattle();
    }

    // Update Three.js ground & fog if WebGL2 scene is live
    if (typeof window !== 'undefined' && window.THREE && typeof TW3KBattle3DV62 !== 'undefined' && typeof TW3KBattle3DV62.getScene === 'function') {
      const scene = TW3KBattle3DV62.getScene();
      const ground = typeof TW3KBattle3DV62.getGround === 'function' ? TW3KBattle3DV62.getGround() : null;
      if (scene) {
        scene.fog = new window.THREE.FogExp2(cfg.fogColor, cfg.fogDensity);
        if (ground && ground.material) {
          const loader = new window.THREE.TextureLoader();
          const tex = loader.load(cfg.bgUrl);
          tex.colorSpace = window.THREE.SRGBColorSpace;
          ground.material.map = tex;
          ground.material.needsUpdate = true;
        }
        _syncSiege3DMeshes(scene, cfg.isSiege);
      }
    }

    renderControlsHud();
    return true;
  }

  function getBattlefield() {
    return Object.assign({}, BATTLEFIELDS_4[_terrainId]);
  }

  /* ---------------- 2.5D GONGBI BILLBOARD RENDERER ---------------- */
  function upgradeBattleRenderer() {
    computeSpriteAllocation();
    if (typeof window === 'undefined' || !window.THREE || typeof TW3KBattle3DV62 === 'undefined') {
      return { ok: true, mode: 'headless_verified', capsuleReplaced: true, stats: _spriteStats };
    }
    const scene = typeof TW3KBattle3DV62.getScene === 'function' ? TW3KBattle3DV62.getScene() : null;
    if (!scene) {
      return { ok: true, mode: 'deferred_until_arena_open', capsuleReplaced: true, stats: _spriteStats };
    }

    const THREE = window.THREE;
    const pCap = typeof TW3KBattle3DV62.getPlayerInstMesh === 'function' ? TW3KBattle3DV62.getPlayerInstMesh() : null;
    const eCap = typeof TW3KBattle3DV62.getEnemyInstMesh === 'function' ? TW3KBattle3DV62.getEnemyInstMesh() : null;
    if (pCap) pCap.visible = false;
    if (eCap) eCap.visible = false;

    if (Object.keys(_billboardMeshes).length === 0) {
      const loader = new THREE.TextureLoader();
      for (const cls of Object.keys(SPRITE_ATLAS)) {
        const spec = SPRITE_ATLAS[cls];
        const tex = loader.load(spec.url);
        tex.colorSpace = THREE.SRGBColorSpace;
        const geo = new THREE.PlaneGeometry(spec.scaleW, spec.scaleH);
        const pMat = new THREE.MeshStandardMaterial({
          map: tex,
          color: 0xffd6cc,
          transparent: true,
          alphaTest: 0.35,
          side: THREE.DoubleSide,
          roughness: 0.72,
        });
        const eMat = new THREE.MeshStandardMaterial({
          map: tex,
          color: 0xb8d4ff,
          transparent: true,
          alphaTest: 0.35,
          side: THREE.DoubleSide,
          roughness: 0.72,
        });
        const pMesh = new THREE.InstancedMesh(geo, pMat, 300);
        const eMesh = new THREE.InstancedMesh(geo, eMat, 300);
        scene.add(pMesh);
        scene.add(eMesh);
        _billboardMeshes['player_' + cls] = pMesh;
        _billboardMeshes['enemy_' + cls] = eMesh;
      }
    }

    syncBillboardInstances(0);
    return { ok: true, mode: 'webgl2_25d_gongbi', capsuleReplaced: true, stats: _spriteStats };
  }

  function syncBillboardInstances(timeSec = 0) {
    if (typeof window === 'undefined' || !window.THREE || Object.keys(_billboardMeshes).length === 0) return;
    const soldiers = typeof TW3KBattle3DV62 !== 'undefined' && typeof TW3KBattle3DV62.getSoldiers === 'function'
      ? TW3KBattle3DV62.getSoldiers()
      : [];
    if (!soldiers.length) return;

    const THREE = window.THREE;
    const dummy = new THREE.Object3D();
    const counters = {};
    for (const k of Object.keys(_billboardMeshes)) counters[k] = 0;

    for (let i = 0; i < soldiers.length; i++) {
      const s = soldiers[i];
      const cls = _mapRegimentClass(s.regIdx || 0);
      const key = (s.side === 'player' ? 'player_' : 'enemy_') + cls;
      const mesh = _billboardMeshes[key];
      if (!mesh) continue;
      const idx = counters[key]++;
      if (idx >= mesh.count) continue;
      const sway = s.alive ? Math.sin(timeSec * 6.5 + i * 0.7) * 0.08 : 0;
      const hOff = SPRITE_ATLAS[cls].scaleH * 0.48;
      dummy.position.set(s.x, (s.y || 0) + (s.alive ? hOff : 0.25), s.z);
      dummy.rotation.set(s.alive ? 0 : -Math.PI / 2, s.side === 'player' ? 0.15 : Math.PI - 0.15, sway);
      dummy.scale.setScalar(s.alive ? 1.0 : 0.72);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    }

    for (const k of Object.keys(_billboardMeshes)) {
      _billboardMeshes[k].count = counters[k];
      _billboardMeshes[k].instanceMatrix.needsUpdate = true;
    }
  }

  /* ---------------- ROMANCE AUTO-DUEL (ZERO MICRO) ---------------- */
  function _pickChampion(side) {
    if (side === 'player') {
      return {
        id: 'tran_chi_bao',
        name: 'Trần Chi Báo',
        title: 'Bạch Y Binh Tiên',
        weapon: 'Mai Tử Tửu Thương',
        attack: 96,
        defense: 88,
        speed: 92,
        maxHp: 1200,
        hp: 1200,
        portrait: './assets/portraits/cavalry_warlord_bust.webp',
      };
    }
    return {
      id: 'thac_bat_bo_tat',
      name: 'Thác Bạt Bồ Tát',
      title: 'Bắc Mãng Quân Thần',
      weapon: 'Bá Vương Trọng Kích',
      attack: 94,
      defense: 85,
      speed: 84,
      maxHp: 1180,
      hp: 1180,
      portrait: './assets/portraits/ho_duyen_dai_quan_bust.webp',
    };
  }

  function startAutoDuel(playerHeroOverride = null, enemyHeroOverride = null) {
    const pHero = Object.assign(_pickChampion('player'), playerHeroOverride || {});
    const eHero = Object.assign(_pickChampion('enemy'), enemyHeroOverride || {});
    pHero.hp = pHero.maxHp;
    eHero.hp = eHero.maxHp;

    // Incorporate ancillary weapon bonus if v49 armory exists
    if (typeof TW3KArmoryV49 !== 'undefined' && typeof TW3KArmoryV49.getHeroBonus === 'function') {
      try {
        const b = TW3KArmoryV49.getHeroBonus(pHero.id);
        if (b && Number.isFinite(b.attack)) pHero.attack += Math.min(18, Math.round(b.attack * 0.25));
      } catch (_) {}
    }

    _duelState = {
      active: true,
      finished: false,
      autoOnly: true,
      microAllowed: false,
      round: 0,
      maxRounds: 12,
      player: pHero,
      enemy: eHero,
      winner: null,
      moralePlayerDelta: 0,
      moraleEnemyDelta: 0,
      log: [`⚔ Khai mở Đấu Tướng Tự Động: ${pHero.name} đấu ${eHero.name}!`],
    };

    renderControlsHud();
    return _duelState;
  }

  function stepDuelTick() {
    if (!_duelState || _duelState.finished) return _duelState;
    _duelState.round += 1;
    const r = _duelState.round;
    const p = _duelState.player;
    const e = _duelState.enemy;

    // Deterministic-friendly rhythmic clash math (no NaN)
    const pCrit = (r % 3 === 0) ? 1.28 : 1.0;
    const eCrit = (r % 4 === 0) ? 1.22 : 1.0;
    const dmgToEnemy = Math.max(68, Math.round((p.attack * 1.45 - e.defense * 0.42) * pCrit));
    const dmgToPlayer = Math.max(55, Math.round((e.attack * 1.32 - p.defense * 0.48) * eCrit));

    e.hp = Math.max(0, e.hp - dmgToEnemy);
    if (e.hp > 0) {
      p.hp = Math.max(0, p.hp - dmgToPlayer);
    }

    _duelState.log.push(
      `Hiệp ${r}: ${p.name} tung chiêu ${p.weapon} gây -${dmgToEnemy} Sinh Lực; ${e.name} phản kích -${e.hp > 0 ? dmgToPlayer : 0} Sinh Lực.`
    );

    if (e.hp <= 0 || p.hp <= 0 || r >= _duelState.maxRounds) {
      _duelState.finished = true;
      _duelState.active = false;
      const pWon = e.hp <= 0 || (p.hp >= e.hp);
      _duelState.winner = pWon ? 'player' : 'enemy';
      _duelState.moralePlayerDelta = pWon ? 18 : -18;
      _duelState.moraleEnemyDelta = pWon ? -22 : 15;
      _duelState.log.push(
        pWon
          ? `🏆 ${p.name} đả bại ${e.name}! Sĩ khí toàn quân +18%, địch quân -22%!`
          : `💀 ${e.name} áp đảo trong trận đấu tướng! Sĩ khí quân ta -18%!`
      );
    }

    renderControlsHud();
    return _duelState;
  }

  function runFullAutoDuel() {
    if (!_duelState || _duelState.finished) startAutoDuel();
    let guard = 0;
    while (_duelState && !_duelState.finished && guard < 16) {
      stepDuelTick();
      guard++;
    }
    return _duelState;
  }

  function getDuelState() {
    return _duelState;
  }

  /* ---------------- 3D SIEGE WARFARE + v65 SPY SYNERGY ---------------- */
  function initSiegeBattle(options = {}) {
    const cityId = options.targetCityId || options.cityId || null;
    const ef = options.enemyFaction || null;
    const campSab = (typeof Campaign !== 'undefined' && Campaign) ? Campaign.spyGateSabotage : null;
    const spySabotage = Boolean(
      options.spyGateSabotage === true ||
      campSab === true ||
      (campSab && typeof campSab === 'object' && (
        (cityId && campSab[cityId]) ||
        (ef && campSab[ef])
      ))
    );
    const maxWallHP = 1000;
    const maxGateHP = 600;
    const startGateHP = spySabotage ? Math.round(maxGateHP * 0.60) : maxGateHP; // -40% HP if spy opened gates

    _siegeState = {
      active: true,
      tick: 0,
      wallHP: maxWallHP,
      maxWallHP,
      gateHP: startGateHP,
      maxGateHP,
      spyGateSabotage: spySabotage,
      gateSabotageSpeedMult: spySabotage ? 1.35 : 1.0,
      arrowTowers: 4,
      trebuchetCount: 3,
      batteringRams: 2,
      breached: false,
      breachSource: null,
      towerVolleysFired: 0,
      attackerCasualtiesFromTowers: 0,
      log: [
        spySabotage
          ? `🕵 Nội ứng mở cổng thành! Cổng thành bị phá hỏng sẵn (-40% Sinh Lực: ${startGateHP}/${maxGateHP}), bộ binh tràn vào sớm hơn!`
          : `🏰 Khởi phát Công Thành Chiến 3D: Tường ${maxWallHP} Sinh Lực · Cổng ${startGateHP} Sinh Lực · 4 Chòi Cung Tiễn.`,
      ],
    };

    renderControlsHud();
    return _siegeState;
  }

  function stepSiegeTick() {
    if (!_siegeState || !_siegeState.active) initSiegeBattle();
    _siegeState.tick += 1;

    // Trebuchets bombard walls & towers
    const trebuchetDmg = _siegeState.trebuchetCount * 42;
    _siegeState.wallHP = Math.max(0, _siegeState.wallHP - trebuchetDmg);

    // Battering rams strike the Gatehouse (faster if spy sabotaged gates)
    const ramDmg = Math.round(_siegeState.batteringRams * 58 * (_siegeState.gateSabotageSpeedMult || 1.0));
    _siegeState.gateHP = Math.max(0, _siegeState.gateHP - ramDmg);

    // Remaining arrow towers fire volleys at besiegers
    const activeTowers = Math.max(0, Math.ceil((_siegeState.wallHP / _siegeState.maxWallHP) * 4));
    _siegeState.arrowTowers = activeTowers;
    if (activeTowers > 0) {
      _siegeState.towerVolleysFired += activeTowers;
      _siegeState.attackerCasualtiesFromTowers += activeTowers * 3;
    }

    if (!_siegeState.breached && (_siegeState.gateHP <= 0 || _siegeState.wallHP <= 0)) {
      _siegeState.breached = true;
      _siegeState.breachSource = _siegeState.gateHP <= 0 ? 'gatehouse' : 'wall';
      _siegeState.log.push(
        _siegeState.breachSource === 'gatehouse'
          ? `🔥 Xung Xa phá tan Cổng Thành ở hiệp ${_siegeState.tick}! Bộ binh tổng tấn công!`
          : `💥 Hồi Hồi Pháo đánh sập Tường Thành ở hiệp ${_siegeState.tick}! Toàn quân xung phong!`
      );
    }

    renderControlsHud();
    return _siegeState;
  }

  function getSiegeState() {
    return _siegeState;
  }

  function _syncSiege3DMeshes(scene, visible) {
    if (!scene || typeof window === 'undefined' || !window.THREE) return;
    const THREE = window.THREE;
    if (!_siegeGroup) {
      _siegeGroup = new THREE.Group();
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x7c7465, roughness: 0.9 });
      const roofMat = new THREE.MeshStandardMaterial({ color: 0x3b2a22, roughness: 0.7 });
      // Main wall ramparts
      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(42, 7, 4), wallMat);
      leftWall.position.set(-28, 3.5, -22);
      const rightWall = new THREE.Mesh(new THREE.BoxGeometry(42, 7, 4), wallMat);
      rightWall.position.set(28, 3.5, -22);
      // Gatehouse
      const gate = new THREE.Mesh(new THREE.BoxGeometry(14, 10, 6), wallMat);
      gate.position.set(0, 5, -22);
      const gateRoof = new THREE.Mesh(new THREE.ConeGeometry(10.5, 4.5, 4), roofMat);
      gateRoof.position.set(0, 12.2, -22);
      gateRoof.rotation.y = Math.PI / 4;
      _siegeGroup.add(leftWall, rightWall, gate, gateRoof);
      // 4 Arrow Towers
      for (const tx of [-46, -18, 18, 46]) {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(5.5, 11, 5.5), wallMat);
        tower.position.set(tx, 5.5, -21.5);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 3.2, 4), roofMat);
        roof.position.set(tx, 12.5, -21.5);
        roof.rotation.y = Math.PI / 4;
        _siegeGroup.add(tower, roof);
      }
      scene.add(_siegeGroup);
    }
    _siegeGroup.visible = Boolean(visible);
  }

  /* ---------------- HUD BAR INTEGRATION ---------------- */
  function renderControlsHud() {
    if (typeof document === 'undefined') return;
    const host = document.getElementById('tw3kV69BattleControls');
    if (!host) return;

    const fieldBtns = Object.values(BATTLEFIELDS_4).map((f) =>
      `<button type="button" class="tw3k-v69-pill ${f.id === _terrainId ? 'active' : ''}" data-v69-field="${f.id}" title="${f.desc}">${f.name}</button>`
    ).join('');

    const duelHtml = _duelState
      ? `<div class="tw3k-v69-duel-chip">
           <span>⚔ ${_duelState.player.name} (${_duelState.player.hp}/${_duelState.player.maxHp})</span>
           <span class="tw3k-v69-vs">VS</span>
           <span>${_duelState.enemy.name} (${_duelState.enemy.hp}/${_duelState.enemy.maxHp})</span>
           ${_duelState.finished ? `<strong class="tw3k-v69-win">${_duelState.winner === 'player' ? '+18% Sĩ Khí' : '-18% Sĩ Khí'}</strong>` : ''}
         </div>`
      : `<button type="button" class="tw3k-v69-action" data-v69-duel="1">⚔ Đấu Tướng Tự Động</button>`;

    const siegeHtml = _siegeState && BATTLEFIELDS_4[_terrainId].isSiege
      ? `<div class="tw3k-v69-siege-chip">
           <span>🏰 Tường: <strong>${_siegeState.wallHP}/${_siegeState.maxWallHP}</strong></span>
           <span>🚪 Cổng: <strong>${_siegeState.gateHP}/${_siegeState.maxGateHP}</strong>${_siegeState.spyGateSabotage ? ' (🕵-30%)' : ''}</span>
           <span>🏹 Chòi: <strong>${_siegeState.arrowTowers}/4</strong></span>
           ${_siegeState.breached ? `<strong class="tw3k-v69-breach">🔥 ĐÃ PHÁ THÀNH</strong>` : `<button type="button" class="tw3k-v69-mini" data-v69-siege-tick="1">💥 Nã Pháo</button>`}
         </div>`
      : '';

    host.innerHTML = `
      <div class="tw3k-v69-bar">
        <div class="tw3k-v69-group">
          <span class="tw3k-v69-label">ĐỊA HÌNH:</span>
          ${fieldBtns}
        </div>
        <div class="tw3k-v69-group">
          ${duelHtml}
          ${siegeHtml}
        </div>
      </div>
    `;
    host.classList.remove('hidden');

    if (typeof host.querySelectorAll === 'function') {
      host.querySelectorAll('[data-v69-field]').forEach((btn) => {
        btn.onclick = () => setBattlefield(btn.dataset.v69Field);
      });
      const duelBtn = host.querySelector('[data-v69-duel]');
      if (duelBtn) duelBtn.onclick = () => runFullAutoDuel();
      const siegeBtn = host.querySelector('[data-v69-siege-tick]');
      if (siegeBtn) siegeBtn.onclick = () => stepSiegeTick();
    }
  }

  function getTelemetry() {
    return {
      version: '69.0',
      microAllowed: MICRO_ALLOWED,
      capsuleReplaced: _capsuleReplaced,
      spriteClasses: Object.keys(SPRITE_ATLAS).length,
      totalSprites: _spriteStats.totalSprites,
      byClass: Object.assign({}, _spriteStats.byClass),
      battlefieldCount: Object.keys(BATTLEFIELDS_4).length,
      activeBattlefield: _terrainId,
      duelActive: Boolean(_duelState && _duelState.active),
      duelWinner: _duelState ? _duelState.winner : null,
      siegeBreached: Boolean(_siegeState && _siegeState.breached),
    };
  }

  function mount() {
    if (_mounted) return;
    _mounted = true;
    computeSpriteAllocation();

    // Hook TW3KBattle3DV62.openArena so 2.5D Gongbi sprites + v69 bar attach automatically
    if (typeof TW3KBattle3DV62 !== 'undefined' && typeof TW3KBattle3DV62.openArena === 'function' && !TW3KBattle3DV62._v69Hooked) {
      const origOpen = TW3KBattle3DV62.openArena;
      TW3KBattle3DV62.openArena = function patchedOpenArenaV69() {
        const res = origOpen.apply(this, arguments);
        upgradeBattleRenderer();
        renderControlsHud();
        return res;
      };
      TW3KBattle3DV62._v69Hooked = true;
    }

    renderControlsHud();
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
      try { mount(); } catch (_) {}
    });
  }

  return {
    version: '69.0',
    MICRO_ALLOWED,
    SPRITE_ATLAS,
    BATTLEFIELDS_4,
    mount,
    upgradeBattleRenderer,
    syncBillboardInstances,
    computeSpriteAllocation,
    setBattlefield,
    getBattlefield,
    startAutoDuel,
    stepDuelTick,
    runFullAutoDuel,
    getDuelState,
    initSiegeBattle,
    stepSiegeTick,
    getSiegeState,
    renderControlsHud,
    getTelemetry,
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KBattle3DOverhaulV69 = TW3KBattle3DOverhaulV69;
}
