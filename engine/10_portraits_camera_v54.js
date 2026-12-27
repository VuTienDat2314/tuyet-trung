// =========================================================================
// PHASE 54 ENGINE: 200 LAYERED SVG PORTRAIT STUDIO & 2.5D PAN/ZOOM CAMERA
// =========================================================================

const TW3KPortraitStudio = (function createPortraitStudio() {
  const _cache = new Map();

  const WX_PALETTE = {
    fire:  { bg1: '#5c1414', bg2: '#1f0909', accent: '#ef4444', robe: '#7f1d1d', trim: '#f59e0b', crest: '火' },
    wood:  { bg1: '#144528', bg2: '#091f12', accent: '#22c55e', robe: '#166534', trim: '#a3e635', crest: '木' },
    water: { bg1: '#15345c', bg2: '#081629', accent: '#38bdf8', robe: '#1e3a8a', trim: '#93c5fd', crest: '水' },
    earth: { bg1: '#614112', bg2: '#241707', accent: '#eab308', robe: '#854d0e', trim: '#fde047', crest: '土' },
    metal: { bg1: '#3b1d5e', bg2: '#160b24', accent: '#c084fc', robe: '#4c1d95', trim: '#e9d5ff', crest: '金' },
  };

  const TIER_FRAME = {
    unique: '#eab308',
    heroic: '#d97706',
    named:  '#9ca3af',
    rising: '#78716c',
  };

  function _hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function generatePortraitSVG(genId, size = 56) {
    const key = `${genId}_${size}`;
    if (_cache.has(key)) return _cache.get(key);
    const g = (typeof GENERALS !== 'undefined' && GENERALS[genId]) ? GENERALS[genId] : { id: genId || 'none', name: 'Vô Danh', wxClass: 'earth', tier: 'named', cluster: 'beiliang' };
    const pal = WX_PALETTE[g.wxClass] || WX_PALETTE.earth;
    const frameCol = TIER_FRAME[g.tier] || TIER_FRAME.named;
    const h = _hash(String(g.id || 'gen'));

    const skinTones = ['#f3d5b5', '#e8c39e', '#ddb48c', '#f5dec2'];
    const skin = skinTones[h % skinTones.length];
    const hairColors = ['#1c1917', '#292524', '#44403c', '#78716c'];
    const hair = (g.id.includes('lao') || g.id.includes('ly_thuan') || g.id.includes('vuong_tien')) ? '#d6d3d1' : hairColors[(h >> 2) % hairColors.length];
    const hasBeard = (h % 3 === 0) && !/nê|hùng|điểu|phó|nữ|công chúa|yên/i.test(g.name || '');
    const headgear = h % 4; // 0: topknot crown, 1: martial band, 2: bamboo hat, 3: imperial helm
    const weaponType = h % 3; // 0: sword, 1: spear/halberd, 2: fan/scroll
    const surname = (g.name || 'T').trim().charAt(0).toUpperCase();

    const weaponSvg = weaponType === 0
      ? `<line x1="92" y1="22" x2="74" y2="96" stroke="#e5e7eb" stroke-width="3.5" stroke-linecap="round"/><line x1="82" y1="38" x2="96" y2="44" stroke="${pal.trim}" stroke-width="3"/>`
      : weaponType === 1
      ? `<line x1="96" y1="12" x2="88" y2="128" stroke="#78350f" stroke-width="3"/><polygon points="96,6 102,24 90,24" fill="#e5e7eb"/>`
      : `<path d="M84,92 Q106,76 108,104 Z" fill="#fef3c7" stroke="${pal.trim}" stroke-width="1.5"/>`;

    const headSvg = headgear === 0
      ? `<rect x="52" y="20" width="16" height="10" rx="3" fill="${pal.trim}" stroke="#1c1917" stroke-width="1.2"/>`
      : headgear === 1
      ? `<rect x="38" y="37" width="44" height="5" rx="2" fill="${pal.accent}"/>`
      : headgear === 2
      ? `<path d="M18,40 Q60,12 102,40 Z" fill="#a16207" stroke="#451a03" stroke-width="1.5"/>`
      : `<path d="M35,44 Q60,16 85,44 Z" fill="#57534e" stroke="${pal.trim}" stroke-width="1.5"/>`;

    const beardSvg = hasBeard
      ? `<path d="M46,69 Q60,88 74,69 Q60,78 46,69 Z" fill="${hair}" opacity="0.9"/>`
      : '';

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${Math.round(size * 1.15)}" viewBox="0 0 120 138" class="tw3k-portrait-svg" data-gen-id="${g.id}">
      <defs>
        <radialGradient id="bg_${g.id}" cx="50%" cy="35%" r="70%">
          <stop offset="0%" stop-color="${pal.bg1}"/>
          <stop offset="100%" stop-color="${pal.bg2}"/>
        </radialGradient>
      </defs>
      <!-- Layer 1: Wu Xing Ink-Wash Backdrop -->
      <rect x="2" y="2" width="116" height="134" rx="8" fill="url(#bg_${g.id})" stroke="${frameCol}" stroke-width="3"/>
      <circle cx="60" cy="48" r="36" fill="${pal.accent}" opacity="0.16"/>
      <!-- Layer 2: Signature Weapon -->
      ${weaponSvg}
      <!-- Layer 3: Armor & Robe Silhouette -->
      <path d="M16,134 Q24,90 60,86 Q96,90 104,134 Z" fill="${pal.robe}" stroke="${pal.trim}" stroke-width="2"/>
      <path d="M45,88 L60,118 L75,88" fill="none" stroke="${pal.trim}" stroke-width="2.5"/>
      <!-- Layer 4: Head, Face & Hair -->
      <ellipse cx="60" cy="56" rx="21" ry="24" fill="${skin}" stroke="#3b2618" stroke-width="1.2"/>
      <path d="M39,50 Q42,28 60,28 Q78,28 81,50 Q74,39 60,39 Q46,39 39,50 Z" fill="${hair}"/>
      <circle cx="52" cy="55" r="2.2" fill="#1c1917"/>
      <circle cx="68" cy="55" r="2.2" fill="#1c1917"/>
      <path d="M54,67 Q60,70 66,67" fill="none" stroke="#7c2d12" stroke-width="1.6" stroke-linecap="round"/>
      ${beardSvg}
      ${headSvg}
      <!-- Layer 5: Vermilion Seal & Wu Xing Crest -->
      <rect x="8" y="8" width="22" height="22" rx="3" fill="#991b1b" stroke="#fde68a" stroke-width="1.2"/>
      <text x="19" y="23" text-anchor="middle" font-size="12" font-weight="800" fill="#fef3c7">${pal.crest}</text>
      <rect x="92" y="108" width="20" height="20" rx="3" fill="#7f1d1d" stroke="#f59e0b" stroke-width="1"/>
      <text x="102" y="122" text-anchor="middle" font-size="11" font-weight="800" fill="#fde68a">${surname}</text>
    </svg>`;

    _cache.set(key, svg);
    return svg;
  }

  function prewarmAll200(size = 56) {
    if (typeof GENERALS === 'undefined') return 0;
    let count = 0;
    for (const g of Object.values(GENERALS)) {
      if (!g || g.id === 'none') continue;
      const svg = TW3KPortraitStudio.generatePortraitSVG(g.id, size); _cache.set(`${g.id}_${size}`, svg);
      count++;
    }
    return count;
  }

  return {
    generatePortraitSVG,
    prewarmAll200,
    getCacheSize: () => _cache.size,
  };
})();

(function attachPhase54MapCameraEngine() {
  if (typeof Campaign === 'undefined') return;

  Campaign.mapCameraV54 = {
    zoom: 1.0,
    minZoom: 0.75,
    maxZoom: 2.4,
    panX: 0,
    panY: 0,
    tilt25D: true,
    theaterMode: false,
    cloudsPhase: 0,
  };

  Campaign.setMapZoomV54 = function(z) {
    const cam = this.mapCameraV54;
    cam.zoom = Math.max(cam.minZoom, Math.min(cam.maxZoom, Number(z) || 1.0));
    if (typeof this.renderMap === 'function') this.renderMap();
    return cam.zoom;
  };

  Campaign.panMapV54 = function(dx, dy) {
    const cam = this.mapCameraV54;
    const limitX = 320 * cam.zoom;
    const limitY = 200 * cam.zoom;
    cam.panX = Math.max(-limitX, Math.min(limitX, cam.panX + (Number(dx) || 0)));
    cam.panY = Math.max(-limitY, Math.min(limitY, cam.panY + (Number(dy) || 0)));
    if (typeof this.renderMap === 'function') this.renderMap();
    return { panX: cam.panX, panY: cam.panY };
  };

  Campaign.resetMapCameraV54 = function() {
    const cam = this.mapCameraV54;
    cam.zoom = 1.0;
    cam.panX = 0;
    cam.panY = 0;
    if (typeof this.renderMap === 'function') this.renderMap();
    return cam;
  };

  Campaign.toggleMapTilt25D = function(force) {
    const cam = this.mapCameraV54;
    cam.tilt25D = typeof force === 'boolean' ? force : !cam.tilt25D;
    const wrap = document.getElementById('campaignCanvasWrap');
    if (wrap) wrap.classList.toggle('tw3k-tilt-25d', cam.tilt25D);
    return cam.tilt25D;
  };

  Campaign.toggleTheaterModeV54 = function(force) {
    const cam = this.mapCameraV54;
    cam.theaterMode = typeof force === 'boolean' ? force : !cam.theaterMode;
    if (typeof document !== 'undefined' && document.body && document.body.classList) {
      document.body.classList.toggle('tw3k-theater-mode', cam.theaterMode);
    }
    return cam.theaterMode;
  };

  Campaign.screenToMapCoordsV54 = function(sx, sy) {
    const cam = this.mapCameraV54;
    const w = typeof FIELD_W !== 'undefined' ? FIELD_W : 960;
    const h = typeof FIELD_H !== 'undefined' ? FIELD_H : 545;
    const cx = w / 2, cy = h / 2;
    const mx = (sx - cx - cam.panX) / cam.zoom + cx;
    const my = (sy - cy - cam.panY) / cam.zoom + cy;
    return { x: Math.round(mx * 100) / 100, y: Math.round(my * 100) / 100 };
  };

  // Wrap Campaign.renderMap non-destructively with 2.5D Pan/Zoom + Ink-Mist Clouds
  const _origRenderMap = Campaign.renderMap;
  if (typeof _origRenderMap === 'function') {
    Campaign.renderMap = function(...args) {
      const canvas = document.getElementById('campaignCanvas');
      const ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
      const cam = this.mapCameraV54;
      const w = typeof FIELD_W !== 'undefined' ? FIELD_W : 960;
      const h = typeof FIELD_H !== 'undefined' ? FIELD_H : 545;

      if (ctx && typeof ctx.save === 'function') {
        ctx.save();
        if (typeof ctx.clearRect === 'function') ctx.clearRect(0, 0, w, h);
        if (typeof ctx.translate === 'function' && typeof ctx.scale === 'function') {
          ctx.translate(w / 2 + cam.panX, h / 2 + cam.panY);
          ctx.scale(cam.zoom, cam.zoom);
          ctx.translate(-w / 2, -h / 2);
        }
      }

      const res = _origRenderMap.apply(this, args);

      if (ctx && typeof ctx.restore === 'function') {
        // Subtle drifting ink-mist clouds overlay
        cam.cloudsPhase = (cam.cloudsPhase + 0.35) % w;
        if (typeof ctx.beginPath === 'function' && typeof ctx.arc === 'function') {
          ctx.fillStyle = 'rgba(248, 243, 232, 0.14)';
          for (let i = 0; i < 4; i++) {
            const cx = ((i * 270 + cam.cloudsPhase) % (w + 180)) - 90;
            const cy = 65 + (i % 3) * 155;
            ctx.beginPath();
            ctx.arc(cx, cy, 48 + (i % 2) * 18, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }
      return res;
    };
  }
})();
