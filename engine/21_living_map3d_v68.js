// =========================================================================
// PHASE 68 (v68.0): LIVING 3D CAMPAIGN MAP OVERHAUL (WebGL2 THREE.JS)
// - Multi-tier curved-eave Pagoda Citadels (Capitals 3-tier + 4 watchtowers)
// - 600 Instanced Seasonal Trees (Spring / Summer / Autumn / Winter)
// - Dynamic 3D Faction Territory Borders
// - Siege Fire & Rising Smoke VFX + Army Stance v64 Indicators
// =========================================================================

const TW3KLivingMap3DV68 = (function createLivingMap3DV68() {
  const VERSION = '68.0';
  const TREE_COUNT = 360;

  const SEASON_FOLIAGE_PALETTES = {
    spring: { primary: 0x4f7858, accent: 0xc98a96, label: 'Xuân (Tùng Xanh & Hoa Mai)' },
    summer: { primary: 0x355c42, accent: 0x476e52, label: 'Hạ (Rừng Thẳm Um Tùm)' },
    autumn: { primary: 0x9c5a36, accent: 0xb88b44, label: 'Thu (Lá Phong Đỏ & Vàng)' },
    winter: { primary: 0x485f58, accent: 0xb8c4c2, label: 'Đông (Tùng Tuyết Phủ Trắng)' }
  };

  const FACTION_BORDER_COLORS = {
    BL: 0xdc2626,
    BM: 0x2563eb,
    LD: 0xd97706,
    TS: 0x0d9488,
    DV: 0x7c3aed,
    TT: 0x16a34a,
    ND: 0xdb2777,
    BH: 0x475569,
    DN: 0xb45309,
    HS: 0x0284c7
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
        color: FACTION_BORDER_COLORS[c.owner] || 0xd1d5db,
        points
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

    // C. 3D Faction Territory Borders
    _borderGroup = new THREE.Group();
    _borderGroup.visible = state.layers.borders;
    for (const ring of state.borderRings) {
      const pts = ring.points.map(p => new THREE.Vector3(p.x, p.y, p.z));
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color: ring.color, transparent: true, opacity: 0.85 });
      const loop = new THREE.LineLoop(geo, mat);
      _borderGroup.add(loop);
    }
    _rootGroup.add(_borderGroup);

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
    return SEASON_FOLIAGE_PALETTES[key];
  }

  function toggleLayer(layerName) {
    if (!(layerName in state.layers)) return false;
    state.layers[layerName] = !state.layers[layerName];
    if (_citadelGroup) _citadelGroup.visible = state.layers.citadels;
    if (_forestGroup) _forestGroup.visible = state.layers.forests;
    if (_borderGroup) _borderGroup.visible = state.layers.borders;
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
      <div class="v68-bar-title">Lớp Bản Đồ 3D (v68)</div>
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

  function refreshAll() {
    buildCitadelSpecs();
    if (!state.forestInstances.length) buildForestSpecs();
    buildBorderSpecs();
    syncSeasonFoliage();
    rebuildThreeSceneLayers();
    renderLayersBar();
    return getState();
  }

  function hookCampaign() {
    if (typeof Campaign === 'undefined') return;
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
    TREE_COUNT,
    SEASON_FOLIAGE_PALETTES,
    FACTION_BORDER_COLORS,
    mount,
    refreshAll,
    syncSeasonFoliage,
    setCitySiegeState,
    getArmyMapBadges,
    toggleLayer,
    getState
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KLivingMap3DV68 = TW3KLivingMap3DV68;
}
