// =========================================================================
// PHASE 68 (v68.0): LIVING 3D CAMPAIGN MAP OVERHAUL (WebGL2 THREE.JS)
// - Multi-tier curved-eave Pagoda Citadels (Capitals 3-tier + 4 watchtowers)
// - 600 Instanced Seasonal Trees (Spring / Summer / Autumn / Winter)
// - Dynamic 3D Faction Territory Borders
// - Siege Fire & Rising Smoke VFX + Army Stance v64 Indicators
// =========================================================================

const TW3KLivingMap3DV68 = (function createLivingMap3DV68() {
  const VERSION = '68.0';
  const MICRO_ALLOWED = false;
  const TREE_COUNT = 360;

  const SEASON_FOLIAGE_PALETTES = {
    spring: { primary: 0x4f7858, accent: 0xc98a96, label: 'Xuân (Tùng Xanh & Hoa Mai)' },
    summer: { primary: 0x355c42, accent: 0x476e52, label: 'Hạ (Rừng Thẳm Um Tùm)' },
    autumn: { primary: 0x9c5a36, accent: 0xb88b44, label: 'Thu (Lá Phong Đỏ & Vàng)' },
    winter: { primary: 0x485f58, accent: 0xb8c4c2, label: 'Đông (Tùng Tuyết Phủ Trắng)' }
  };

  const FACTION_BORDER_COLORS = {
    BL: 0xb8382c, // chu sa
    BM: 0x355c8a, // chàm cổ
    LD: 0xc49238, // hoàng thổ
    TS: 0x347a6c, // tùng lục
    WD: 0x4b788e, // thanh lam cổ
    VD: 0xa66232, // đồng xỉn
    DV: 0x73497d, // tử đàn
    TT: 0x4b7a48, // lục ngọc cổ
    ND: 0x9e4b64, // yên chi
    BH: 0x7d858c, // thiết xám
    DN: 0xb35f30, // son đất nung
    HS: 0x3d7d8a  // bích thủy
  };

  const state = {
    mounted: false,
    webglAttached: false,
    layers: {
      citadels: true,
      forests: true,
      borders: true,
      siegeVfx: true
    },
    currentSeason: 'spring',
    citadelSpecs: [],     // Logical spec for every city (works in both WebGL & Node QA)
    forestInstances: [],  // 600 deterministic tree transforms
    borderRings: [],      // 3D border loop specs per owned city
    siegedCityIds: new Set(),
    activeSmokeParticles: 0
  };

  let _rootGroup = null;
  let _citadelGroup = null;
  let _forestGroup = null;
  let _borderGroup = null;
  let _siegeGroup = null;
  let _treeCanopyMesh = null;
  let _weatherPoints = null;
  let _weatherSeeds = [];
  let _syncingV68 = false;

  function _initWeatherParticles(THREE) {
    if (_weatherPoints || !THREE) return null;
    const count = 160;
    const positions = new Float32Array(count * 3);
    _weatherSeeds = [];
    const rng = _seededRand(6801);
    for (let i = 0; i < count; i++) {
      const x = (rng() - 0.5) * 140;
      const y = 3 + rng() * 26;
      const z = (rng() - 0.5) * 86;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      _weatherSeeds.push({ x, y, z, spd: 0.7 + rng() * 1.1, drift: rng() * Math.PI * 2 });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color: 0xeef6ff, size: 0.75, transparent: true, opacity: 0.72, depthWrite: false });
    _weatherPoints = new THREE.Points(geo, mat);
    _weatherPoints.visible = false;
    _weatherPoints.frustumCulled = false;
    return _weatherPoints;
  }

  function stepWeatherParticles(timeSec = 0) {
    if (!_weatherPoints) return false;
    const key = _getSeasonKey();
    if (key === 'winter') {
      _weatherPoints.visible = true;
      _weatherPoints.material.color.setHex(0xeef6ff);
      _weatherPoints.material.size = 0.72;
      _weatherPoints.material.opacity = 0.78;
    } else if (key === 'autumn') {
      _weatherPoints.visible = true;
      _weatherPoints.material.color.setHex(0xe89b3c);
      _weatherPoints.material.size = 0.9;
      _weatherPoints.material.opacity = 0.74;
    } else {
      _weatherPoints.visible = false;
      return false;
    }
    const attr = _weatherPoints.geometry && _weatherPoints.geometry.attributes && _weatherPoints.geometry.attributes.position;
    if (!attr) return true;
    const fallRate = key === 'winter' ? 2.6 : 1.7;
    const swayAmp = key === 'winter' ? 1.2 : 2.1;
    for (let i = 0; i < _weatherSeeds.length; i++) {
      const sd = _weatherSeeds[i];
      const y = 2 + (((sd.y - timeSec * fallRate * sd.spd) % 26) + 26) % 26;
      const x = sd.x + Math.sin(timeSec * 0.9 + sd.drift) * swayAmp;
      const z = sd.z + Math.cos(timeSec * 0.7 + sd.drift) * swayAmp * 0.6;
      attr.setXYZ(i, x, y, z);
    }
    attr.needsUpdate = true;
    return true;
  }

  function _seededRand(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function next() {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function _getSeasonKey() {
    if (typeof Campaign !== 'undefined' && typeof Campaign.getSeason === 'function') {
      const sea = Campaign.getSeason();
      if (sea && SEASON_FOLIAGE_PALETTES[sea.id]) return sea.id;
    }
    return state.currentSeason || 'spring';
  }

  function _toWorld(cx, cy) {
    if (typeof TW3KMap3DV59 !== 'undefined' && typeof TW3KMap3DV59.mapToWorld === 'function') {
      const p = TW3KMap3DV59.mapToWorld(cx, cy);
      if (p && Number.isFinite(p.x) && Number.isFinite(p.z)) {
        const y = Number.isFinite(p.y)
          ? p.y
          : (typeof TW3KMap3DV59.estimateElevation === 'function' ? TW3KMap3DV59.estimateElevation(p.x, p.z) : 1.5);
        return { x: p.x, y, z: p.z };
      }
    }
    return { x: ((cx || 500) - 500) * 0.18, y: 1.5, z: ((cy || 300) - 300) * 0.18 };
  }

  // -------------------------------------------------------------------------
  // 1. MULTI-TIER PAGODA CITADELS
  // -------------------------------------------------------------------------
  function buildCitadelSpecs() {
    const cities = (typeof Campaign !== 'undefined' && Array.isArray(Campaign.cities)) ? Campaign.cities : [];
    state.citadelSpecs = cities.map(c => {
      const isCap = Boolean(c.isCapital);
      const pos = _toWorld(c.x, c.y);
      return {
        cityId: c.id,
        name: c.name,
        owner: c.owner || 'BL',
        isCapital: isCap,
        tiers: isCap ? 3 : 2,
        watchtowers: isCap ? 4 : 2,
        hasCurvedEaves: true,
        borderColor: FACTION_BORDER_COLORS[c.owner] || 0x9ca3af,
        pos
      };
    });
    return state.citadelSpecs;
  }

  // -------------------------------------------------------------------------
  // 2. 600 INSTANCED SEASONAL TREES
  // -------------------------------------------------------------------------
  function buildForestSpecs() {
    const rand = _seededRand(68068);
    const cities = (typeof Campaign !== 'undefined' && Array.isArray(Campaign.cities)) ? Campaign.cities : [];
    const list = [];
    for (let i = 0; i < TREE_COUNT; i++) {
      // Cluster around forested valleys & mountain foothills
      let cx = 60 + rand() * 880;
      let cy = 50 + rand() * 500;
      let tooClose = false;
      // Avoid overlapping city centers & labels
      for (const c of cities) {
        const dx = cx - (c.x || 0);
        const dy = cy - (c.y || 0);
        if (dx * dx + dy * dy < 3136) {
          cx = (cx + 68) % 880 + 60;
          cy = (cy + 52) % 490 + 50;
          const dx2 = cx - (c.x || 0);
          const dy2 = cy - (c.y || 0);
          if (dx2 * dx2 + dy2 * dy2 < 3136) {
            tooClose = true;
            break;
          }
        }
      }
      if (tooClose) continue;
      if (cities.some((c) => {
        const dx = cx - (c.x || 0);
        const dy = cy - (c.y || 0);
        return dx * dx + dy * dy < 3136;
      })) continue;
      const pos = _toWorld(cx, cy);
      list.push({
        id: list.length,
        x: pos.x,
        y: pos.y,
        z: pos.z,
        scale: 0.55 + rand() * 0.45,
        rotY: rand() * Math.PI * 2,
        isAccent: (i % 5 === 0)
      });
    }
    state.forestInstances = list;
    return list;
  }

  // -------------------------------------------------------------------------
  // 3. 3D FACTION TERRITORY BORDERS
  // -------------------------------------------------------------------------
  function buildBorderSpecs() {
    const cities = (typeof Campaign !== 'undefined' && Array.isArray(Campaign.cities)) ? Campaign.cities : [];
    state.borderRings = cities.map(c => {
      const pos = _toWorld(c.x, c.y);
      const radius = c.isCapital ? 12.5 : 9.2;
      const segments = 24;
      const points = [];
      for (let i = 0; i < segments; i++) {
        const ang = (i / segments) * Math.PI * 2;
        const wobble = 1.0 + 0.08 * Math.sin(ang * 3 + (c.x || 1));
        points.push({
          x: Math.round((pos.x + Math.cos(ang) * radius * wobble) * 100) / 100,
          y: pos.y + 0.35,
          z: Math.round((pos.z + Math.sin(ang) * radius * wobble) * 100) / 100
        });
      }
      return {
        cityId: c.id,
        owner: c.owner || 'BL',
        color: FACTION_BORDER_COLORS[c.owner] || 0xf3e8d0,
        radius,
        center: { x: pos.x, y: pos.y + 0.25, z: pos.z },
        points: points.map(p => ({ x: p.x, y: pos.y + 0.75, z: p.z }))
      };
    });
    return state.borderRings;
  }

  // -------------------------------------------------------------------------
  // 4. SIEGE FIRE & SMOKE VFX + ARMY STANCE INDICATORS
  // -------------------------------------------------------------------------
  function setCitySiegeState(cityId, underSiege) {
    if (!cityId) return false;
    if (underSiege) state.siegedCityIds.add(cityId);
    else state.siegedCityIds.delete(cityId);
    state.activeSmokeParticles = state.siegedCityIds.size * 24;
    rebuildThreeSceneLayers();
    return state.siegedCityIds.has(cityId);
  }

  function getArmyMapBadges() {
    if (typeof Campaign === 'undefined' || !Array.isArray(Campaign.armies)) return [];
    return Campaign.armies.map(a => {
      const stance = a.stanceV64 || 'normal';
      const prop = stance === 'encampment' ? 'camp_palisade'
        : stance === 'ambush' ? 'stealth_mist'
        : stance === 'raiding' ? 'raid_torch'
        : stance === 'forced_march' ? 'dust_plume'
        : 'banner_standard';
      return { armyId: a.id, faction: a.faction, stance, mapProp: prop };
    });
  }

  // -------------------------------------------------------------------------
  // 5. THREE.JS WEBGL2 SCENE BUILDER (SAFE IN BOTH BROWSER & HEADLESS NODE)
  // -------------------------------------------------------------------------
  function rebuildThreeSceneLayers() {
    if (typeof window === 'undefined' || !window.THREE) return false;
    const THREE = window.THREE;
    const scene = (typeof TW3KMap3DV59 !== 'undefined' && typeof TW3KMap3DV59.getScene === 'function')
      ? TW3KMap3DV59.getScene()
      : null;
    if (!scene) return false;

    if (_rootGroup) {
      scene.remove(_rootGroup);
    }
    _rootGroup = new THREE.Group();
    _rootGroup.name = 'TW3K_LivingMap3D_v68';

    // A. Multi-Tier Pagoda Citadels
    _citadelGroup = new THREE.Group();
    _citadelGroup.visible = state.layers.citadels;
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x7c7265, roughness: 0.85 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x3b2f2a, roughness: 0.6, metalness: 0.15 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.35, metalness: 0.7 });

    for (const spec of state.citadelSpecs) {
      const g = new THREE.Group();
      g.position.set(spec.pos.x, spec.pos.y, spec.pos.z);

      // Curtain wall square base
      const baseSize = spec.isCapital ? 4.2 : 3.0;
      const baseWall = new THREE.Mesh(new THREE.BoxGeometry(baseSize, 1.3, baseSize), wallMat);
      baseWall.position.y = 0.65;
      g.add(baseWall);

      // Multi-tier pagoda with flared curved eaves (cone frustum)
      for (let t = 0; t < spec.tiers; t++) {
        const w = (spec.isCapital ? 2.4 : 1.8) * Math.pow(0.76, t);
        const yBase = 1.3 + t * 1.15;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, 0.8, w), wallMat);
        body.position.y = yBase + 0.4;
        g.add(body);

        const eave = new THREE.Mesh(new THREE.ConeGeometry(w * 0.95, 0.55, 4), roofMat);
        eave.rotation.y = Math.PI / 4;
        eave.position.y = yBase + 0.95;
        g.add(eave);
      }

      // Corner watchtowers for capitals
      if (spec.isCapital) {
        const off = baseSize * 0.48;
        for (const [ox, oz] of [[-off, -off], [off, -off], [-off, off], [off, off]]) {
          const tw = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.9, 0.65), wallMat);
          tw.position.set(ox, 0.95, oz);
          g.add(tw);
          const tr = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.45, 4), roofMat);
          tr.rotation.y = Math.PI / 4;
          tr.position.set(ox, 2.05, oz);
          g.add(tr);
        }
        // Golden imperial finial
        const fin = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), goldMat);
        fin.position.y = 1.3 + spec.tiers * 1.15 + 0.2;
        g.add(fin);
      }

      _citadelGroup.add(g);
    }
    _rootGroup.add(_citadelGroup);

    // B. Instanced Seasonal Trees (1 draw call for canopies + 1 for trunks)
    _forestGroup = new THREE.Group();
    _forestGroup.visible = state.layers.forests;
    const pal = SEASON_FOLIAGE_PALETTES[state.currentSeason] || SEASON_FOLIAGE_PALETTES.spring;
    const trunkGeo = new THREE.CylinderGeometry(0.055, 0.085, 0.48, 5);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3621, roughness: 0.92 });
    const canopyGeo = new THREE.ConeGeometry(0.38, 0.92, 6);
    const canopyMat = new THREE.MeshStandardMaterial({ color: pal.primary, roughness: 0.92 });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, state.forestInstances.length);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, state.forestInstances.length);
    const dummy = new THREE.Object3D();
    const colorObj = new THREE.Color();

    state.forestInstances.forEach((tr, i) => {
      dummy.position.set(tr.x, tr.y + 0.24 * tr.scale, tr.z);
      dummy.rotation.set(0, tr.rotY, 0);
      dummy.scale.setScalar(tr.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tr.x, tr.y + 0.72 * tr.scale, tr.z);
      dummy.updateMatrix();
      canopies.setMatrixAt(i, dummy.matrix);
      colorObj.setHex(tr.isAccent ? pal.accent : pal.primary);
      canopies.setColorAt(i, colorObj);
    });
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
    _treeCanopyMesh = canopies;
    _forestGroup.add(trunks, canopies);
    _rootGroup.add(_forestGroup);

    // C. Voronoi Borders are now rendered directly inside the 3D terrain fragment shader
    // (keep _borderGroup empty so no circular TubeGeometry/LineLoop rings overlap)
    _borderGroup = new THREE.Group();
    _borderGroup.visible = state.layers.borders;
    _rootGroup.add(_borderGroup);
    if (typeof TW3KMap3DV59 !== 'undefined' && typeof TW3KMap3DV59.updateBorderTexture === 'function') {
      TW3KMap3DV59.updateBorderTexture();
    }

    // D. Siege Fire & Rising Smoke Columns
    _siegeGroup = new THREE.Group();
    _siegeGroup.visible = state.layers.siegeVfx;
    const fireMat = new THREE.MeshBasicMaterial({ color: 0xff6b00, transparent: true, opacity: 0.85 });
    const smokeMat = new THREE.MeshBasicMaterial({ color: 0x374151, transparent: true, opacity: 0.55 });
    for (const cid of state.siegedCityIds) {
      const spec = state.citadelSpecs.find(s => s.cityId === cid);
      if (!spec) continue;
      for (let k = 0; k < 6; k++) {
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.3, 6), fireMat);
        flame.position.set(spec.pos.x + Math.cos(k) * 1.4, spec.pos.y + 1.8, spec.pos.z + Math.sin(k) * 1.4);
        _siegeGroup.add(flame);

        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.55 + k * 0.08, 6, 6), smokeMat);
        puff.position.set(spec.pos.x + Math.cos(k) * 1.0, spec.pos.y + 3.0 + k * 0.7, spec.pos.z + Math.sin(k) * 1.0);
        _siegeGroup.add(puff);
      }
    }
    _rootGroup.add(_siegeGroup);

    const wPts = _initWeatherParticles(THREE);
    if (wPts) {
      _rootGroup.add(wPts);
      stepWeatherParticles(0);
    }

    scene.add(_rootGroup);
    state.webglAttached = true;
    return true;
  }

  function syncSeasonFoliage(seasonOverride) {
    const key = (seasonOverride && SEASON_FOLIAGE_PALETTES[seasonOverride]) ? seasonOverride : _getSeasonKey();
    state.currentSeason = key;
    if (_treeCanopyMesh && typeof window !== 'undefined' && window.THREE) {
      const pal = SEASON_FOLIAGE_PALETTES[key];
      const colorObj = new window.THREE.Color();
      state.forestInstances.forEach((tr, i) => {
        colorObj.setHex(tr.isAccent ? pal.accent : pal.primary);
        _treeCanopyMesh.setColorAt(i, colorObj);
      });
      if (_treeCanopyMesh.instanceColor) _treeCanopyMesh.instanceColor.needsUpdate = true;
    }
    stepWeatherParticles(0);
    return SEASON_FOLIAGE_PALETTES[key];
  }

  function toggleLayer(layerName) {
    if (!(layerName in state.layers)) return false;
    state.layers[layerName] = !state.layers[layerName];
    if (_citadelGroup) _citadelGroup.visible = state.layers.citadels;
    if (_forestGroup) _forestGroup.visible = state.layers.forests;
    if (_borderGroup) _borderGroup.visible = state.layers.borders;
    if (layerName === 'borders' && typeof TW3KMap3DV59 !== 'undefined' && typeof TW3KMap3DV59.setBorderOpacity === 'function') {
      TW3KMap3DV59.setBorderOpacity(state.layers.borders ? 1.0 : 0.0);
    }
    if (_siegeGroup) _siegeGroup.visible = state.layers.siegeVfx;
    renderLayersBar();
    return state.layers[layerName];
  }

  function renderLayersBar() {
    const bar = document.getElementById('tw3kV68MapLayersBar');
    if (!bar) return;
    bar.classList.remove('hidden');
    const items = [
      ['citadels', 'Thành Mái Cong'],
      ['forests', 'Rừng 4 Mùa'],
      ['borders', 'Biên Giới 3D'],
      ['siegeVfx', 'Khói Lửa Vây Thành']
    ];
    bar.innerHTML = `
      <div class="v68-bar-title">Lớp Bản Đồ 3D</div>
      ${items.map(([k, lbl]) => `
        <button type="button" class="v68-layer-btn ${state.layers[k] ? 'on' : ''}" data-v68-layer="${k}">
          <span>${lbl}</span><span>${state.layers[k] ? 'BẬT' : 'TẮT'}</span>
        </button>
      `).join('')}
    `;
    bar.querySelectorAll('[data-v68-layer]').forEach(btn => {
      btn.addEventListener('click', () => toggleLayer(btn.getAttribute('data-v68-layer')));
    });
  }

  function buildVoronoiBorderCanvas(width = 512, height = 308) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx || typeof ctx.createImageData !== 'function') return canvas;

    const img = ctx.createImageData(width, height);
    const data = img.data;
    const cities = (typeof Campaign !== 'undefined' && Array.isArray(Campaign.cities)) ? Campaign.cities : [];
    if (!cities.length) {
      ctx.putImageData(img, 0, 0);
      return canvas;
    }

    const fw = (typeof FIELD_W !== 'undefined' && FIELD_W > 0) ? FIELD_W : 1100;
    const fh = (typeof FIELD_H !== 'undefined' && FIELD_H > 0) ? FIELD_H : 640;

    const facIds = [];
    const facIndex = {};
    const facRgb = [];
    const nodes = cities.map((c) => {
      const fid = c.owner || 'BL';
      if (facIndex[fid] === undefined) {
        facIndex[fid] = facIds.length;
        facIds.push(fid);
        const hex = FACTION_BORDER_COLORS[fid] ?? 0x8f826a;
        facRgb.push([(hex >> 16) & 255, (hex >> 8) & 255, hex & 255]);
      }
      return {
        x: c.x || 0,
        y: c.y || 0,
        fac: facIndex[fid],
        weight: c.isCapital ? 0.90 : 1.0
      };
    });

    const n = width * height;
    const ownerGrid = new Int16Array(n);
    ownerGrid.fill(-1);
    const maxR2 = 215 * 215;

    const padX0 = width * 0.045;
    const padX1 = width * 0.955;
    const padY0 = height * 0.055;
    const padY1 = height * 0.945;

    for (let py = 0; py < height; py++) {
      const ny = py / height;
      const my = ((py + 0.5) / height) * fh;
      const rowOff = py * width;
      for (let px = 0; px < width; px++) {
        if (px < padX0 || px > padX1 || py < padY0 || py > padY1) continue;
        const nx = px / width;
        if (nx > 0.88 && ny > 0.22) continue;
        const mx = ((px + 0.5) / width) * fw;
        let bestD2 = maxR2;
        let bestFac = -1;
        for (let k = 0; k < nodes.length; k++) {
          const nd = nodes[k];
          const dx = mx - nd.x;
          const dy = my - nd.y;
          const rawD2 = dx * dx + dy * dy;
          if (rawD2 > maxR2) continue;
          const wD2 = rawD2 * nd.weight * nd.weight;
          if (wD2 < bestD2) {
            bestD2 = wD2;
            bestFac = nd.fac;
          }
        }
        ownerGrid[rowOff + px] = bestFac;
      }
    }

    const MAX_DIST = 9;
    const dist = new Uint8Array(n);
    dist.fill(255);
    const q = new Int32Array(n);
    let qHead = 0;
    let qTail = 0;

    for (let py = 1; py < height - 1; py++) {
      const rowOff = py * width;
      for (let px = 1; px < width - 1; px++) {
        const idx = rowOff + px;
        const o = ownerGrid[idx];
        if (o < 0) continue;
        if (
          ownerGrid[idx - 1] !== o ||
          ownerGrid[idx + 1] !== o ||
          ownerGrid[idx - width] !== o ||
          ownerGrid[idx + width] !== o
        ) {
          dist[idx] = 0;
          q[qTail++] = idx;
        }
      }
    }

    while (qHead < qTail) {
      const idx = q[qHead++];
      const d = dist[idx];
      if (d >= MAX_DIST) continue;
      const o = ownerGrid[idx];
      const px = idx % width;
      const py = (idx - px) / width;
      const nextD = d + 1;
      if (px > 0) {
        const ni = idx - 1;
        if (ownerGrid[ni] === o && dist[ni] > nextD) { dist[ni] = nextD; q[qTail++] = ni; }
      }
      if (px < width - 1) {
        const ni = idx + 1;
        if (ownerGrid[ni] === o && dist[ni] > nextD) { dist[ni] = nextD; q[qTail++] = ni; }
      }
      if (py > 0) {
        const ni = idx - width;
        if (ownerGrid[ni] === o && dist[ni] > nextD) { dist[ni] = nextD; q[qTail++] = ni; }
      }
      if (py < height - 1) {
        const ni = idx + width;
        if (ownerGrid[ni] === o && dist[ni] > nextD) { dist[ni] = nextD; q[qTail++] = ni; }
      }
    }

    for (let i = 0; i < n; i++) {
      const o = ownerGrid[i];
      if (o < 0) continue;
      const d = dist[i];
      if (d > MAX_DIST) continue;
      const p = i * 4;
      const rgb = facRgb[o];
      if (d <= 0) {
        data[p] = 24;
        data[p + 1] = 18;
        data[p + 2] = 14;
        data[p + 3] = 210;
      } else if (d <= 2) {
        data[p] = rgb[0];
        data[p + 1] = rgb[1];
        data[p + 2] = rgb[2];
        data[p + 3] = 225;
      } else {
        const t = 1 - (d - 2) / 7;
        data[p] = rgb[0];
        data[p + 1] = rgb[1];
        data[p + 2] = rgb[2];
        data[p + 3] = Math.round(32 * Math.max(0, t));
      }
    }

    ctx.putImageData(img, 0, 0);
    return canvas;
  }

  function refreshBorders() {
    buildBorderSpecs();
    if (typeof TW3KMap3DV59 !== 'undefined' && typeof TW3KMap3DV59.updateBorderTexture === 'function') {
      TW3KMap3DV59.updateBorderTexture();
    }
    return state.borderRings;
  }

  function refreshAll() {
    if (_syncingV68) return getState();
    _syncingV68 = true;
    try {
      buildCitadelSpecs();
      if (!state.forestInstances.length) buildForestSpecs();
      buildBorderSpecs();
      syncSeasonFoliage();
      rebuildThreeSceneLayers();
      renderLayersBar();
      return getState();
    } finally {
      _syncingV68 = false;
    }
  }

  function hookCampaign() {
    if (typeof Campaign !== 'undefined') {
      if (!Campaign.__v68Hooked) {
        Campaign.__v68Hooked = true;
        if (typeof Campaign.endTurn === 'function') {
          const origEnd = Campaign.endTurn.bind(Campaign);
          Campaign.endTurn = function patchedEndTurnV68(...args) {
            const res = origEnd(...args);
            refreshAll();
            return res;
          };
        }
      }
      if (!Campaign.__v68StartHooked && typeof Campaign.startNewCampaign === 'function') {
        Campaign.__v68StartHooked = true;
        const origStart = Campaign.startNewCampaign.bind(Campaign);
        Campaign.startNewCampaign = function patchedStartNewCampaignV68(...args) {
          const res = origStart(...args);
          refreshAll();
          return res;
        };
      }
      if (!Campaign.__v68BattleHooked && typeof Campaign.applyBattleOutcome === 'function') {
        Campaign.__v68BattleHooked = true;
        const origOutcome = Campaign.applyBattleOutcome.bind(Campaign);
        Campaign.applyBattleOutcome = function patchedApplyOutcomeV68(...args) {
          const res = origOutcome(...args);
          refreshBorders();
          return res;
        };
      }
    }
    if (typeof TW3KMap3DV59 !== 'undefined' && !TW3KMap3DV59.__v68SyncHooked && typeof TW3KMap3DV59.syncEntities3D === 'function') {
      TW3KMap3DV59.__v68SyncHooked = true;
      const origSync3D = TW3KMap3DV59.syncEntities3D.bind(TW3KMap3DV59);
      TW3KMap3DV59.syncEntities3D = function patchedSyncEntitiesV68(...args) {
        const res = origSync3D(...args);
        if (!_syncingV68) {
          _syncingV68 = true;
          try { refreshBorders(); } finally { _syncingV68 = false; }
        }
        return res;
      };
    }
  }

  function mount() {
    state.mounted = true;
    hookCampaign();
    refreshAll();
    return getState();
  }

  function getState() {
    return {
      version: VERSION,
      mounted: state.mounted,
      webglAttached: state.webglAttached,
      layers: { ...state.layers },
      currentSeason: state.currentSeason,
      seasonPalette: SEASON_FOLIAGE_PALETTES[state.currentSeason] || SEASON_FOLIAGE_PALETTES.spring,
      citadelsCount: state.citadelSpecs.length,
      capitalCitadelsCount: state.citadelSpecs.filter(c => c.isCapital).length,
      treesCount: state.forestInstances.length,
      borderRingsCount: state.borderRings.length,
      siegedCitiesCount: state.siegedCityIds.size,
      activeSmokeParticles: state.activeSmokeParticles
    };
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    window.addEventListener('tw3k:three-ready', () => setTimeout(() => mount(), 160));
    window.addEventListener('DOMContentLoaded', () => setTimeout(() => mount(), 220));
  }

  return {
    VERSION,
    MICRO_ALLOWED,
    TREE_COUNT,
    SEASON_FOLIAGE_PALETTES,
    FACTION_BORDER_COLORS,
    buildVoronoiBorderCanvas,
    refreshBorders,
    mount,
    refreshAll,
    syncSeasonFoliage,
    stepWeatherParticles,
    setCitySiegeState,
    getArmyMapBadges,
    toggleLayer,
    getState
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KLivingMap3DV68 = TW3KLivingMap3DV68;
}
