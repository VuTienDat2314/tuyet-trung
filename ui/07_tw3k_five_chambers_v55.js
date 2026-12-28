// =========================================================================
// PHASE 55 UI: 5 FULL-SCREEN TW:3K CHAMBERS (TW3KChambersV55)
// 1. Character Hall (5-Slot Paperdoll + 3x5 Grid + Portrait)
// 2. Court & Family Chamber (18 Titles + 36 Buildings + 15 Assignments)
// 3. Diplomacy Quick-Deal Chamber (Evaluation Bar + Vermilion Seal Stamp)
// 4. Plum-Blossom Reform Chamber (40-Node Full-Screen Tree)
// 5. 200-Hero Illustrated Compendium Chamber
// =========================================================================

const TW3KChambersV55 = (function createFiveChambers() {
  const WX_LABELS_VN = { earth: 'Thổ', wood: 'Mộc', water: 'Thủy', fire: 'Hỏa', metal: 'Kim' };
  const CHAMBERS = [
    { id: 'character',  label: '🗡 Sảnh Nhân Vật' },
    { id: 'court',      label: '🏛 Triều Đình & Nội Trị' },
    { id: 'diplomacy',  label: '📜 Ngoại Giao Ấn Triện' },
    { id: 'reforms',    label: '🌸 Điện Cải Cách Mai Hoa' },
    { id: 'compendium', label: '📚 Tàng Kinh Các (200)' },
  ];

  const state = {
    open: false,
    activeChamber: 'character',
    selectedGenId: 'tu_phuong_nien',
    compCluster: 'all',
    compWx: 'all',
    compQuery: '',
    lastDealMsg: '',
    lastSpyMsg: '',
    selectedDiploFaction: null,
    diploDraft: {
      treaties: [],
      offerGoldOnce: 0,
      offerGoldPerTurn: 0,
      offerFoodPerTurn: 0,
      politicalMarriage: false,
      cedeCityId: '',
    },
  };

  function _resetDiploDraft() {
    state.diploDraft = {
      treaties: [],
      offerGoldOnce: 0,
      offerGoldPerTurn: 0,
      offerFoodPerTurn: 0,
      politicalMarriage: false,
      cedeCityId: '',
    };
  }

  function _buildDraftClauses() {
    const d = state.diploDraft;
    const clauses = [];
    (d.treaties || []).forEach(id => clauses.push({ id }));
    if ((d.offerGoldOnce || 0) > 0) clauses.push({ id: 'offer_gold_once', amount: Math.round(d.offerGoldOnce) });
    if ((d.offerGoldPerTurn || 0) > 0) clauses.push({ id: 'offer_gold_per_turn', amount: Math.round(d.offerGoldPerTurn) });
    if ((d.offerFoodPerTurn || 0) > 0) clauses.push({ id: 'offer_food_per_turn', amount: Math.round(d.offerFoodPerTurn) });
    if (d.politicalMarriage) clauses.push({ id: 'political_marriage' });
    if (d.cedeCityId) clauses.push({ id: 'ceding_territory', cityId: d.cedeCityId });
    return clauses;
  }

  function _buildDiploContext(targetFaction) {
    const pf = Campaign.playerFaction || 'BL';
    const stRaw = Campaign.diplo?.[targetFaction] || 'neutral';
    const status = typeof stRaw === 'string' ? stRaw : (stRaw.status || 'neutral');
    const relMap = { ally: 45, peace: 15, truce: 5, neutral: 0, war: -45 };
    const isTrading = Array.isArray(Campaign.tradePartners) && Campaign.tradePartners.includes(targetFaction);
    const relation = (relMap[status] ?? 0) + (isTrading && status !== 'war' ? 10 : 0);
    const pStr = typeof Campaign.getFactionTroops === 'function' ? Math.max(100, Campaign.getFactionTroops(pf)) : 1000;
    const eStr = typeof Campaign.getFactionTroops === 'function' ? Math.max(100, Campaign.getFactionTroops(targetFaction)) : 1000;
    const eco = typeof Campaign.calcEconomy === 'function' ? Campaign.calcEconomy() : { goldNet: 200, foodNet: 120 };
    const trustCamp = typeof Campaign.trustworthiness === 'number' ? Campaign.trustworthiness : 100;
    return {
      targetFaction,
      relation,
      playerStrength: pStr,
      enemyStrength: eStr,
      trustworthiness: Math.round(trustCamp - 50),
      availableGold: Math.max(0, Math.floor(Campaign.gold || 0)),
      availableGoldPerTurn: Math.max(0, Math.min(200, Math.floor(Math.max(40, eco.goldNet || 80) * 0.5))),
      availableFoodPerTurn: Math.max(0, Math.min(80, Math.floor(Math.max(20, eco.foodNet || 40) * 0.5))),
      allowMarriage: true,
      allowTerritory: (Campaign.cities || []).some(c => c.owner === pf && !c.isCapital),
    };
  }

  function _ensureOverlay() {
    let el = document.getElementById('tw3kGrandChamberV55');
    if (!el) {
      el = document.createElement('div');
      el.id = 'tw3kGrandChamberV55';
      el.className = 'hidden';
      if (document.body && typeof document.body.appendChild === 'function') {
        document.body.appendChild(el);
      }
    }
    return el;
  }

  function evaluateQuickDealV55(targetFaction, dealType) {
    const pf = Campaign.playerFaction || 'BL';
    const diploMap = Campaign.diplo || {};
    const rawDiplo = diploMap[targetFaction];
    const status = typeof rawDiplo === 'string'
      ? rawDiplo
      : (rawDiplo && typeof rawDiplo.status === 'string' ? rawDiplo.status : 'neutral');
    const relMap = { ally: 45, peace: 15, truce: 0, neutral: 0, war: -45 };
    const rel = typeof rawDiplo === 'number'
      ? rawDiplo
      : (typeof rawDiplo?.relation === 'number' ? rawDiplo.relation : (relMap[status] ?? 0));
    const isTrading = Array.isArray(Campaign.tradePartners) && Campaign.tradePartners.includes(targetFaction);
    const cities = Array.isArray(Campaign.cities) ? Campaign.cities : [];
    const myCities = cities.filter(c => c.owner === pf).length;
    const theirCities = cities.filter(c => c.owner === targetFaction).length;
    const strengthDelta = Math.max(-15, Math.min(18, (myCities - theirCities) * 4));
    const tradeBonus = (isTrading && status !== 'war') ? 8 : 0;
    const trust = typeof Campaign.trustworthiness === 'number' ? Campaign.trustworthiness : 60;
    let base = 0;
    if (dealType === 'trade') base = status === 'war' ? -30 : 8;
    else if (dealType === 'peace') base = status === 'war' ? 6 : -10;
    else if (dealType === 'ally' || dealType === 'alliance') base = status === 'war' ? -35 : -14;
    else if (dealType === 'war') base = 50;
    else if (dealType === 'tribute') base = -25;
    let score = Math.round(base + rel * 0.6 + strengthDelta + tradeBonus + (trust - 50) * 0.25);
    if (status === 'war' && dealType === 'trade') score = Math.min(score, -10);
    score = Math.max(-60, Math.min(60, score));
    return {
      targetFaction,
      dealType,
      status,
      isTrading,
      score,
      willAccept: score >= 0,
      label: score >= 15 ? 'Chấp Thuận Ngay' : (score >= 0 ? 'Có Thể Thương Lượng' : 'Cự Tuyệt'),
    };
  }

  function _renderCharacterChamber() {
    const genId = (GENERALS[state.selectedGenId] && state.selectedGenId !== 'none') ? state.selectedGenId : 'tu_phuong_nien';
    const g = GENERALS[genId];
    const st = Campaign.ensureGeneralProgV51 ? Campaign.ensureGeneralProgV51(genId) : { level: 1, xp: 0, skillPoints: 1, unlockedSkills: [], satisfaction: 80 };
    const portrait = TW3KPortraitStudio.generatePortraitSVG(genId, 130);
    const grid = Campaign.getSkillGridForGeneral ? Campaign.getSkillGridForGeneral(genId) : [];
    const traits = Campaign.getGeneralTraitsV51 ? Campaign.getGeneralTraitsV51(genId) : [];
    const gxList = Campaign.getGeneralGuanxiList ? Campaign.getGeneralGuanxiList(genId) : [];
    const slots = [
      { k: 'weapon',    lbl: 'Vũ Khí' },
      { k: 'armour',    lbl: 'Giáp Trụ' },
      { k: 'mount',     lbl: 'Chiến Mã' },
      { k: 'follower',  lbl: 'Tùy Tùng' },
      { k: 'accessory', lbl: 'Phụ Kiện' },
    ];
    const eqHtml = slots.map(s => {
      const iid = st[s.k];
      const item = iid && typeof ANCILLARIES !== 'undefined' ? ANCILLARIES[iid] : null;
      return `<div class="bg-[#f4eee0] border border-[#d6cbb8] rounded px-2 py-1.5 text-[11px] flex justify-between items-center">
        <span class="font-bold text-stone-600">${s.lbl}:</span>
        <span class="font-bold ${item ? 'text-[#8c1d18]' : 'text-stone-400 italic'}">${item ? item.name : 'Trống'}</span>
      </div>`;
    }).join('');

    const gridHtml = grid.map(n => {
      const unl = st.unlockedSkills.includes(n.id);
      const avail = !unl && Campaign.canUnlockSkillNode && Campaign.canUnlockSkillNode(genId, n.id);
      return `<button type="button" data-v55-unlock-skill="${n.id}" class="v51-skill-node ${unl ? 'unlocked' : (avail ? 'available' : 'locked')}">
        <div class="text-[10px] font-bold text-stone-900">${unl ? '✦' : (avail ? '◈' : '◇')} ${n.name}</div>
        <div class="text-[9px] text-stone-600">${n.desc}</div>
      </button>`;
    }).join('');

    const all200 = Campaign.getAllRoster200 ? Campaign.getAllRoster200() : [];
    return `<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 max-w-6xl mx-auto">
      <div class="lg:col-span-5 v55-paper-card space-y-3">
        <div class="flex items-start gap-3">
          <div class="v54-portrait-frame">${portrait}</div>
          <div class="flex-1 min-w-0">
            <select id="v55CharPick" class="w-full text-xs font-bold bg-white border border-[#cbbda3] rounded px-2 py-1 mb-1">
              ${all200.slice(0, 60).map(x => `<option value="${x.id}" ${x.id === genId ? 'selected' : ''}>${x.name} (${WX_LABELS_VN[x.wxClass] || 'Thổ'})</option>`).join('')}
            </select>
            <div class="text-sm font-extrabold text-[#7c1d1d]">${g.name}</div>
            <div class="text-[11px] text-stone-600">${g.title || ''} · ${g.realm || ''}</div>
            <div class="text-[11px] mt-1">Cấp <b>${st.level}/10</b> · Điểm KN: <b class="text-[#9b1c1c]">${st.skillPoints}</b> · Hài lòng: <b>${st.satisfaction ?? 80}</b></div>
            <div class="flex flex-wrap gap-1 mt-1.5">${traits.map(t => `<span class="v51-trait-chip v51-trait-pos">${t.name}</span>`).join('')}</div>
          </div>
        </div>
        <div>
          <div class="text-xs font-bold text-[#7c1d1d] mb-1">⚔ 5 Ô Trang Bị Tướng (120 Bảo Vật)</div>
          <div class="space-y-1">${eqHtml}</div>
        </div>
      </div>
      <div class="lg:col-span-7 v55-paper-card space-y-3">
        <div class="text-xs font-extrabold text-[#7c1d1d]">☯ Lưới Kỹ Năng Ngũ Hành 3×5 (${WX_LABELS_VN[g.wxClass] || 'Thổ'})</div>
        <div class="v51-skill-grid">${gridHtml}</div>
        <div class="pt-2 border-t border-[#d6cbb8]">
          <div class="text-xs font-bold text-[#7c1d1d] mb-1">🩸 Quan Hệ Nổi Bật (${gxList.length})</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            ${gxList.slice(0, 6).map(x => `<div class="bg-[#f4eee0] px-2 py-1 rounded border border-[#d6cbb8] text-[10px] flex justify-between">
              <span class="font-bold">${x.otherName}</span>
              <span class="font-bold text-[#7c1d1d]">${x.label} (${x.score > 0 ? '+' : ''}${x.score})</span>
            </div>`).join('') || '<div class="text-[10px] text-stone-500 italic">Chưa ghi nhận quan hệ đặc biệt.</div>'}
          </div>
        </div>
      </div>
    </div>`;
  }

  function _renderCourtChamber() {
    const titles = Object.values(COURT_TITLES_V51 || {});
    const pf = Campaign.playerFaction || 'BL';
    const myCities = (Campaign.cities || []).filter(c => c.owner === pf);
    const asgs = Campaign.activeAssignmentsV53 || [];
    const idleGens = (typeof Campaign.getIdleGeneralsForSpy === 'function') ? Campaign.getIdleGeneralsForSpy() : [];
    const enemyFacs = [...new Set((Campaign.cities || []).map(c => c.owner).filter(o => o && o !== pf && o !== 'REBEL'))];
    const spyRoles = (typeof TW3KSpyFamilyV65 !== 'undefined' && TW3KSpyFamilyV65.SPY_ROLES) ? Object.values(TW3KSpyFamilyV65.SPY_ROLES) : [];
    const activeSpies = (typeof TW3KSpyFamilyV65 !== 'undefined' && typeof TW3KSpyFamilyV65.getActiveSpies === 'function') ? TW3KSpyFamilyV65.getActiveSpies() : [];
    return `<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 max-w-6xl mx-auto">
      <div class="lg:col-span-6 v55-paper-card">
        <div class="text-xs font-extrabold text-[#7c1d1d] mb-2">👑 18 Tước Vị Triều Đình (Hoàng Triều · Đại Tước · Địa Phương)</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          ${titles.map(t => {
            const holders = Campaign.getTitleHolders ? Campaign.getTitleHolders(t.id) : [];
            const holderNames = holders.map(id => GENERALS[id]?.name || id).join(', ') || 'Còn trống';
            const pfShort = (typeof FACTIONS !== 'undefined' && FACTIONS[pf]?.shortName) || pf;
            let tName = t.name;
            let tDesc = t.desc || '';
            if (t.id === 'heir' || /Bắc Lương Thế Tử/i.test(tName)) {
              const heirMap = { BL: 'Bắc Lương Thế Tử', LD: 'Ly Dương Hoàng Thái Tử', TS: 'Tây Sở Hoàng Thái Tử', BM: 'Bắc Mãng Thế Tử' };
              tName = heirMap[pf] || `${pfShort} Thế Tử`;
            } else if (pf !== 'BL' && /Bắc Lương/.test(tName)) {
              tName = tName.replace(/Bắc Lương/g, pfShort);
            }
            if (pf !== 'BL' && /Bắc Lương/.test(tDesc)) {
              tDesc = tDesc.replace(/Bắc Lương/g, pfShort);
            }
            return `<div class="bg-[#f5efe2] border border-[#d6cbb8] rounded p-2 text-[10px]">
              <div class="font-bold text-stone-900">${tName} <span class="text-amber-800">(${holders.length}/${t.maxHolders})</span></div>
              <div class="text-stone-600">${tDesc}</div>
              <div class="mt-0.5 text-[#8c1d18] font-bold">Đương nhiệm: ${holderNames}</div>
            </div>`;
          }).join('')}
        </div>
      </div>
      <div class="lg:col-span-6 space-y-3">
        <div class="v55-paper-card space-y-2">
          <div class="text-xs font-extrabold text-[#7c1d1d]">🕵 Mạng Lưới Gián Điệp — Cài Tướng Thật (${activeSpies.length}/4)</div>
          <div class="grid grid-cols-3 gap-1.5 text-[10px]">
            <select id="v55SpyGenPick" class="bg-white border border-[#cbbda3] rounded px-1 py-1">${idleGens.map(g => `<option value="${g.id}">${g.name}</option>`).join('') || '<option value="">Không có tướng rảnh</option>'}</select>
            <select id="v55SpyTargetPick" class="bg-white border border-[#cbbda3] rounded px-1 py-1">${enemyFacs.map(fid => `<option value="${fid}">${FACTIONS[fid]?.shortName || fid}</option>`).join('')}</select>
            <select id="v55SpyRolePick" class="bg-white border border-[#cbbda3] rounded px-1 py-1">${spyRoles.map(r => `<option value="${r.id}">${r.name}</option>`).join('')}</select>
          </div>
          <button type="button" data-v55-deploy-spy="1" ${idleGens.length && enemyFacs.length ? '' : 'disabled'} class="text-[10.5px] font-bold px-2.5 py-1 rounded ${idleGens.length && enemyFacs.length ? 'bg-[#8c1d18] text-amber-50' : 'bg-stone-300 text-stone-500 cursor-not-allowed'}">🕵 Phái Gián Điệp Nằm Vùng</button>
          ${state.lastSpyMsg ? `<div class="bg-amber-50 border border-amber-300 text-amber-900 rounded px-2 py-1 text-[10px] font-bold">${state.lastSpyMsg}</div>` : ''}
          <div class="space-y-1.5 pt-1">
            ${activeSpies.map(s => {
              const canPoison = s.network >= 30 && s.cover >= 15;
              const canGate = s.network >= 40 && s.cover >= 20;
              const canIncite = s.network >= 60 && s.cover >= 35;
              return `<div class="bg-[#f5efe2] border border-[#cbbda3] rounded p-1.5 text-[10px] space-y-1">
                <div class="flex justify-between font-bold"><span>${s.name} → ${FACTIONS[s.targetFaction]?.shortName || s.targetFaction} (${s.roleName})</span><span>Che giấu: ${s.cover} • Mạng lưới: ${s.network}</span></div>
                <div class="flex flex-wrap gap-1">
                  <button type="button" data-v55-spy-act="${s.id}|poison_supplies" ${canPoison ? '' : 'disabled'} class="px-1.5 py-0.5 rounded font-bold ${canPoison ? 'bg-amber-800 text-white' : 'bg-stone-300 text-stone-500 cursor-not-allowed'}" title="Cần 30 Mạng lưới, 15 Che giấu">Đầu Độc Lương (30/15)</button>
                  <button type="button" data-v55-spy-act="${s.id}|open_gates" ${canGate ? '' : 'disabled'} class="px-1.5 py-0.5 rounded font-bold ${canGate ? 'bg-emerald-800 text-white' : 'bg-stone-300 text-stone-500 cursor-not-allowed'}" title="Cần 40 Mạng lưới, 20 Che giấu">Mở Cổng Thành (40/20)</button>
                  <button type="button" data-v55-spy-act="${s.id}|incite_rebellion" ${canIncite ? '' : 'disabled'} class="px-1.5 py-0.5 rounded font-bold ${canIncite ? 'bg-red-800 text-white' : 'bg-stone-300 text-stone-500 cursor-not-allowed'}" title="Cần 60 Mạng lưới, 35 Che giấu">Kích Động Binh Biến (60/35)</button>
                </div>
              </div>`;
            }).join('') || '<div class="text-[10px] text-stone-500 italic">Chưa có gián điệp nào đang nằm vùng.</div>'}
          </div>
        </div>
        <div class="v55-paper-card">
          <div class="text-xs font-extrabold text-[#7c1d1d] mb-2">🏯 Tổng Quan Quận Huyện (${myCities.length} Thành · 36 Công Trình)</div>
          <div class="space-y-1.5">
            ${myCities.slice(0, 6).map(c => {
              const tot = Campaign.getCityCivicTotalsV53 ? Campaign.getCityCivicTotalsV53(c.id) : { buildingCount: 1, food: 0, po: 0 };
              return `<div class="bg-[#f5efe2] border border-[#d6cbb8] rounded px-2 py-1 text-[10px] flex justify-between">
                <span class="font-bold">${c.name}</span>
                <span>${tot.buildingCount}/6 ô · Lương +${tot.food} · Trật tự +${tot.po}</span>
              </div>`;
            }).join('')}
          </div>
        </div>
        <div class="v55-paper-card">
          <div class="text-xs font-extrabold text-[#7c1d1d] mb-2">🧭 Công Vụ Ngũ Hành Đang Thi Hành (${asgs.length}/${Campaign.getMaxAssignmentSlotsV53 ? Campaign.getMaxAssignmentSlotsV53() : 2})</div>
          <div class="space-y-1 text-[10px]">
            ${asgs.map(a => `<div class="bg-amber-50 border border-amber-200 rounded px-2 py-1 flex justify-between">
              <span><b>${GENERALS[a.genId]?.name || a.genId}</b> · ${WU_XING_ASSIGNMENTS_15[a.assignmentId]?.name || a.assignmentId}</span>
              <span class="font-bold">Còn ${a.remainingTurns} lượt</span>
            </div>`).join('') || '<div class="text-stone-500 italic">Chưa có tướng nào đi công vụ.</div>'}
          </div>
        </div>
      </div>
    </div>`;
  }

  function _renderDiplomacyChamber() {
    const pf = Campaign.playerFaction || 'BL';
    const pfInfo = (typeof FACTIONS !== 'undefined' && FACTIONS[pf]) ? FACTIONS[pf] : null;
    const sealText = `${(pfInfo?.shortName || pfInfo?.name || pf).toUpperCase()} QUỐC ẤN`;
    const activeCities = Array.isArray(Campaign.cities) ? Campaign.cities : [];
    const activeArmies = Array.isArray(Campaign.armies) ? Campaign.armies : [];
    const rivals = Object.values(FACTIONS || {}).filter(f =>
      f && f.id !== pf && f.id !== 'REBEL' && (
        activeCities.some(c => c.owner === f.id) ||
        activeArmies.some(a => a.faction === f.id)
      )
    );
    if (rivals.length > 0 && !rivals.some(r => r.id === state.selectedDiploFaction)) {
      state.selectedDiploFaction = rivals[0].id;
      _resetDiploDraft();
    }
    const selFac = state.selectedDiploFaction;
    const selFacInfo = selFac ? FACTIONS[selFac] : null;
    const selRaw = selFac ? (Campaign.diplo?.[selFac] || 'neutral') : 'neutral';
    const selStatus = typeof selRaw === 'string' ? selRaw : (selRaw.status || 'neutral');
    const isSelWar = selStatus === 'war';
    const isSelVassal = Array.isArray(Campaign.vassals) && Campaign.vassals.includes(selFac);
    const trustVal = Math.round(Campaign.trustworthiness ?? 100);
    const statusBadges = {
      war: { text: '⚔ Đang Giao Chiến', cls: 'bg-red-100 text-red-800 border-red-300' },
      ally: { text: '🤝 Đồng Minh', cls: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
      peace: { text: '🕊 Hòa Bình', cls: 'bg-sky-100 text-sky-800 border-sky-300' },
      truce: { text: '🕊 Đình Chiến', cls: 'bg-amber-50 text-amber-900 border-amber-300' },
      neutral: { text: '🕊 Trung Lập', cls: 'bg-stone-100 text-stone-700 border-stone-300' },
    };

    const dealsBar = (Campaign.perTurnDeals || []).length || (Campaign.vassals || []).length
      ? `<div class="flex flex-wrap gap-2 bg-[#f5efe2] border border-[#d6cbb8] rounded px-2.5 py-1.5 text-[10.5px]">
          ${(Campaign.vassals || []).length ? `<span><strong>Chư Hầu:</strong> ${Campaign.vassals.map(id => FACTIONS[id]?.shortName || id).join(', ')}</span>` : ''}
          ${(Campaign.perTurnDeals || []).length ? `<span><strong>Hợp Đồng 10 Lượt:</strong> ${Campaign.perTurnDeals.map(d => `${d.label} (${d.turnsLeft}l)`).join(' • ')}</span>` : ''}
        </div>`
      : '';

    const clauses = selFac ? _buildDraftClauses() : [];
    const ctx = selFac ? _buildDiploContext(selFac) : null;
    const evalApi = (typeof TW3KDiplomacyMakeThisWorkV101 !== 'undefined') ? TW3KDiplomacyMakeThisWorkV101 : null;
    const evalRes = (selFac && evalApi)
      ? evalApi.evaluateProposal({ targetFaction: selFac, clauses }, ctx)
      : { accepted: false, totalScore: 0, deficit: 0, verdictLabel: 'Chưa chọn điều khoản', personalityTrait: '' };
    const personality = (selFac && evalApi?.FACTION_PERSONALITIES_6_V101?.[selFac]) || null;
    const pct = Math.max(4, Math.min(96, Math.round(((evalRes.totalScore + 60) / 120) * 100)));

    const treatyDefs = [
      { id: 'peace_treaty', label: 'Đình Chiến', show: isSelWar },
      { id: 'non_aggression', label: 'Bất Xâm Phạm', show: true },
      { id: 'trade_agreement', label: 'Thông Thương', show: true },
      { id: 'military_alliance', label: 'Đồng Minh Quân Sự', show: true },
      { id: 'demand_vassal', label: 'Đòi Xưng Thần', show: !isSelVassal },
    ].filter(t => t.show);
    const cedableCities = activeCities.filter(c => c.owner === pf && !c.isCapital);

    const negotiationHtml = selFacInfo ? `
      <div class="bg-[#f5efe2] border-2 border-[#a16207] rounded-md p-3 space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-[#d6cbb8]">
          <div>
            <div class="font-extrabold text-xs text-[#7c1d1d]">BÀN ĐÀM PHÁN ĐA ĐIỀU KHOẢN — ${selFacInfo.name}</div>
            <div class="text-[10px] text-stone-600">${personality ? `Tính cách: ${personality.trait}` : 'Chư hầu thiên hạ'}</div>
          </div>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded ${evalRes.accepted ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}">${evalRes.verdictLabel}</span>
        </div>
        <div class="v55-balance-track"><div class="v55-balance-needle" style="left:${pct}%"></div></div>
        <div>
          <div class="text-[10px] font-bold text-stone-700 mb-1">Hiệp Ước:</div>
          <div class="flex flex-wrap gap-1.5">
            ${treatyDefs.map(t => {
              const on = (state.diploDraft.treaties || []).includes(t.id);
              return `<button type="button" data-v55-toggle-treaty="${t.id}" class="text-[10px] font-bold px-2 py-1 rounded border ${on ? 'bg-[#8c1d18] text-amber-50 border-[#7c1d1d]' : 'bg-white text-stone-800 border-[#cbbda3]'}">${on ? '✓ ' : ''}${t.label}</button>`;
            }).join('')}
          </div>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px]">
          <label class="flex flex-col gap-0.5 font-bold text-stone-700">Bạc 1 lần
            <input type="number" min="0" max="${Math.max(0, Math.floor(Campaign.gold || 0))}" step="50" id="v55GoldOnce" value="${state.diploDraft.offerGoldOnce || 0}" class="bg-white border border-[#cbbda3] rounded px-1.5 py-0.5 text-[11px]" />
          </label>
          <label class="flex flex-col gap-0.5 font-bold text-stone-700">Bạc/lượt (10l)
            <input type="number" min="0" max="500" step="10" id="v55GoldPt" value="${state.diploDraft.offerGoldPerTurn || 0}" class="bg-white border border-[#cbbda3] rounded px-1.5 py-0.5 text-[11px]" />
          </label>
          <label class="flex flex-col gap-0.5 font-bold text-stone-700">Lương/lượt (10l)
            <input type="number" min="0" max="200" step="5" id="v55FoodPt" value="${state.diploDraft.offerFoodPerTurn || 0}" class="bg-white border border-[#cbbda3] rounded px-1.5 py-0.5 text-[11px]" />
          </label>
          <label class="flex flex-col gap-0.5 font-bold text-stone-700">Nhượng Thành
            <select id="v55CedeCity" class="bg-white border border-[#cbbda3] rounded px-1 py-0.5 text-[10.5px]">
              <option value="">Không nhượng</option>
              ${cedableCities.map(c => `<option value="${c.id}" ${state.diploDraft.cedeCityId === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
            </select>
          </label>
        </div>
        <label class="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-stone-800 cursor-pointer">
          <input type="checkbox" id="v55Marriage" ${state.diploDraft.politicalMarriage ? 'checked' : ''} /> Hôn Nhân Chính Trị (+16 điểm thân thiện)
        </label>
        <div class="flex flex-wrap gap-1.5 pt-1 border-t border-[#d6cbb8]">
          <button type="button" data-v55-balance-deal="1" class="text-[10.5px] font-bold px-2.5 py-1 rounded bg-amber-700 hover:bg-amber-800 text-white">⚖ Cân Bằng Đề Nghị</button>
          <button type="button" data-v55-sign-multi="1" ${clauses.length > 0 && evalRes.accepted ? '' : 'disabled'} class="text-[10.5px] font-bold px-2.5 py-1 rounded ${clauses.length > 0 && evalRes.accepted ? 'bg-emerald-800 hover:bg-emerald-900 text-white' : 'bg-stone-300 text-stone-500 cursor-not-allowed'}">🖋 Đóng Ấn Ký Kết</button>
          ${!isSelWar ? `<button type="button" data-v55-declare-war="${selFac}" class="text-[10.5px] font-bold px-2.5 py-1 rounded bg-red-800 hover:bg-red-900 text-amber-50">⚔ Tuyên Chiến</button>` : ''}
        </div>
      </div>` : '';

    return `<div class="max-w-5xl mx-auto v55-paper-card space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#d6cbb8]">
        <div>
          <div class="text-sm font-extrabold text-[#7c1d1d]">📜 ĐẠI ĐIỆN NGOẠI GIAO &amp; ẤN TRIỆN SON</div>
          <div class="text-[11px] text-stone-600">Uy Tín Ngoại Giao: <strong class="${trustVal >= 60 ? 'text-emerald-800' : 'text-red-700'}">${trustVal}/100</strong> • Phá ước trừ 25 Uy Tín toàn thiên hạ.</div>
        </div>
        <div class="v55-seal-stamp">${sealText}</div>
      </div>
      ${state.lastDealMsg ? `<div class="bg-emerald-50 border border-emerald-300 text-emerald-900 rounded px-3 py-1.5 text-xs font-bold">${state.lastDealMsg}</div>` : ''}
      ${dealsBar}
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div class="lg:col-span-5 grid grid-cols-1 gap-2 max-h-[370px] overflow-y-auto pr-1">
          ${rivals.map(f => {
            const stRaw = Campaign.diplo?.[f.id] || 'neutral';
            const status = typeof stRaw === 'string' ? stRaw : (stRaw.status || 'neutral');
            const isTrading = Array.isArray(Campaign.tradePartners) && Campaign.tradePartners.includes(f.id);
            const isVas = Array.isArray(Campaign.vassals) && Campaign.vassals.includes(f.id);
            const napTurns = Campaign.nonAggressionPacts?.[f.id] || 0;
            const badge = statusBadges[status] || statusBadges.neutral;
            const cityCount = activeCities.filter(c => c.owner === f.id).length;
            const selected = f.id === selFac;
            return `<button type="button" data-v55-pick-fac="${f.id}" class="text-left bg-[#f5efe2] border ${selected ? 'border-[#8c1d18] ring-2 ring-[#a16207]/60' : 'border-[#cbbda3]'} rounded-md p-2 space-y-1">
              <div class="flex items-center justify-between gap-2">
                <span class="font-extrabold text-xs text-stone-900">${f.name}</span>
                <span class="text-[10px] text-stone-500">${cityCount} thành</span>
              </div>
              <div class="flex flex-wrap items-center gap-1">
                <span class="text-[9.5px] font-bold px-1.5 py-0.5 rounded border ${badge.cls}">${badge.text}</span>
                ${isVas ? '<span class="text-[9.5px] font-bold px-1.5 py-0.5 rounded border bg-purple-50 text-purple-800 border-purple-300">Chư Hầu</span>' : ''}
                ${napTurns > 0 ? `<span class="text-[9.5px] font-bold px-1.5 py-0.5 rounded border bg-amber-50 text-amber-900 border-amber-300">Bất Xâm (${napTurns}l)</span>` : ''}
                ${isTrading && status !== 'war' ? '<span class="text-[9.5px] font-bold px-1.5 py-0.5 rounded border bg-emerald-50 text-emerald-800 border-emerald-300">Thông Thương</span>' : ''}
              </div>
            </button>`;
          }).join('') || '<div class="text-xs text-stone-500 italic">Hiện chưa có thế lực đối lập nào trên bản đồ.</div>'}
        </div>
        <div class="lg:col-span-7">${negotiationHtml}</div>
      </div>
    </div>`;
  }

  function _renderReformsChamber() {
    Campaign.ensureReformsV53 && Campaign.ensureReformsV53();
    const branches = [
      { wx: 'fire',  label: '🔥 Hỏa — Quân Sự (8)' },
      { wx: 'wood',  label: '🌿 Mộc — Nông Nghiệp (8)' },
      { wx: 'water', label: '💧 Thủy — Thương Mại & Mưu Lược (8)' },
      { wx: 'earth', label: '⛰ Thổ — Hành Chính & Hoàng Quyền (8)' },
      { wx: 'metal', label: '⚔ Kim — Công Nghiệp & Võ Đạo (8)' },
    ];
    return `<div class="max-w-6xl mx-auto v55-paper-card space-y-3">
      <div class="flex items-center justify-between pb-2 border-b border-[#d6cbb8]">
        <div class="text-sm font-extrabold text-[#9b1c1c]">🌸 ĐIỆN CẢI CÁCH MAI HOA 40 NÚT TOÀN MÀN HÌNH</div>
        <div class="text-xs font-bold">Điểm Cải Cách: <span class="text-[#9b1c1c]">${Campaign.reformPointsV53 ?? 0}</span> · Đã khai nở: ${(Campaign.unlockedReformsV53 || []).length}/40</div>
      </div>
      ${branches.map(br => {
        const nodes = (PLUM_REFORMS_40 || []).filter(r => r.wx === br.wx);
        return `<div>
          <div class="text-xs font-bold text-[#7c1d1d] mb-1">${br.label}</div>
          <div class="v53-plum-branch">
            ${nodes.map(r => {
              const bloomed = (Campaign.unlockedReformsV53 || []).includes(r.id);
              const ready = !bloomed && Campaign.canUnlockPlumReformV53 && Campaign.canUnlockPlumReformV53(r.id);
              return `<button type="button" data-v55-reform="${r.id}" class="v53-plum-node ${bloomed ? 'bloomed' : (ready ? 'ready' : 'locked')}">
                <div class="font-bold text-stone-900">${bloomed ? '🌸' : (ready ? '🌺' : '🌱')} ${r.name} (${r.cost}đ)</div>
                <div class="text-[9px] text-stone-600">${r.desc}</div>
              </button>`;
            }).join('')}
          </div>
        </div>`;
      }).join('')}
    </div>`;
  }

  function _renderCompendiumChamber() {
    const pool = Campaign.getAvailableRosterPool
      ? Campaign.getAvailableRosterPool({ cluster: state.compCluster, wxClass: state.compWx, query: state.compQuery })
      : [];
    return `<div class="max-w-6xl mx-auto v55-paper-card space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#d6cbb8]">
        <div class="text-sm font-extrabold text-[#7c1d1d]">📚 TÀNG KINH CÁC — DANH BỘ 200 NHÂN VẬT TUYẾT TRUNG (${pool.length}/200)</div>
        <div class="flex flex-wrap gap-1.5 text-[11px]">
          <input id="v55CompSearch" type="text" value="${state.compQuery}" placeholder="Tìm tên nhân vật..." class="bg-white border border-[#cbbda3] rounded px-2 py-0.5" />
          <select id="v55CompWx" class="bg-white border border-[#cbbda3] rounded px-1.5 py-0.5 font-bold">
            <option value="all">Tất cả Ngũ Hành</option>
            <option value="fire" ${state.compWx==='fire'?'selected':''}>Hỏa</option>
            <option value="wood" ${state.compWx==='wood'?'selected':''}>Mộc</option>
            <option value="water" ${state.compWx==='water'?'selected':''}>Thủy</option>
            <option value="earth" ${state.compWx==='earth'?'selected':''}>Thổ</option>
            <option value="metal" ${state.compWx==='metal'?'selected':''}>Kim</option>
          </select>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        ${pool.slice(0, 24).map(g => {
          const portrait = TW3KPortraitStudio.generatePortraitSVG(g.id, 46);
          return `<div class="bg-[#f5efe2] border border-[#d6cbb8] rounded p-2 flex items-center gap-2 text-[10px]">
            <div class="v54-portrait-frame">${portrait}</div>
            <div class="flex-1 min-w-0">
              <div class="font-extrabold text-stone-900 truncate">${g.name}</div>
              <div class="text-stone-600 truncate">${g.title || g.realm || ''}</div>
              <button type="button" data-v55-inspect="${g.id}" class="mt-1 text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#1c1917] text-amber-100">Xem Hồ Sơ</button>
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }

  function render() {
    const el = _ensureOverlay();
    if (!state.open) {
      el.classList.add('hidden');
      return;
    }
    el.classList.remove('hidden');

    let bodyHtml = '';
    if (state.activeChamber === 'character') bodyHtml = _renderCharacterChamber();
    else if (state.activeChamber === 'court') bodyHtml = _renderCourtChamber();
    else if (state.activeChamber === 'diplomacy') bodyHtml = _renderDiplomacyChamber();
    else if (state.activeChamber === 'reforms') bodyHtml = _renderReformsChamber();
    else bodyHtml = _renderCompendiumChamber();

    el.innerHTML = `
      <div class="v55-chamber-header">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="font-extrabold text-amber-300 text-xs mr-2 tracking-wider">TUYẾT TRUNG · TW:3K ĐẠI ĐIỆN</span>
          ${CHAMBERS.map(c => `<button type="button" data-v55-tab="${c.id}" class="v55-chamber-tab ${state.activeChamber === c.id ? 'active' : ''}">${c.label}</button>`).join('')}
        </div>
        <div class="flex items-center gap-2 text-xs">
          <span class="text-amber-200 font-bold">💰 ${Math.round(Campaign.gold || 0)} Bạc</span>
          <button type="button" id="v55CloseChamberBtn" class="v54-cam-btn">✕ Đóng</button>
        </div>
      </div>
      <div class="v55-chamber-body">${bodyHtml}</div>
    `;

    el.querySelectorAll('[data-v55-tab]').forEach(btn => {
      btn.addEventListener('click', () => open(btn.dataset.v55Tab));
    });
    document.getElementById('v55CloseChamberBtn')?.addEventListener('click', close);
    document.getElementById('v55CharPick')?.addEventListener('change', (e) => {
      state.selectedGenId = e.target.value;
      render();
    });
    el.querySelectorAll('[data-v55-deploy-spy]').forEach(btn => {
      btn.addEventListener('click', () => {
        const gid = document.getElementById('v55SpyGenPick')?.value;
        const tf = document.getElementById('v55SpyTargetPick')?.value;
        const roleId = document.getElementById('v55SpyRolePick')?.value || 'court_official';
        if (gid && tf && typeof Campaign.deployRealSpy === 'function') {
          Campaign.deployRealSpy(gid, tf, roleId);
          render();
        }
      });
    });
    el.querySelectorAll('[data-v55-spy-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [spyId, actionId] = btn.dataset.v55SpyAct.split('|');
        if (typeof Campaign.executeRealSpyAction === 'function') {
          const res = Campaign.executeRealSpyAction(spyId, actionId);
          state.lastSpyMsg = res && res.ok
            ? (res.summary || 'Đã thực thi hành động gián điệp thành công!')
            : 'Chưa đủ điểm Mạng Lưới hoặc Che Giấu để thực hiện nhiệm vụ này.';
          render();
        }
      });
    });
    el.querySelectorAll('[data-v55-unlock-skill]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (Campaign.unlockSkillNode && Campaign.unlockSkillNode(state.selectedGenId, btn.dataset.v55UnlockSkill)) render();
      });
    });
    el.querySelectorAll('[data-v55-reform]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (Campaign.unlockPlumReformV53 && Campaign.unlockPlumReformV53(btn.dataset.v55Reform)) render();
      });
    });
    el.querySelectorAll('[data-v55-pick-fac]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.selectedDiploFaction = btn.dataset.v55PickFac;
        _resetDiploDraft();
        render();
      });
    });
    el.querySelectorAll('[data-v55-toggle-treaty]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tid = btn.dataset.v55ToggleTreaty;
        const cur = state.diploDraft.treaties || [];
        state.diploDraft.treaties = cur.includes(tid) ? cur.filter(x => x !== tid) : [...cur, tid];
        render();
      });
    });
    document.getElementById('v55GoldOnce')?.addEventListener('change', (e) => {
      state.diploDraft.offerGoldOnce = Math.max(0, Number(e.target.value) || 0);
      render();
    });
    document.getElementById('v55GoldPt')?.addEventListener('change', (e) => {
      state.diploDraft.offerGoldPerTurn = Math.max(0, Number(e.target.value) || 0);
      render();
    });
    document.getElementById('v55FoodPt')?.addEventListener('change', (e) => {
      state.diploDraft.offerFoodPerTurn = Math.max(0, Number(e.target.value) || 0);
      render();
    });
    document.getElementById('v55CedeCity')?.addEventListener('change', (e) => {
      state.diploDraft.cedeCityId = e.target.value || '';
      render();
    });
    document.getElementById('v55Marriage')?.addEventListener('change', (e) => {
      state.diploDraft.politicalMarriage = Boolean(e.target.checked);
      render();
    });
    el.querySelectorAll('[data-v55-balance-deal]').forEach(btn => {
      btn.addEventListener('click', () => {
        const fac = state.selectedDiploFaction;
        if (!fac || typeof TW3KDiplomacyMakeThisWorkV101 === 'undefined') return;
        const clauses = _buildDraftClauses();
        const ctx = _buildDiploContext(fac);
        const bal = TW3KDiplomacyMakeThisWorkV101.makeThisWork({ targetFaction: fac, clauses }, ctx);
        const nextDraft = { treaties: [], offerGoldOnce: 0, offerGoldPerTurn: 0, offerFoodPerTurn: 0, politicalMarriage: false, cedeCityId: state.diploDraft.cedeCityId || '' };
        (bal.balancedProposal?.clauses || []).forEach(c => {
          if (['peace_treaty', 'non_aggression', 'trade_agreement', 'military_alliance', 'demand_vassal'].includes(c.id)) {
            if (!nextDraft.treaties.includes(c.id)) nextDraft.treaties.push(c.id);
          } else if (c.id === 'offer_gold_once') nextDraft.offerGoldOnce = Math.max(nextDraft.offerGoldOnce, Number(c.amount) || 0);
          else if (c.id === 'offer_gold_per_turn') nextDraft.offerGoldPerTurn = Math.max(nextDraft.offerGoldPerTurn, Number(c.amount) || 0);
          else if (c.id === 'offer_food_per_turn') nextDraft.offerFoodPerTurn = Math.max(nextDraft.offerFoodPerTurn, Number(c.amount) || 0);
          else if (c.id === 'political_marriage') nextDraft.politicalMarriage = true;
          else if (c.id === 'ceding_territory' && !nextDraft.cedeCityId) {
            const cCity = (Campaign.cities || []).find(ct => ct.owner === (Campaign.playerFaction || 'BL') && !ct.isCapital);
            if (cCity) nextDraft.cedeCityId = cCity.id;
          }
        });
        state.diploDraft = nextDraft;
        state.lastDealMsg = bal.advice || (bal.solvable ? 'Đã tự động cân bằng đề nghị.' : 'Chưa đủ nguồn lực để thuyết phục đối phương.');
        render();
      });
    });
    el.querySelectorAll('[data-v55-sign-multi]').forEach(btn => {
      btn.addEventListener('click', () => {
        const fac = state.selectedDiploFaction;
        if (!fac || typeof Campaign.executeMultiClauseDeal !== 'function') return;
        const clauses = _buildDraftClauses();
        const res = Campaign.executeMultiClauseDeal({ targetFaction: fac, clauses, cedeCityId: state.diploDraft.cedeCityId });
        if (res && res.ok) {
          state.lastDealMsg = `Đã đóng Ấn Triện ký kết với ${FACTIONS[fac]?.name || fac}: ${(res.summary || []).join(' • ')}.`;
          _resetDiploDraft();
        } else {
          state.lastDealMsg = 'Không thể ký kết — hãy kiểm tra ngân khố và điều khoản.';
        }
        render();
      });
    });
    el.querySelectorAll('[data-v55-declare-war]').forEach(btn => {
      btn.addEventListener('click', () => {
        const fac = btn.dataset.v55DeclareWar;
        if (typeof Campaign.declareWarOn === 'function') {
          const r = Campaign.declareWarOn(fac, true);
          state.lastDealMsg = `Đã phát hịch tuyên chiến ${FACTIONS[fac]?.name || fac}${r.trustPenalty ? ` (-${r.trustPenalty} Uy Tín do phá ước)` : ''}!`;
        }
        render();
      });
    });
    el.querySelectorAll('[data-v55-deal]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [fac, type] = btn.dataset.v55Deal.split('|');
        const fName = FACTIONS[fac]?.name || fac;
        if (!Campaign.diplo) Campaign.diplo = {};
        if (!Array.isArray(Campaign.tradePartners)) Campaign.tradePartners = [];
        if (type === 'war') {
          Campaign.diplo[fac] = 'war';
          Campaign.tradePartners = Campaign.tradePartners.filter(id => id !== fac);
          if (Array.isArray(Campaign.perTurnDeals)) {
            Campaign.perTurnDeals = Campaign.perTurnDeals.filter(d => d.partnerId !== fac);
          }
          if (typeof Campaign.log === 'function') Campaign.log(`TUYÊN CHIẾN! Đã gửi hịch tuyên chiến tới ${fName}.`, 'bm');
          if (typeof Campaign.renderAll === 'function') Campaign.renderAll();
          state.lastDealMsg = `Đã phát hịch tuyên chiến với ${fName}!`;
          render();
          return;
        }
        const ev = evaluateQuickDealV55(fac, type);
        if (!ev.willAccept) {
          state.lastDealMsg = `${fName} cự tuyệt đề nghị (${ev.label}, điểm: ${ev.score > 0 ? '+' : ''}${ev.score}).`;
          render();
          return;
        }
        const treaty = type === 'alliance' ? 'ally' : type;
        let done = false;
        if (typeof Campaign.executeQuickDeal === 'function') {
          done = Boolean(Campaign.executeQuickDeal({ targetId: fac, treaty }));
        }
        if (!done) {
          if (treaty === 'trade' && ev.status !== 'war') {
            if (!Campaign.tradePartners.includes(fac)) Campaign.tradePartners.push(fac);
            if (typeof Campaign.log === 'function') Campaign.log(`Thông Thương với ${fName} thành công!`, 'bl');
            done = true;
          } else if (treaty === 'peace') {
            Campaign.diplo[fac] = 'truce';
            if (typeof Campaign.log === 'function') Campaign.log(`Ký Hòa Ước ngừng chiến với ${fName} thành công!`, 'bl');
            done = true;
          } else if (treaty === 'ally' && ev.status !== 'war') {
            Campaign.diplo[fac] = 'ally';
            if (typeof Campaign.log === 'function') Campaign.log(`Ký Liên Minh Quân Sự với ${fName} thành công!`, 'bl');
            done = true;
          }
          if (done && typeof Campaign.renderAll === 'function') Campaign.renderAll();
        }
        state.lastDealMsg = done
          ? `Đã đóng Ấn Triện ký kết với ${fName}: ${ev.label} (Điểm: ${ev.score > 0 ? '+' : ''}${ev.score}).`
          : `Không thể ký kết với ${fName} lúc này (Điểm: ${ev.score > 0 ? '+' : ''}${ev.score}).`;
        render();
      });
    });
    el.querySelectorAll('[data-v55-inspect]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.selectedGenId = btn.dataset.v55Inspect;
        open('character');
      });
    });
    document.getElementById('v55CompWx')?.addEventListener('change', (e) => {
      state.compWx = e.target.value;
      render();
    });
    document.getElementById('v55CompSearch')?.addEventListener('input', (e) => {
      state.compQuery = e.target.value;
      render();
    });
  }

  function open(chamberId = 'character', opts = {}) {
    if (opts.genId && GENERALS[opts.genId]) state.selectedGenId = opts.genId;
    state.activeChamber = CHAMBERS.some(c => c.id === chamberId) ? chamberId : 'character';
    state.open = true;
    render();
    return state.activeChamber;
  }

  function close() {
    state.open = false;
    render();
    return true;
  }

  return {
    CHAMBERS,
    state,
    open,
    close,
    render,
    evaluateQuickDealV55,
  };
})();

(function attachPhase55Hooks() {
  if (typeof Campaign === 'undefined') return;
  Campaign.openGrandChamberV55 = (chamberId, opts) => TW3KChambersV55.open(chamberId, opts);
  Campaign.closeGrandChamberV55 = () => TW3KChambersV55.close();

  // Add 5-Chamber Quick-Launch bar into the v54 Bottom Retinue Dock
  const _origDock = Campaign.renderBottomRetinueDockV54;
  if (typeof _origDock === 'function') {
    Campaign.renderBottomRetinueDockV54 = function(...args) {
      const res = _origDock.apply(this, args);
      const dock = document.getElementById('tw3kBottomRetinueDock') || document.getElementById('campaignCanvasWrap');
      if (dock && !dock.innerHTML.includes('tw3kChamberNavBarV55')) {
        const nav = document.createElement('div');
        nav.id = 'tw3kChamberNavBarV55';
        nav.className = 'flex flex-wrap items-center gap-1 mt-1.5 pt-1.5 border-t border-amber-700/40';
        nav.innerHTML = `<div id="tw3kChamberNavBarV55" class="flex flex-wrap items-center gap-1">` + TW3KChambersV55.CHAMBERS.map(c =>
          `<button type="button" data-v55-launch="${c.id}" class="v54-cam-btn">${c.label}</button>`
        ).join('') + `</div>`;
        dock.appendChild(nav);
        nav.querySelectorAll('[data-v55-launch]').forEach(btn => {
          btn.addEventListener('click', () => TW3KChambersV55.open(btn.dataset.v55Launch));
        });
      }
      return res;
    };
  }
})();
