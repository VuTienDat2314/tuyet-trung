/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 83 (v83.0)
 * Direct WebGL2 / Three.js 3D Live Rendering Bridge:
 * 1. Campaign Map 3D (TW3KCampaignMap3DV59):
 *    - 3D Spline Trade Route Ribbons + Animated Caravans/Ships (v78)
 *    - 3D Volumetric Disaster/Plague Storm Clouds & Quarantine Rings (v78)
 * 2. Battle Arena 3D (TW3KBattle3DV62):
 *    - 3D Wind-Driven 8x5 Fire Spread Grid Meshes & Dynamic Flicker (v76)
 *    - 3D GPU-Scaled Snow / Rain / Fog & Ballistic Fire-Arrow Particles (v77)
 * Hard Rule: MICRO_ALLOWED = false
 * ============================================================================ */

const TW3KWebGL3DLiveVfxV83 = (() => {
  'use strict';

  const VERSION = '83.0';
  const MICRO_ALLOWED = false;

  // Deterministic 3D world anchor table for major commanderies (matches v59 map scale)
  const COMMANDERY_COORDS_3D = {
    beiliang:      { x: -34, z: -18 },
    lingzhou:      { x: -28, z: -12 },
    youzhou:       { x: -18, z: -20 },
    tai_an:        { x:  12, z:  -6 },
    qingzhou:      { x:  24, z:   8 },
    guangling:     { x:  28, z:  16 },
    xishu:         { x: -24, z:  18 },
    xichu:         { x:  -4, z:  22 },
    dongyue:       { x:  32, z:  24 },
    beimang:       { x:  -6, z: -30 },
    wudicheng:     { x:  38, z:  12 },
    longhushan:    { x:  14, z:  18 },
    wudang:        { x:  -8, z:   6 }
  };

  const DISASTER_COLORS = {
    blizzard: 0xb3e5fc,
    plague:   0x7cb342,
    drought:  0xffa726,
    flood:    0x29b6f6,
    locusts:  0x8d6e63,
    default:  0x9e9e9e
  };

  let _mounted = false;
  let _hooksInstalled = false;

  // Logical state mirrors (always populated for both WebGL2 & headless QA)
  let _tradeRibbons = [];
  let _disasterClouds = [];
  let _battleFireCells = [];
  let _weatherParticles = [];
  let _fireArrowArcs = [];
  let _activeWeather = 'sun';
  let _particleBudget = 240;
  let _campaignSteps = 0;
  let _battleSteps = 0;

  // Three.js scene groups (populated only when THREE + WebGL2 scene are live)
  let _threeTradeGroup = null;
  let _threeDisasterGroup = null;
  let _threeBattleFireGroup = null;
  let _threeBattleWeatherPoints = null;
  let _threeBattleArrowPoints = null;

  function _resolveCoord3D(nameOrId, fallbackIndex = 0) {
    const key = String(nameOrId || '').toLowerCase().replace(/[^a-z0-9_]/g, '');
    for (const [k, v] of Object.entries(COMMANDERY_COORDS_3D)) {
      if (key.includes(k) || k.includes(key)) return { x: v.x, z: v.z };
    }
    const angle = (fallbackIndex * 1.17) % (Math.PI * 2);
    return {
      x: Number((Math.cos(angle) * 26).toFixed(2)),
      z: Number((Math.sin(angle) * 18).toFixed(2))
    };
  }

  function _disposeThreeGroup(scene, group) {
    if (!group) return;
    try {
      if (scene && typeof scene.remove === 'function') scene.remove(group);
      if (typeof group.traverse === 'function') {
        group.traverse((obj) => {
          if (obj.geometry && typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
          if (obj.material) {
            if (Array.isArray(obj.material)) obj.material.forEach(m => m && m.dispose && m.dispose());
            else if (typeof obj.material.dispose === 'function') obj.material.dispose();
          }
        });
      }
    } catch (_) {}
  }

  // --------------------------------------------------------------------------
  // 1. CAMPAIGN MAP 3D OVERLAY: TRADE ROUTES & DISASTER CLOUDS (v78 -> v59)
  // --------------------------------------------------------------------------
  function syncCampaignTradeAndDisasters() {
    const routes = (typeof TW3KTradeDisastersRebelsV78 !== 'undefined' && TW3KTradeDisastersRebelsV78.getRoutes)
      ? TW3KTradeDisastersRebelsV78.getRoutes()
      : [];
    const disasters = (typeof TW3KTradeDisastersRebelsV78 !== 'undefined' && TW3KTradeDisastersRebelsV78.getActiveDisasters)
      ? TW3KTradeDisastersRebelsV78.getActiveDisasters()
      : [];

    _tradeRibbons = routes.map((r, idx) => {
      const p0 = _resolveCoord3D(r.from || r.origin || r.id, idx * 2);
      const p2 = _resolveCoord3D(r.to || r.destination || r.name, idx * 2 + 1);
      const midX = Number(((p0.x + p2.x) * 0.5).toFixed(2));
      const midZ = Number(((p0.z + p2.z) * 0.5 + (idx % 2 === 0 ? 4.5 : -4.5)).toFixed(2));
      const isSea = r.type === 'sea' || String(r.name || '').toLowerCase().includes('biển') || String(r.name || '').toLowerCase().includes('giang');
      const raided = Boolean(r.raided || r.status === 'raided' || r.status === 'severed');
      return {
        id: r.id || `route_${idx}`,
        name: r.name || `Tuyến ${idx + 1}`,
        isSea,
        raided,
        color: raided ? 0xd32f2f : (isSea ? 0x4fc3f7 : 0xd9b46c),
        points: [
          { x: p0.x, y: 1.2, z: p0.z },
          { x: midX, y: isSea ? 1.6 : 2.8, z: midZ },
          { x: p2.x, y: 1.2, z: p2.z }
        ],
        caravanT: (idx * 0.17) % 1,
        caravanSpeed: raided ? 0 : (isSea ? 0.065 : 0.085)
      };
    });

    _disasterClouds = disasters.map((d, idx) => {
      const c = _resolveCoord3D(d.commanderyId || d.commandery || d.region || d.target, idx + 5);
      const dtype = String(d.disasterId || d.type || 'blizzard').toLowerCase();
      return {
        id: d.id || `disaster_${idx}`,
        type: dtype,
        commandery: d.commandery || d.region || 'Biên Ải',
        x: c.x,
        y: 6.5,
        z: c.z,
        radius: 4.8,
        color: Object.entries(DISASTER_COLORS).find(([k]) => dtype.includes(k))?.[1] || DISASTER_COLORS.default,
        quarantined: Boolean(d.quarantined || d.reliefAction === 'quarantine'),
        driftPhase: idx * 1.1
      };
    });

    // Attach real Three.js meshes if WebGL2 campaign scene is active
    const scene = (typeof TW3KCampaignMap3DV59 !== 'undefined' && TW3KCampaignMap3DV59.getScene)
      ? TW3KCampaignMap3DV59.getScene()
      : null;

    if (scene && typeof window !== 'undefined' && window.THREE) {
      const THREE = window.THREE;
      _disposeThreeGroup(scene, _threeTradeGroup);
      _disposeThreeGroup(scene, _threeDisasterGroup);

      _threeTradeGroup = new THREE.Group();
      _threeTradeGroup.name = 'tw3k_v83_trade_group';

      for (const tr of _tradeRibbons) {
        const curve = new THREE.CatmullRomCurve3(tr.points.map(p => new THREE.Vector3(p.x, p.y, p.z)));
        const tubeGeo = new THREE.TubeGeometry(curve, 24, tr.raided ? 0.22 : 0.3, 6, false);
        const tubeMat = new THREE.MeshBasicMaterial({
          color: tr.color,
          transparent: true,
          opacity: tr.raided ? 0.55 : 0.85
        });
        const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
        _threeTradeGroup.add(tubeMesh);

        // Moving caravan / merchant junk marker
        const moverGeo = tr.isSea ? new THREE.ConeGeometry(0.55, 1.3, 4) : new THREE.BoxGeometry(0.75, 0.55, 1.05);
        const moverMat = new THREE.MeshStandardMaterial({ color: tr.raided ? 0xff5252 : 0xffecb3, roughness: 0.45 });
        const mover = new THREE.Mesh(moverGeo, moverMat);
        mover.userData = { curve, ribbonId: tr.id };
        const pos0 = curve.getPointAt(tr.caravanT);
        mover.position.copy(pos0);
        _threeTradeGroup.add(mover);
      }
      scene.add(_threeTradeGroup);

      _threeDisasterGroup = new THREE.Group();
      _threeDisasterGroup.name = 'tw3k_v83_disaster_group';

      for (const dc of _disasterClouds) {
        const cluster = new THREE.Group();
        cluster.position.set(dc.x, dc.y, dc.z);
        cluster.userData = { disasterId: dc.id, baseY: dc.y };
        for (let k = 0; k < 3; k++) {
          const puffGeo = new THREE.SphereGeometry(1.7 + (k % 2) * 0.5, 10, 8);
          const puffMat = new THREE.MeshStandardMaterial({
            color: dc.color,
            transparent: true,
            opacity: 0.62,
            roughness: 0.9
          });
          const puff = new THREE.Mesh(puffGeo, puffMat);
          puff.position.set((k - 1) * 1.4, (k === 1 ? 0.5 : 0), (k % 2 === 0 ? 0.6 : -0.6));
          cluster.add(puff);
        }
        const ringGeo = new THREE.TorusGeometry(dc.radius, 0.16, 6, 24);
        const ringMat = new THREE.MeshBasicMaterial({
          color: dc.quarantined ? 0xffca28 : 0xe53935,
          transparent: true,
          opacity: 0.72
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -dc.y + 0.5;
        cluster.add(ring);
        _threeDisasterGroup.add(cluster);
      }
      scene.add(_threeDisasterGroup);
    }

    return {
      tradeRibbonCount: _tradeRibbons.length,
      disasterCloudCount: _disasterClouds.length,
      webglAttached: Boolean(scene && typeof window !== 'undefined' && window.THREE)
    };
  }

  function stepCampaignVfx(dt = 0.016) {
    const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.25) : 0.016;
    _campaignSteps++;

    for (const tr of _tradeRibbons) {
      if (!tr.raided && tr.caravanSpeed > 0) {
        tr.caravanT = (tr.caravanT + tr.caravanSpeed * safeDt) % 1;
      }
    }
    for (const dc of _disasterClouds) {
      dc.driftPhase = (dc.driftPhase + safeDt * 1.2) % (Math.PI * 2);
    }

    if (_threeTradeGroup && _threeTradeGroup.children) {
      for (const child of _threeTradeGroup.children) {
        if (child.userData && child.userData.curve) {
          const tr = _tradeRibbons.find(r => r.id === child.userData.ribbonId);
          if (tr) {
            const pt = child.userData.curve.getPointAt(tr.caravanT);
            child.position.copy(pt);
          }
        }
      }
    }

    if (_threeDisasterGroup && _threeDisasterGroup.children) {
      for (const cluster of _threeDisasterGroup.children) {
        const dc = _disasterClouds.find(d => d.id === (cluster.userData && cluster.userData.disasterId));
        if (dc) {
          cluster.position.y = (cluster.userData.baseY || 6.5) + Math.sin(dc.driftPhase) * 0.45;
          cluster.rotation.y += safeDt * 0.22;
        }
      }
    }

    return {
      campaignSteps: _campaignSteps,
      activeCaravans: _tradeRibbons.filter(r => !r.raided).length,
      activeClouds: _disasterClouds.length
    };
  }

  // --------------------------------------------------------------------------
  // 2. BATTLE ARENA 3D OVERLAY: FIRE GRID (v76) & WEATHER/FIRE-ARROW VFX (v77)
  // --------------------------------------------------------------------------
  function _readWeatherAndBudget() {
    let weather = 'sun';
    if (typeof TW3KWeatherReinforcementsV76 !== 'undefined' && TW3KWeatherReinforcementsV76.getTelemetry) {
      const t = TW3KWeatherReinforcementsV76.getTelemetry();
      if (t && (t.currentWeather || t.weather)) weather = String(t.currentWeather || t.weather).toLowerCase();
    }
    let budget = 240;
    if (typeof TW3KSpritesPortraitsVfxV77 !== 'undefined' && TW3KSpritesPortraitsVfxV77.getTelemetry) {
      const t77 = TW3KSpritesPortraitsVfxV77.getTelemetry();
      if (t77 && Number.isFinite(t77.particleBudget)) budget = Math.max(60, Math.min(1200, Math.round(t77.particleBudget)));
    }
    _activeWeather = weather;
    _particleBudget = budget;
    return { weather, budget };
  }

  function syncBattleFireAndWeatherVfx() {
    const { weather, budget } = _readWeatherAndBudget();

    // 1. Read 8x5 fire spread grid from v76
    const grid = (typeof TW3KWeatherReinforcementsV76 !== 'undefined' && TW3KWeatherReinforcementsV76.getFireGrid)
      ? TW3KWeatherReinforcementsV76.getFireGrid()
      : null;

    _battleFireCells = [];
    if (grid) {
      // Support both 2D array [row][col] and flat array of cell objects
      if (Array.isArray(grid) && grid.length > 0) {
        if (Array.isArray(grid[0])) {
          for (let r = 0; r < grid.length; r++) {
            for (let c = 0; c < grid[r].length; c++) {
              const cell = grid[r][c];
              const burning = typeof cell === 'number' ? cell > 0 : Boolean(cell && (cell.burning || cell.intensity > 0));
              const intensity = typeof cell === 'number' ? cell : Number((cell && cell.intensity) || (burning ? 1 : 0));
              if (burning && intensity > 0) {
                _battleFireCells.push({
                  key: `${c}_${r}`,
                  col: c,
                  row: r,
                  x: Number(((c - 3.5) * 14).toFixed(2)),
                  z: Number(((r - 2.0) * 14).toFixed(2)),
                  intensity: Math.max(0.2, Math.min(3, intensity)),
                  flickerPhase: (c * 0.7 + r * 1.1) % (Math.PI * 2)
                });
              }
            }
          }
        } else {
          grid.forEach((cell, idx) => {
            if (cell && (cell.burning || cell.intensity > 0)) {
              const c = Number.isFinite(cell.col) ? cell.col : (idx % 8);
              const r = Number.isFinite(cell.row) ? cell.row : Math.floor(idx / 8);
              _battleFireCells.push({
                key: `${c}_${r}`,
                col: c,
                row: r,
                x: Number(((c - 3.5) * 14).toFixed(2)),
                z: Number(((r - 2.0) * 14).toFixed(2)),
                intensity: Math.max(0.2, Math.min(3, Number(cell.intensity) || 1)),
                flickerPhase: idx * 0.5
              });
            }
          });
        }
      }
    }

    // 2. Build GPU-scaled weather particle pool
    const pCount = weather === 'sun' ? Math.min(48, Math.floor(budget * 0.25)) : budget;
    _weatherParticles = [];
    for (let i = 0; i < pCount; i++) {
      const seed = (i * 2654435761) % 10000 / 10000;
      const seed2 = ((i + 73) * 1597334677) % 10000 / 10000;
      const seed3 = ((i + 191) * 3266489917) % 10000 / 10000;
      _weatherParticles.push({
        x: (seed - 0.5) * 120,
        y: seed2 * 45 + 1,
        z: (seed3 - 0.5) * 80,
        vx: weather === 'snow' ? 2.4 : (weather === 'rain' ? 3.5 : 0.8),
        vy: weather === 'rain' ? -36.0 : (weather === 'snow' ? -6.5 : -0.4),
        vz: weather === 'fog' ? 1.2 : 0.5
      });
    }

    // 3. Build ballistic 3D fire-arrow arcs
    const arrowCount = Math.max(12, Math.min(64, Math.floor(budget * 0.15)));
    _fireArrowArcs = [];
    for (let i = 0; i < arrowCount; i++) {
      const lane = ((i % 7) - 3) * 9;
      _fireArrowArcs.push({
        t: (i / arrowCount) % 1,
        startX: -42,
        endX: 42,
        z: lane,
        peakY: 16 + (i % 4) * 3.5,
        speed: 0.45 + (i % 3) * 0.1,
        x: -42,
        y: 2
      });
    }

    // Attach real Three.js meshes/points to TW3KBattle3DV62 scene if WebGL2 is live
    const scene = (typeof TW3KBattle3DV62 !== 'undefined' && TW3KBattle3DV62.getScene)
      ? TW3KBattle3DV62.getScene()
      : null;

    if (scene && typeof window !== 'undefined' && window.THREE) {
      const THREE = window.THREE;
      disposeBattleVfx();

      // Fire meshes
      _threeBattleFireGroup = new THREE.Group();
      _threeBattleFireGroup.name = 'tw3k_v83_battle_fire_group';
      for (const fc of _battleFireCells) {
        const emberGeo = new THREE.CircleGeometry(4.8, 12);
        const emberMat = new THREE.MeshBasicMaterial({ color: 0xff5722, transparent: true, opacity: 0.55 });
        const ember = new THREE.Mesh(emberGeo, emberMat);
        ember.rotation.x = -Math.PI / 2;
        ember.position.set(fc.x, 0.18, fc.z);
        _threeBattleFireGroup.add(ember);

        const flameGeo = new THREE.ConeGeometry(1.6 * fc.intensity, 4.8 * fc.intensity, 6);
        const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb300, transparent: true, opacity: 0.8 });
        const flame = new THREE.Mesh(flameGeo, flameMat);
        flame.position.set(fc.x, 2.4 * fc.intensity, fc.z);
        flame.userData = { fireKey: fc.key };
        _threeBattleFireGroup.add(flame);
      }
      scene.add(_threeBattleFireGroup);

      // Weather THREE.Points
      const wPos = new Float32Array(_weatherParticles.length * 3);
      for (let i = 0; i < _weatherParticles.length; i++) {
        wPos[i * 3] = _weatherParticles[i].x;
        wPos[i * 3 + 1] = _weatherParticles[i].y;
        wPos[i * 3 + 2] = _weatherParticles[i].z;
      }
      const wGeo = new THREE.BufferGeometry();
      wGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3));
      const wColor = weather === 'snow' ? 0xf5f9ff : (weather === 'rain' ? 0x90caf9 : (weather === 'fog' ? 0xcfd8dc : 0xffe082));
      const wMat = new THREE.PointsMaterial({ color: wColor, size: weather === 'rain' ? 0.55 : 0.85, transparent: true, opacity: 0.78 });
      _threeBattleWeatherPoints = new THREE.Points(wGeo, wMat);
      _threeBattleWeatherPoints.name = 'tw3k_v83_weather_points';
      scene.add(_threeBattleWeatherPoints);

      // Fire-Arrow THREE.Points
      const aPos = new Float32Array(_fireArrowArcs.length * 3);
      for (let i = 0; i < _fireArrowArcs.length; i++) {
        aPos[i * 3] = _fireArrowArcs[i].x;
        aPos[i * 3 + 1] = _fireArrowArcs[i].y;
        aPos[i * 3 + 2] = _fireArrowArcs[i].z;
      }
      const aGeo = new THREE.BufferGeometry();
      aGeo.setAttribute('position', new THREE.BufferAttribute(aPos, 3));
      const aMat = new THREE.PointsMaterial({ color: 0xff7043, size: 1.1, transparent: true, opacity: 0.92 });
      _threeBattleArrowPoints = new THREE.Points(aGeo, aMat);
      _threeBattleArrowPoints.name = 'tw3k_v83_fire_arrows';
      scene.add(_threeBattleArrowPoints);
    }

    return {
      weather: _activeWeather,
      particleBudget: _particleBudget,
      fireCellCount: _battleFireCells.length,
      weatherParticleCount: _weatherParticles.length,
      fireArrowCount: _fireArrowArcs.length,
      webglAttached: Boolean(scene && typeof window !== 'undefined' && window.THREE)
    };
  }

  function stepBattleVfx(dt = 0.016) {
    const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.25) : 0.016;
    _battleSteps++;

    // Flicker 3D fire flames
    for (const fc of _battleFireCells) {
      fc.flickerPhase = (fc.flickerPhase + safeDt * 9.5) % (Math.PI * 2);
    }

    // Advance 3D weather particles
    for (let i = 0; i < _weatherParticles.length; i++) {
      const p = _weatherParticles[i];
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.z += p.vz * safeDt;
      if (p.y < 0.2) p.y = 45;
      if (p.x > 60) p.x = -60;
      if (p.z > 40) p.z = -40;
    }

    // Advance parabolic 3D fire-arrow arcs
    for (let i = 0; i < _fireArrowArcs.length; i++) {
      const a = _fireArrowArcs[i];
      a.t = (a.t + a.speed * safeDt) % 1;
      a.x = a.startX + (a.endX - a.startX) * a.t;
      a.y = 2.0 + 4 * a.peakY * a.t * (1 - a.t);
    }

    // Sync GPU vertex buffers if live
    if (_threeBattleWeatherPoints && _threeBattleWeatherPoints.geometry) {
      const attr = _threeBattleWeatherPoints.geometry.getAttribute('position');
      if (attr && attr.array) {
        for (let i = 0; i < _weatherParticles.length; i++) {
          attr.array[i * 3] = _weatherParticles[i].x;
          attr.array[i * 3 + 1] = _weatherParticles[i].y;
          attr.array[i * 3 + 2] = _weatherParticles[i].z;
        }
        attr.needsUpdate = true;
      }
    }

    if (_threeBattleArrowPoints && _threeBattleArrowPoints.geometry) {
      const attr = _threeBattleArrowPoints.geometry.getAttribute('position');
      if (attr && attr.array) {
        for (let i = 0; i < _fireArrowArcs.length; i++) {
          attr.array[i * 3] = _fireArrowArcs[i].x;
          attr.array[i * 3 + 1] = _fireArrowArcs[i].y;
          attr.array[i * 3 + 2] = _fireArrowArcs[i].z;
        }
        attr.needsUpdate = true;
      }
    }

    if (_threeBattleFireGroup && _threeBattleFireGroup.children) {
      for (const ch of _threeBattleFireGroup.children) {
        if (ch.userData && ch.userData.fireKey) {
          const fc = _battleFireCells.find(c => c.key === ch.userData.fireKey);
          if (fc) {
            const s = 0.85 + Math.sin(fc.flickerPhase) * 0.18;
            ch.scale.set(1, s, 1);
          }
        }
      }
    }

    return {
      battleSteps: _battleSteps,
      fireCellCount: _battleFireCells.length,
      weatherParticleCount: _weatherParticles.length,
      fireArrowCount: _fireArrowArcs.length
    };
  }

  function disposeBattleVfx() {
    const scene = (typeof TW3KBattle3DV62 !== 'undefined' && TW3KBattle3DV62.getScene)
      ? TW3KBattle3DV62.getScene()
      : null;
    _disposeThreeGroup(scene, _threeBattleFireGroup);
    _disposeThreeGroup(scene, _threeBattleWeatherPoints);
    _disposeThreeGroup(scene, _threeBattleArrowPoints);
    _threeBattleFireGroup = null;
    _threeBattleWeatherPoints = null;
    _threeBattleArrowPoints = null;
  }

  function installLifecycleHooks() {
    if (_hooksInstalled) return true;
    _hooksInstalled = true;

    if (typeof TW3KBattle3DV62 !== 'undefined' && TW3KBattle3DV62) {
      if (typeof TW3KBattle3DV62.openArena === 'function' && !TW3KBattle3DV62._v83OpenWrapped) {
        const origOpen = TW3KBattle3DV62.openArena;
        TW3KBattle3DV62.openArena = function wrappedOpenV83(...args) {
          const res = origOpen.apply(this, args);
          try { syncBattleFireAndWeatherVfx(); } catch (_) {}
          return res;
        };
        TW3KBattle3DV62._v83OpenWrapped = true;
      }
      if (typeof TW3KBattle3DV62.stepSimulation === 'function' && !TW3KBattle3DV62._v83StepWrapped) {
        const origStep = TW3KBattle3DV62.stepSimulation;
        TW3KBattle3DV62.stepSimulation = function wrappedStepV83(dt, ...rest) {
          const res = origStep.call(this, dt, ...rest);
          try { stepBattleVfx(dt); } catch (_) {}
          return res;
        };
        TW3KBattle3DV62._v83StepWrapped = true;
      }
      if (typeof TW3KBattle3DV62.closeArena === 'function' && !TW3KBattle3DV62._v83CloseWrapped) {
        const origClose = TW3KBattle3DV62.closeArena;
        TW3KBattle3DV62.closeArena = function wrappedCloseV83(...args) {
          try { disposeBattleVfx(); } catch (_) {}
          return origClose.apply(this, args);
        };
        TW3KBattle3DV62._v83CloseWrapped = true;
      }
    }
    return true;
  }

  function getTelemetry() {
    const hasNaN = _weatherParticles.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z))
      || _fireArrowArcs.some(a => !Number.isFinite(a.x) || !Number.isFinite(a.y))
      || _tradeRibbons.some(r => !Number.isFinite(r.caravanT));
    return {
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      hooksInstalled: _hooksInstalled,
      tradeRibbonCount: _tradeRibbons.length,
      disasterCloudCount: _disasterClouds.length,
      battleFireCellCount: _battleFireCells.length,
      weather: _activeWeather,
      particleBudget: _particleBudget,
      weatherParticleCount: _weatherParticles.length,
      fireArrowCount: _fireArrowArcs.length,
      campaignSteps: _campaignSteps,
      battleSteps: _battleSteps,
      hasNaN
    };
  }

  function mount() {
    if (_mounted) return;
    _mounted = true;
    installLifecycleHooks();
    try { syncCampaignTradeAndDisasters(); } catch (_) {}
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
      try { mount(); } catch (_) {}
    });
  }

  return {
    version: VERSION,
    MICRO_ALLOWED,
    COMMANDERY_COORDS_3D,
    syncCampaignTradeAndDisasters,
    stepCampaignVfx,
    syncBattleFireAndWeatherVfx,
    stepBattleVfx,
    disposeBattleVfx,
    installLifecycleHooks,
    getTradeRibbons: () => _tradeRibbons,
    getDisasterClouds: () => _disasterClouds,
    getBattleFireCells: () => _battleFireCells,
    getWeatherParticles: () => _weatherParticles,
    getFireArrowArcs: () => _fireArrowArcs,
    getTelemetry,
    mount
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KWebGL3DLiveVfxV83 = TW3KWebGL3DLiveVfxV83;
}
