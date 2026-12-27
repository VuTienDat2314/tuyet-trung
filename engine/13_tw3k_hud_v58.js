// =========================================================================
// PHASE 58 (v58.0): TRUE TW:3K 100vw x 100vh EDGE-TO-EDGE HUD ENGINE
// - Replaces boxed web layout with full-bleed 2K painted parchment map
// - Organic Sumi-e ink-cloud masked panels
// - Live-synced Imperial Resource Strip, 5 Grand Chamber medallions, Minimap
// - Bottom-left 2K Leader Cutout silhouette bleed
// - Bottom-center 3-General x 6 Vertical Unit Cards (18 units) Retinue Dock
// - Bottom-right 5-Season Watercolor Compass Wheel & Bronze End-Turn Seal
// =========================================================================

const TW3KHudV58 = (function createTw3kHudV58() {
  const MAP_2K_SRC = './assets/ui/campaign_map_2k.webp';
  const WHEEL_SRC  = './assets/ui/seasonal_wheel_5.png';
  const MASK_SRC   = './assets/ui/ink_cloud_mask.png';

  const WX_COLORS = {
    earth: '#ca8a04',
    metal: '#9333ea',
    wood:  '#16a34a',
    fire:  '#dc2626',
    water: '#2563eb',
  };
  const WX_GLYPH = { earth: '土', metal: '金', wood: '木', fire: '火', water: '水' };
  const SEASON_ANGLE = { spring: 0, summer: 72, autumn: 144, winter: 216, harvest: 288 };

  let _mapImg = null;
  let _mapLoaded = false;
  let _activeArmyIdx = 0;
  let _fullscreen = true;
  let _inspectorOpen = false;
  let _mounted = false;

  function preloadMapBackdrop() {
    if (typeof Image === 'undefined') return;
    if (_mapImg) return;
    _mapImg = new Image();
    _mapImg.onload = () => {
      _mapLoaded = true;
      if (typeof Campaign !== 'undefined' && typeof Campaign.renderMap === 'function') {
        Campaign.renderMap();
      }
      renderMinimap();
    };
    _mapImg.src = MAP_2K_SRC;
  }

  function patchCampaignMapRenderer() {
    if (typeof Campaign === 'undefined' || Campaign.__v58MapPatched) return;
    Campaign.__v58MapPatched = true;

    const origRenderMap = Campaign.renderMap.bind(Campaign);
    Campaign.renderMap = function patchedRenderMapV58() {
      const canvas = document.getElementById('campaignCanvas');
      const wrap = document.getElementById('campaignCanvasWrap');
      if (canvas && wrap && _fullscreen && typeof window !== 'undefined' && window.innerWidth > 300) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
      }
      // Run original renderer (draws cities, roads, borders, armies, labels)
      origRenderMap();

      // If 2K painted map is loaded, composite it cleanly underneath via destination-over
      // OR redraw painted backdrop + cities cleanly
      if (canvas && _mapLoaded && _mapImg) {
        const ctx = canvas.getContext && canvas.getContext('2d');
        if (ctx) {
          // Overlay painted 2K map smoothly blended with the parchment & ink lines
          ctx.save();
          ctx.globalCompositeOperation = 'multiply';
          ctx.globalAlpha = 0.84;
          ctx.drawImage(_mapImg, 0, 0, canvas.width, canvas.height);
          ctx.restore();

          // Re-crisp city emblems & banners lightly by boosting contrast on top
          renderMinimap();
        }
      }
    };

    const origUpdateUI = typeof Campaign.updateUI === 'function' ? Campaign.updateUI.bind(Campaign) : null;
    if (origUpdateUI) {
      Campaign.updateUI = function patchedUpdateUIV58(...args) {
        const res = origUpdateUI(...args);
        sync();
        return res;
      };
    }
  }

  function renderMinimap() {
    const mini = document.getElementById('tw3kV58Minimap');
    if (!mini || !mini.getContext) return;
    const ctx = mini.getContext('2d');
    const w = mini.width;
    const h = mini.height;
    ctx.clearRect(0, 0, w, h);

    if (_mapLoaded && _mapImg) {
      ctx.drawImage(_mapImg, 0, 0, w, h);
    } else {
      ctx.fillStyle = '#d8ccb2';
      ctx.fillRect(0, 0, w, h);
    }

    // Subtle dark border shade
    ctx.fillStyle = 'rgba(18, 14, 10, 0.16)';
    ctx.fillRect(0, 0, w, h);

    if (typeof Campaign !== 'undefined' && Array.isArray(Campaign.cities)) {
      const fw = (typeof FIELD_W !== 'undefined') ? FIELD_W : 1100;
      const fh = (typeof FIELD_H !== 'undefined') ? FIELD_H : 640;
      const factions = (typeof FACTIONS !== 'undefined') ? FACTIONS : {};
      Campaign.cities.forEach((c) => {
        const mx = (c.x / fw) * w;
        const my = (c.y / fh) * h;
        const fColor = factions[c.owner]?.color || '#b91c1c';
        ctx.beginPath();
        ctx.arc(mx, my, c.owner === Campaign.playerFaction ? 4.2 : 3.2, 0, Math.PI * 2);
        ctx.fillStyle = fColor;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#fef3c7';
        ctx.stroke();
      });
    }
  }

  function getActiveFactionMeta() {
    const pf = (typeof Campaign !== 'undefined' && Campaign.playerFaction) ? Campaign.playerFaction : 'BL';
    const eraId = (typeof Campaign !== 'undefined' && Campaign.eraId) ? Campaign.eraId : undefined;
    if (typeof Campaign !== 'undefined' && typeof Campaign.getFactionInfo === 'function') {
      const info = Campaign.getFactionInfo(pf, eraId);
      if (info) return info;
    }
    if (typeof FACTIONS !== 'undefined' && FACTIONS[pf]) {
      return { id: pf, ...FACTIONS[pf] };
    }
    return { id: pf, name: 'Thế Lực', shortName: pf, leaderId: 'xu_fengnian', color: '#c9a050' };
  }

  function getPlayerArmies() {
    if (typeof Campaign === 'undefined' || !Array.isArray(Campaign.armies)) return [];
    const pf = Campaign.playerFaction || 'BL';
    return Campaign.armies.filter((a) => a.faction === pf);
  }

  function buildFallbackRetinueColumns(army) {
    const fMeta = getActiveFactionMeta();
    const pf = fMeta.id || 'BL';
    const shortName = fMeta.shortName || fMeta.name || 'Trung Quân';
    const wxOrder = ['earth', 'metal', 'fire'];
    const defaultUnitsByWx = {
      earth: ['beiliang_iron_guard', 'beiliang_iron_guard', 'imperial_shield_wall', 'imperial_shield_wall', 'beiliang_iron_guard', 'imperial_shield_wall'],
      metal: ['sword_sect_disciples', 'sword_sect_disciples', 'shadow_blade_guard', 'shadow_blade_guard', 'sword_sect_disciples', 'shadow_blade_guard'],
      fire:  ['snow_dragon_cavalry', 'snow_dragon_cavalry', 'heavy_lancer_cavalry', 'heavy_lancer_cavalry', 'snow_dragon_cavalry', 'heavy_lancer_cavalry'],
    };

    const chosen = [];
    const seen = new Set();
    const addGen = (gid) => {
      if (!gid || gid === 'none' || seen.has(gid) || chosen.length >= 3) return;
      const g = (typeof GENERALS !== 'undefined' && GENERALS[gid]) ? GENERALS[gid] : null;
      if (g) {
        seen.add(gid);
        chosen.push({ id: gid, name: g.name || shortName, wx: g.wxClass || wxOrder[chosen.length % 3] });
      }
    };

    if (army && Array.isArray(army.squads)) {
      army.squads.forEach((sq) => addGen(sq && (sq.general || sq.generalId)));
    }
    if (army && Array.isArray(army.generalIds)) {
      army.generalIds.forEach((gid) => addGen(gid));
    }
    if (fMeta.leaderId) addGen(fMeta.leaderId);

    if (chosen.length < 3 && typeof GENERALS !== 'undefined' && GENERALS) {
      Object.entries(GENERALS).forEach(([gid, g]) => {
        if (chosen.length >= 3 || gid === 'none' || !g) return;
        if (g.faction === pf || (Array.isArray(g.factions) && g.factions.includes(pf))) {
          addGen(gid);
        }
      });
    }

    const roleTitles = [`Chủ Soái ${shortName}`, `Tiên Phong ${shortName}`, `Hậu Quân ${shortName}`];
    while (chosen.length < 3) {
      const idx = chosen.length;
      chosen.push({
        id: fMeta.leaderId || 'xu_fengnian',
        name: roleTitles[idx] || `Tướng Lĩnh ${shortName}`,
        wx: wxOrder[idx % wxOrder.length],
      });
    }

    return chosen.slice(0, 3).map((g, idx) => {
      const unitWx = wxOrder.includes(g.wx) ? g.wx : wxOrder[idx % 3];
      const uList = defaultUnitsByWx[unitWx] || defaultUnitsByWx.earth;
      return {
        generalId: g.id,
        generalName: g.name,
        wx: unitWx,
        units: uList.map((uid) => ({
          unitId: uid,
          name: (typeof ELITE_UNITS_24 !== 'undefined' && ELITE_UNITS_24[uid]?.name) || 'Tinh Binh',
          wx: (typeof ELITE_UNITS_24 !== 'undefined' && ELITE_UNITS_24[uid]?.wx) || unitWx,
          count: 120,
          maxCount: 120,
          hpPct: 100,
        })),
      };
    });
  }

  function extractRetinueColumns(army) {
    if (!army) return buildFallbackRetinueColumns(null);
    // Try v52 3-General Retinue Engine first
    if (typeof RetinueEngineV52 !== 'undefined' && typeof RetinueEngineV52.ensureArmyRetinue === 'function') {
      try {
        const ret = RetinueEngineV52.ensureArmyRetinue(army);
        if (ret && Array.isArray(ret.retinues) && ret.retinues.length >= 3) {
          return ret.retinues.slice(0, 3).map((r) => {
            const gen = (typeof GENERALS !== 'undefined' && GENERALS[r.generalId]) ? GENERALS[r.generalId] : null;
            const wx = gen?.wxClass || r.wx || 'earth';
            const rawUnits = Array.isArray(r.units) ? r.units : [];
            const sixUnits = [];
            for (let i = 0; i < 6; i++) {
              const u = rawUnits[i] || rawUnits[0] || { unitId: 'beiliang_iron_guard', count: 120, maxCount: 120 };
              const uDef = (typeof ELITE_UNITS_24 !== 'undefined' && ELITE_UNITS_24[u.unitId]) ? ELITE_UNITS_24[u.unitId] : null;
              const maxC = u.maxCount || uDef?.size || 120;
              const curC = (typeof u.count === 'number') ? u.count : maxC;
              sixUnits.push({
                unitId: u.unitId || 'beiliang_iron_guard',
                name: uDef?.name || u.name || 'Tinh Binh',
                wx: uDef?.wx || wx,
                count: curC,
                maxCount: maxC,
                hpPct: Math.max(8, Math.min(100, Math.round((curC / Math.max(1, maxC)) * 100))),
              });
            }
            return {
              generalId: r.generalId || getActiveFactionMeta().leaderId || 'xu_fengnian',
              generalName: gen?.name || r.generalName || 'Tướng Lĩnh',
              wx,
              units: sixUnits,
            };
          });
        }
      } catch (_) {}
    }
    return buildFallbackRetinueColumns(army);
  }

  function renderRetinueDockHtml() {
    const fMeta = getActiveFactionMeta();
    const armies = getPlayerArmies();
    if (_activeArmyIdx >= armies.length) _activeArmyIdx = 0;
    const activeArmy = armies[_activeArmyIdx] || null;
    const cols = extractRetinueColumns(activeArmy);

    const fallbackArmyLabel = `Quân Đoàn ${fMeta.shortName || fMeta.name || 'Trung Quân'}`;
    const tabsHtml = (armies.length > 0 ? armies : [{ name: fallbackArmyLabel }]).slice(0, 4).map((a, idx) => {
      const label = a.name || `Quân Đoàn ${idx + 1}`;
      return `<button type="button" class="tw3k-v58-army-tab tw3k-interactive ${idx === _activeArmyIdx ? 'active' : ''}" data-army-idx="${idx}">${label}</button>`;
    }).join('');

    const colsHtml = cols.map((col) => {
      const bustSrc = (typeof TW3KArtPackV57 !== 'undefined')
        ? TW3KArtPackV57.getPortraitPath(col.generalId, 'bust')
        : './assets/portraits/xu_fengnian_bust.webp';
      const wxColor = WX_COLORS[col.wx] || '#ca8a04';
      const wxGlyph = WX_GLYPH[col.wx] || '土';

      const cardsHtml = col.units.map((u) => {
        const cardSrc = `./assets/units/unit_${u.wx || 'earth'}.webp`;
        return `
          <div class="tw3k-v58-unit-card tw3k-interactive" data-unit-id="${u.unitId}" title="${u.name} (${u.count}/${u.maxCount})">
            <img src="${cardSrc}" alt="${u.name}" />
            <span class="tw3k-v58-unit-count">${u.count}</span>
            <div class="tw3k-v58-unit-hp"><div class="tw3k-v58-unit-hp-fill" style="width:${u.hpPct}%"></div></div>
          </div>`;
      }).join('');

      return `
        <div class="tw3k-v58-retinue-col" data-wx="${col.wx}" data-gen-id="${col.generalId}">
          <div class="tw3k-v58-gen-card tw3k-interactive" data-open-char="${col.generalId}" title="${col.generalName} — Nhấn để mở Sảnh Nhân Vật">
            <img src="${bustSrc}" alt="${col.generalName}" />
            <span class="tw3k-v58-gen-wx" style="background:${wxColor}">${wxGlyph}</span>
            <div class="tw3k-v58-gen-name">${col.generalName}</div>
          </div>
          <div class="tw3k-v58-units-row">${cardsHtml}</div>
        </div>`;
    }).join('');

    return `
      <div class="tw3k-v58-army-tabs">${tabsHtml}</div>
      <div class="tw3k-v58-retinue-dock" id="tw3kV58RetinueDock">${colsHtml}</div>
    `;
  }

  function buildHudMarkup() {
    return `
      <div id="tw3kV58MapVignette"></div>
      <div id="tw3kHudV58" data-version="58.0">
        <!-- TOP-LEFT: Faction Seal + 5 Grand Chambers -->
        <div class="tw3k-v58-top-left">
          <div class="tw3k-v58-faction-plate tw3k-interactive">
            <div id="tw3kV58SealOrb" class="tw3k-v58-seal-orb">涼</div>
            <div class="tw3k-v58-faction-meta">
              <div id="tw3kV58FactionName" class="tw3k-v58-faction-name">Bắc Lương Vương Phủ</div>
              <div id="tw3kV58FactionSub" class="tw3k-v58-faction-sub">Tân Lịch • Giang Hồ (Romance)</div>
            </div>
          </div>
          <div class="tw3k-v58-chamber-strip">
            <button type="button" class="tw3k-v58-chamber-btn tw3k-interactive" data-chamber="character"><span class="glyph">⚔</span> Nhân Vật</button>
            <button type="button" class="tw3k-v58-chamber-btn tw3k-interactive" data-chamber="court"><span class="glyph">🏛</span> Triều Đình</button>
            <button type="button" class="tw3k-v58-chamber-btn tw3k-interactive" data-chamber="diplomacy"><span class="glyph">📜</span> Ngoại Giao</button>
            <button type="button" class="tw3k-v58-chamber-btn tw3k-interactive" data-chamber="reforms"><span class="glyph">🌸</span> Cải Cách</button>
            <button type="button" class="tw3k-v58-chamber-btn tw3k-interactive" data-chamber="compendium"><span class="glyph">📖</span> Tàng Kinh</button>
            <button type="button" class="tw3k-v58-chamber-btn tw3k-interactive" id="tw3kV58InspectorBtn"><span class="glyph">🏰</span> Thành/Quân</button>
          </div>
        </div>

        <!-- TOP-CENTER: Imperial Treasury & Resource Strip -->
        <div class="tw3k-v58-top-bar tw3k-interactive" id="tw3kV58ResourceBar">
          <div class="tw3k-v58-res-item">
            <span class="tw3k-v58-res-icon">🪙</span>
            <span class="tw3k-v58-res-label">Ngân Khố</span>
            <span id="tw3kV58Gold" class="tw3k-v58-res-val">1150</span>
            <span id="tw3kV58GoldNet" class="tw3k-v58-res-net">(+240)</span>
          </div>
          <div class="tw3k-v58-res-divider"></div>
          <div class="tw3k-v58-res-item">
            <span class="tw3k-v58-res-icon">🌾</span>
            <span class="tw3k-v58-res-label">Lương Thảo</span>
            <span id="tw3kV58Food" class="tw3k-v58-res-val">1350</span>
            <span id="tw3kV58FoodNet" class="tw3k-v58-res-net">(+120)</span>
          </div>
          <div class="tw3k-v58-res-divider"></div>
          <div class="tw3k-v58-res-item">
            <span class="tw3k-v58-res-icon">🏯</span>
            <span class="tw3k-v58-res-label">Thành Trì</span>
            <span id="tw3kV58Cities" class="tw3k-v58-res-val">4/9</span>
          </div>
          <div class="tw3k-v58-res-divider"></div>
          <div class="tw3k-v58-res-item">
            <span class="tw3k-v58-res-icon">🐉</span>
            <span class="tw3k-v58-res-label">Long Khí</span>
            <span id="tw3kV58DragonQi" class="tw3k-v58-res-val">46</span>
          </div>
          <div class="tw3k-v58-res-divider"></div>
          <div class="tw3k-v58-res-item">
            <span class="tw3k-v58-res-icon">👑</span>
            <span class="tw3k-v58-res-label">Uy Danh</span>
            <span id="tw3kV58Prestige" class="tw3k-v58-res-val">Phiên Vương</span>
          </div>
        </div>

        <!-- TOP-RIGHT: Tactical Minimap Scroll & Utility Controls -->
        <div class="tw3k-v58-top-right">
          <div class="tw3k-v58-minimap-frame tw3k-interactive">
            <div class="tw3k-v58-minimap-title">Dư Đồ Thiên Hạ</div>
            <canvas id="tw3kV58Minimap" width="224" height="126"></canvas>
          </div>
          <div class="tw3k-v58-util-row tw3k-interactive">
            <button type="button" class="tw3k-v58-util-btn" id="tw3kV58SaveBtn">💾 Lưu</button>
            <button type="button" class="tw3k-v58-util-btn" id="tw3kV58LoadBtn">📂 Tải</button>
            <button type="button" class="tw3k-v58-util-btn" id="tw3kV58LegacyBtn">🖥 Chế Độ Cũ</button>
          </div>
        </div>

        <!-- BOTTOM-LEFT: 2K Leader Cutout Silhouette Bleed & Info -->
        <div class="tw3k-v58-leader-corner" id="tw3kV58LeaderCorner">
          <div class="tw3k-v58-leader-inkbg"></div>
          <img id="tw3kV58LeaderCutout" class="tw3k-v58-leader-cutout" src="./assets/portraits/xu_fengnian_full.webp" alt="Từ Phượng Niên" title="Nhấn để mở Sảnh Nhân Vật" />
          <div class="tw3k-v58-leader-info">
            <div id="tw3kV58LeaderName" class="tw3k-v58-leader-name">Từ Phượng Niên</div>
            <div id="tw3kV58LeaderTitle" class="tw3k-v58-leader-title">Bắc Lương Thế Tử • Hành Thổ</div>
            <div id="tw3kV58LeaderStatus" class="tw3k-v58-leader-statline">Lăng Châu • Dân Tâm 82%<br/>3 Tướng • 18 Đạo Tinh Binh</div>
          </div>
        </div>

        <!-- BOTTOM-CENTER: 3-General x 6 Vertical Unit Cards Retinue Dock -->
        <div class="tw3k-v58-retinue-wrap" id="tw3kV58RetinueWrap">
          ${renderRetinueDockHtml()}
        </div>

        <!-- BOTTOM-RIGHT: 5-Season Watercolor Compass Wheel & End Turn Seal -->
        <div class="tw3k-v58-season-corner" id="tw3kV58SeasonCorner">
          <div id="tw3kV58SeasonPill" class="tw3k-v58-season-pill">Mùa Xuân • Năm 1 • Lượt 1</div>
          <div class="tw3k-v58-wheel-box tw3k-interactive">
            <img id="tw3kV58WheelImg" class="tw3k-v58-wheel-img" src="${WHEEL_SRC}" alt="Bánh Xe 5 Mùa" />
            <button type="button" id="tw3kV58EndTurnBtn" class="tw3k-v58-endturn-btn" title="Qua Lượt Chiến Dịch">
              <span class="seal-char">進</span>
              <span>QUA LƯỢT</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function bindEvents() {
    const root = document.getElementById('tw3kHudV58');
    if (!root || root.__v58Bound) return;
    root.__v58Bound = true;

    root.addEventListener('click', (e) => {
      const chamberBtn = e.target.closest && e.target.closest('[data-chamber]');
      if (chamberBtn) {
        const key = chamberBtn.getAttribute('data-chamber');
        if (typeof Campaign !== 'undefined' && typeof Campaign.openGrandChamberV55 === 'function') {
          Campaign.openGrandChamberV55(key);
        } else if (typeof TW3KChambersV55 !== 'undefined' && typeof TW3KChambersV55.open === 'function') {
          TW3KChambersV55.open(key);
        }
        return;
      }

      const charCard = e.target.closest && e.target.closest('[data-open-char]');
      if (charCard) {
        const gid = charCard.getAttribute('data-open-char');
        if (typeof Campaign !== 'undefined' && typeof Campaign.openGrandChamberV55 === 'function') {
          Campaign.openGrandChamberV55('character', { genId: gid });
        }
        return;
      }

      const armyTab = e.target.closest && e.target.closest('[data-army-idx]');
      if (armyTab) {
        selectArmy(parseInt(armyTab.getAttribute('data-army-idx'), 10) || 0);
        return;
      }

      if (e.target.closest && e.target.closest('#tw3kV58LeaderCutout')) {
        if (typeof Campaign !== 'undefined' && typeof Campaign.openGrandChamberV55 === 'function') {
          Campaign.openGrandChamberV55('character', { genId: getActiveFactionMeta().leaderId || 'xu_fengnian' });
        }
        return;
      }

      if (e.target.closest && e.target.closest('#tw3kV58EndTurnBtn')) {
        if (typeof Campaign !== 'undefined' && typeof Campaign.endTurn === 'function') {
          Campaign.endTurn();
          sync();
        }
        return;
      }

      if (e.target.closest && e.target.closest('#tw3kV58InspectorBtn')) {
        toggleInspector();
        return;
      }

      if (e.target.closest && e.target.closest('#tw3kV58LegacyBtn')) {
        setFullscreenMode(!_fullscreen);
        return;
      }

      if (e.target.closest && e.target.closest('#tw3kV58SaveBtn')) {
        try {
          if (typeof Campaign !== 'undefined' && typeof Campaign.saveGame === 'function') {
            Campaign.saveGame();
          }
          if (typeof TW3KDesktopFinaleV72 !== 'undefined' && typeof TW3KDesktopFinaleV72.saveSlot === 'function') {
            TW3KDesktopFinaleV72.saveSlot('autosave');
          } else if (typeof TW3KUnifiedSaveFinaleV85 !== 'undefined' && typeof TW3KUnifiedSaveFinaleV85.saveUnifiedSlot === 'function') {
            TW3KUnifiedSaveFinaleV85.saveUnifiedSlot('autosave');
          }
          if (typeof TW3KUnifiedSaveFinaleV85 !== 'undefined' && typeof TW3KUnifiedSaveFinaleV85.saveUnifiedSlot === 'function' &&
              !(typeof TW3KDesktopFinaleV72 !== 'undefined' && TW3KDesktopFinaleV72._v85SaveWrapped)) {
            TW3KUnifiedSaveFinaleV85.saveUnifiedSlot('autosave');
          }
          if (typeof Campaign !== 'undefined' && typeof Campaign.log === 'function') {
            Campaign.log('Đã lưu chiến dịch thành công.', 'info');
          }
        } catch (_) {}
        return;
      }

      if (e.target.closest && e.target.closest('#tw3kV58LoadBtn')) {
        try {
          if (typeof Campaign !== 'undefined' && typeof Campaign.loadGame === 'function') {
            Campaign.loadGame();
          }
          if (typeof TW3KUnifiedSaveFinaleV85 !== 'undefined' && typeof TW3KUnifiedSaveFinaleV85.loadUnifiedSlot === 'function') {
            TW3KUnifiedSaveFinaleV85.loadUnifiedSlot('autosave');
          } else if (typeof TW3KDesktopFinaleV72 !== 'undefined' && typeof TW3KDesktopFinaleV72.loadSlot === 'function') {
            TW3KDesktopFinaleV72.loadSlot('autosave');
          }
          sync();
          if (typeof TW3KUiStateMenusV106 !== 'undefined' && typeof TW3KUiStateMenusV106.syncActiveFactionHud === 'function') {
            TW3KUiStateMenusV106.syncActiveFactionHud();
          }
          if (typeof TW3KMap3DV59 !== 'undefined' && typeof TW3KMap3DV59.syncEntities3D === 'function') {
            TW3KMap3DV59.syncEntities3D();
          }
          if (typeof TW3KLivingMap3DV68 !== 'undefined' && typeof TW3KLivingMap3DV68.refreshAll === 'function') {
            TW3KLivingMap3DV68.refreshAll();
          }
        } catch (_) {}
        return;
      }
    });
  }

  function sync() {
    if (!_mounted) return;
    const byId = (id) => document.getElementById(id);
    const readText = (id, fallback) => {
      const el = byId(id);
      return (el && el.textContent !== undefined && el.textContent !== null && String(el.textContent).trim() !== '') ? String(el.textContent).trim() : fallback;
    };

    const goldEl = byId('tw3kV58Gold');
    const goldNetEl = byId('tw3kV58GoldNet');
    const foodEl = byId('tw3kV58Food');
    const foodNetEl = byId('tw3kV58FoodNet');
    const citiesEl = byId('tw3kV58Cities');
    const dqEl = byId('tw3kV58DragonQi');
    const presEl = byId('tw3kV58Prestige');

    if (goldEl) goldEl.textContent = readText('campGold', String(Campaign?.gold ?? 1150));
    if (goldNetEl) {
      const gn = readText('campGoldNet', '(+0)');
      goldNetEl.textContent = gn;
      if (goldNetEl.classList) goldNetEl.classList.toggle('neg', gn.includes('-'));
    }
    if (foodEl) foodEl.textContent = readText('campFood', String(Campaign?.food ?? 1350));
    if (foodNetEl) {
      const fn = readText('campFoodNet', '(+0)');
      foodNetEl.textContent = fn;
      if (foodNetEl.classList) foodNetEl.classList.toggle('neg', fn.includes('-'));
    }
    if (citiesEl) {
      if (typeof Campaign !== 'undefined' && Array.isArray(Campaign.cities) && Campaign.cities.length > 0) {
        const owned = Campaign.cities.filter((c) => c.owner === Campaign.playerFaction).length;
        citiesEl.textContent = `${owned}/${Campaign.cities.length}`;
      } else {
        citiesEl.textContent = readText('campCitiesCount', '0/0');
      }
    }
    if (dqEl) dqEl.textContent = readText('campDragonQi', '46').split(' ')[0];
    if (presEl) presEl.textContent = readText('campPrestigeVal', 'Phiên Vương');

    // Sync Season Wheel rotation & turn pill
    const seasonObj = (typeof Campaign !== 'undefined' && Campaign.getSeason) ? Campaign.getSeason() : { id: 'spring', name: 'Mùa Xuân' };
    const turn = (typeof Campaign !== 'undefined' && Campaign.turn) ? Campaign.turn : 1;
    const year = Math.floor((turn - 1) / 4) + 1;
    const seasonPill = byId('tw3kV58SeasonPill');
    if (seasonPill) seasonPill.textContent = `${seasonObj.name || 'Mùa Xuân'} • Năm ${year} • Lượt ${turn}`;

    const wheelImg = byId('tw3kV58WheelImg');
    if (wheelImg && wheelImg.style) {
      const angle = SEASON_ANGLE[seasonObj.id] || ((turn - 1) * 72);
      wheelImg.style.transform = `rotate(${angle}deg)`;
    }

    // Sync Faction & Leader cutout dynamically
    const fInfo = getActiveFactionMeta();
    const fnameEl = byId('tw3kV58FactionName');
    if (fnameEl) fnameEl.textContent = fInfo.name || fInfo.shortName || 'Thế Lực';

    const leaderId = fInfo.leaderId || 'xu_fengnian';
    const cutoutEl = byId('tw3kV58LeaderCutout');
    if (cutoutEl && typeof TW3KArtPackV57 !== 'undefined') {
      cutoutEl.src = TW3KArtPackV57.getPortraitPath(leaderId, 'full');
      cutoutEl.alt = fInfo.name || fInfo.shortName || 'Thủ Lĩnh';
    }

    // Re-render 3x6 Retinue Dock
    const wrap = byId('tw3kV58RetinueWrap');
    if (wrap) {
      wrap.innerHTML = renderRetinueDockHtml();
    }

    renderMinimap();
  }

  function selectArmy(idx) {
    _activeArmyIdx = Math.max(0, idx | 0);
    sync();
  }

  function toggleInspector() {
    _inspectorOpen = !_inspectorOpen;
    if (document.body && document.body.classList) {
      document.body.classList.toggle('tw3k-v58-inspector-open', _inspectorOpen);
    }
  }

  function setFullscreenMode(enabled) {
    _fullscreen = !!enabled;
    if (document.body && document.body.classList) {
      document.body.classList.toggle('tw3k-v58-fullscreen', _fullscreen);
    }
    const root = document.getElementById('tw3kHudV58');
    if (root && root.style) {
      root.style.display = _fullscreen ? 'block' : 'none';
    }
    if (typeof Campaign !== 'undefined' && typeof Campaign.renderMap === 'function') {
      Campaign.renderMap();
    }
  }

  function mount() {
    if (typeof document === 'undefined' || !document.body) return false;
    let host = document.getElementById('tw3kHudV58Host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'tw3kHudV58Host';
      host.innerHTML = buildHudMarkup();
      document.body.appendChild(host);
    } else if (!document.getElementById('tw3kHudV58')) {
      host.innerHTML = buildHudMarkup();
    }

    _mounted = true;
    document.body.classList.add('tw3k-v58-fullscreen');
    bindEvents();
    preloadMapBackdrop();
    patchCampaignMapRenderer();
    sync();

    // Support URL hash for automated visual QA of specific chambers (e.g., #chamber=character)
    if (typeof window !== 'undefined' && window.location && window.location.hash) {
      const m = window.location.hash.match(/chamber=([a-z]+)/i);
      if (m && typeof Campaign !== 'undefined' && typeof Campaign.openGrandChamberV55 === 'function') {
        setTimeout(() => Campaign.openGrandChamberV55(m[1], { genId: 'tu_phuong_nien' }), 350);
      }
    }
    return true;
  }

  function getHudState() {
    const dock = document.getElementById('tw3kV58RetinueDock');
    const wrap = document.getElementById('tw3kV58RetinueWrap');
    const html = (dock && dock.innerHTML) ? dock.innerHTML : (wrap ? wrap.innerHTML : '');
    const genCount = (html.match(/tw3k-v58-gen-card/g) || []).length;
    const unitCount = (html.match(/tw3k-v58-unit-card/g) || []).length;
    return {
      version: '58.0',
      mounted: _mounted,
      fullscreen: _fullscreen,
      inspectorOpen: _inspectorOpen,
      mapBackdropSrc: MAP_2K_SRC,
      wheelSrc: WHEEL_SRC,
      maskSrc: MASK_SRC,
      activeArmyIdx: _activeArmyIdx,
      generalCardsCount: genCount,
      verticalUnitCardsCount: unitCount,
    };
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => setTimeout(mount, 80));
    } else {
      setTimeout(mount, 40);
    }
  }

  return {
    version: '58.0',
    MAP_2K_SRC,
    WHEEL_SRC,
    MASK_SRC,
    mount,
    sync,
    selectArmy,
    toggleInspector,
    setFullscreenMode,
    renderMinimap,
    getHudState,
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KHudV58 = TW3KHudV58;
}
