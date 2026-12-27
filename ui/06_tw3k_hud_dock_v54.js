// =========================================================================
// PHASE 54 UI: FLOATING MAP CAMERA CONTROLS & 3-GENERAL BOTTOM RETINUE DOCK
// =========================================================================

(function attachPhase54HudDockUI() {
  if (typeof Campaign === 'undefined') return;

  const WX_BG = {
    fire: '#b91c1c', wood: '#15803d', water: '#1d4ed8', earth: '#b45309', metal: '#6d28d9'
  };

  Campaign.renderMapControlsV54 = function() {
    const mapWrap = document.getElementById('campaignCanvasWrap');
    if (!mapWrap) return;

    mapWrap.classList.toggle('tw3k-tilt-25d', !!this.mapCameraV54?.tilt25D);

    let bar = document.getElementById('tw3kMapControlsV54');
    const isNew = !bar;
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'tw3kMapControlsV54';
    }
    const cam = this.mapCameraV54 || { zoom: 1, tilt25D: true, theaterMode: false };
    bar.innerHTML = `
      <span class="text-[10px] font-bold text-amber-200 px-1">${Math.round(cam.zoom * 100)}%</span>
      <button type="button" id="v54ZoomIn" class="v54-cam-btn" title="Phóng to">+</button>
      <button type="button" id="v54ZoomOut" class="v54-cam-btn" title="Thu nhỏ">−</button>
      <button type="button" id="v54CamReset" class="v54-cam-btn" title="Về trung tâm">⟳</button>
      <button type="button" id="v54ToggleTilt" class="v54-cam-btn ${cam.tilt25D ? 'active' : ''}" title="Nghiêng 2.5D">2.5D</button>
      <button type="button" id="v54ToggleTheater" class="v54-cam-btn ${cam.theaterMode ? 'active' : ''}" title="Toàn màn hình 100vw">⛶ 100vw</button>
    `;
    if (isNew) mapWrap.appendChild(bar);

    document.getElementById('v54ZoomIn')?.addEventListener('click', () => { this.setMapZoomV54(cam.zoom + 0.25); this.renderMapControlsV54(); });
    document.getElementById('v54ZoomOut')?.addEventListener('click', () => { this.setMapZoomV54(cam.zoom - 0.25); this.renderMapControlsV54(); });
    document.getElementById('v54CamReset')?.addEventListener('click', () => { this.resetMapCameraV54(); this.renderMapControlsV54(); });
    document.getElementById('v54ToggleTilt')?.addEventListener('click', () => { this.toggleMapTilt25D(); this.renderMapControlsV54(); });
    document.getElementById('v54ToggleTheater')?.addEventListener('click', () => { this.toggleTheaterModeV54(); this.renderMapControlsV54(); });
  };

  Campaign.renderBottomRetinueDockV54 = function() {
    const mapWrap = document.getElementById('campaignCanvasWrap');
    if (!mapWrap) return;

    const pf = this.playerFaction || 'BL';
    const myArmies = (this.armies || []).filter(a => a.faction === pf);
    const army = myArmies.find(a => a.id === this.selectedArmyId) || myArmies[0];
    if (!army) return;

    if (typeof this.ensureArmyRetinuesV52 === 'function') this.ensureArmyRetinuesV52(army);
    const sum = typeof this.getArmyRetinueSummary === 'function'
      ? this.getArmyRetinueSummary(army.id)
      : { totalUnits: 0, maxUnits: 18, powerRating: 0, harmony: { label: 'Hòa Hợp' } };

    let dock = document.getElementById('tw3kBottomRetinueDock');
    const isNew = !dock;
    if (!dock) {
      dock = document.createElement('div');
      dock.id = 'tw3kBottomRetinueDock';
    }

    const colsHtml = (army.retinues || []).map((r, idx) => {
      const g = r.generalId ? GENERALS[r.generalId] : null;
      const st = (r.generalId && typeof this.ensureGeneralProgV51 === 'function') ? this.ensureGeneralProgV51(r.generalId) : { level: 1 };
      const portrait = TW3KPortraitStudio.generatePortraitSVG(r.generalId || 'none', 44);
      const pips = [0, 1, 2, 3, 4, 5].map(i => {
        const ur = r.units[i];
        if (!ur) return `<div class="v54-mini-pip empty">·</div>`;
        const u = typeof ELITE_UNITS_24 !== 'undefined' ? ELITE_UNITS_24[ur.unitId] : null;
        const bg = WX_BG[u?.wx || 'earth'] || '#78716c';
        const tag = (u?.short || 'ĐẠO').slice(0, 2);
        return `<div class="v54-mini-pip" style="background:${bg}" title="${u?.name || ur.unitId}">${tag}</div>`;
      }).join('');

      return `<div class="v54-dock-retinue">
        <div class="v54-portrait-frame">${portrait}</div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center justify-between gap-1 text-[10px]">
            <span class="font-bold text-amber-100 truncate">${g ? g.name : `Chưa bổ nhiệm (${idx + 1})`}</span>
            <span class="text-[9px] text-amber-300 font-bold">Lv.${st.level} · ${r.units.length}/6</span>
          </div>
          <div class="v54-mini-units">${pips}</div>
        </div>
      </div>`;
    }).join('');

    dock.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 text-[10px]">
        <div class="flex items-center gap-2">
          <span class="font-extrabold text-amber-300 tracking-wide">⚔ ${army.name || 'Quân Đoàn Bắc Lương'}</span>
          <span class="text-stone-300">${sum.totalUnits}/18 Đạo · Chiến lực <b class="text-amber-200">${sum.powerRating}</b></span>
          <span class="px-1.5 py-0.5 rounded bg-emerald-900/80 border border-emerald-500/50 text-emerald-200 font-bold">${sum.harmony.label}</span>
        </div>
        <button type="button" id="v54OpenCourtQuickBtn" class="v54-cam-btn">🏛 Quản Lý Quân Đoàn & Triều Đình</button>
      </div>
      <div class="v54-dock-grid">${colsHtml}</div>
    `;

    if (isNew) mapWrap.appendChild(dock);

    document.getElementById('v54OpenCourtQuickBtn')?.addEventListener('click', () => {
      if (typeof this.openCourtModal === 'function') this.openCourtModal();
    });
  };

  // Hook into Campaign.renderUI / startNewCampaign so Dock & Camera Controls always stay live
  const _origRenderUI = Campaign.renderUI;
  if (typeof _origRenderUI === 'function') {
    Campaign.renderUI = function(...args) {
      const res = _origRenderUI.apply(this, args);
      this.renderMapControlsV54();
      this.renderBottomRetinueDockV54();
      return res;
    };
  }
})();
