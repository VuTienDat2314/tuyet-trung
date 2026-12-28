/* ============================================================================
   TW3K COMMANDERY GOVERNANCE, POPULATION, CORRUPTION & FOOD ECONOMY v74.0
   - 6 Commanderies (Capital + 14 Independently Capturable Minor Settlements)
   - Population Growth / Tax / Replenishment & Overcrowding Public Order Pressure
   - Empire-Scale Corruption (+6%/extra commandery) & Anti-Corruption Bureaus (-15%/lv)
   - National Food Balance (Surplus/Deficit/Famine) & Diplomatic Food Trade
   - HARD RULE: MICRO_ALLOWED = false preserved across all systems
   ============================================================================ */
const TW3KCommanderyEconomyV74 = (function createTw3kCommanderyEconomyV74() {
  'use strict';

  const MICRO_ALLOWED = false;
  const STORAGE_KEY = 'tw3k_commandery_economy_v74';

  const MINOR_SETTLEMENT_CATALOG = {
    farmland:   { type: 'farmland',   label: 'Ruộng Lúa',   icon: '🌾', foodBonus: 42, goldBonus: 20 },
    iron_mine:  { type: 'iron_mine',  label: 'Mỏ Sắt',      icon: '⛏',  foodBonus: 0,  goldBonus: 58 },
    trade_port: { type: 'trade_port', label: 'Thương Cảng', icon: '⚓', foodBonus: 10, goldBonus: 66 },
    forge:      { type: 'forge',      label: 'Lò Rèn',      icon: '🔥', foodBonus: 0,  goldBonus: 55 },
    tea_house:  { type: 'tea_house',  label: 'Trà Phố',     icon: '🍵', foodBonus: 12, goldBonus: 52 },
  };

  const MINOR_TYPE_ORDER = ['farmland', 'iron_mine', 'trade_port', 'forge', 'tea_house'];

  function _pickMinorTypeForCity(city, slot) {
    const res = String(city?.resource || '').toLowerCase();
    const ter = String(city?.terrainKey || '').toLowerCase();
    if (slot === 0) {
      if (res.includes('grain') || res.includes('food')) return 'farmland';
      if (res.includes('salt') || res.includes('iron') || res.includes('copper')) return 'iron_mine';
      if (res.includes('port') || res.includes('trade')) return 'trade_port';
      if (res.includes('silk') || res.includes('tea')) return 'tea_house';
      if (ter.includes('siege') || ter.includes('fort')) return 'forge';
      return 'farmland';
    }
    if (res.includes('salt') || res.includes('iron')) return 'forge';
    if (res.includes('port') || res.includes('trade')) return 'tea_house';
    if (res.includes('grain')) return 'iron_mine';
    return 'trade_port';
  }

  function buildMinorSettlementsForCity(city, idx = 0) {
    if (!city || !city.id) return [];
    const count = (city.isCapital || idx % 2 === 0) ? 2 : 1;
    const offsets = [
      { ox: -34, oy: 24 },
      { ox: 36,  oy: -22 },
    ];
    const list = [];
    for (let k = 0; k < count; k++) {
      let type = _pickMinorTypeForCity(city, k);
      if (k === 1 && list[0] && list[0].type === type) {
        type = MINOR_TYPE_ORDER[(idx + k + 2) % MINOR_TYPE_ORDER.length];
      }
      const cat = MINOR_SETTLEMENT_CATALOG[type] || MINOR_SETTLEMENT_CATALOG.farmland;
      const off = offsets[k] || offsets[0];
      const cx = Number.isFinite(city.x) ? city.x : 500;
      const cy = Number.isFinite(city.y) ? city.y : 300;
      const clampedX = Math.max(28, Math.min(960, cx + off.ox));
      const clampedY = Math.max(42, Math.min(555, cy + off.oy));
      list.push({
        id: `${city.id}_minor_${k}`,
        cityId: city.id,
        name: `${cat.label} ${city.name}`,
        type: cat.type,
        label: cat.label,
        icon: cat.icon,
        owner: city.owner,
        foodBonus: cat.foodBonus,
        goldBonus: cat.goldBonus,
        tier: city.isCapital ? 2 : 1,
        offsetX: Math.round(clampedX - cx),
        offsetY: Math.round(clampedY - cy),
      });
    }
    return list;
  }

  function computeMinorSettlementYields(cities, factionId) {
    let gold = 0;
    let food = 0;
    let ownedCount = 0;
    if (!Array.isArray(cities) || !factionId) return { gold, food, ownedCount };
    for (const c of cities) {
      if (!c || !Array.isArray(c.minorSettlements)) continue;
      for (const m of c.minorSettlements) {
        if (m && m.owner === factionId) {
          const mult = Math.max(1, Number(m.tier) || 1);
          gold += (Number(m.goldBonus) || 0) * mult;
          food += (Number(m.foodBonus) || 0) * mult;
          ownedCount++;
        }
      }
    }
    return { gold: Math.round(gold), food: Math.round(food), ownedCount };
  }

  function computeCampaignCorruptionRate(campaign) {
    if (!campaign || !Array.isArray(campaign.cities)) {
      return { basePct: 0, reductionPct: 0, effectivePct: 0 };
    }
    const pf = campaign.playerFaction;
    const myCities = campaign.cities.filter((c) => c.owner === pf);
    const basePct = Math.min(60, Math.max(0, (myCities.length - 2) * 5));

    const admins = campaign.courtPositions?.administrators || {};
    const pmRed = campaign.courtPositions?.primeMinister ? 12 : 0;
    let adminRed = 0;
    let civicBuildingRed = 0;
    let v53BureauRed = 0;
    const v61Tiers = (typeof window !== 'undefined' && window.TW3KDiploCivicV61?.getCityTiers)
      ? (window.TW3KDiploCivicV61.getCityTiers() || {})
      : null;

    for (const c of myCities) {
      if (admins[c.id]) {
        const isGreedy = typeof campaign.getGeneralTraits === 'function'
          && campaign.getGeneralTraits(admins[c.id]).includes('greedy');
        adminRed += isGreedy ? 3 : 5;
      }
      // Công Đường / Hành Chính reductions
      civicBuildingRed += Math.max(0, ((c.postLvl || 1) - 1) * 4);
      const tCivic = v61Tiers?.[c.id]?.civic || 1;
      civicBuildingRed += Math.max(0, (tCivic - 1) * 4);
      const v53List = campaign.cityBuildingsV53?.[c.id];
      if (Array.isArray(v53List)) {
        v53BureauRed += v53List.filter((bid) => String(bid).includes('earth')).length * 3;
      }
    }

    const refRed = (campaign.unlockedReforms || []).includes('thuong_dao') ? 8 : 0;
    const resCounts = typeof campaign.getOwnedResources === 'function' ? campaign.getOwnedResources(pf) : {};
    const copperRed = (resCounts.copper_mine || 0) * 4;
    const metalAsgnRed = myCities.filter((c) => campaign.assignments?.[c.id]?.element === 'metal').length * 6;
    const councilCorrRed = (campaign.councilCorrBuffTurns || 0) > 0 ? 6 : 0;
    const thuongAmRed = (campaign.sectInfluence?.thuong_am || 0) >= 60 ? 6 : 0;
    const masterCorrRed = typeof campaign.getMartialBoardBonuses === 'function'
      ? (campaign.getMartialBoardBonuses().corrRed || 0)
      : 0;
    const impCorrDelta = typeof campaign.getImperialFavorStatus === 'function'
      ? (campaign.getImperialFavorStatus().corrDelta || 0)
      : 0;
    const fTier = typeof campaign.getFactionMechanicTier === 'function'
      ? campaign.getFactionMechanicTier(pf)
      : null;
    const mechCorr = fTier?.corrDelta || 0;

    const reductionPct = pmRed + adminRed + civicBuildingRed + v53BureauRed + refRed + copperRed + metalAsgnRed + councilCorrRed + thuongAmRed + masterCorrRed;
    const effectivePct = Math.max(0, Math.min(60, Math.round(basePct - reductionPct + impCorrDelta + mechCorr)));
    return { basePct, reductionPct, effectivePct };
  }

  function syncCampaignEconomyTurn(campaign, eco) {
    if (!campaign) return { corruptionRate: 0, minorYields: { gold: 0, food: 0, ownedCount: 0 } };
    const corrRate = (eco && Number.isFinite(eco.corruptionPct))
      ? Math.max(0, Math.min(60, Math.round(eco.corruptionPct)))
      : computeCampaignCorruptionRate(campaign).effectivePct;
    campaign.corruptionRate = corrRate;
    const minorYields = computeMinorSettlementYields(campaign.cities, campaign.playerFaction);
    return { corruptionRate: corrRate, minorYields };
  }

  function _createInitialCommanderies() {
    return {
      thanh_luong_quan: {
        id: 'thanh_luong_quan',
        name: 'Thanh Lương Quận',
        capitalName: 'Thanh Lương Thành',
        owner: 'BL',
        capitalLevel: 3,
        population: 420000,
        maxPopulation: 1200000,
        publicOrder: 82,
        antiCorruptionLv: 1,
        baseTax: 520,
        minors: [
          { id: 'tl_farm', name: 'Nông Trang Lương Châu', type: 'farmland', owner: 'BL', level: 2, food: 14, gold: 120 },
          { id: 'tl_mine', name: 'Mỏ Thiết Tinh Bắc Lương', type: 'iron_mine', owner: 'BL', level: 2, food: 0, gold: 260 },
          { id: 'tl_port', name: 'Dịch Trạm Biên Ải', type: 'trade_port', owner: 'BL', level: 1, food: 0, gold: 220 },
        ],
      },
      cu_bac_quan: {
        id: 'cu_bac_quan',
        name: 'Cự Bắc Quận',
        capitalName: 'Cự Bắc Thành',
        owner: 'BL',
        capitalLevel: 3,
        population: 310000,
        maxPopulation: 1000000,
        publicOrder: 78,
        antiCorruptionLv: 0,
        baseTax: 410,
        minors: [
          { id: 'cb_timber', name: 'Rừng Tùng Bắc Ải', type: 'timber_yard', owner: 'BL', level: 2, food: 0, gold: 180 },
          { id: 'cb_farm', name: 'Đồn Điền Quân Lương', type: 'farmland', owner: 'BL', level: 2, food: 12, gold: 90 },
        ],
      },
      kinh_thanh_ly_duong: {
        id: 'kinh_thanh_ly_duong',
        name: 'Thái An Kinh Đô',
        capitalName: 'Thái An Thành',
        owner: 'LD',
        capitalLevel: 4,
        population: 780000,
        maxPopulation: 1600000,
        publicOrder: 74,
        antiCorruptionLv: 1,
        baseTax: 760,
        minors: [
          { id: 'ld_port', name: 'Thương Cảng Đại Vận Hà', type: 'trade_port', owner: 'LD', level: 3, food: 0, gold: 380 },
          { id: 'ld_farm', name: 'Nông Trang Giang Nam', type: 'farmland', owner: 'LD', level: 3, food: 18, gold: 150 },
          { id: 'ld_mine', name: 'Xưởng Đúc Binh Khí', type: 'iron_mine', owner: 'LD', level: 2, food: 0, gold: 300 },
        ],
      },
      long_yeu_quan: {
        id: 'long_yeu_quan',
        name: 'Long Yêu Thảo Nguyên',
        capitalName: 'Bắc Mãng Vương Đình',
        owner: 'BM',
        capitalLevel: 3,
        population: 360000,
        maxPopulation: 1000000,
        publicOrder: 80,
        antiCorruptionLv: 0,
        baseTax: 390,
        minors: [
          { id: 'bm_pasture', name: 'Bãi Chăn Nuôi Chiến Mã', type: 'pasture', owner: 'BM', level: 2, food: 10, gold: 160 },
          { id: 'bm_mine', name: 'Mỏ Đồng Bắc Cương', type: 'iron_mine', owner: 'BM', level: 2, food: 0, gold: 210 },
        ],
      },
      tay_so_co_do: {
        id: 'tay_so_co_do',
        name: 'Tây Sở Cố Đô',
        capitalName: 'Sở Đô Thành',
        owner: 'TS',
        capitalLevel: 3,
        population: 480000,
        maxPopulation: 1300000,
        publicOrder: 85,
        antiCorruptionLv: 1,
        baseTax: 490,
        minors: [
          { id: 'ts_tea', name: 'Trà Trường Giang Nam', type: 'tea_house', owner: 'TS', level: 2, food: 0, gold: 310 },
          { id: 'ts_farm', name: 'Ruộng Bậc Thang Tây Sở', type: 'farmland', owner: 'TS', level: 2, food: 14, gold: 110 },
        ],
      },
      dong_hai_vo_de: {
        id: 'dong_hai_vo_de',
        name: 'Đông Hải Vũ Đế Thành',
        capitalName: 'Vũ Đế Thành',
        owner: 'VD',
        capitalLevel: 4,
        population: 540000,
        maxPopulation: 1400000,
        publicOrder: 92,
        antiCorruptionLv: 2,
        baseTax: 610,
        minors: [
          { id: 'vd_port', name: 'Hải Cảng Đông Hải', type: 'trade_port', owner: 'VD', level: 3, food: 0, gold: 400 },
          { id: 'vd_fish', name: 'Ngư Trường Bờ Đông', type: 'farmland', owner: 'VD', level: 2, food: 12, gold: 140 },
        ],
      },
    };
  }

  let _commanderies = _createInitialCommanderies();
  let _foodExported = {}; // factionId -> food units committed to diplomatic trade
  let _modalOpen = false;
  let _mounted = false;

  function _saveState() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ commanderies: _commanderies, foodExported: _foodExported }));
      }
    } catch (_) {}
  }

  function _loadState() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d && d.commanderies && Object.keys(d.commanderies).length >= 6) _commanderies = d.commanderies;
      if (d && d.foodExported) _foodExported = d.foodExported;
    } catch (_) {}
  }

  function resetAll() {
    _commanderies = _createInitialCommanderies();
    _foodExported = {};
    _saveState();
    renderModal();
    return true;
  }

  function getCommanderiesByOwner(ownerId) {
    return Object.values(_commanderies).filter((c) => c.owner === ownerId);
  }

  function captureMinorSettlement(cmdId, minorId, newOwner) {
    const cmd = _commanderies[cmdId];
    if (!cmd) return { ok: false, reason: 'commandery_not_found' };
    const m = cmd.minors.find((x) => x.id === minorId);
    if (!m) return { ok: false, reason: 'minor_not_found' };
    const prevOwner = m.owner;
    m.owner = newOwner;
    _saveState();
    renderModal();
    return { ok: true, cmdId, minorId, prevOwner, newOwner, food: m.food, gold: m.gold };
  }

  function computeBaseEmpireCorruption(ownerId) {
    const ownedCount = getCommanderiesByOwner(ownerId).length;
    // Authentic TW:3K curve: 0% for <=2 commanderies, +6% per extra commandery up to 65%
    return Math.min(0.65, Math.max(0, (ownedCount - 2) * 0.06));
  }

  function getCommanderyMetrics(cmdId) {
    const c = _commanderies[cmdId];
    if (!c) return null;
    const baseCorr = computeBaseEmpireCorruption(c.owner);
    const reduction = (c.antiCorruptionLv || 0) * 0.15;
    const effectiveCorruption = Math.max(0, Math.round((baseCorr - reduction) * 1000) / 1000);

    const popBonusMult = 1 + Math.floor(c.population / 100000) * 0.05;
    const minorGold = c.minors.filter((m) => m.owner === c.owner).reduce((s, m) => s + m.gold, 0);
    const grossIncome = Math.round((c.baseTax + minorGold) * popBonusMult);
    const netIncome = Math.round(grossIncome * (1 - effectiveCorruption));
    const replenishmentBonusPct = Math.floor(c.population / 100000) * 3;
    const popOrderPenalty = Math.floor(c.population / 200000) * -2;

    return {
      id: c.id,
      name: c.name,
      owner: c.owner,
      population: c.population,
      publicOrder: c.publicOrder,
      antiCorruptionLv: c.antiCorruptionLv,
      baseCorruptionPct: Math.round(baseCorr * 100),
      effectiveCorruptionPct: Math.round(effectiveCorruption * 100),
      grossIncome,
      netIncome,
      replenishmentBonusPct,
      popOrderPenalty,
    };
  }

  function buildAntiCorruptionBureau(cmdId) {
    const c = _commanderies[cmdId];
    if (!c) return { ok: false, reason: 'commandery_not_found' };
    if (c.antiCorruptionLv >= 3) return { ok: false, reason: 'max_level' };
    const cost = 450;
    if (typeof Campaign !== 'undefined' && Campaign && Number.isFinite(Campaign.gold)) {
      if (Campaign.gold < cost) return { ok: false, reason: 'insufficient_gold' };
      Campaign.gold -= cost;
    }
    c.antiCorruptionLv += 1;
    if (typeof TW3KDynamicAudioV70 !== 'undefined') {
      try { TW3KDynamicAudioV70.playSfx('gold_coin'); } catch (_) {}
    }
    _saveState();
    renderModal();
    return { ok: true, cmdId, newLevel: c.antiCorruptionLv, metrics: getCommanderyMetrics(cmdId) };
  }

  function getNationalFoodSummary(ownerId = 'BL') {
    let produced = 0;
    let consumed = 0;
    for (const c of Object.values(_commanderies)) {
      if (c.owner === ownerId) {
        consumed += (c.capitalLevel || 1) * 3;
      }
      for (const m of c.minors) {
        if (m.owner === ownerId) produced += (m.food || 0);
      }
    }
    const exported = _foodExported[ownerId] || 0;
    const netFood = produced - consumed - exported;
    return {
      ownerId,
      produced,
      consumed,
      exported,
      netFood,
      status: netFood >= 0 ? (netFood >= 8 ? 'abundant' : 'stable') : 'famine',
    };
  }

  function tradeFoodForGold(ownerId = 'BL', foodAmount = 5) {
    const amt = Math.max(1, Math.floor(Number(foodAmount) || 0));
    const summary = getNationalFoodSummary(ownerId);
    if (summary.netFood < amt) {
      return { ok: false, reason: 'insufficient_food_surplus', available: summary.netFood, requested: amt };
    }
    _foodExported[ownerId] = (_foodExported[ownerId] || 0) + amt;
    const goldEarned = amt * 65;
    if (typeof Campaign !== 'undefined' && Campaign && Number.isFinite(Campaign.gold)) {
      Campaign.gold += goldEarned;
    }
    if (typeof TW3KDynamicAudioV70 !== 'undefined') {
      try { TW3KDynamicAudioV70.playSfx('jade_seal'); } catch (_) {}
    }
    _saveState();
    renderModal();
    return { ok: true, ownerId, foodTraded: amt, goldEarned, newNetFood: getNationalFoodSummary(ownerId).netFood };
  }

  function advanceTurnEconomy(ownerId = 'BL') {
    const food = getNationalFoodSummary(ownerId);
    const owned = getCommanderiesByOwner(ownerId);
    let totalNetTax = 0;

    for (const c of owned) {
      if (food.netFood >= 0) {
        const growth = 18000 + Math.min(27000, food.netFood * 1500);
        c.population = Math.min(c.maxPopulation, c.population + growth);
        c.publicOrder = Math.max(0, Math.min(100, c.publicOrder + 2 + Math.floor(c.population / 200000) * -1));
      } else {
        // Famine penalty
        c.population = Math.max(80000, c.population - 25000);
        c.publicOrder = Math.max(0, c.publicOrder - 12);
      }
      totalNetTax += getCommanderyMetrics(c.id).netIncome;
    }

    _saveState();
    renderModal();
    return { ownerId, foodStatus: food.status, netFood: food.netFood, totalNetTax, commanderyCount: owned.length };
  }

  function openModal() { _modalOpen = true; renderModal(); }
  function closeModal() { _modalOpen = false; renderModal(); }

  function renderModal() {
    if (typeof document === 'undefined') return;
    const host = document.getElementById('tw3kV74CommanderyModal');
    if (!host) return;
    if (!_modalOpen) {
      host.classList.add('hidden');
      return;
    }

    const food = getNationalFoodSummary('BL');
    const rows = Object.values(_commanderies).map((c) => {
      const m = getCommanderyMetrics(c.id);
      const minorsHtml = c.minors.map((mn) =>
        `<span class="tw3k-v74-mtag">${mn.name} (${mn.owner}${mn.food ? ` · +${mn.food} Lương` : ''}${mn.gold ? ` · +${mn.gold} Vàng` : ''})</span>`
      ).join('');
      return `
        <div class="tw3k-v74-card">
          <div class="tw3k-v74-ctop">
            <strong>🏯 ${c.name} (${c.owner})</strong>
            <span>Dân số: ${(c.population / 1000).toFixed(0)}k · Trật tự: ${c.publicOrder}/100 · Tham nhũng: ${m.effectiveCorruptionPct}% · Thu ròng: +${m.netIncome}</span>
            <button type="button" class="tw3k-v74-btn" data-v74-bureau="${c.id}">⚖ Quan Phủ Lv.${c.antiCorruptionLv}</button>
          </div>
          <div class="tw3k-v74-minors">${minorsHtml}</div>
        </div>
      `;
    }).join('');

    host.innerHTML = `
      <div class="tw3k-v74-backdrop">
        <div class="tw3k-v74-modal">
          <div class="tw3k-v74-head">
            <h3>🌾 NỘI TRỊ QUẬN HUYỆN, DÂN SỐ, CHỐNG THAM NHŨNG & LƯƠNG THỰC</h3>
            <button type="button" class="tw3k-v74-btn" data-v74-close="1">✕ Đóng</button>
          </div>
          <div class="tw3k-v74-foodbar">
            <span>Lương Thực Quốc Gia (BL): Sản xuất <strong>+${food.produced}</strong> · Tiêu thụ <strong>-${food.consumed}</strong> · Xuất khẩu <strong>-${food.exported}</strong> · Dư ròng: <strong>${food.netFood}</strong> (${food.status})</span>
            <button type="button" class="tw3k-v74-btn" data-v74-trade="5">🤝 Bán 5 Lương (+325 Vàng)</button>
          </div>
          <div class="tw3k-v74-list">${rows}</div>
        </div>
      </div>
    `;
    host.classList.remove('hidden');

    if (typeof host.querySelectorAll === 'function') {
      host.querySelectorAll('[data-v74-bureau]').forEach((b) => { b.onclick = () => buildAntiCorruptionBureau(b.dataset.v74Bureau); });
      const tr = host.querySelector('[data-v74-trade]');
      if (tr) tr.onclick = () => tradeFoodForGold('BL', Number(tr.dataset.v74Trade));
      const cl = host.querySelector('[data-v74-close]');
      if (cl) cl.onclick = () => closeModal();
    }
  }

  function getTelemetry() {
    const allMinors = Object.values(_commanderies).reduce((s, c) => s + c.minors.length, 0);
    const foodBL = getNationalFoodSummary('BL');
    return {
      version: '74.0',
      commanderyCount: Object.keys(_commanderies).length,
      minorSettlementCount: allMinors,
      blNetFood: foodBL.netFood,
      blFoodStatus: foodBL.status,
      blBaseCorruptionPct: Math.round(computeBaseEmpireCorruption('BL') * 100),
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
    MICRO_ALLOWED,
    MINOR_SETTLEMENT_CATALOG,
    reloadFromStorage() { try { _loadState(); return true; } catch (_) { return false; } },
    version: '74.0',
    mount,
    resetAll,
    buildMinorSettlementsForCity,
    computeMinorSettlementYields,
    computeCampaignCorruptionRate,
    syncCampaignEconomyTurn,
    getCommanderies: () => _commanderies,
    getCommanderiesByOwner,
    captureMinorSettlement,
    computeBaseEmpireCorruption,
    getCommanderyMetrics,
    buildAntiCorruptionBureau,
    getNationalFoodSummary,
    tradeFoodForGold,
    advanceTurnEconomy,
    openModal,
    closeModal,
    renderModal,
    getTelemetry,
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KCommanderyEconomyV74 = TW3KCommanderyEconomyV74;
}
