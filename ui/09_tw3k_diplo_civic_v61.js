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
    { faction: 'BL', name: 'Bắc Lương Vương Phủ',  leaderId: 'tu_phuong_nien',   leaderName: 'Từ Phượng Niên',   title: 'Bắc Lương Thế Tử',    baseRel: 10 },
    { faction: 'BM', name: 'Bắc Mãng Vương Đình',  leaderId: 'thac_bat_bo_tat',  leaderName: 'Thác Bạt Bồ Tát',  title: 'Bắc Mãng Quân Thần',  baseRel: -35 },
    { faction: 'LD', name: 'Ly Dương Hoàng Triều', leaderId: 'tao_truong_khanh', leaderName: 'Tào Trường Khanh', title: 'Triều Đình Đại Thần', baseRel: -10 },
    { faction: 'TS', name: 'Tây Sở Phục Quốc',     leaderId: 'khuong_ne',        leaderName: 'Khương Nê',        title: 'Tây Sở Công Chúa',    baseRel: 28 },
    { faction: 'WD', name: 'Võ Đang Sơn',          leaderId: 'hong_tay_tuong',   leaderName: 'Hồng Tẩy Tượng',   title: 'Võ Đang Chưởng Giáo', baseRel: 15 },
    { faction: 'VD', name: 'Võ Đế Thành',          leaderId: 'vuong_tien_chi',   leaderName: 'Vương Tiên Chi',   title: 'Thiên Hạ Đệ Nhị',     baseRel: 5 },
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
  const _cityBuildingTiers = {}; // cityId -> { agriculture: 1..6, ... }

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

  function resolvePlayerDiploMeta() {
    const pf = (typeof Campaign !== 'undefined' && Campaign.playerFaction) ? Campaign.playerFaction : 'BL';
    const base = RIVALS.find((r) => r.faction === pf) || RIVALS[0];
    const stratFac = (typeof TW3KStrategyV64 !== 'undefined' && TW3KStrategyV64.FACTIONS) ? TW3KStrategyV64.FACTIONS[pf] : null;
    const leaderId = (stratFac && stratFac.leaderId) || base.leaderId || 'tu_phuong_nien';
    const leaderName = (stratFac && stratFac.leaderName) || (typeof GENERALS !== 'undefined' && GENERALS[leaderId]?.name) || base.leaderName;
    const factionName = (stratFac && stratFac.name) || (typeof FACTIONS !== 'undefined' && FACTIONS[pf]?.name) || base.name;
    const shortName = (stratFac && stratFac.shortName) || (typeof FACTIONS !== 'undefined' && FACTIONS[pf]?.name) || factionName;
    return { pf, leaderId, leaderName, factionName, shortName };
  }

  function renderDiplomacyV61(rivalFaction) {
    const player = resolvePlayerDiploMeta();
    const availRivals = RIVALS.filter((r) => r.faction !== player.pf);
    if (rivalFaction && rivalFaction !== player.pf) _selectedRival = rivalFaction;
    const rival = availRivals.find((r) => r.faction === _selectedRival) || availRivals[0] || RIVALS[0];
    _selectedRival = rival.faction;
    const evalRes = evaluateQuickDeal(rival.faction, _selectedDeal);

    const playerSrc = (typeof TW3KArtPackV57 !== 'undefined')
      ? TW3KArtPackV57.getPortraitPath(player.leaderId, 'full')
      : './assets/portraits/xu_fengnian_full.webp';
    const rivalSrc = (typeof TW3KArtPackV57 !== 'undefined')
      ? TW3KArtPackV57.getPortraitPath(rival.leaderId, 'full')
      : './assets/portraits/tuoba_bodhisattva_full.webp';

    const rivalTabsHtml = availRivals.map((r) =>
      `<button type="button" class="tw3k-v61-rival-btn ${r.faction === rival.faction ? 'active' : ''}" data-v61-rival="${r.faction}">${r.name}</button>`
    ).join('');

    const dealsHtml = DEALS.map((d) =>
      `<button type="button" class="tw3k-v61-deal-opt ${d.id === _selectedDeal ? 'active' : ''}" data-v61-deal="${d.id}">
        <div style="font-weight:800;font-size:12.5px;color:#3d1c12">${d.label}</div>
        <div style="font-size:11px;color:#5e4b39">${d.desc}</div>
      </button>`
    ).join('');

    return `
      <div class="tw3k-v60-overlay" id="tw3kV61DiploOverlay">
        <div class="tw3k-v60-topbar">
          <div class="tw3k-v60-title">📜 ĐIỆN NGOẠI GIAO — ${player.shortName.toUpperCase()} ⚔ ${rival.name.toUpperCase()}</div>
          <button type="button" class="tw3k-v60-close-btn" data-v61-close="1">✕ Trở Về Bản Đồ</button>
        </div>
        <div class="tw3k-v61-diplo-stage">
          <div class="tw3k-v61-warlord-side">
            <img class="tw3k-v61-warlord-img" src="${playerSrc}" alt="${player.leaderName}" />
            <div class="tw3k-v61-warlord-plate">
              <div style="font-size:15px;font-weight:800;color:#f8e6be">${player.leaderName}</div>
              <div style="font-size:11px;color:#d4b168">${player.factionName}</div>
            </div>
          </div>

          <div class="tw3k-v61-scroll-center">
            <div class="tw3k-v61-treaty-scroll">
              <div style="font-size:11px;font-weight:700;color:#7f1d1d;letter-spacing:0.8px">CHỌN THẾ LỰC ĐÀM PHÁN</div>
              <div class="tw3k-v61-rival-tabs">${rivalTabsHtml}</div>

              <div style="font-size:12px;font-weight:700;color:#4a3726">ĐIỀU KHOẢN ĐÀM PHÁN NHANH</div>
              <div class="tw3k-v61-deal-grid">${dealsHtml}</div>

              <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700">
                <span>Cán Cân Thỏa Thuận</span>
                <span style="color:${evalRes.accepted ? '#15803d' : '#b91c1c'}">${evalRes.verdictText}</span>
              </div>
              <div class="tw3k-v61-balance-track">
                <div class="tw3k-v61-balance-fill" style="width:${evalRes.barPct}%;background:${evalRes.accepted ? '#16a34a' : '#dc2626'}"></div>
              </div>

              <div style="text-align:center">
                <button type="button" class="tw3k-v61-wax-seal-btn" data-v61-seal="1">
                  <span>印</span> ĐÓNG ẤN TRIỆN KÝ KẾT
                </button>
              </div>
            </div>
          </div>

          <div class="tw3k-v61-warlord-side">
            <img class="tw3k-v61-warlord-img mirrored" src="${rivalSrc}" alt="${rival.leaderName}" />
            <div class="tw3k-v61-warlord-plate">
              <div style="font-size:15px;font-weight:800;color:#f8e6be">${rival.leaderName}</div>
              <div style="font-size:11px;color:#d4b168">${rival.title} • Hảo Cảm ${rival.baseRel >= 0 ? '+' : ''}${rival.baseRel}</div>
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
                Campaign.openGrandChamberV55('diplomacy', { rivalFaction: rb.getAttribute('data-v61-rival') });
                return;
              }
              const db = e.target.closest && e.target.closest('[data-v61-deal]');
              if (db) {
                _selectedDeal = db.getAttribute('data-v61-deal');
                Campaign.openGrandChamberV55('diplomacy', { rivalFaction: _selectedRival });
                return;
              }
              if (e.target.closest && e.target.closest('[data-v61-seal]')) {
                const r = RIVALS.find((x) => x.faction === _selectedRival);
                if (r && _selectedDeal === 'tribute') r.baseRel += 25;
                if (r && _selectedDeal === 'war') r.baseRel -= 60;
                Campaign.openGrandChamberV55('diplomacy', { rivalFaction: _selectedRival });
              }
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
