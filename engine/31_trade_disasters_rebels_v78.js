/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 78 (v78.0)
 * 3D Raidable Trade Routes, Seasonal Disasters/Plagues & Jianghu Rebellions
 * Hard Rule: MICRO_ALLOWED = false (Grand Strategy + Tactical Auto-Battler)
 * ============================================================================ */

const TW3KTradeDisastersRebelsV78 = (() => {
  'use strict';

  const STORAGE_KEY = 'tuyet_trung_v78_trade_disasters_v1';
  const MICRO_ALLOWED = false;
  const REBELLION_THRESHOLD = 25;

  const DEFAULT_TRADE_ROUTES = [
    {
      id: 'route_bl_ld',
      name: 'Trà Mã Cổ Đạo (Bắc Lương – Ly Dương)',
      from: 'Thanh Lương',
      to: 'Thái An Thành',
      type: 'land',
      baseIncome: 420,
      status: 'active',
      raidsCount: 0,
      raidedBy: null,
      waypoints3D: [[-38, -22], [-18, -14], [4, -6], [24, 4]]
    },
    {
      id: 'route_bl_ts',
      name: 'Thương Lộ Tây Sở – Thanh Lương',
      from: 'Thanh Lương',
      to: 'Tây Sở Cố Đô',
      type: 'land',
      baseIncome: 360,
      status: 'active',
      raidsCount: 0,
      raidedBy: null,
      waypoints3D: [[-38, -22], [-30, 2], [-16, 22]]
    },
    {
      id: 'route_ld_vd',
      name: 'Hải Lộ Đông Hải – Võ Đế Thành',
      from: 'Thái An Thành',
      to: 'Võ Đế Thành',
      type: 'sea',
      baseIncome: 510,
      status: 'active',
      raidsCount: 0,
      raidedBy: null,
      waypoints3D: [[24, 4], [42, 8], [56, 16]]
    },
    {
      id: 'route_bm_bl',
      name: 'Biên Mậu Mãng – Lương',
      from: 'Bắc Mãng Vương Đình',
      to: 'Thanh Lương',
      type: 'land',
      baseIncome: 310,
      status: 'active',
      raidsCount: 0,
      raidedBy: null,
      waypoints3D: [[-20, -48], [-28, -36], [-38, -22]]
    },
    {
      id: 'route_ld_wd',
      name: 'Đạo Lộ Võ Đang – Kinh Đô',
      from: 'Võ Đang Sơn',
      to: 'Thái An Thành',
      type: 'land',
      baseIncome: 290,
      status: 'active',
      raidsCount: 0,
      raidedBy: null,
      waypoints3D: [[2, 18], [14, 12], [24, 4]]
    },
    {
      id: 'route_ts_vd',
      name: 'Tơ Lụa Giang Nam – Đông Hải',
      from: 'Tây Sở Cố Đô',
      to: 'Võ Đế Thành',
      type: 'sea',
      baseIncome: 460,
      status: 'active',
      raidsCount: 0,
      raidedBy: null,
      waypoints3D: [[-16, 22], [18, 26], [56, 16]]
    }
  ];

  const DISASTER_TYPES = {
    blizzard_freeze: {
      id: 'blizzard_freeze',
      name: 'Đại Bão Tuyết Phương Bắc',
      season: 'winter',
      duration: 2,
      foodPenaltyPct: 20,
      orderPenalty: -8,
      popLossPerTurn: 6000,
      contagious: false,
      desc: 'Tuyết phủ kín đường tiếp tế (-20% lương thực, -8 Trật Tự trong 2 lượt).'
    },
    drought_locust: {
      id: 'drought_locust',
      name: 'Hạn Hán & Nạn Châu Chấu',
      season: 'summer',
      duration: 2,
      foodPenaltyPct: 35,
      orderPenalty: -12,
      popLossPerTurn: 10000,
      contagious: false,
      desc: 'Mùa màng thất bát nặng (-35% lương thực, -12 Trật Tự, dễ gây nạn đói).'
    },
    plague_outbreak: {
      id: 'plague_outbreak',
      name: 'Ôn Dịch Giang Nam',
      season: 'autumn',
      duration: 3,
      foodPenaltyPct: 10,
      orderPenalty: -14,
      popLossPerTurn: 18000,
      contagious: true,
      desc: 'Dịch bệnh lan rộng (-18,000 dân/lượt, -14 Trật Tự), sẽ lây sang quận lân cận nếu không Cách Ly.'
    },
    flood_yellow_river: {
      id: 'flood_yellow_river',
      name: 'Đại Hồng Thủy Vỡ Đê',
      season: 'spring',
      duration: 2,
      foodPenaltyPct: 25,
      orderPenalty: -10,
      popLossPerTurn: 12000,
      contagious: false,
      desc: 'Nước lũ phá hủy đê điều và cắt giảm thương mại địa phương.'
    }
  };

  const REBEL_FACTIONS = [
    { id: 'rebel_hac_thuy', name: 'Hắc Thủy Đạo Tặc', leader: 'Hắc Thủy Lão Ma', units: 7, power: 820 },
    { id: 'rebel_luc_lam', name: 'Lục Lâm Thảo Khấu', leader: 'Huyết Đao Vương', units: 8, power: 910 },
    { id: 'rebel_tay_so', name: 'Tây Sở Nghĩa Quân', leader: 'Cựu Tướng Tây Sở', units: 9, power: 1060 },
    { id: 'rebel_bach_lien', name: 'Bạch Liên Loạn Đảng', leader: 'Bạch Liên Yêu Đạo', units: 6, power: 760 }
  ];

  let _mounted = false;
  let _routes = [];
  let _activeDisasters = [];
  let _rebellions = [];
  let _commanderyOrder = {};
  let _eventLog = [];

  function _defaultOrderMap() {
    return {
      thanh_luong: 74,
      thai_an: 68,
      tay_so_co_do: 52,
      vo_de_thanh: 80,
      vo_dang_son: 76,
      bac_mang_vuong_dinh: 64
    };
  }

  function _cloneRoutes() {
    return DEFAULT_TRADE_ROUTES.map(r => Object.assign({}, r, {
      waypoints3D: r.waypoints3D.map(pt => [pt[0], pt[1]])
    }));
  }

  function _saveState() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        routes: _routes,
        activeDisasters: _activeDisasters,
        rebellions: _rebellions,
        commanderyOrder: _commanderyOrder,
        eventLog: _eventLog.slice(-15)
      }));
    } catch (_) {}
  }

  function _loadState() {
    try {
      if (typeof localStorage === 'undefined') { resetAll(); return; }
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) { resetAll(); return; }
      const d = JSON.parse(raw);
      _routes = Array.isArray(d.routes) && d.routes.length > 0 ? d.routes : _cloneRoutes();
      _activeDisasters = Array.isArray(d.activeDisasters) ? d.activeDisasters : [];
      _rebellions = Array.isArray(d.rebellions) ? d.rebellions : [];
      _commanderyOrder = d.commanderyOrder && typeof d.commanderyOrder === 'object' ? d.commanderyOrder : _defaultOrderMap();
      _eventLog = Array.isArray(d.eventLog) ? d.eventLog : [];
    } catch (_) {
      resetAll();
    }
  }

  function resetAll() {
    _routes = _cloneRoutes();
    _activeDisasters = [];
    _rebellions = [];
    _commanderyOrder = _defaultOrderMap();
    _eventLog = ['Hệ thống Thương Lộ 3D, Thiên Tai/Dịch Bệnh & Nổi Loạn Giang Hồ v78 đã khởi tạo.'];
    _saveState();
  }

  function raidTradeRoute(routeId, raiderFactionId = 'BM') {
    const r = _routes.find(x => x.id === routeId);
    if (!r) return { ok: false, reason: 'ROUTE_NOT_FOUND' };
    r.raidsCount += 1;
    r.raidedBy = raiderFactionId;
    r.status = r.raidsCount >= 2 ? 'severed' : 'raided';
    const lootGold = Math.round(r.baseIncome * 0.6);
    _eventLog.push(`Phe ${raiderFactionId} cướp bóc [${r.name}] (+${lootGold} vàng chiến lợi phẩm, trạng thái: ${r.status.toUpperCase()}).`);
    _saveState();
    renderModal();
    return { ok: true, route: r, lootGold, status: r.status };
  }

  function restoreTradeRoute(routeId) {
    const r = _routes.find(x => x.id === routeId);
    if (!r) return { ok: false, reason: 'ROUTE_NOT_FOUND' };
    const cost = 250;
    if (typeof Campaign !== 'undefined' && Number.isFinite(Campaign.gold)) {
      if (Campaign.gold < cost) return { ok: false, reason: 'INSUFFICIENT_GOLD', cost };
      Campaign.gold -= cost;
    }
    r.status = 'active';
    r.raidsCount = 0;
    r.raidedBy = null;
    _eventLog.push(`Đã phái quân hộ tống khôi phục thương lộ [${r.name}] (-${cost} vàng).`);
    _saveState();
    renderModal();
    return { ok: true, route: r, cost };
  }

  function getTradeIncomeSummary() {
    let totalIncome = 0;
    let activeCount = 0;
    let raidedCount = 0;
    let severedCount = 0;
    for (const r of _routes) {
      if (r.status === 'active') {
        activeCount++;
        totalIncome += r.baseIncome;
      } else if (r.status === 'raided') {
        raidedCount++;
        totalIncome += Math.round(r.baseIncome * 0.25);
      } else {
        severedCount++;
      }
    }
    return { totalIncome, activeCount, raidedCount, severedCount, routeCount: _routes.length };
  }

  function triggerDisaster(disasterId, commanderyId = 'tay_so_co_do') {
    const tpl = DISASTER_TYPES[disasterId];
    if (!tpl) return { ok: false, reason: 'INVALID_DISASTER' };
    const id = `dis_${disasterId}_${commanderyId}_${_activeDisasters.length + 1}`;
    const entry = {
      id,
      disasterId,
      name: tpl.name,
      commanderyId,
      turnsLeft: tpl.duration,
      foodPenaltyPct: tpl.foodPenaltyPct,
      orderPenalty: tpl.orderPenalty,
      popLossPerTurn: tpl.popLossPerTurn,
      contagious: tpl.contagious,
      quarantined: false,
      reliefEnacted: false
    };
    _activeDisasters.push(entry);
    if (_commanderyOrder[commanderyId] !== undefined) {
      _commanderyOrder[commanderyId] = Math.max(0, _commanderyOrder[commanderyId] + tpl.orderPenalty);
    }
    _eventLog.push(`Thiên tai [${tpl.name}] bùng phát tại ${commanderyId} (${tpl.orderPenalty} Trật Tự, -${tpl.foodPenaltyPct}% lương thực).`);
    _saveState();
    renderModal();
    return { ok: true, disaster: entry };
  }

  function enactDisasterRelief(activeId, mode = 'quarantine') {
    const d = _activeDisasters.find(x => x.id === activeId);
    if (!d) return { ok: false, reason: 'DISASTER_NOT_FOUND' };
    const cost = mode === 'imperial_relief' ? 350 : 200;
    if (typeof Campaign !== 'undefined' && Number.isFinite(Campaign.gold)) {
      if (Campaign.gold < cost) return { ok: false, reason: 'INSUFFICIENT_GOLD', cost };
      Campaign.gold -= cost;
    }
    if (mode === 'quarantine') {
      d.quarantined = true;
      d.popLossPerTurn = Math.round(d.popLossPerTurn * 0.5);
      _eventLog.push(`Đã ban lệnh Cách Ly cho [${d.name}] tại ${d.commanderyId} (chặn 100% lây lan, giảm 50% thương vong).`);
    } else {
      d.reliefEnacted = true;
      d.turnsLeft = Math.max(1, d.turnsLeft - 1);
      if (_commanderyOrder[d.commanderyId] !== undefined) {
        _commanderyOrder[d.commanderyId] = Math.min(100, _commanderyOrder[d.commanderyId] + 14);
      }
      _eventLog.push(`Đã Phát Chẩn Cứu Tế tại ${d.commanderyId} (+14 Trật Tự, rút ngắn thiên tai).`);
    }
    _saveState();
    renderModal();
    return { ok: true, disaster: d, cost };
  }

  function advanceDisasterTurn() {
    const spreadTargets = [];
    for (const d of _activeDisasters) {
      if (d.contagious && !d.quarantined && d.turnsLeft > 0) {
        const nextCmd = Object.keys(_commanderyOrder).find(c => c !== d.commanderyId && !_activeDisasters.some(x => x.commanderyId === c && x.disasterId === d.disasterId));
        if (nextCmd) spreadTargets.push({ disasterId: d.disasterId, commanderyId: nextCmd });
      }
      d.turnsLeft -= 1;
    }
    _activeDisasters = _activeDisasters.filter(d => d.turnsLeft > 0);
    for (const sp of spreadTargets) {
      triggerDisaster(sp.disasterId, sp.commanderyId);
    }
    _saveState();
    renderModal();
    return { activeCount: _activeDisasters.length, spreadCount: spreadTargets.length };
  }

  function setCommanderyPublicOrder(commanderyId, value) {
    if (!Number.isFinite(value)) return { ok: false, reason: 'INVALID_VALUE' };
    _commanderyOrder[commanderyId] = Math.max(0, Math.min(100, Math.round(value)));
    _saveState();
    return { ok: true, commanderyId, publicOrder: _commanderyOrder[commanderyId] };
  }

  function evaluateRebellions() {
    const spawned = [];
    for (const [cmdId, order] of Object.entries(_commanderyOrder)) {
      const alreadyActive = _rebellions.some(r => r.commanderyId === cmdId && r.active);
      if (order <= REBELLION_THRESHOLD && !alreadyActive) {
        const tpl = REBEL_FACTIONS[_rebellions.length % REBEL_FACTIONS.length];
        const reb = {
          id: `reb_${cmdId}_${_rebellions.length + 1}`,
          commanderyId: cmdId,
          factionName: tpl.name,
          leader: tpl.leader,
          units: tpl.units,
          power: tpl.power,
          taxPenaltyPct: 40,
          active: true
        };
        _rebellions.push(reb);
        spawned.push(reb);
        _eventLog.push(`NỔI LOẠN GIANG HỒ: [${tpl.name}] (${tpl.units} đội) khởi binh tại ${cmdId} do Trật Tự giảm xuống ${order}!`);
      }
    }
    _saveState();
    renderModal();
    return { spawned, activeRebellions: _rebellions.filter(r => r.active) };
  }

  function suppressRebellion(rebelId) {
    const reb = _rebellions.find(r => r.id === rebelId && r.active);
    if (!reb) return { ok: false, reason: 'REBELLION_NOT_FOUND' };
    reb.active = false;
    const bountyGold = 220;
    if (typeof Campaign !== 'undefined' && Number.isFinite(Campaign.gold)) {
      Campaign.gold += bountyGold;
    }
    if (_commanderyOrder[reb.commanderyId] !== undefined) {
      _commanderyOrder[reb.commanderyId] = Math.min(100, _commanderyOrder[reb.commanderyId] + 28);
    }
    _eventLog.push(`Đã bình định tự động (Auto-Battler 0 Micro) [${reb.factionName}] tại ${reb.commanderyId} (+28 Trật Tự, +${bountyGold} vàng).`);
    _saveState();
    renderModal();
    return { ok: true, suppressed: reb, bountyGold, microAllowed: MICRO_ALLOWED };
  }

  function openModal() {
    renderModal();
    const host = document.getElementById('tw3kV78WorldEventsModal');
    if (host) host.classList.remove('hidden');
  }

  function closeModal() {
    const host = document.getElementById('tw3kV78WorldEventsModal');
    if (host) host.classList.add('hidden');
  }

  function renderModal() {
    if (typeof document === 'undefined') return;
    const host = document.getElementById('tw3kV78WorldEventsModal');
    if (!host) return;
    const trade = getTradeIncomeSummary();
    const activeRebs = _rebellions.filter(r => r.active);

    const routeRows = _routes.map(r => `
      <div class="tw3k-v78-row status-${r.status}">
        <div>
          <strong>${r.name}</strong> <span>(${r.type === 'sea' ? 'Hải Lộ 3D' : 'Bộ Lộ 3D'} · +${r.status === 'active' ? r.baseIncome : (r.status === 'raided' ? Math.round(r.baseIncome * 0.25) : 0)} vàng/lượt)</span>
        </div>
        <div class="tw3k-v78-row-btns">
          <span class="tw3k-v78-badge">${r.status.toUpperCase()}</span>
          ${r.status === 'active'
            ? `<button type="button" class="tw3k-v78-btn warn" data-v78-raid="${r.id}">⚔ Cướp Bóc</button>`
            : `<button type="button" class="tw3k-v78-btn ok" data-v78-restore="${r.id}">🛡 Khôi Phục (-250)</button>`}
        </div>
      </div>
    `).join('');

    const disRows = _activeDisasters.length === 0
      ? '<div class="tw3k-v78-empty">Thiên hạ tạm yên, chưa có thiên tai hoặc ôn dịch đang hoành hành.</div>'
      : _activeDisasters.map(d => `
        <div class="tw3k-v78-row status-raided">
          <div>
            <strong>${d.name}</strong> tại <b>${d.commanderyId}</b> (Còn ${d.turnsLeft} lượt · ${d.quarantined ? 'Đã Cách Ly' : 'Chưa Cách Ly'})
          </div>
          <div class="tw3k-v78-row-btns">
            <button type="button" class="tw3k-v78-btn" data-v78-quarantine="${d.id}">🏥 Cách Ly (-200)</button>
            <button type="button" class="tw3k-v78-btn ok" data-v78-relief="${d.id}">🌾 Phát Chẩn (-350)</button>
          </div>
        </div>
      `).join('');

    const rebRows = activeRebs.length === 0
      ? '<div class="tw3k-v78-empty">Chưa có loạn đảng Giang Hồ nổi dậy (Ngưỡng Trật Tự <= 25).</div>'
      : activeRebs.map(rb => `
        <div class="tw3k-v78-row status-severed">
          <div>
            <strong>${rb.factionName}</strong> (${rb.leader} · ${rb.units} đội tại ${rb.commanderyId})
          </div>
          <button type="button" class="tw3k-v78-btn ok" data-v78-suppress="${rb.id}">⚔ Bình Định Tự Động</button>
        </div>
      `).join('');

    host.innerHTML = `
      <div class="tw3k-v78-backdrop">
        <div class="tw3k-v78-panel">
          <div class="tw3k-v78-header">
            <div>
              <h2>🌍 THƯƠNG LỘ 3D, THIÊN TAI / DỊCH BỆNH & NỔI LOẠN GIANG HỒ (v78.0)</h2>
              <p>Thu nhập thương mại: +${trade.totalIncome} vàng/lượt (${trade.activeCount}/${trade.routeCount} tuyến thông suốt) · MICRO_ALLOWED = false</p>
            </div>
            <button type="button" class="tw3k-v78-close" data-v78-close="1">✕ Đóng</button>
          </div>

          <div class="tw3k-v78-section">
            <h3>1. TUYẾN THƯƠNG MẠI 3D TRÊN BẢN ĐỒ (6 TUYẾN BỘ LỘ & HẢI LỘ)</h3>
            <div class="tw3k-v78-list">${routeRows}</div>
          </div>

          <div class="tw3k-v78-grid2">
            <div class="tw3k-v78-section">
              <h3>2. THIÊN TAI & DỊCH BỆNH THEO MÙA (${_activeDisasters.length} ĐANG DIỄN RA)</h3>
              <div class="tw3k-v78-list">${disRows}</div>
            </div>
            <div class="tw3k-v78-section">
              <h3>3. NỔI LOẠN GIANG HỒ (${activeRebs.length} ĐẠO QUÂN LOẠN ĐẢNG)</h3>
              <div class="tw3k-v78-list">${rebRows}</div>
            </div>
          </div>
        </div>
      </div>
    `;

    if (typeof host.querySelectorAll === 'function') {
      host.querySelectorAll('[data-v78-raid]').forEach(b => { b.onclick = () => raidTradeRoute(b.dataset.v78Raid, 'BM'); });
      host.querySelectorAll('[data-v78-restore]').forEach(b => { b.onclick = () => restoreTradeRoute(b.dataset.v78Restore); });
      host.querySelectorAll('[data-v78-quarantine]').forEach(b => { b.onclick = () => enactDisasterRelief(b.dataset.v78Quarantine, 'quarantine'); });
      host.querySelectorAll('[data-v78-relief]').forEach(b => { b.onclick = () => enactDisasterRelief(b.dataset.v78Relief, 'imperial_relief'); });
      host.querySelectorAll('[data-v78-suppress]').forEach(b => { b.onclick = () => suppressRebellion(b.dataset.v78Suppress); });
      const cBtn = host.querySelector('[data-v78-close]');
      if (cBtn) cBtn.onclick = () => closeModal();
    }
  }

  function getTelemetry() {
    return {
      version: '78.0',
      microAllowed: MICRO_ALLOWED,
      trade: getTradeIncomeSummary(),
      activeDisasters: _activeDisasters.length,
      activeRebellions: _rebellions.filter(r => r.active).length,
      disasterTypeCount: Object.keys(DISASTER_TYPES).length,
      rebellionThreshold: REBELLION_THRESHOLD
    };
  }

  function mount() {
    if (_mounted) return;
    _mounted = true;
    _loadState();
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
      try { mount(); } catch (_) {}
    });
  }

  return {
    reloadFromStorage() { try { _loadState(); return true; } catch (_) { return false; } },
    version: '78.0',
    MICRO_ALLOWED,
    REBELLION_THRESHOLD,
    DISASTER_TYPES,
    REBEL_FACTIONS,
    mount,
    resetAll,
    getRoutes: () => _routes,
    raidTradeRoute,
    restoreTradeRoute,
    getTradeIncomeSummary,
    triggerDisaster,
    enactDisasterRelief,
    advanceDisasterTurn,
    getActiveDisasters: () => _activeDisasters,
    setCommanderyPublicOrder,
    getCommanderyOrder: () => _commanderyOrder,
    evaluateRebellions,
    suppressRebellion,
    getRebellions: () => _rebellions,
    openModal,
    closeModal,
    renderModal,
    getTelemetry
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KTradeDisastersRebelsV78 = TW3KTradeDisastersRebelsV78;
}
