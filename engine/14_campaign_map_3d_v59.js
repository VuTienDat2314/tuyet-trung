// =========================================================================
// PHASE 59 (v59.0): THREE.JS WEBGL2 3D CAMPAIGN MAP ENGINE
// - 4K Albedo + 2K Heightmap / Normal / Biome Splatmap PBR Terrain
// - Custom GLSL 4-Season Shader (Spring, Summer, Autumn, Winter Snowline)
// - Animated Water Ripples & Sumi-e Ink-Cloud Fog of War
// - 3D Pagoda Citadels, 3D Army Figurines & Waving Banners, Supply Roads
// - Smooth TW:3K Strategy Camera (Pan / Zoom-to-Pitch / Yaw / Raycast Pick)
// =========================================================================

const TW3KMap3DV59 = (function createTw3kMap3DV59() {
  const ASSETS_4K = {
    albedo:    './assets/map3d/albedo_4k.webp',
    heightmap: './assets/map3d/heightmap_4k.png',
    normal:    './assets/map3d/normal_4k.webp',
    splatmap:  './assets/map3d/splatmap_4k.webp',
  };

  const VENDOR_FILES = [
    './vendor/three.module.min.js',
    './vendor/three.core.min.js',
  ];

  const WORLD_W = 110;
  const WORLD_H = 64;
  const MAX_ELEV = 9.5;
  const MAX_VISION = 24;

  const SEASON_INDEX = { spring: 0, summer: 1, autumn: 2, winter: 3, harvest: 2 };

  const TERRAIN_VS = `
    uniform sampler2D uHeightMap;
    uniform float uMaxElev;
    varying vec2 vUv;
    varying vec3 vWorldPos;
    varying float vElev;

    void main() {
      vUv = uv;
      float h = texture2D(uHeightMap, uv).r;
      vElev = h;
      vec3 displaced = position;
      displaced.z += h * uMaxElev;
      vec4 wp = modelMatrix * vec4(displaced, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;

  const TERRAIN_FS = `
    precision highp float;
    uniform sampler2D uAlbedoMap;
    uniform sampler2D uNormalMap;
    uniform sampler2D uSplatMap;
    uniform sampler2D uBorderTex;
    uniform float uBorderOpacity;
    uniform float uTime;
    uniform float uSeason;      // 0: Spring, 1: Summer, 2: Autumn, 3: Winter
    uniform float uFogEnabled;
    uniform int uVisionCount;
    uniform vec3 uVisionNodes[24]; // x, z, radius

    varying vec2 vUv;
    varying vec3 vWorldPos;
    varying float vElev;

    // Lightweight Sumi-e ink cloud hash & fBm for Fog of War
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float noise2(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      for (int i = 0; i < 4; i++) {
        v += a * noise2(p);
        p *= 2.04;
        a *= 0.5;
      }
      return v;
    }

    void main() {
      vec3 albedo = texture2D(uAlbedoMap, vUv).rgb;
      vec3 nTex = texture2D(uNormalMap, vUv).xyz * 2.0 - 1.0;
      vec4 splat = texture2D(uSplatMap, vUv); // R=snow, G=forest, B=water, A=ridge

      // Normal in world orientation
      vec3 N = normalize(vec3(nTex.x, nTex.z, -nTex.y));
      vec3 sunDir = normalize(vec3(-0.55, 0.72, 0.42));
      float ndl = max(dot(N, sunDir), 0.0);

      // 4-Season Color Grading & Dynamic Snowline
      vec3 col = albedo;
      vec3 sunCol = vec3(1.04, 1.00, 0.94);

      if (uSeason < 0.5) {
        // SPRING: fresh jade valleys + crisp morning light
        col = mix(col, col * vec3(0.95, 1.06, 0.98), splat.g * 0.42);
        sunCol = vec3(1.02, 1.03, 0.98);
      } else if (uSeason < 1.5) {
        // SUMMER: warm golden sunlight + lush contrast
        col = mix(col, col * vec3(1.05, 1.04, 0.92), 0.30);
        sunCol = vec3(1.10, 1.02, 0.88);
      } else if (uSeason < 2.5) {
        // AUTUMN: burnished amber-ochre foliage
        vec3 autumnTint = vec3(1.18, 0.84, 0.54);
        col = mix(col, col * autumnTint, splat.g * 0.65);
        sunCol = vec3(1.08, 0.92, 0.76);
      } else {
        // WINTER (Đãi Tuyết): descending snowline from Northern peaks
        float snowLine = smoothstep(0.24, 0.62, vElev + splat.r * 0.45 + (1.0 - vUv.y) * 0.14);
        vec3 snowCol = vec3(0.90, 0.93, 0.97);
        col = mix(col, snowCol, snowLine * 0.78 * (1.0 - splat.b));
        col *= vec3(0.92, 0.96, 1.05);
        sunCol = vec3(0.88, 0.95, 1.08);
      }

      // Animated water shimmer on rivers & eastern sea
      if (splat.b > 0.18) {
        float wave = sin(vWorldPos.x * 1.4 + uTime * 1.8) * cos(vWorldPos.z * 1.6 - uTime * 1.4);
        float spec = smoothstep(0.45, 0.95, wave * 0.5 + 0.5) * splat.b;
        col = mix(col, vec3(0.48, 0.72, 0.76), splat.b * 0.22);
        col += vec3(0.18, 0.24, 0.26) * spec;
      }

      // Directional sunlight + warm parchment ambient
      vec3 lit = col * (0.58 + 0.52 * ndl) * sunCol;

      // Subtle ink-wash elevation mist on high peaks
      float peakMist = smoothstep(0.72, 0.98, vElev) * 0.18;
      lit = mix(lit, vec3(0.92, 0.90, 0.86), peakMist);

      // Voronoi Nation Borders draped seamlessly over terrain (masked off oceans/rivers)
      vec4 bCol = texture2D(uBorderTex, vec2(vUv.x, 1.0 - vUv.y));
      float waterMask = 1.0 - smoothstep(0.18, 0.36, splat.b);
      lit = mix(lit, bCol.rgb, bCol.a * uBorderOpacity * waterMask);

      // Sumi-e Ink-Cloud Fog of War
      if (uFogEnabled > 0.5 && uVisionCount > 0) {
        float vis = 0.0;
        for (int i = 0; i < 24; i++) {
          if (i >= uVisionCount) break;
          float d = distance(vWorldPos.xz, uVisionNodes[i].xy);
          float r = max(uVisionNodes[i].z, 1.0);
          vis = max(vis, 1.0 - smoothstep(r * 0.62, r * 1.18, d));
        }
        float cloud = fbm(vWorldPos.xz * 0.095 + vec2(uTime * 0.06, -uTime * 0.04));
        vec3 inkFog = mix(vec3(0.16, 0.15, 0.14), vec3(0.76, 0.73, 0.66), smoothstep(0.32, 0.74, cloud));
        float fogAmt = (1.0 - vis) * (0.52 + 0.26 * cloud);
        lit = mix(lit, inkFog, clamp(fogAmt, 0.0, 0.74));
      }

      gl_FragColor = vec4(lit, 1.0);
    }
  `;

  let _enabled = true;
  let _mounted = false;
  let _webglReady = false;
  let _fogEnabled = true;
  let _renderer = null;
  let _scene = null;
  let _camera = null;
  let _terrainMesh = null;
  let _terrainUniforms = null;
  let _borderTex = null;
  let _borderOpacity = 1.0;
  let _cityMeshes = [];
  let _minorMeshes = [];
  let _armyMeshes = [];
  let _cityLabelEls = new Map();
  let _minorLabelEls = new Map();
  let _armyLabelEls = new Map();
  let _initializing = false;
  let _roadGroup = null;
  let _previewLine = null;
  let _previewCone = null;
  let _lastHoverAt = 0;
  let _animId = 0;
  let _clock = null;

  function clearMarchPreview() {
    if (_previewLine && _scene) { _scene.remove(_previewLine); _previewLine.geometry?.dispose?.(); _previewLine = null; }
    if (_previewCone && _scene) { _scene.remove(_previewCone); _previewCone.geometry?.dispose?.(); _previewCone = null; }
  }

  function updateMarchPreview(originPos, targetPos, isHostile = false) {
    if (!_scene || typeof window === 'undefined' || !window.THREE || !originPos || !targetPos) return false;
    clearMarchPreview();
    const THREE = window.THREE;
    const col = isHostile ? 0xdc2626 : 0x10b981;
    const midX = (originPos.x + targetPos.x) * 0.5;
    const midZ = (originPos.z + targetPos.z) * 0.5;
    const midY = Math.max(originPos.y, targetPos.y) + 4.2;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(originPos.x, originPos.y + 1.4, originPos.z),
      new THREE.Vector3(midX, midY, midZ),
      new THREE.Vector3(targetPos.x, targetPos.y + 1.4, targetPos.z)
    );
    const pts = curve.getPoints(24);
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineDashedMaterial({ color: col, dashSize: 1.4, gapSize: 0.75, transparent: true, opacity: 0.92 });
    _previewLine = new THREE.Line(geo, mat);
    _previewLine.computeLineDistances();
    _scene.add(_previewLine);

    _previewCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.65, 1.8, 8),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 })
    );
    _previewCone.position.set(targetPos.x, targetPos.y + 2.6, targetPos.z);
    _previewCone.rotation.x = Math.PI;
    _scene.add(_previewCone);
    return true;
  }

  // Strategy Camera State (TW:3K angled view)
  const _camState = {
    targetX: 0,
    targetZ: 2,
    distance: 58,
    pitch: 0.86,     // radians (~49 deg)
    yaw: 0.0,
    minDist: 24,
    maxDist: 84,
    dragging: false,
    lastX: 0,
    lastY: 0,
    downX: 0,
    downY: 0,
  };

  function getFactionColor(fid) {
    if (fid === 'REBEL') return '#991b1b';
    if (typeof Campaign !== 'undefined' && typeof Campaign.getFactionInfo === 'function') {
      const info = Campaign.getFactionInfo(fid, Campaign.eraId);
      if (info && info.color) return info.color;
    }
    if (typeof FACTIONS !== 'undefined' && FACTIONS[fid] && FACTIONS[fid].color) {
      return FACTIONS[fid].color;
    }
    return '#b91c1c';
  }

  function mapToWorld(cx, cy) {
    const fw = (typeof FIELD_W !== 'undefined') ? FIELD_W : 1100;
    const fh = (typeof FIELD_H !== 'undefined') ? FIELD_H : 640;
    const wx = ((cx / fw) - 0.5) * WORLD_W;
    const wz = ((cy / fh) - 0.5) * WORLD_H;
    return { x: wx, y: estimateElevation(wx, wz), z: wz };
  }

  function estimateElevation(wx, wz) {
    // Analytic approximation matching the northwest alpine bias when CPU height lookup is needed
    const nx = (wx / WORLD_W) + 0.5;
    const nz = (wz / WORLD_H) + 0.5;
    const nw = Math.max(0, 1.0 - (nx * 0.85 + nz * 0.72));
    return 1.2 + nw * 3.8;
  }

  function getSeasonUniformValue() {
    const sObj = (typeof Campaign !== 'undefined' && typeof Campaign.getSeason === 'function')
      ? Campaign.getSeason()
      : { id: 'spring' };
    return SEASON_INDEX[sObj?.id] ?? 0;
  }

  function resolveArmyXY(a) {
    if (typeof a.x === 'number' && typeof a.y === 'number' && Number.isFinite(a.x) && Number.isFinite(a.y)) {
      return { x: a.x, y: a.y };
    }
    const cities = (typeof Campaign !== 'undefined' && Array.isArray(Campaign.cities)) ? Campaign.cities : [];
    const c = cities.find((ct) => ct.id === a.cityId || ct.id === a.atCityId) || cities[0];
    return c ? { x: c.x + 14, y: c.y + 10 } : { x: 550, y: 320 };
  }

  function computeVisionNodes() {
    const nodes = [];
    if (typeof Campaign === 'undefined') return nodes;
    const pf = Campaign.playerFaction || 'BL';
    if (Array.isArray(Campaign.cities)) {
      Campaign.cities.forEach((c) => {
        if (c.owner === pf) {
          const w = mapToWorld(c.x, c.y);
          nodes.push({ x: w.x, z: w.z, r: 22.0, type: 'city', id: c.id });
        }
      });
    }
    if (Array.isArray(Campaign.armies)) {
      Campaign.armies.forEach((a) => {
        if (a.faction === pf) {
          const xy = resolveArmyXY(a);
          const w = mapToWorld(xy.x, xy.y);
          nodes.push({ x: w.x, z: w.z, r: 18.0, type: 'army', id: a.id });
        }
      });
    }
    return nodes.slice(0, MAX_VISION);
  }

  function updateCameraTransform() {
    if (!_camera) return;
    _camState.distance = Math.max(_camState.minDist, Math.min(_camState.maxDist, _camState.distance));
    _camState.targetX = Math.max(-WORLD_W * 0.44, Math.min(WORLD_W * 0.44, _camState.targetX));
    _camState.targetZ = Math.max(-WORLD_H * 0.44, Math.min(WORLD_H * 0.44, _camState.targetZ));
    // Zoom-to-pitch curve like TW:3K (closer zoom tilts lower toward horizon)
    const zoomT = (_camState.distance - _camState.minDist) / (_camState.maxDist - _camState.minDist);
    _camState.pitch = 0.56 + zoomT * 0.56;

    const horiz = Math.cos(_camState.pitch) * _camState.distance;
    const vert  = Math.sin(_camState.pitch) * _camState.distance;
    _camera.position.set(
      _camState.targetX + Math.sin(_camState.yaw) * horiz,
      vert,
      _camState.targetZ + Math.cos(_camState.yaw) * horiz
    );
    _camera.lookAt(_camState.targetX, 1.5, _camState.targetZ);
  }

  function buildCity3DMesh(THREE, city) {
    const group = new THREE.Group();
    const fCol = new THREE.Color(getFactionColor(city.owner));

    // Stone plinth & ramparts
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6b6256, roughness: 0.85, metalness: 0.08 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 2.6), stoneMat);
    base.position.y = 0.35;
    group.add(base);

    // Tiered Chinese pagoda tower
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xd8cdb8, roughness: 0.72 });
    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 1.4), wallMat);
    tower.position.y = 1.25;
    group.add(tower);

    // Curved lacquer roof eave
    const roofMat = new THREE.MeshStandardMaterial({ color: fCol, roughness: 0.42, metalness: 0.25 });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.95, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.25;
    group.add(roof);

    // Faction war banner pole
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.6, 6), new THREE.MeshStandardMaterial({ color: 0xc9a24b, metalness: 0.6 }));
    pole.position.set(1.0, 2.0, 0.8);
    group.add(pole);

    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.68), new THREE.MeshBasicMaterial({ color: fCol, side: THREE.DoubleSide }));
    flag.position.set(1.55, 3.35, 0.8);
    flag.name = 'bannerFlag';
    group.add(flag);

    const w = mapToWorld(city.x, city.y);
    group.position.set(w.x, estimateElevation(w.x, w.z), w.z);
    group.userData = { type: 'city', cityId: city.id, name: city.name, owner: city.owner };
    return group;
  }

  function buildMinor3DMesh(THREE, city, minor) {
    const group = new THREE.Group();
    const fCol = new THREE.Color(getFactionColor(minor.owner));
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.36, 1.15),
      new THREE.MeshStandardMaterial({ color: 0x6f6659, roughness: 0.85, metalness: 0.08 })
    );
    plinth.position.y = 0.18;
    group.add(plinth);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(0.85, 0.65, 4),
      new THREE.MeshStandardMaterial({ color: fCol, roughness: 0.45, metalness: 0.2 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.68;
    group.add(roof);
    const mx = (city.x || 500) + (minor.offsetX || 32);
    const my = (city.y || 300) + (minor.offsetY || 22);
    const w = mapToWorld(mx, my);
    group.position.set(w.x, estimateElevation(w.x, w.z), w.z);
    group.userData = {
      type: 'minor',
      cityId: city.id,
      minorId: minor.id,
      name: minor.name,
      label: minor.label,
      icon: minor.icon || '🌾',
      owner: minor.owner,
      foodBonus: minor.foodBonus || 0,
      goldBonus: minor.goldBonus || 0,
    };
    return group;
  }

  function selectMinorSettlement(cityId, minorId) {
    if (!cityId || !minorId || typeof Campaign === 'undefined') return false;
    const city = (Campaign.cities || []).find((c) => c.id === cityId);
    const minor = city?.minorSettlements?.find((m) => m.id === minorId);
    if (!minor) return false;
    if (minor.owner !== Campaign.playerFaction && typeof Campaign.captureMinorSettlementById === 'function') {
      const res = Campaign.captureMinorSettlementById(cityId, minorId);
      if (res && res.ok) {
        syncEntities3D();
        return true;
      }
    }
    if (typeof Campaign.log === 'function') {
      const ownerLabel = minor.owner === 'REBEL'
        ? 'Quân Khởi Nghĩa'
        : ((typeof FACTIONS !== 'undefined' && FACTIONS[minor.owner]?.shortName) || minor.owner);
      Campaign.log(`${minor.icon || ''} ${minor.name} (${ownerLabel}): +${minor.foodBonus || 0} Lương, +${minor.goldBonus || 0} Bạc/lượt.`, 'info');
    }
    selectCityById(cityId);
    return true;
  }

  function buildArmy3DMesh(THREE, army) {
    const group = new THREE.Group();
    const fCol = new THREE.Color(getFactionColor(army.faction));

    // Selection ring on terrain
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.25, 24),
      new THREE.MeshBasicMaterial({ color: 0xf0c975, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    group.add(ring);

    // Armored general figurine silhouette
    const body = new THREE.Mesh(
      new THREE.ConeGeometry(0.52, 1.75, 8),
      new THREE.MeshStandardMaterial({ color: fCol, roughness: 0.45, metalness: 0.35 })
    );
    body.position.y = 0.92;
    group.add(body);

    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xd4a94e, metalness: 0.72, roughness: 0.25 })
    );
    helm.position.y = 1.95;
    group.add(helm);

    // Tall war standard
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.4), new THREE.MeshBasicMaterial({ color: fCol, side: THREE.DoubleSide }));
    flag.position.set(0.65, 2.2, 0);
    flag.name = 'armyBanner';
    group.add(flag);

    const xy = resolveArmyXY(army);
    const w = mapToWorld(xy.x, xy.y);
    group.position.set(w.x, estimateElevation(w.x, w.z), w.z);
    group.userData = { type: 'army', armyId: army.id, name: army.name, faction: army.faction };
    return group;
  }

  function selectCityById(cityId) {
    if (!cityId || typeof Campaign === 'undefined') return false;
    if (typeof Campaign.interactWithCityById === 'function') {
      return Campaign.interactWithCityById(cityId);
    }
    if (!Array.isArray(Campaign.cities)) return false;
    const clickedCity = Campaign.cities.find((c) => c.id === cityId);
    if (!clickedCity) return false;

    const pf = Campaign.playerFaction;
    const armies = Array.isArray(Campaign.armies) ? Campaign.armies : [];
    const selArmy = armies.find((a) => a.id === Campaign.selectedArmyId && a.faction === pf);
    if (selArmy && !selArmy.moved && selArmy.cityId !== clickedCity.id && typeof Campaign.moveArmyTo === 'function') {
      const curCity = Campaign.cities.find((c) => c.id === selArmy.cityId);
      if (curCity && Array.isArray(curCity.links) && curCity.links.includes(clickedCity.id)) {
        Campaign.moveArmyTo(selArmy, clickedCity);
        syncEntities3D();
        return true;
      }
    }

    Campaign.selectedCityId = clickedCity.id;
    const myHere = armies.find((a) => a.cityId === clickedCity.id && a.faction === pf);
    Campaign.selectedArmyId = myHere ? myHere.id : null;
    if (typeof Campaign.renderAll === 'function') Campaign.renderAll();
    updateProjectedLabels();
    return true;
  }

  function selectArmyById(armyId) {
    if (!armyId || typeof Campaign === 'undefined' || !Array.isArray(Campaign.armies)) return false;
    const clickedArmy = Campaign.armies.find((a) => a.id === armyId);
    if (!clickedArmy) return false;

    Campaign.selectedArmyId = clickedArmy.id;
    if (clickedArmy.cityId) Campaign.selectedCityId = clickedArmy.cityId;
    if (typeof document !== 'undefined' && document.body && document.body.dataset) {
      document.body.dataset.armySelected = '1';
    }
    if (typeof window !== 'undefined') window.TW3KDiploCivicV61?.toggleSettlementBar?.(false);
    if (typeof Campaign.renderAll === 'function') Campaign.renderAll();
    if (typeof window !== 'undefined') window.TW3KHudV58?.sync?.();
    updateProjectedLabels();
    return true;
  }

  function ensureLabelsLayer() {
    if (typeof document === 'undefined' || !document.body) return null;
    let layer = document.getElementById('tw3kV59LabelsLayer');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'tw3kV59LabelsLayer';
      document.body.appendChild(layer);
    }
    if (!layer.__v59ClickBound) {
      layer.__v59ClickBound = true;
      layer.addEventListener('click', (e) => {
        const cityEl = e.target && typeof e.target.closest === 'function'
          ? e.target.closest('.tw3k-v59-city-label')
          : null;
        if (cityEl && cityEl.dataset.cityId) {
          e.stopPropagation();
          selectCityById(cityEl.dataset.cityId);
          return;
        }
        const armyEl = e.target && typeof e.target.closest === 'function'
          ? e.target.closest('.tw3k-v59-army-label')
          : null;
        if (armyEl && armyEl.dataset.armyId) {
          e.stopPropagation();
          selectArmyById(armyEl.dataset.armyId);
        }
      });
    }
    return layer;
  }

  function rebuildLabelElements() {
    const layer = ensureLabelsLayer();
    if (!layer) return;
    const activeCityIds = new Set(_cityMeshes.map((m) => m.userData.cityId));
    const activeMinorIds = new Set(_minorMeshes.map((m) => m.userData.minorId));
    const activeArmyIds = new Set(_armyMeshes.map((m) => m.userData.armyId));

    _cityLabelEls.forEach((el, id) => {
      if (!activeCityIds.has(id)) {
        if (el.parentNode) el.parentNode.removeChild(el);
        _cityLabelEls.delete(id);
      }
    });
    _minorLabelEls.forEach((el, id) => {
      if (!activeMinorIds.has(id)) {
        if (el.parentNode) el.parentNode.removeChild(el);
        _minorLabelEls.delete(id);
      }
    });
    _armyLabelEls.forEach((el, id) => {
      if (!activeArmyIds.has(id)) {
        if (el.parentNode) el.parentNode.removeChild(el);
        _armyLabelEls.delete(id);
      }
    });

    _cityMeshes.forEach((m) => {
      const cityId = m.userData.cityId;
      let el = _cityLabelEls.get(cityId);
      if (!el) {
        el = document.createElement('div');
        el.className = 'tw3k-v59-city-label';
        el.dataset.cityId = cityId;
        const dot = document.createElement('span');
        dot.className = 'tw3k-v59-city-dot';
        const nameSpan = document.createElement('span');
        nameSpan.className = 'tw3k-v59-city-name';
        el.appendChild(dot);
        el.appendChild(nameSpan);
        el.style.display = 'none';
        layer.appendChild(el);
        _cityLabelEls.set(cityId, el);
      }
      const dotEl = el.querySelector('.tw3k-v59-city-dot');
      if (dotEl) dotEl.style.background = getFactionColor(m.userData.owner);
      const nameEl = el.querySelector('.tw3k-v59-city-name');
      const nextName = String(m.userData.name || cityId || '');
      if (nameEl && nameEl.textContent !== nextName) nameEl.textContent = nextName;
    });

    _minorMeshes.forEach((m) => {
      const minorId = m.userData.minorId;
      let el = _minorLabelEls.get(minorId);
      if (!el) {
        el = document.createElement('button');
        el.type = 'button';
        el.className = 'tw3k-v59-minor-label';
        el.dataset.minorId = minorId;
        el.style.cssText = 'position:absolute;transform:translate(-50%,-50%);font-size:9.5px;line-height:1.1;padding:1px 5px;border-radius:999px;background:rgba(18,12,9,0.82);border:1px solid rgba(217,176,97,0.45);color:#f3e7ce;pointer-events:auto;cursor:pointer;white-space:nowrap;display:none;z-index:2';
        el.addEventListener('click', (ev) => {
          ev.stopPropagation();
          selectMinorSettlement(m.userData.cityId, minorId);
        });
        layer.appendChild(el);
        _minorLabelEls.set(minorId, el);
      }
      el.style.borderColor = getFactionColor(m.userData.owner);
      const nextText = `${m.userData.icon || ''} ${m.userData.label || ''}`.trim();
      if (el.textContent !== nextText) el.textContent = nextText;
      el.title = `${m.userData.name} (+${m.userData.foodBonus || 0} Lương, +${m.userData.goldBonus || 0} Bạc)`;
    });

    _armyMeshes.forEach((m) => {
      const armyId = m.userData.armyId;
      let el = _armyLabelEls.get(armyId);
      if (!el) {
        el = document.createElement('div');
        el.className = 'tw3k-v59-army-label';
        el.dataset.armyId = armyId;
        const dot = document.createElement('span');
        dot.className = 'tw3k-v59-army-dot';
        const nameSpan = document.createElement('span');
        nameSpan.className = 'tw3k-v59-army-name';
        el.appendChild(dot);
        el.appendChild(nameSpan);
        el.style.display = 'none';
        layer.appendChild(el);
        _armyLabelEls.set(armyId, el);
      }
      const dotEl = el.querySelector('.tw3k-v59-army-dot');
      if (dotEl) dotEl.style.background = getFactionColor(m.userData.faction);
      const nameEl = el.querySelector('.tw3k-v59-army-name');
      const nextName = String(m.userData.name || armyId || '');
      if (nameEl && nameEl.textContent !== nextName) nameEl.textContent = nextName;
    });
  }

  function syncEntities3D() {
    if (typeof window === 'undefined' || !window.THREE) return;
    if (!_webglReady || !_scene) {
      if (!_initializing) initWebGLScene();
      return;
    }
    const THREE = window.THREE;

    // Clear old meshes
    _cityMeshes.forEach((m) => _scene.remove(m));
    _minorMeshes.forEach((m) => _scene.remove(m));
    _armyMeshes.forEach((m) => _scene.remove(m));
    _cityMeshes = [];
    _minorMeshes = [];
    _armyMeshes = [];
    if (_roadGroup) { _scene.remove(_roadGroup); _roadGroup = null; }

    if (typeof Campaign === 'undefined') {
      rebuildLabelElements();
      return;
    }

    // 3D Cities & Minor Settlements
    if (Array.isArray(Campaign.cities)) {
      Campaign.cities.forEach((c, idx) => {
        if (typeof Campaign.ensureCityFields === 'function') Campaign.ensureCityFields(c, idx);
        const mesh = buildCity3DMesh(THREE, c);
        _scene.add(mesh);
        _cityMeshes.push(mesh);
        if (Array.isArray(c.minorSettlements)) {
          c.minorSettlements.forEach((mn) => {
            const mMesh = buildMinor3DMesh(THREE, c, mn);
            _scene.add(mMesh);
            _minorMeshes.push(mMesh);
          });
        }
      });
    }

    // 3D Armies
    if (Array.isArray(Campaign.armies)) {
      Campaign.armies.forEach((a) => {
        const mesh = buildArmy3DMesh(THREE, a);
        _scene.add(mesh);
        _armyMeshes.push(mesh);
      });
    }

    // Update GLSL Uniforms (Season + Fog of War Vision Nodes)
    if (_terrainUniforms) {
      _terrainUniforms.uSeason.value = getSeasonUniformValue();
      _terrainUniforms.uFogEnabled.value = _fogEnabled ? 1.0 : 0.0;
      const nodes = computeVisionNodes();
      _terrainUniforms.uVisionCount.value = nodes.length;
      for (let i = 0; i < MAX_VISION; i++) {
        if (i < nodes.length) {
          _terrainUniforms.uVisionNodes.value[i].set(nodes[i].x, nodes[i].z, nodes[i].r);
        } else {
          _terrainUniforms.uVisionNodes.value[i].set(9999, 9999, 1);
        }
      }
    }

    rebuildLabelElements();
    updateProjectedLabels();
    updateBorderTexture();
  }

  function createEmptyBorderTex(THREE) {
    const data = new Uint8Array([0, 0, 0, 0]);
    const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
    tex.needsUpdate = true;
    return tex;
  }

  function updateBorderTexture() {
    if (!_terrainUniforms || typeof window === 'undefined' || !window.THREE) return false;
    const THREE = window.THREE;
    if (typeof TW3KLivingMap3DV68 === 'undefined' || typeof TW3KLivingMap3DV68.buildVoronoiBorderCanvas !== 'function') {
      return false;
    }
    const canvas = TW3KLivingMap3DV68.buildVoronoiBorderCanvas(512, 308);
    if (!canvas) return false;
    const prev = _borderTex;
    const nextTex = new THREE.CanvasTexture(canvas);
    nextTex.flipY = false;
    nextTex.minFilter = THREE.LinearFilter;
    nextTex.magFilter = THREE.LinearFilter;
    nextTex.wrapS = THREE.ClampToEdgeWrapping;
    nextTex.wrapT = THREE.ClampToEdgeWrapping;
    nextTex.needsUpdate = true;
    _borderTex = nextTex;
    _terrainUniforms.uBorderTex.value = nextTex;
    _terrainUniforms.uBorderOpacity.value = _borderOpacity;
    if (prev && typeof prev.dispose === 'function') prev.dispose();
    return true;
  }

  function setBorderOpacity(val) {
    _borderOpacity = Math.max(0, Math.min(1, Number(val) || 0));
    if (_terrainUniforms && _terrainUniforms.uBorderOpacity) {
      _terrainUniforms.uBorderOpacity.value = _borderOpacity;
    }
    return _borderOpacity;
  }

  function updateProjectedLabels() {
    if (typeof document !== 'undefined' && document.body && document.body.dataset && document.body.dataset.uiScreen && document.body.dataset.uiScreen !== 'CHIEN_DICH') {
      return;
    }
    const layer = ensureLabelsLayer();
    if (!layer || !_camera || !_enabled || !_webglReady || typeof window === 'undefined' || !window.THREE) return;
    if ((_cityMeshes.length > 0 && _cityLabelEls.size !== _cityMeshes.length) ||
        (_armyMeshes.length > 0 && _armyLabelEls.size !== _armyMeshes.length)) {
      rebuildLabelElements();
    }
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    const hasCamp = typeof Campaign !== 'undefined';
    const pf = hasCamp ? Campaign.playerFaction : null;
    const cities = (hasCamp && Array.isArray(Campaign.cities)) ? Campaign.cities : [];
    const armies = (hasCamp && Array.isArray(Campaign.armies)) ? Campaign.armies : [];
    const selectedCityId = hasCamp ? Campaign.selectedCityId : null;
    const selectedArmyId = hasCamp ? Campaign.selectedArmyId : null;
    const selArmy = (pf && selectedArmyId)
      ? armies.find((a) => a.id === selectedArmyId && a.faction === pf && !a.moved)
      : null;
    const armyOriginCity = selArmy ? cities.find((c) => c.id === selArmy.cityId) : null;
    const linkedIds = (armyOriginCity && Array.isArray(armyOriginCity.links)) ? new Set(armyOriginCity.links) : null;

    _cityMeshes.forEach((m) => {
      const cityId = m.userData.cityId;
      let el = _cityLabelEls.get(cityId);
      if (!el) {
        el = document.createElement('div');
        el.className = 'tw3k-v59-city-label';
        el.dataset.cityId = cityId;
        const dot = document.createElement('span');
        dot.className = 'tw3k-v59-city-dot';
        dot.style.background = getFactionColor(m.userData.owner);
        const nameSpan = document.createElement('span');
        nameSpan.className = 'tw3k-v59-city-name';
        nameSpan.textContent = String(m.userData.name || cityId || '');
        el.appendChild(dot);
        el.appendChild(nameSpan);
        layer.appendChild(el);
        _cityLabelEls.set(cityId, el);
      }
      const pos = m.position.clone();
      pos.y += 3.6;
      pos.project(_camera);
      const sx = (pos.x * 0.5 + 0.5) * w;
      const sy = (-pos.y * 0.5 + 0.5) * h;
      const visible = pos.z <= 1.0 && sx >= -60 && sx <= w + 60 && sy >= 40 && sy <= h - 72;
      if (!visible) {
        if (el.__v59Vis !== false) {
          el.style.display = 'none';
          el.__v59Vis = false;
        }
        return;
      }
      const isSelected = cityId === selectedCityId;
      const isReachable = Boolean(linkedIds && linkedIds.has(cityId) && cityId !== selArmy.cityId);
      const hasEnemyHere = isReachable && armies.some((a) => a.cityId === cityId && a.faction !== pf);
      const isAttackTarget = isReachable && (m.userData.owner !== pf || hasEnemyHere);
      const isMarchTarget = isReachable && !isAttackTarget;

      const rx = Math.round(sx);
      const ry = Math.round(sy);
      if (el.__v59Vis !== true) {
        el.style.display = 'block';
        el.__v59Vis = true;
      }
      const nextPos = `${rx},${ry}`;
      if (el.__v59Pos !== nextPos) {
        el.style.left = `${rx}px`;
        el.style.top = `${ry}px`;
        el.__v59Pos = nextPos;
      }
      const nextFlags = `${isSelected ? 1 : 0}${isMarchTarget ? 1 : 0}${isAttackTarget ? 1 : 0}`;
      if (el.__v59Flags !== nextFlags) {
        el.classList.toggle('is-selected', isSelected);
        el.classList.toggle('selected', isSelected);
        el.classList.toggle('is-march-target', isMarchTarget);
        el.classList.toggle('is-attack-target', isAttackTarget);
        el.__v59Flags = nextFlags;
      }
    });

    _armyMeshes.forEach((m) => {
      const armyId = m.userData.armyId;
      let el = _armyLabelEls.get(armyId);
      if (!el) {
        el = document.createElement('div');
        el.className = 'tw3k-v59-army-label';
        el.dataset.armyId = armyId;
        const dot = document.createElement('span');
        dot.className = 'tw3k-v59-army-dot';
        dot.style.background = getFactionColor(m.userData.faction);
        const nameSpan = document.createElement('span');
        nameSpan.className = 'tw3k-v59-army-name';
        nameSpan.textContent = String(m.userData.name || armyId || '');
        el.appendChild(dot);
        el.appendChild(nameSpan);
        layer.appendChild(el);
        _armyLabelEls.set(armyId, el);
      }
      const pos = m.position.clone();
      pos.y += 2.6;
      pos.project(_camera);
      const sx = (pos.x * 0.5 + 0.5) * w;
      const sy = (-pos.y * 0.5 + 0.5) * h + 18;
      const visible = pos.z <= 1.0 && sx >= -60 && sx <= w + 60 && sy >= 40 && sy <= h - 72;
      if (!visible) {
        if (el.__v59Vis !== false) {
          el.style.display = 'none';
          el.__v59Vis = false;
        }
        return;
      }
      const rx = Math.round(sx);
      const ry = Math.round(sy);
      if (el.__v59Vis !== true) {
        el.style.display = 'block';
        el.__v59Vis = true;
      }
      const nextPos = `${rx},${ry}`;
      if (el.__v59Pos !== nextPos) {
        el.style.left = `${rx}px`;
        el.style.top = `${ry}px`;
        el.__v59Pos = nextPos;
      }
      const isArmySel = armyId === selectedArmyId;
      if (el.__v59Sel !== isArmySel) {
        el.classList.toggle('selected', isArmySel);
        el.__v59Sel = isArmySel;
      }
    });

    _minorMeshes.forEach((m) => {
      const el = _minorLabelEls.get(m.userData.minorId);
      if (!el) return;
      const pos = m.position.clone();
      pos.y += 1.65;
      pos.project(_camera);
      const sx = (pos.x * 0.5 + 0.5) * w;
      const sy = (-pos.y * 0.5 + 0.5) * h;
      const visible = pos.z <= 1.0 && sx >= -40 && sx <= w + 40 && sy >= 44 && sy <= h - 76;
      if (!visible) {
        if (el.__v59Vis !== false) {
          el.style.display = 'none';
          el.__v59Vis = false;
        }
        return;
      }
      const rx = Math.round(sx);
      const ry = Math.round(sy);
      if (el.__v59Vis !== true) {
        el.style.display = 'block';
        el.__v59Vis = true;
      }
      const nextPos = `${rx},${ry}`;
      if (el.__v59Pos !== nextPos) {
        el.style.left = `${rx}px`;
        el.style.top = `${ry}px`;
        el.__v59Pos = nextPos;
      }
    });
  }

  function initWebGLScene() {
    if (_webglReady || _initializing || typeof window === 'undefined' || !window.THREE) return false;
    const canvas = document.getElementById('campaignCanvas3D');
    if (!canvas) return false;
    const THREE = window.THREE;
    _initializing = true;

    try {
      _renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
      _renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      _renderer.setSize(window.innerWidth || 1920, window.innerHeight || 1080);
      _renderer.toneMapping = THREE.ACESFilmicToneMapping;
      _renderer.toneMappingExposure = 1.04;

      _scene = new THREE.Scene();
      _scene.background = new THREE.Color(0x1b1713);
      _scene.fog = new THREE.FogExp2(0xd8ccb4, 0.0042);

      _camera = new THREE.PerspectiveCamera(42, (window.innerWidth || 1920) / (window.innerHeight || 1080), 0.5, 400);
      updateCameraTransform();

      // Lighting
      const amb = new THREE.AmbientLight(0xfff4de, 0.72);
      _scene.add(amb);
      const sun = new THREE.DirectionalLight(0xfff1d6, 1.25);
      sun.position.set(-45, 65, 35);
      _scene.add(sun);

      // Load 4K PBR Terrain Textures
      const loader = new THREE.TextureLoader();
      const albedoTex = loader.load(ASSETS_4K.albedo);
      albedoTex.colorSpace = THREE.SRGBColorSpace;
      const heightTex = loader.load(ASSETS_4K.heightmap);
      const normalTex = loader.load(ASSETS_4K.normal);
      const splatTex  = loader.load(ASSETS_4K.splatmap);

      const visionArr = [];
      for (let i = 0; i < MAX_VISION; i++) visionArr.push(new THREE.Vector3(9999, 9999, 1));

      _terrainUniforms = {
        uAlbedoMap:   { value: albedoTex },
        uHeightMap:   { value: heightTex },
        uNormalMap:   { value: normalTex },
        uSplatMap:    { value: splatTex },
        uBorderTex:   { value: createEmptyBorderTex(THREE) },
        uBorderOpacity: { value: _borderOpacity },
        uMaxElev:     { value: MAX_ELEV },
        uTime:        { value: 0 },
        uSeason:      { value: getSeasonUniformValue() },
        uFogEnabled:  { value: _fogEnabled ? 1.0 : 0.0 },
        uVisionCount: { value: 0 },
        uVisionNodes: { value: visionArr },
      };

      const geo = new THREE.PlaneGeometry(WORLD_W, WORLD_H, 180, 108);
      const mat = new THREE.ShaderMaterial({
        vertexShader: TERRAIN_VS,
        fragmentShader: TERRAIN_FS,
        uniforms: _terrainUniforms,
      });
      _terrainMesh = new THREE.Mesh(geo, mat);
      _terrainMesh.rotation.x = -Math.PI / 2;
      _scene.add(_terrainMesh);

      _clock = new THREE.Clock();
      _webglReady = true;
      _initializing = false;
      syncEntities3D();
      updateBorderTexture();
      bind3DControls(canvas);
      startLoop();
      return true;
    } catch (err) {
      console.warn('TW3KMap3DV59 WebGL2 fallback to 2D:', err);
      _initializing = false;
      _webglReady = false;
      return false;
    }
  }

  function bind3DControls(canvas) {
    if (!canvas || canvas.__v59Bound) return;
    canvas.__v59Bound = true;

    canvas.addEventListener('pointerdown', (e) => {
      _camState.downX = e.clientX;
      _camState.downY = e.clientY;
    });
    canvas.addEventListener('mousedown', (e) => {
      _camState.dragging = true;
      _camState.lastX = e.clientX;
      _camState.lastY = e.clientY;
      _camState.downX = e.clientX;
      _camState.downY = e.clientY;
    });
    canvas.addEventListener('mouseup', (e) => {
      const dx = Math.abs(e.clientX - _camState.downX);
      const dy = Math.abs(e.clientY - _camState.downY);
      if (dx >= 6 || dy >= 6) return;
      if (!_enabled || !_webglReady || !_camera || typeof window === 'undefined' || !window.THREE) return;
      if (typeof document !== 'undefined' && document.body && document.body.dataset && document.body.dataset.uiScreen !== 'CHIEN_DICH') return;

      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const THREE = window.THREE;
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(ndc, _camera);
      const hits = raycaster.intersectObjects([..._armyMeshes, ..._minorMeshes, ..._cityMeshes], true);
      if (!hits.length) return;
      let node = hits[0].object;
      while (node) {
        if (node.userData && node.userData.armyId) {
          selectArmyById(node.userData.armyId);
          return;
        }
        if (node.userData && node.userData.minorId) {
          selectMinorSettlement(node.userData.cityId, node.userData.minorId);
          return;
        }
        if (node.userData && node.userData.cityId) {
          selectCityById(node.userData.cityId);
          return;
        }
        node = node.parent;
      }
    });
    window.addEventListener('mouseup', () => { _camState.dragging = false; });
    window.addEventListener('mousemove', (e) => {
      if (!_enabled) return;
      if (_camState.dragging) {
        clearMarchPreview();
        const dx = e.clientX - _camState.lastX;
        const dy = e.clientY - _camState.lastY;
        _camState.lastX = e.clientX;
        _camState.lastY = e.clientY;
        const speed = _camState.distance * 0.0018;
        _camState.targetX -= dx * speed;
        _camState.targetZ -= dy * speed;
        updateCameraTransform();
        return;
      }
      // Dashed march-preview arc on hover when a player army is selected
      const now = Date.now();
      if (now - _lastHoverAt < 45) return;
      _lastHoverAt = now;
      if (!_webglReady || !_camera || typeof window === 'undefined' || !window.THREE || typeof Campaign === 'undefined') return;
      if (typeof document !== 'undefined' && document.body && document.body.dataset && document.body.dataset.uiScreen !== 'CHIEN_DICH') {
        clearMarchPreview();
        return;
      }
      const pf = Campaign.playerFaction;
      const selArmy = (Campaign.armies || []).find((a) => a.id === Campaign.selectedArmyId && a.faction === pf);
      const movesLeft = selArmy ? ((typeof selArmy.movesLeft === 'number') ? selArmy.movesLeft : (selArmy.moved ? 0 : 1)) : 0;
      if (!selArmy || movesLeft <= 0) {
        clearMarchPreview();
        return;
      }
      const originCity = (Campaign.cities || []).find((c) => c.id === selArmy.cityId);
      if (!originCity) { clearMarchPreview(); return; }
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const THREE = window.THREE;
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(ndc, _camera);
      const hits = raycaster.intersectObjects([..._minorMeshes, ..._cityMeshes], true);
      if (!hits.length) { clearMarchPreview(); return; }
      let node = hits[0].object;
      let targetMesh = null;
      while (node) {
        if (node.userData && (node.userData.minorId || node.userData.cityId)) { targetMesh = node; break; }
        node = node.parent;
      }
      if (!targetMesh) { clearMarchPreview(); return; }
      const tCityId = targetMesh.userData.cityId;
      const isMinor = Boolean(targetMesh.userData.minorId);
      const reachable = tCityId === originCity.id
        ? isMinor
        : (Array.isArray(originCity.links) && originCity.links.includes(tCityId));
      if (!reachable) { clearMarchPreview(); return; }
      const owner = targetMesh.userData.owner;
      const isHostile = (owner && owner !== pf) || (Campaign.armies || []).some((a) => a.cityId === tCityId && a.faction !== pf);
      const oMesh = _armyMeshes.find((m) => m.userData.armyId === selArmy.id) || _cityMeshes.find((m) => m.userData.cityId === originCity.id);
      if (oMesh) updateMarchPreview(oMesh.position, targetMesh.position, isHostile);
    });
    canvas.addEventListener('wheel', (e) => {
      if (!_enabled) return;
      e.preventDefault();
      _camState.distance += Math.sign(e.deltaY) * 4.5;
      updateCameraTransform();
    }, { passive: false });
    window.addEventListener('keydown', (e) => {
      if (!_enabled) return;
      if (e.key === 'w' || e.key === 'ArrowUp') _camState.targetZ -= 3;
      if (e.key === 's' || e.key === 'ArrowDown') _camState.targetZ += 3;
      if (e.key === 'a' || e.key === 'ArrowLeft') _camState.targetX -= 3;
      if (e.key === 'd' || e.key === 'ArrowRight') _camState.targetX += 3;
      if (e.key === 'q') _camState.yaw -= 0.08;
      if (e.key === 'e') _camState.yaw += 0.08;
      updateCameraTransform();
    });
    window.addEventListener('resize', () => {
      if (!_renderer || !_camera) return;
      _camera.aspect = (window.innerWidth || 1920) / (window.innerHeight || 1080);
      _camera.updateProjectionMatrix();
      _renderer.setSize(window.innerWidth || 1920, window.innerHeight || 1080);
      updateProjectedLabels();
    });
  }

  function startLoop() {
    if (_animId || typeof requestAnimationFrame === 'undefined') return;
    const tick = () => {
      _animId = requestAnimationFrame(tick);
      if (!_enabled || !_webglReady || !_renderer || !_scene || !_camera) return;
      if (typeof document !== 'undefined' && document.body && document.body.dataset && document.body.dataset.uiScreen === 'CHIEN_TRUONG') return;
      const t = _clock ? _clock.getElapsedTime() : 0;
      if (_terrainUniforms) _terrainUniforms.uTime.value = t;
      // Gentle banner wave & army bobbing
      _armyMeshes.forEach((m, idx) => {
        m.position.y = estimateElevation(m.position.x, m.position.z) + Math.sin(t * 2.4 + idx) * 0.14;
      });
      if (typeof TW3KLivingMap3DV68 !== 'undefined' && typeof TW3KLivingMap3DV68.stepWeatherParticles === 'function') {
        TW3KLivingMap3DV68.stepWeatherParticles(t);
      }
      _renderer.render(_scene, _camera);
      updateProjectedLabels();
    };
    tick();
  }

  function setEnabled(flag) {
    _enabled = !!flag;
    if (typeof document !== 'undefined' && document.body && document.body.classList) {
      document.body.classList.toggle('tw3k-v59-3d-off', !_enabled);
    }
    return _enabled;
  }

  function setFogEnabled(flag) {
    _fogEnabled = !!flag;
    if (_terrainUniforms) _terrainUniforms.uFogEnabled.value = _fogEnabled ? 1.0 : 0.0;
    return _fogEnabled;
  }

  function panCamera(dx, dz, dZoom = 0) {
    _camState.targetX += dx;
    _camState.targetZ += dz;
    _camState.distance += dZoom;
    updateCameraTransform();
    return { ..._camState };
  }

  function mount() {
    if (typeof document === 'undefined' || !document.body) return false;
    const wrap = document.getElementById('campaignCanvasWrap');
    if (wrap && !document.getElementById('campaignCanvas3D')) {
      const c3d = document.createElement('canvas');
      c3d.id = 'campaignCanvas3D';
      wrap.appendChild(c3d);
    }
    ensureLabelsLayer();

    // Inject 3D/2D & Fog toggles into v58 utility row if present
    const utilRow = document.querySelector && document.querySelector('.tw3k-v58-util-row');
    if (utilRow && !document.getElementById('tw3kV59Toggle3DBtn')) {
      const btn = document.createElement('button');
      btn.id = 'tw3kV59Toggle3DBtn';
      btn.type = 'button';
      btn.className = 'tw3k-v58-util-btn';
      btn.textContent = '🗺 3D/2D';
      btn.addEventListener('click', () => setEnabled(!_enabled));
      utilRow.appendChild(btn);
    }

    _mounted = true;
    if (typeof window !== 'undefined' && window.THREE) {
      initWebGLScene();
    } else if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('tw3k:three-ready', () => initWebGLScene(), { once: true });
    }

    // Hook Campaign lifecycle methods to refresh 3D entities, season & Fog of War
    if (typeof Campaign !== 'undefined') {
      if (!Campaign.__v59Hooked && typeof Campaign.endTurn === 'function') {
        Campaign.__v59Hooked = true;
        const origEndTurn = Campaign.endTurn.bind(Campaign);
        Campaign.endTurn = function patchedEndTurnV59(...args) {
          const res = origEndTurn(...args);
          syncEntities3D();
          return res;
        };
      }
      if (!Campaign.__v59StartHooked && typeof Campaign.startNewCampaign === 'function') {
        Campaign.__v59StartHooked = true;
        const origStart = Campaign.startNewCampaign.bind(Campaign);
        Campaign.startNewCampaign = function patchedStartNewCampaignV59(...args) {
          const res = origStart(...args);
          syncEntities3D();
          return res;
        };
      }
      if (!Campaign.__v59MoveHooked && typeof Campaign.moveArmyTo === 'function') {
        Campaign.__v59MoveHooked = true;
        const origMove = Campaign.moveArmyTo.bind(Campaign);
        Campaign.moveArmyTo = function patchedMoveArmyToV59(...args) {
          const res = origMove(...args);
          syncEntities3D();
          return res;
        };
      }
      if (!Campaign.__v59LoadHooked && typeof Campaign.loadGame === 'function') {
        Campaign.__v59LoadHooked = true;
        const origLoad = Campaign.loadGame.bind(Campaign);
        Campaign.loadGame = function patchedLoadGameV59(...args) {
          const res = origLoad(...args);
          syncEntities3D();
          updateBorderTexture();
          return res;
        };
      }
    }
    if (typeof TW3KUnifiedSaveFinaleV85 !== 'undefined' && !TW3KUnifiedSaveFinaleV85.__v59LoadHooked && typeof TW3KUnifiedSaveFinaleV85.loadUnifiedSlot === 'function') {
      TW3KUnifiedSaveFinaleV85.__v59LoadHooked = true;
      const origUniLoad = TW3KUnifiedSaveFinaleV85.loadUnifiedSlot.bind(TW3KUnifiedSaveFinaleV85);
      TW3KUnifiedSaveFinaleV85.loadUnifiedSlot = function patchedUniLoadV59(...args) {
        const res = origUniLoad(...args);
        syncEntities3D();
        updateBorderTexture();
        return res;
      };
    }
    return true;
  }

  function getState() {
    return {
      version: '59.0',
      mounted: _mounted,
      enabled: _enabled,
      webglReady: _webglReady,
      fogEnabled: _fogEnabled,
      seasonIndex: getSeasonUniformValue(),
      assets4k: { ...ASSETS_4K },
      vendorFiles: [...VENDOR_FILES],
      shaderFeatures: {
        hasHeightDisplacement: TERRAIN_VS.includes('uHeightMap'),
        hasFourSeasons: TERRAIN_FS.includes('uSeason'),
        hasWaterShimmer: TERRAIN_FS.includes('splat.b'),
        hasSumiFogOfWar: TERRAIN_FS.includes('uVisionNodes'),
        hasVoronoiBorders: TERRAIN_FS.includes('uBorderTex'),
      },
      camera: { ..._camState },
      visionNodesCount: computeVisionNodes().length,
      citiesCount: (typeof Campaign !== 'undefined' && Array.isArray(Campaign.cities)) ? Campaign.cities.length : 0,
      armiesCount: (typeof Campaign !== 'undefined' && Array.isArray(Campaign.armies)) ? Campaign.armies.length : 0,
    };
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => setTimeout(mount, 120));
    } else {
      setTimeout(mount, 80);
    }
  }

  return {
    version: '59.0',
    ASSETS_4K,
    VENDOR_FILES,
    TERRAIN_VS,
    TERRAIN_FS,
    mount,
    updateBorderTexture,
    setBorderOpacity,
    syncEntities3D,
    computeVisionNodes,
    getSeasonUniformValue,
    setEnabled,
    setFogEnabled,
    panCamera,
    mapToWorld,
    estimateElevation,
    updateProjectedLabels,
    selectCityById,
    selectMinorSettlement,
    selectArmyById,
    updateMarchPreview,
    clearMarchPreview,
    getScene: () => _scene,
    getRenderer: () => _renderer,
    getState,
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KMap3DV59 = TW3KMap3DV59;
}
