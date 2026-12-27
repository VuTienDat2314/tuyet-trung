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

  const CAMERA_PRESETS = {
    overview: { x: 0,   y: 44, z: 68, lx: 0, ly: 2, lz: 0 },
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

  function computeDeploymentAnchor(side, idx, formationId) {
    const dir = side === 'player' ? -1 : 1; // Player deploys on -Z / left-front, Enemy on +Z
    const row = Math.floor(idx / 6);        // 0=front, 1=mid, 2=rear
    const col = (idx % 6) - 2.5;            // -2.5 .. +2.5
    let x = col * 13.5;
    let z = dir * (22 + row * 12);

    if (formationId === 'truy_hinh') {
      z += dir * Math.abs(col) * 3.8;
    } else if (formationId === 'phuong_vien') {
      x *= 0.82;
      z = dir * (20 + row * 8.5);
    } else if (formationId === 'ngan_hanh') {
      z -= dir * Math.abs(col) * 3.2;
      x *= 1.15;
    } else if (formationId === 'hau_ky') {
      if (row === 2) z += dir * 10;
    } else if (formationId === 'yen_nguyet') {
      z += dir * (col * col) * 1.1;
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

    ['player', 'enemy'].forEach((side) => {
      const form = side === 'player' ? _formationId : 'bat_quai';
      for (let i = 0; i < REGIMENTS_PER_SIDE; i++) {
        const anc = computeDeploymentAnchor(side, i, form);
        const role = roles[i % roles.length];
        const reg = {
          id: `${side}_reg_${i}`,
          side,
          index: i,
          role,
          wx: wxList[i % wxList.length],
          x: anc.x,
          z: anc.z,
          hp: 100,
          maxHp: 100,
          morale: 100,
          aliveCount: SOLDIERS_PER_REGIMENT,
          routed: false,
        };
        _regiments.push(reg);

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
            y: 0.7,
            z: anc.z + sz,
            alive: true,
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
    const valid = FORMATIONS_6.some((f) => f.id === formationId);
    if (!valid) return _formationId;
    _formationId = formationId;
    if (_phase === 'deploy') {
      buildArmies(_formationId);
      syncHud();
    }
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
    syncHud();
    return _phase;
  }

  function stepSimulation(dt = 0.05) {
    const step = dt * Math.max(0, _speed);
    if (step <= 0) return getTelemetry();
    _simTime += step;

    const formObj = FORMATIONS_6.find((f) => f.id === _formationId) || FORMATIONS_6[0];
    const pRegs = _regiments.filter((r) => r.side === 'player' && r.aliveCount > 0 && !r.routed);
    const eRegs = _regiments.filter((r) => r.side === 'enemy' && r.aliveCount > 0 && !r.routed);

    if (_phase === 'fighting') {
      if (pRegs.length === 0 || eRegs.length === 0) {
        _phase = 'finished';
      } else {
        // Autonomous tactical march & clash (zero player micro)
        for (const r of _regiments) {
          if (r.aliveCount <= 0 || r.routed) continue;
          const foes = r.side === 'player' ? eRegs : pRegs;
          let nearest = foes[0];
          let minD = 9999;
          for (const f of foes) {
            const d = Math.hypot(f.x - r.x, f.z - r.z);
            if (d < minD) { minD = d; nearest = f; }
          }
          if (!nearest) continue;
          const moveSpd = r.role === 'cavalry' ? 7.2 : (r.role === 'archer' ? 2.4 : 4.1);
          const engageDist = r.role === 'archer' ? 22.0 : 5.5;
          if (minD > engageDist) {
            r.x += ((nearest.x - r.x) / minD) * moveSpd * step;
            r.z += ((nearest.z - r.z) / minD) * moveSpd * step;
          } else {
            const atk = (r.side === 'player' ? formObj.atkMod : 1.0) * (r.role === 'cavalry' ? 1.25 : 1.0);
            const def = (nearest.side === 'player' ? formObj.defMod : 1.0);
            const dmg = (14.5 * atk / def) * step;
            nearest.hp = Math.max(0, nearest.hp - dmg);
            nearest.morale = Math.max(0, nearest.morale - dmg * 0.72);
            nearest.aliveCount = Math.ceil((nearest.hp / nearest.maxHp) * SOLDIERS_PER_REGIMENT);
            if (nearest.morale <= 8 || nearest.aliveCount <= 0) {
              nearest.routed = true;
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

    return `
      <canvas id="tw3kBattle3DCanvas"></canvas>
      <div class="tw3k-v62-hud-top">
        <div style="font-weight:800;font-size:15px;color:#f8e6be">⚔ CHIẾN TRƯỜNG 3D TỰ ĐỘNG (1.080 TINH BINH · 0-MICRO)</div>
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
        <div>
          <div style="font-size:11px;color:#d6b672;margin-bottom:5px;font-weight:700">6 ĐỘI HÌNH TIỀN CHIẾN (CHỌN TRƯỚC KHI KHAI CHIẾN)</div>
          <div class="tw3k-v62-formation-bar">${formBtns}</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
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
  }

  function openArena(opts = null) {
    _arenaOpts = (opts && typeof opts === 'object') ? { ...opts } : null;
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
    _open = false;
    const el = document.getElementById('tw3kBattle3DOverlayV62');
    if (el && el.classList) el.classList.add('hidden');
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
    CAMERA_PRESETS,
    BATTLE_BG,
    mount,
    open: openArena,
    close: closeArena,
    openArena,
    closeArena,
    buildArmies,
    setFormation,
    setSpeed,
    setCameraPreset,
    startBattle,
    stepSimulation,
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
