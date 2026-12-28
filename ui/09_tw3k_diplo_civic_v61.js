// =========================================================================
// PHASE 61 (v61.0): TWO-WARLORD DIPLOMACY HALL & 6-SLOT COMMANDERY BAR
// - Full-screen Diplomacy Hall with 2K Player Leader facing Rival Warlord
// - Quick-Deal Treaty Scroll with Balance Meter & Crimson Wax Seal
// - 6-Slot Architectural Commandery Bar (Agriculture, Military, Commerce,
//   Civic, Industry, Fortress) with live Tier I-VI upgrades
// =========================================================================

const TW3KDiploCivicV61 = (function createTw3kDiploCivicV61() {
  const DIPLO_BG = './assets/ui/diplomacy_hall_bg_2k.webp';

  const BUILDING_CHAINS = [
    { key: 'agriculture', name: 'Nông Điền',  wx: 'wood',  img: './assets/buildings/bld_agriculture.webp', bonus: '+Lương Thảo' },
    { key: 'military',    name: 'Binh Doanh', wx: 'fire',  img: './assets/buildings/bld_military.webp',    bonus: '+Hồi Quân' },
    { key: 'commerce',    name: 'Thương Hội', wx: 'water', img: './assets/buildings/bld_commerce.webp',    bonus: '+Thuế Bạc' },
    { key: 'civic',       name: 'Phủ Nha',    wx: 'earth', img: './assets/buildings/bld_civic.webp',       bonus: '+Dân Tâm' },
    { key: 'industry',    name: 'Lò Rèn',     wx: 'metal', img: './assets/buildings/bld_industry.webp',    bonus: '+Giáp Binh' },
    { key: 'fortress',    name: 'Thành Lũy',  wx: 'earth', img: './assets/buildings/bld_fortress.webp',    bonus: '+Phòng Thủ' },
  ];

  const RIVALS = [
    { faction: 'BL', name: 'Bắc Lương Vương Phủ',  leaderId: 'tu_phuong_nien',   leaderName: 'Từ Phượng Niên',   title: 'Bắc Lương Thế Tử',      baseRel: 10 },
    { faction: 'BM', name: 'Bắc Mãng Vương Đình',  leaderId: 'thac_bat_bo_tat',  leaderName: 'Thác Bạt Bồ Tát',  title: 'Bắc Mãng Quân Thần',    baseRel: -35 },
    { faction: 'LD', name: 'Ly Dương Hoàng Triều', leaderId: 'truong_cu_loc',    leaderName: 'Trương Cự Lộc',    title: 'Ly Dương Nội Các Thủ Phụ', baseRel: -10 },
    { faction: 'TS', name: 'Tây Sở Phục Quốc',     leaderId: 'khuong_ne',        leaderName: 'Khương Nê',        title: 'Tây Sở Công Chúa',      baseRel: 28 },
    { faction: 'WD', name: 'Võ Đang Sơn',          leaderId: 'hong_tay_tuong',   leaderName: 'Hồng Tẩy Tượng',   title: 'Võ Đang Chưởng Giáo',   baseRel: 15 },
    { faction: 'VD', name: 'Võ Đế Thành',          leaderId: 'vuong_tien_chi',   leaderName: 'Vương Tiên Chi',   title: 'Thiên Hạ Đệ Nhị',       baseRel: 5 },
  ];

  const DEALS = [
    { id: 'trade',    label: 'Hiệp Ước Thông Thương', desc: '+180 Bạc/lượt cho hai bên',          baseScore: 14 },
    { id: 'peace',    label: 'Đình Chiến Hòa Ước',    desc: 'Ngừng giao tranh 10 lượt',            baseScore: 6 },
    { id: 'alliance', label: 'Kết Nghĩa Đồng Minh',   desc: 'Hiệp lực công thủ trước Bắc Mãng',    baseScore: -8 },
    { id: 'tribute',  label: 'Cống Nạp 400 Bạc',      desc: '+25 Hảo Cảm & hoãn binh',             baseScore: 26 },
    { id: 'war',      label: 'Phát Hịch Tuyên Chiến', desc: 'Chính thức khai chiến toàn diện',     baseScore: 50 },
  ];

  let _selectedRival = 'BM';
  let _selectedDeal = 'trade';
  let _selectedCityId = null;
  let _settlementOpen = false;
  let _lastDiploMsg = '';
  let _diploDraft = {
    treaties: ['trade_agreement'],
    offerGoldOnce: 0,
    offerGoldPerTurn: 0,
    offerFoodPerTurn: 0,
    politicalMarriage: false,
    cedeCityId: '',
  };
  const _cityBuildingTiers = {}; // cityId -> { agriculture: 1..6, ... }

  function _resetDraft() {
    _diploDraft = {
      treaties: [],
      offerGoldOnce: 0,
      offerGoldPerTurn: 0,
      offerFoodPerTurn: 0,
      politicalMarriage: false,
      cedeCityId: '',
    };
  }

  function _buildV61Clauses() {
    const clauses = [];
    (_diploDraft.treaties || []).forEach((id) => clauses.push({ id }));
    if ((_diploDraft.offerGoldOnce || 0) > 0) clauses.push({ id: 'offer_gold_once', amount: Math.round(_diploDraft.offerGoldOnce) });
    if ((_diploDraft.offerGoldPerTurn || 0) > 0) clauses.push({ id: 'offer_gold_per_turn', amount: Math.round(_diploDraft.offerGoldPerTurn) });
    if ((_diploDraft.offerFoodPerTurn || 0) > 0) clauses.push({ id: 'offer_food_per_turn', amount: Math.round(_diploDraft.offerFoodPerTurn) });
    if (_diploDraft.politicalMarriage) clauses.push({ id: 'political_marriage' });
    if (_diploDraft.cedeCityId) clauses.push({ id: 'ceding_territory', cityId: _diploDraft.cedeCityId });
    return clauses;
  }

  function _buildV61Context(targetFaction) {
    const pf = (typeof Campaign !== 'undefined' && Campaign.playerFaction) ? Campaign.playerFaction : 'BL';
    const stRaw = (typeof Campaign !== 'undefined' && Campaign.diplo) ? (Campaign.diplo[targetFaction] || 'neutral') : 'neutral';
    const status = typeof stRaw === 'string' ? stRaw : (stRaw.status || 'neutral');
    const relMap = { ally: 45, peace: 15, truce: 5, neutral: 0, war: -45 };
    const isTrading = typeof Campaign !== 'undefined' && Array.isArray(Campaign.tradePartners) && Campaign.tradePartners.includes(targetFaction);
    const relation = (relMap[status] ?? 0) + (isTrading && status !== 'war' ? 10 : 0);
    const pStr = (typeof Campaign !== 'undefined' && typeof Campaign.getFactionTroops === 'function') ? Math.max(100, Campaign.getFactionTroops(pf)) : 1000;
    const eStr = (typeof Campaign !== 'undefined' && typeof Campaign.getFactionTroops === 'function') ? Math.max(100, Campaign.getFactionTroops(targetFaction)) : 1000;
    const eco = (typeof Campaign !== 'undefined' && typeof Campaign.calcEconomy === 'function') ? Campaign.calcEconomy() : { goldNet: 200, foodNet: 120 };
    const trustCamp = (typeof Campaign !== 'undefined' && typeof Campaign.trustworthiness === 'number') ? Campaign.trustworthiness : 100;
    return {
      targetFaction,
      relation,
      playerStrength: pStr,
      enemyStrength: eStr,
      trustworthiness: Math.round(trustCamp - 50),
      availableGold: (typeof Campaign !== 'undefined') ? Math.max(0, Math.floor(Campaign.gold || 0)) : 2000,
      availableGoldPerTurn: Math.max(0, Math.min(200, Math.floor(Math.max(40, eco.goldNet || 80) * 0.5))),
      availableFoodPerTurn: Math.max(0, Math.min(80, Math.floor(Math.max(20, eco.foodNet || 40) * 0.5))),
      allowMarriage: true,
      allowTerritory: typeof Campaign !== 'undefined' && Array.isArray(Campaign.cities) && Campaign.cities.some((c) => c.owner === pf && !c.isCapital),
    };
  }

  function ensureCityTiers(cityId) {
    const cid = cityId || 'langchau';
    if (!_cityBuildingTiers[cid]) {
      _cityBuildingTiers[cid] = {
        agriculture: 2,
        military: 2,
        commerce: 1,
        civic: 2,
        industry: 1,
        fortress: 2,
      };
    }
    return _cityBuildingTiers[cid];
  }

  function evaluateQuickDeal(rivalFaction, dealType) {
    const rival = RIVALS.find((r) => r.faction === rivalFaction) || RIVALS[0];
    const deal = DEALS.find((d) => d.id === dealType) || DEALS[0];
    const relMod = Math.round((rival.baseRel || 0) * 0.45);
    const score = deal.baseScore + relMod;
    const accepted = score >= 0;
    const barPct = Math.max(8, Math.min(96, 50 + score));
    return {
      rivalFaction: rival.faction,
      dealType: deal.id,
      score,
      accepted,
      barPct,
      verdictText: accepted ? `Chấp Thuận (+${score})` : `Từ Chối (${score})`,
    };
  }

  function resolveFactionDiploMeta(fid) {
    const base = RIVALS.find((r) => r.faction === fid) || { faction: fid, name: fid, leaderId: 'tu_phuong_nien', leaderName: fid, title: 'Lãnh Chúa', baseRel: 0 };
    const eraId = (typeof Campaign !== 'undefined' && Campaign.eraId) ? Campaign.eraId : 'culocdo';
    const campFac = (typeof Campaign !== 'undefined' && typeof Campaign.getFactionInfo === 'function')
      ? Campaign.getFactionInfo(fid, eraId)
      : null;
    const rawFac = (typeof FACTIONS !== 'undefined' && FACTIONS[fid]) ? FACTIONS[fid] : null;
    const stratFac = (typeof TW3KStrategyV64 !== 'undefined' && TW3KStrategyV64.FACTIONS) ? TW3KStrategyV64.FACTIONS[fid] : null;
    let leaderId = (campFac && campFac.leaderId) || (rawFac && rawFac.leaderId) || base.leaderId || 'tu_phuong_nien';
    // Guard against misassigned Tây Sở leader Tào Trường Khanh appearing for Ly Dương
    if (fid === 'LD' && leaderId === 'tao_truong_khanh') {
      leaderId = (rawFac && rawFac.leaderId && rawFac.leaderId !== 'tao_truong_khanh') ? rawFac.leaderId : 'truong_cu_loc';
    }
    const gen = (typeof GENERALS !== 'undefined' && GENERALS[leaderId]) ? GENERALS[leaderId] : null;
    const leaderName = (gen && gen.name) || (campFac && campFac.leaderName) || (stratFac && stratFac.leaderName) || base.leaderName || leaderId;
    const factionName = (campFac && campFac.name) || (rawFac && rawFac.name) || (stratFac && stratFac.name) || base.name;
    const shortName = (campFac && campFac.shortName) || (rawFac && rawFac.shortName) || (stratFac && stratFac.shortName) || factionName;
    const title = (gen && gen.title) || base.title || factionName;
    return { pf: fid, faction: fid, leaderId, leaderName, factionName, name: factionName, shortName, title, baseRel: base.baseRel || 0 };
  }

  function resolvePlayerDiploMeta() {
    const pf = (typeof Campaign !== 'undefined' && Campaign.playerFaction) ? Campaign.playerFaction : 'BL';
    return resolveFactionDiploMeta(pf);
  }

  function getLivingRivals(playerFid) {
    const cities = (typeof Campaign !== 'undefined' && Array.isArray(Campaign.cities)) ? Campaign.cities : [];
    const armies = (typeof Campaign !== 'undefined' && Array.isArray(Campaign.armies)) ? Campaign.armies : [];
    if (cities.length > 0 || armies.length > 0) {
      const fids = new Set();
      cities.forEach((c) => { if (c.owner && c.owner !== playerFid && c.owner !== 'REBEL') fids.add(c.owner); });
      armies.forEach((a) => { if (a.faction && a.faction !== playerFid && a.faction !== 'REBEL') fids.add(a.faction); });
      if (fids.size > 0) return [...fids].map((fid) => resolveFactionDiploMeta(fid));
    }
    return RIVALS.filter((r) => r.faction !== playerFid).map((r) => resolveFactionDiploMeta(r.faction));
  }

  function renderDiplomacyV61(rivalFaction) {
    const player = resolvePlayerDiploMeta();
    const availRivals = getLivingRivals(player.pf);
    if (rivalFaction && rivalFaction !== player.pf) _selectedRival = rivalFaction;
    const rival = availRivals.find((r) => r.faction === _selectedRival) || availRivals[0] || resolveFactionDiploMeta('BM');
    _selectedRival = rival.faction;

    const pf = player.pf;
    const activeCities = (typeof Campaign !== 'undefined' && Array.isArray(Campaign.cities)) ? Campaign.cities : [];
    const stRaw = (typeof Campaign !== 'undefined' && Campaign.diplo) ? (Campaign.diplo[rival.faction] || 'neutral') : 'neutral';
    const status = typeof stRaw === 'string' ? stRaw : (stRaw.status || 'neutral');
    const isWar = status === 'war';
    const isVassal = typeof Campaign !== 'undefined' && Array.isArray(Campaign.vassals) && Campaign.vassals.includes(rival.faction);
    const trustVal = (typeof Campaign !== 'undefined' && Number.isFinite(Campaign.trustworthiness)) ? Math.round(Campaign.trustworthiness) : 100;

    const clauses = _buildV61Clauses();
    const ctx = _buildV61Context(rival.faction);
    const evalApi = (typeof TW3KDiplomacyMakeThisWorkV101 !== 'undefined') ? TW3KDiplomacyMakeThisWorkV101 : null;
    const personality = (evalApi && evalApi.FACTION_PERSONALITIES_6_V101) ? evalApi.FACTION_PERSONALITIES_6_V101[rival.faction] : null;
    const evalRes = evalApi
      ? evalApi.evaluateProposal({ targetFaction: rival.faction, clauses }, ctx)
      : (() => {
          const q = evaluateQuickDeal(rival.faction, _selectedDeal);
          return { accepted: q.accepted, totalScore: q.score, verdictLabel: q.verdictText };
        })();
    const barPct = Math.max(6, Math.min(96, Math.round(((evalRes.totalScore + 60) / 120) * 100)));

    const playerSrc = (typeof TW3KArtPackV57 !== 'undefined')
      ? TW3KArtPackV57.getPortraitPath(player.leaderId, 'full')
      : './assets/portraits/xu_fengnian_full.webp';
    const rivalSrc = (typeof TW3KArtPackV57 !== 'undefined')
      ? TW3KArtPackV57.getPortraitPath(rival.leaderId, 'full')
      : './assets/portraits/tuoba_bodhisattva_full.webp';

    const statusTextMap = { war: 'Chiến', ally: 'Minh', peace: 'Hòa', truce: 'Đình', neutral: 'Trung' };
    const rivalTabsHtml = availRivals.map((r) => {
      const rs = (typeof Campaign !== 'undefined' && Campaign.diplo) ? (Campaign.diplo[r.faction] || 'neutral') : 'neutral';
      const stTxt = statusTextMap[typeof rs === 'string' ? rs : (rs.status || 'neutral')] || 'Hòa';
      return `<button type="button" class="tw3k-v61-rival-btn ${r.faction === rival.faction ? 'active' : ''}" data-v61-rival="${r.faction}">${r.shortName} (${stTxt})</button>`;
    }).join('');

    const treatyDefs = [
      { id: 'peace_treaty', label: 'Đình Chiến', show: isWar },
      { id: 'non_aggression', label: 'Bất Xâm Phạm', show: true },
      { id: 'trade_agreement', label: 'Thông Thương', show: true },
      { id: 'military_alliance', label: 'Đồng Minh', show: true },
      { id: 'demand_vassal', label: 'Đòi Chư Hầu', show: !isVassal },
    ].filter((t) => t.show);

    const treatiesHtml = treatyDefs.map((t) => {
      const on = (_diploDraft.treaties || []).includes(t.id);
      return `<button type="button" class="tw3k-v61-deal-opt ${on ? 'active' : ''}" data-v61-toggle-treaty="${t.id}" style="padding:5px 8px;min-width:0;${on ? 'background:#7f1d1d;color:#fef3c7;border-color:#7f1d1d;' : ''}">
        <span style="font-weight:800;font-size:11.5px">${on ? '✓ ' : ''}${t.label}</span>
      </button>`;
    }).join('');

    const cedableCities = activeCities.filter((c) => c.owner === pf && !c.isCapital);
    const maxGold = (typeof Campaign !== 'undefined' && Number.isFinite(Campaign.gold)) ? Math.max(0, Math.floor(Campaign.gold)) : 2000;
    const dealsSummary = (typeof Campaign !== 'undefined' && Array.isArray(Campaign.perTurnDeals) && Campaign.perTurnDeals.length)
      ? `<div style="font-size:10.5px;color:#5e4b39;background:rgba(255,255,255,0.45);padding:3px 6px;border-radius:4px"><strong>Hợp đồng đang chạy:</strong> ${Campaign.perTurnDeals.map((d) => `${d.label} (${d.turnsLeft}l)`).join(' • ')}</div>`
      : '';

    return `
      <div class="tw3k-v60-overlay" id="tw3kV61DiploOverlay">
        <div class="tw3k-v60-topbar">
          <div class="tw3k-v60-title">📜 ĐIỆN NGOẠI GIAO — ${player.shortName.toUpperCase()} ⚔ ${rival.shortName.toUpperCase()}</div>
          <div style="display:flex;align-items:center;gap:10px">
            <span style="font-size:12px;color:#fde68a;font-weight:700">Uy Tín: ${trustVal}/100</span>
            <button type="button" class="tw3k-v60-close-btn" data-v61-close="1">✕ Trở Về Bản Đồ</button>
          </div>
        </div>
        <div class="tw3k-v61-diplo-stage">
          <div class="tw3k-v61-warlord-side">
            <img class="tw3k-v61-warlord-img" src="${playerSrc}" alt="${player.leaderName}" onerror="this.onerror=null;this.src='./assets/portraits/xu_fengnian_full.webp';" />
            <div class="tw3k-v61-warlord-plate">
              <div style="font-size:15px;font-weight:800;color:#f8e6be">${player.leaderName}</div>
              <div style="font-size:11px;color:#d4b168">${player.factionName}</div>
            </div>
          </div>

          <div class="tw3k-v61-scroll-center">
            <div class="tw3k-v61-treaty-scroll" style="gap:8px;padding:12px 14px">
              <div style="font-size:11px;font-weight:700;color:#7f1d1d;letter-spacing:0.6px">CHỌN THẾ LỰC ĐÀM PHÁN</div>
              <div class="tw3k-v61-rival-tabs" style="flex-wrap:wrap;gap:4px">${rivalTabsHtml}</div>

              ${_lastDiploMsg ? `<div style="font-size:11px;font-weight:700;color:#065f46;background:#d1fae5;border:1px solid #6ee7b7;border-radius:4px;padding:4px 8px">${_lastDiploMsg}</div>` : ''}
              ${dealsSummary}

              <div style="font-size:11px;font-weight:700;color:#4a3726">HIỆP ƯỚC ĐA ĐIỀU KHOẢN ${personality ? `(${personality.trait})` : ''}</div>
              <div style="display:flex;flex-wrap:wrap;gap:5px">${treatiesHtml}</div>

              <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;font-size:10.5px;font-weight:700;color:#3d1c12">
                <label style="display:flex;flex-direction:column;gap:2px">Bạc 1 lần
                  <input id="v61GoldOnce" type="number" min="0" max="${maxGold}" step="50" value="${_diploDraft.offerGoldOnce || 0}" style="background:#fff;border:1px solid #cbbda3;border-radius:4px;padding:3px 4px;font-size:11px" />
                </label>
                <label style="display:flex;flex-direction:column;gap:2px">Bạc/lượt (10l)
                  <input id="v61GoldPt" type="number" min="0" max="500" step="10" value="${_diploDraft.offerGoldPerTurn || 0}" style="background:#fff;border:1px solid #cbbda3;border-radius:4px;padding:3px 4px;font-size:11px" />
                </label>
                <label style="display:flex;flex-direction:column;gap:2px">Lương/lượt (10l)
                  <input id="v61FoodPt" type="number" min="0" max="200" step="5" value="${_diploDraft.offerFoodPerTurn || 0}" style="background:#fff;border:1px solid #cbbda3;border-radius:4px;padding:3px 4px;font-size:11px" />
                </label>
                <label style="display:flex;flex-direction:column;gap:2px">Nhượng Thành
                  <select id="v61CedeCity" style="background:#fff;border:1px solid #cbbda3;border-radius:4px;padding:3px 2px;font-size:10.5px">
                    <option value="">Không nhượng</option>
                    ${cedableCities.map((c) => `<option value="${c.id}" ${_diploDraft.cedeCityId === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
                  </select>
                </label>
              </div>

              <label style="display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:700;color:#3d1c12;cursor:pointer">
                <input id="v61Marriage" type="checkbox" ${_diploDraft.politicalMarriage ? 'checked' : ''} /> Hôn Nhân Chính Trị (+16 điểm thân thiện)
              </label>

              <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700">
                <span>Cán Cân Thỏa Thuận</span>
                <span style="color:${evalRes.accepted ? '#15803d' : '#b91c1c'}">${evalRes.verdictLabel}</span>
              </div>
              <div class="tw3k-v61-balance-track">
                <div class="tw3k-v61-balance-fill" style="width:${barPct}%;background:${evalRes.accepted ? '#16a34a' : '#dc2626'}"></div>
              </div>

              <div style="display:flex;justify-content:center;align-items:center;gap:8px;flex-wrap:wrap;padding-top:4px">
                <button type="button" data-v61-balance="1" style="padding:7px 12px;border-radius:6px;border:1px solid #92400e;background:#b45309;color:#fff;font-size:12px;font-weight:800;cursor:pointer">
                  ⚖ Cân Bằng Đề Nghị
                </button>
                <button type="button" class="tw3k-v61-wax-seal-btn" data-v61-seal="1" ${clauses.length > 0 && evalRes.accepted ? '' : 'disabled'} style="${clauses.length > 0 && evalRes.accepted ? '' : 'opacity:0.55;cursor:not-allowed;'}">
                  <span>印</span> ĐÓNG ẤN KÝ KẾT
                </button>
                ${!isWar ? `<button type="button" data-v61-war="1" style="padding:7px 12px;border-radius:6px;border:1px solid #7f1d1d;background:#991b1b;color:#fef2f2;font-size:12px;font-weight:800;cursor:pointer">⚔ Tuyên Chiến</button>` : ''}
              </div>
            </div>
          </div>

          <div class="tw3k-v61-warlord-side">
            <img class="tw3k-v61-warlord-img mirrored" src="${rivalSrc}" alt="${rival.leaderName}" onerror="this.onerror=null;this.src='./assets/portraits/tuoba_bodhisattva_full.webp';" />
            <div class="tw3k-v61-warlord-plate">
              <div style="font-size:15px;font-weight:800;color:#f8e6be">${rival.leaderName}</div>
              <div style="font-size:11px;color:#d4b168">${rival.title} • ${isWar ? 'Đang Giao Chiến' : (isVassal ? 'Chư Hầu' : 'Hòa Bình')}</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderSettlementBar(cityId) {
    const cities = (typeof Campaign !== 'undefined' && Array.isArray(Campaign.cities)) ? Campaign.cities : [];
    const pf = (typeof Campaign !== 'undefined' && Campaign.playerFaction) ? Campaign.playerFaction : 'BL';
    const playerCities = cities.filter((c) => c.owner === pf);
    const city = cities.find((c) => c.id === (cityId || _selectedCityId)) || playerCities[0] || cities[0] || { id: 'langchau', name: 'Lăng Châu', owner: pf, order: 82, income: 340 };
    _selectedCityId = city.id;
    const isOwn = !city.owner || city.owner === pf;
    const ownerName = (typeof FACTIONS !== 'undefined' && FACTIONS[city.owner]?.name)
      || (RIVALS.find((r) => r.faction === city.owner)?.name)
      || city.owner;
    const tiers = ensureCityTiers(city.id);

    const slotsHtml = BUILDING_CHAINS.map((b) => {
      const t = tiers[b.key] || 1;
      const maxed = t >= 6;
      const cost = 200 + t * 120;
      const canAfford = (typeof Campaign === 'undefined' || !Number.isFinite(Campaign.gold)) ? true : Campaign.gold >= cost;
      const disabledAttr = (!isOwn || maxed || !canAfford) ? 'disabled' : '';
      const btnText = !isOwn ? 'Thành Địch' : (maxed ? 'Tối Đa' : `Nâng Bậc ${t + 1} (${cost}B)`);
      return `
        <div class="tw3k-v61-bld-slot" data-bld-key="${b.key}">
          <img src="${b.img}" alt="${b.name}" />
          <div class="tw3k-v61-bld-meta">
            <div class="tw3k-v61-bld-name">${b.name}</div>
            <div class="tw3k-v61-bld-tier">Bậc ${t}/6 • ${b.bonus}</div>
            <button type="button" class="tw3k-v61-bld-upbtn" data-v61-upgrade="${b.key}" ${disabledAttr}>
              ${btnText}
            </button>
          </div>
        </div>`;
    }).join('');

    return `
      <div class="tw3k-v61-city-header">
        <div>
          <strong style="font-size:15px;color:#f8e6be">🏯 QUẬN HUYỆN: ${city.name}</strong>
          <span style="font-size:11.5px;color:#cbb892;margin-left:12px">${isOwn ? `Dân Tâm ${city.order ?? 82}% • Thuế ${city.income ?? 340} Bạc/lượt` : `(Thành Đối Phương — ${ownerName}) • Dân Tâm ${city.order ?? 82}%`}</span>
        </div>
        <button type="button" class="tw3k-v60-close-btn" data-v61-close-city="1" style="padding:3px 10px;font-size:11px">✕ Đóng</button>
      </div>
      <div class="tw3k-v61-slots-6">${slotsHtml}</div>
    `;
  }

  function upgradeBuildingSlot(cityId, chainKey) {
    const cid = cityId || _selectedCityId;
    const cities = (typeof Campaign !== 'undefined' && Array.isArray(Campaign.cities)) ? Campaign.cities : [];
    const city = cities.find((c) => c.id === cid) || null;
    if (typeof Campaign !== 'undefined' && city && city.owner && city.owner !== Campaign.playerFaction) {
      return 0;
    }
    const tiers = ensureCityTiers(cid);
    if (!Object.prototype.hasOwnProperty.call(tiers, chainKey)) return 0;
    const curTier = tiers[chainKey] || 1;
    if (curTier >= 6) return curTier;
    const cost = 200 + curTier * 120;
    if (typeof Campaign !== 'undefined' && Number.isFinite(Campaign.gold)) {
      if (Campaign.gold < cost) return 0;
      Campaign.gold -= cost;
    }
    tiers[chainKey] = curTier + 1;
    if (city) {
      if (chainKey === 'commerce') city.income = (city.income || 300) + 35;
      else if (chainKey === 'civic') city.order = Math.min(100, (city.order || 80) + 4);
      else if (chainKey === 'agriculture' && typeof Campaign !== 'undefined' && Number.isFinite(Campaign.food)) Campaign.food += 60;
      else if (chainKey === 'fortress') city.defense = (city.defense || 1) + 1;
    }
    if (typeof Campaign !== 'undefined' && typeof Campaign.renderAll === 'function') Campaign.renderAll();
    if (typeof window !== 'undefined' && window.TW3KHudV58?.sync) window.TW3KHudV58.sync();
    const bar = document.getElementById('tw3kV61SettlementBar');
    if (bar) bar.innerHTML = renderSettlementBar(cid);
    return tiers[chainKey];
  }

  function selectCity(cityId, forceOpen = true) {
    if (cityId) _selectedCityId = cityId;
    _settlementOpen = !!forceOpen;
    if (typeof document !== 'undefined' && document.body) {
      if (document.body.dataset) document.body.dataset.settlementOpen = _settlementOpen ? '1' : '0';
      let bar = document.getElementById('tw3kV61SettlementBar');
      if (!bar && typeof mount === 'function') {
        mount();
        bar = document.getElementById('tw3kV61SettlementBar');
      }
      if (bar) {
        bar.innerHTML = renderSettlementBar(_selectedCityId);
        if (bar.classList) bar.classList.toggle('hidden', !_settlementOpen);
      }
    }
    return { ok: true, cityId: _selectedCityId, open: _settlementOpen };
  }

  function toggleSettlementBar(forceOpen) {
    _settlementOpen = (typeof forceOpen === 'boolean') ? forceOpen : !_settlementOpen;
    if (typeof document !== 'undefined' && document.body && document.body.dataset) {
      document.body.dataset.settlementOpen = _settlementOpen ? '1' : '0';
    }
    const bar = document.getElementById('tw3kV61SettlementBar');
    if (bar) {
      bar.innerHTML = renderSettlementBar(_selectedCityId);
      if (bar.classList) bar.classList.toggle('hidden', !_settlementOpen);
    }
    return _settlementOpen;
  }

  function mount() {
    if (typeof document === 'undefined' || !document.body) return false;

    let bar = document.getElementById('tw3kV61SettlementBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'tw3kV61SettlementBar';
      bar.className = 'hidden';
      document.body.appendChild(bar);
    }
    bar.innerHTML = renderSettlementBar(_selectedCityId);
    if (!bar.__v61Bound) {
      bar.__v61Bound = true;
      bar.addEventListener('click', (e) => {
        if (e.target.closest && e.target.closest('[data-v61-close-city]')) {
          toggleSettlementBar(false);
          return;
        }
        const up = e.target.closest && e.target.closest('[data-v61-upgrade]');
        if (up) {
          upgradeBuildingSlot(_selectedCityId, up.getAttribute('data-v61-upgrade'));
        }
      });
    }

    // Add Commandery Bar toggle button to v58 Top-Left strip if present
    const strip = document.querySelector && document.querySelector('.tw3k-v58-chamber-strip');
    if (strip && !document.getElementById('tw3kV61CityBarBtn')) {
      const btn = document.createElement('button');
      btn.id = 'tw3kV61CityBarBtn';
      btn.type = 'button';
      btn.className = 'tw3k-v58-chamber-btn tw3k-interactive';
      btn.innerHTML = '<span class="glyph">🏯</span> Quận Huyện';
      btn.addEventListener('click', () => toggleSettlementBar());
      strip.appendChild(btn);
    }

    // Hook Campaign.openGrandChamberV55('diplomacy')
    if (typeof Campaign !== 'undefined' && !Campaign.__v61DiploHooked && typeof Campaign.openGrandChamberV55 === 'function') {
      Campaign.__v61DiploHooked = true;
      const prevOpen = Campaign.openGrandChamberV55.bind(Campaign);
      Campaign.openGrandChamberV55 = function patchedOpenV61(chamberId, opts = {}) {
        const box = document.getElementById('tw3kGrandChamberV55');
        if (box && chamberId === 'diplomacy') {
          box.classList.remove('hidden');
          box.innerHTML = renderDiplomacyV61(opts?.rivalFaction);
          if (!box.__v61DiploBound) {
            box.__v61DiploBound = true;
            box.addEventListener('click', (e) => {
              if (e.target.closest && e.target.closest('[data-v61-close]')) {
                Campaign.closeGrandChamberV55();
                return;
              }
              const rb = e.target.closest && e.target.closest('[data-v61-rival]');
              if (rb) {
                _lastDiploMsg = '';
                _resetDraft();
                Campaign.openGrandChamberV55('diplomacy', { rivalFaction: rb.getAttribute('data-v61-rival') });
                return;
              }
              const tb = e.target.closest && e.target.closest('[data-v61-toggle-treaty]');
              if (tb) {
                const tid = tb.getAttribute('data-v61-toggle-treaty');
                const cur = _diploDraft.treaties || [];
                _diploDraft.treaties = cur.includes(tid) ? cur.filter((x) => x !== tid) : [...cur, tid];
                Campaign.openGrandChamberV55('diplomacy', { rivalFaction: _selectedRival });
                return;
              }
              if (e.target.closest && e.target.closest('[data-v61-balance]')) {
                if (typeof TW3KDiplomacyMakeThisWorkV101 !== 'undefined') {
                  const clauses = _buildV61Clauses();
                  const ctx = _buildV61Context(_selectedRival);
                  const bal = TW3KDiplomacyMakeThisWorkV101.makeThisWork({ targetFaction: _selectedRival, clauses }, ctx);
                  const next = { treaties: [], offerGoldOnce: 0, offerGoldPerTurn: 0, offerFoodPerTurn: 0, politicalMarriage: false, cedeCityId: _diploDraft.cedeCityId || '' };
                  (bal.balancedProposal?.clauses || []).forEach((c) => {
                    if (['peace_treaty', 'non_aggression', 'trade_agreement', 'military_alliance', 'demand_vassal'].includes(c.id)) {
                      if (!next.treaties.includes(c.id)) next.treaties.push(c.id);
                    } else if (c.id === 'offer_gold_once') next.offerGoldOnce = Math.max(next.offerGoldOnce, Number(c.amount) || 0);
                    else if (c.id === 'offer_gold_per_turn') next.offerGoldPerTurn = Math.max(next.offerGoldPerTurn, Number(c.amount) || 0);
                    else if (c.id === 'offer_food_per_turn') next.offerFoodPerTurn = Math.max(next.offerFoodPerTurn, Number(c.amount) || 0);
                    else if (c.id === 'political_marriage') next.politicalMarriage = true;
                    else if (c.id === 'ceding_territory' && !next.cedeCityId) {
                      const cCity = (Campaign.cities || []).find((ct) => ct.owner === Campaign.playerFaction && !ct.isCapital);
                      if (cCity) next.cedeCityId = cCity.id;
                    }
                  });
                  _diploDraft = next;
                  _lastDiploMsg = bal.advice || 'Đã tự động cân bằng điều khoản đề nghị.';
                }
                Campaign.openGrandChamberV55('diplomacy', { rivalFaction: _selectedRival });
                return;
              }
              if (e.target.closest && e.target.closest('[data-v61-war]')) {
                if (typeof Campaign.declareWarOn === 'function') {
                  const res = Campaign.declareWarOn(_selectedRival, true);
                  const rName = resolveFactionDiploMeta(_selectedRival).shortName;
                  _lastDiploMsg = `Đã phát hịch tuyên chiến với ${rName}${res?.trustPenalty ? ` (-${res.trustPenalty} Uy Tín do phá ước)` : ''}!`;
                }
                Campaign.openGrandChamberV55('diplomacy', { rivalFaction: _selectedRival });
                return;
              }
              const db = e.target.closest && e.target.closest('[data-v61-deal]');
              if (db) {
                _selectedDeal = db.getAttribute('data-v61-deal');
                Campaign.openGrandChamberV55('diplomacy', { rivalFaction: _selectedRival });
                return;
              }
              if (e.target.closest && e.target.closest('[data-v61-seal]')) {
                const clauses = _buildV61Clauses();
                if (typeof Campaign.executeMultiClauseDeal === 'function' && clauses.length > 0) {
                  const res = Campaign.executeMultiClauseDeal({ targetFaction: _selectedRival, clauses, cedeCityId: _diploDraft.cedeCityId });
                  const rName = resolveFactionDiploMeta(_selectedRival).shortName;
                  if (res && res.ok) {
                    _lastDiploMsg = `Đã đóng ấn ký kết với ${rName}: ${(res.summary || []).join(' • ')}.`;
                    _resetDraft();
                  } else {
                    _lastDiploMsg = 'Không thể ký kết — hãy kiểm tra ngân khố và điều khoản.';
                  }
                }
                Campaign.openGrandChamberV55('diplomacy', { rivalFaction: _selectedRival });
              }
            });
            box.addEventListener('change', (e) => {
              const id = e.target && e.target.id;
              if (id === 'v61GoldOnce') _diploDraft.offerGoldOnce = Math.max(0, Number(e.target.value) || 0);
              else if (id === 'v61GoldPt') _diploDraft.offerGoldPerTurn = Math.max(0, Number(e.target.value) || 0);
              else if (id === 'v61FoodPt') _diploDraft.offerFoodPerTurn = Math.max(0, Number(e.target.value) || 0);
              else if (id === 'v61CedeCity') _diploDraft.cedeCityId = e.target.value || '';
              else if (id === 'v61Marriage') _diploDraft.politicalMarriage = Boolean(e.target.checked);
              else return;
              Campaign.openGrandChamberV55('diplomacy', { rivalFaction: _selectedRival });
            });
          }
          return true;
        }
        return prevOpen(chamberId, opts);
      };
    }
    return true;
  }

  function getCityTiers() {
    const out = {};
    for (const [cid, tiers] of Object.entries(_cityBuildingTiers)) {
      if (tiers && typeof tiers === 'object') out[cid] = { ...tiers };
    }
    return out;
  }

  function setCityTiers(data) {
    if (!data || typeof data !== 'object') return getCityTiers();
    for (const k of Object.keys(_cityBuildingTiers)) delete _cityBuildingTiers[k];
    for (const [cid, tiers] of Object.entries(data)) {
      if (tiers && typeof tiers === 'object') {
        _cityBuildingTiers[cid] = {
          agriculture: Number.isFinite(tiers.agriculture) ? tiers.agriculture : 2,
          military: Number.isFinite(tiers.military) ? tiers.military : 2,
          commerce: Number.isFinite(tiers.commerce) ? tiers.commerce : 1,
          civic: Number.isFinite(tiers.civic) ? tiers.civic : 2,
          industry: Number.isFinite(tiers.industry) ? tiers.industry : 1,
          fortress: Number.isFinite(tiers.fortress) ? tiers.fortress : 2,
        };
      }
    }
    if (_settlementOpen && typeof document !== 'undefined') {
      const bar = document.getElementById('tw3kV61SettlementBar');
      if (bar) bar.innerHTML = renderSettlementBar(_selectedCityId);
    }
    return getCityTiers();
  }

  function getState() {
    return {
      version: '61.0',
      hooked: !!(typeof Campaign !== 'undefined' && Campaign.__v61DiploHooked),
      diploBg: DIPLO_BG,
      buildingChains: BUILDING_CHAINS.map((b) => b.img),
      selectedRival: _selectedRival,
      selectedDeal: _selectedDeal,
      settlementOpen: _settlementOpen,
    };
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => setTimeout(mount, 130));
    } else {
      setTimeout(mount, 90);
    }
  }

  return {
    version: '61.0',
    DIPLO_BG,
    BUILDING_CHAINS,
    RIVALS,
    DEALS,
    mount,
    renderDiplomacyV61,
    renderSettlementBar,
    selectCity,
    toggleSettlementBar,
    upgradeBuildingSlot,
    getCityTiers,
    setCityTiers,
    evaluateQuickDeal,
    getState,
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KDiploCivicV61 = TW3KDiploCivicV61;
}
