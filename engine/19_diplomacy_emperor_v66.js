// =========================================================================
// PHASE 66 (v66.0): MULTI-CLAUSE DIPLOMACY ("MAKE THIS WORK"),
// VASSALAGE & COALITIONS, AND THREE KINGDOMS ENDGAME (3 EMPERORS / 3 SEATS)
// Strictly Grand Strategy + Tactical Auto-Battler (MICRO_ALLOWED = false)
// =========================================================================

const TW3KDiploEmperorV66 = (function createDiploEmperorV66() {
  const VERSION = '66.0';

  const CLAUSE_CATALOG = {
    non_aggression: { id: 'non_aggression', name: 'Hiệp Ước Bất Xâm Phạm', baseWeight: -4, type: 'treaty' },
    trade_agreement: { id: 'trade_agreement', name: 'Hiệp Ước Thông Thương (+140 Bạc/lượt)', baseWeight: -2, type: 'treaty' },
    military_access: { id: 'military_access', name: 'Quyền Hành Quân Qua Cõi', baseWeight: -6, type: 'treaty' },
    peace_treaty: { id: 'peace_treaty', name: 'Hiệp Ước Đình Chiến', baseWeight: -12, type: 'treaty' },
    military_alliance: { id: 'military_alliance', name: 'Đồng Minh Quân Sự', baseWeight: -18, type: 'treaty' },
    demand_vassal: { id: 'demand_vassal', name: 'Đòi Xưng Thần Chư Hầu', baseWeight: -28, type: 'treaty' },
    offer_gold_once: { id: 'offer_gold_once', name: 'Tặng Bạc Một Lần', weightPer100: 2.5, type: 'offer' },
    offer_food_per_turn: { id: 'offer_food_per_turn', name: 'Cung Cấp Lương/Lượt (10 lượt)', weightPer10: 3.0, type: 'offer' },
    offer_ancillary: { id: 'offer_ancillary', name: 'Tặng Bảo Vật Danh Khí', baseWeight: 10, type: 'offer' },
    ceding_city: { id: 'ceding_city', name: 'Nhượng Lại 1 Thành Trì', baseWeight: 26, type: 'offer' }
  };

  const PRESTIGE_RANKS = [
    { id: 'marquis', name: 'Hầu (Thứ Sử)', minPrestige: 0, maxArmies: 2 },
    { id: 'earl', name: 'Bá (Phương Bá)', minPrestige: 120, maxArmies: 3 },
    { id: 'duke', name: 'Công (Quốc Công)', minPrestige: 240, maxArmies: 3 },
    { id: 'king', name: 'Vương (Phiên Vương)', minPrestige: 360, maxArmies: 4 },
    { id: 'emperor', name: 'Hoàng Đế (Thiên Tử)', minPrestige: 480, maxArmies: 5 }
  ];

  const FACTION_NAMES = {
    BL: 'Bắc Lương Vương Phủ',
    BM: 'Bắc Mãng Vương Đình',
    LD: 'Ly Dương Hoàng Triều',
    TS: 'Tây Sở Phục Quốc',
    DV: 'Đông Việt',
    TT: 'Tây Thục',
    ND: 'Nam Đường'
  };

  const state = {
    mounted: false,
    modalOpen: false,
    activeTab: 'negotiate', // 'negotiate' | 'vassal_coalition' | 'three_emperors'
    targetFaction: 'LD',
    draftClauses: [], // [{ id, amount, label }]
    activeAgreements: [], // [{ faction, clauseId, turnsLeft }]
    vassalsV66: [], // [{ faction, loyalty, tributePerTurn, annexed }]
    coalition: null, // { name, leader, members: [], votes: [] }
    threeEmperors: {
      active: false,
      proclaimedTurn: 0,
      seats: [], // [{ emperorFaction, title, cityId, cityName, capturedBy }]
      unifiedWinner: null
    },
    diploLogs: []
  };

  function _clamp(v, min, max) {
    const n = Number(v);
    if (!Number.isFinite(n)) return min;
    return Math.max(min, Math.min(max, n));
  }

  function _deepClone(o) {
    return JSON.parse(JSON.stringify(o));
  }

  function _pf() {
    return (typeof Campaign !== 'undefined' && Campaign.playerFaction) ? Campaign.playerFaction : 'BL';
  }

  function _rivals() {
    return ['BL', 'BM', 'LD', 'TS'].filter(f => f !== _pf());
  }

  function _factionCities(fid) {
    if (typeof Campaign === 'undefined' || !Array.isArray(Campaign.cities)) return [];
    return Campaign.cities.filter(c => c.owner === fid);
  }

  function _factionPower(fid) {
    const cities = _factionCities(fid).length;
    const armies = (typeof Campaign !== 'undefined' && Array.isArray(Campaign.armies))
      ? Campaign.armies.filter(a => a.faction === fid).length
      : 1;
    return Math.max(10, cities * 30 + armies * 25);
  }

  function computePrestige() {
    const pf = _pf();
    const cities = _factionCities(pf).length;
    const battles = typeof Campaign !== 'undefined' ? (Number(Campaign.battlesWon) || 0) : 0;
    const reforms = typeof Campaign !== 'undefined' && Array.isArray(Campaign.unlockedReformsV53)
      ? Campaign.unlockedReformsV53.length
      : 0;
    const vassalBonus = state.vassalsV66.filter(v => !v.annexed).length * 45;
    const total = cities * 55 + battles * 20 + reforms * 25 + vassalBonus;
    let rank = PRESTIGE_RANKS[0];
    for (const r of PRESTIGE_RANKS) {
      if (total >= r.minPrestige) rank = r;
    }
    return { prestige: total, rank, canProclaimEmperor: total >= 480 && !state.threeEmperors.active };
  }

  // -------------------------------------------------------------------------
  // 1. MULTI-CLAUSE DIPLOMACY & "MAKE THIS WORK"
  // -------------------------------------------------------------------------
  function setTargetFaction(fid) {
    if (fid && fid !== _pf()) {
      state.targetFaction = fid;
      state.draftClauses = [];
      renderModal();
    }
    return state.targetFaction;
  }

  function addClause(clauseId, amount = 0) {
    const def = CLAUSE_CATALOG[clauseId];
    if (!def) return null;
    const existing = state.draftClauses.find(c => c.id === clauseId);
    if (existing) {
      if (def.type === 'offer') existing.amount = Math.max(0, Number(amount) || 0);
      renderModal();
      return existing;
    }
    const item = {
      id: clauseId,
      amount: Number(amount) || (clauseId === 'offer_gold_once' ? 200 : clauseId === 'offer_food_per_turn' ? 20 : 1),
      label: def.name
    };
    state.draftClauses.push(item);
    renderModal();
    return item;
  }

  function clearClauses() {
    state.draftClauses = [];
    renderModal();
  }

  function evaluateDeal(targetFaction = state.targetFaction, clauses = state.draftClauses) {
    const tf = targetFaction || _rivals()[0];
    const trust = typeof Campaign !== 'undefined' ? _clamp(Campaign.trustworthiness ?? 100, 0, 100) : 100;
    const diploStatus = (typeof Campaign !== 'undefined' && Campaign.diplo && Campaign.diplo[tf]) ? Campaign.diplo[tf] : 'truce';
    const powerRatio = _factionPower(_pf()) / _factionPower(tf);

    let score = 0;
    // Base attitude from trustworthiness & power balance
    score += Math.round((trust - 60) * 0.15 * 10) / 10;
    if (powerRatio > 1.2) score += Math.min(10, Math.round((powerRatio - 1) * 8));
    if (diploStatus === 'war') score -= 6;
    if (diploStatus === 'ally') score += 8;

    for (const c of clauses) {
      const def = CLAUSE_CATALOG[c.id];
      if (!def) continue;
      if (c.id === 'offer_gold_once') {
        score += (Math.max(0, c.amount) / 100) * def.weightPer100;
      } else if (c.id === 'offer_food_per_turn') {
        score += (Math.max(0, c.amount) / 10) * def.weightPer10;
      } else {
        score += def.baseWeight || 0;
      }
    }
    score = Math.round(score * 10) / 10;
    return {
      targetFaction: tf,
      score,
      willAccept: score >= 0 && clauses.length > 0,
      trustworthiness: trust,
      diploStatus
    };
  }

  function makeThisWork() {
    if (!state.draftClauses.length) return { ok: false, reason: 'no_clauses' };
    const before = evaluateDeal();
    if (before.score >= 0) return { ok: true, alreadyAccepted: true, score: before.score, addedGold: 0 };

    const deficit = Math.abs(before.score);
    // Calculate minimum gold (rounded up to multiple of 50) needed so score >= 0
    const neededGold = Math.ceil((deficit / 2.5) * 100 / 50) * 50;
    const existingGold = state.draftClauses.find(c => c.id === 'offer_gold_once');
    if (existingGold) {
      existingGold.amount += neededGold;
    } else {
      state.draftClauses.push({ id: 'offer_gold_once', amount: neededGold, label: CLAUSE_CATALOG.offer_gold_once.name });
    }
    const after = evaluateDeal();
    renderModal();
    return { ok: after.willAccept, addedGold: neededGold, beforeScore: before.score, afterScore: after.score };
  }

  function executeDeal() {
    const evalRes = evaluateDeal();
    if (!evalRes.willAccept) return { ok: false, reason: 'rejected', score: evalRes.score };
    const tf = evalRes.targetFaction;

    // Check gold availability if offering gold
    const goldClause = state.draftClauses.find(c => c.id === 'offer_gold_once');
    if (goldClause && typeof Campaign !== 'undefined') {
      if ((Number(Campaign.gold) || 0) < goldClause.amount) {
        return { ok: false, reason: 'insufficient_gold', required: goldClause.amount };
      }
      Campaign.gold = (Number(Campaign.gold) || 0) - goldClause.amount;
    }

    for (const c of state.draftClauses) {
      if (c.id === 'peace_treaty' && typeof Campaign !== 'undefined' && Campaign.diplo) {
        Campaign.diplo[tf] = 'truce';
      } else if (c.id === 'military_alliance' && typeof Campaign !== 'undefined' && Campaign.diplo) {
        Campaign.diplo[tf] = 'ally';
      } else if (c.id === 'trade_agreement' && typeof Campaign !== 'undefined') {
        Campaign.tradePartners = Campaign.tradePartners || [];
        if (!Campaign.tradePartners.includes(tf)) Campaign.tradePartners.push(tf);
      } else if (c.id === 'demand_vassal') {
        makeVassal(tf);
      }
      if (CLAUSE_CATALOG[c.id] && CLAUSE_CATALOG[c.id].type === 'treaty') {
        state.activeAgreements.push({ faction: tf, clauseId: c.id, turnsLeft: 10 });
      }
    }

    const signedCount = state.draftClauses.length;
    state.diploLogs.unshift(`Ký kết giao kèo đa điều khoản (${signedCount} mục, điểm ${evalRes.score >= 0 ? '+' : ''}${evalRes.score}) với ${FACTION_NAMES[tf] || tf}.`);
    state.draftClauses = [];
    renderModal();
    return { ok: true, targetFaction: tf, signedCount, score: evalRes.score };
  }

  // -------------------------------------------------------------------------
  // 2. VASSALAGE & COALITIONS
  // -------------------------------------------------------------------------
  function makeVassal(targetFaction) {
    const tf = targetFaction || _rivals()[0];
    if (tf === _pf()) return null;
    const exists = state.vassalsV66.find(v => v.faction === tf && !v.annexed);
    if (exists) return exists;
    const tribute = Math.max(120, _factionCities(tf).length * 75);
    const v = { faction: tf, loyalty: 75, tributePerTurn: tribute, annexed: false };
    state.vassalsV66.push(v);
    if (typeof Campaign !== 'undefined') {
      Campaign.vassals = Campaign.vassals || [];
      if (!Campaign.vassals.includes(tf)) Campaign.vassals.push(tf);
      if (Campaign.diplo) Campaign.diplo[tf] = 'ally';
    }
    state.diploLogs.unshift(`${FACTION_NAMES[tf] || tf} chính thức xưng thần Chư Hầu (+${tribute} Bạc triều cống/lượt).`);
    renderModal();
    return v;
  }

  function annexVassal(targetFaction) {
    const v = state.vassalsV66.find(x => x.faction === targetFaction && !x.annexed);
    if (!v) return { ok: false, reason: 'not_vassal' };
    v.annexed = true;
    let seized = 0;
    if (typeof Campaign !== 'undefined') {
      for (const c of (Campaign.cities || [])) {
        if (c.owner === targetFaction) {
          c.owner = _pf();
          seized++;
        }
      }
      Campaign.vassals = (Campaign.vassals || []).filter(f => f !== targetFaction);
      Campaign.trustworthiness = _clamp((Number(Campaign.trustworthiness) || 100) - 18, 0, 100);
    }
    state.diploLogs.unshift(`Sáp nhập Chư Hầu ${FACTION_NAMES[targetFaction] || targetFaction}: tiếp quản ${seized} thành trì (-18 Uy Tín Ngoại Giao).`);
    renderModal();
    return { ok: true, faction: targetFaction, citiesSeized: seized, trustworthiness: typeof Campaign !== 'undefined' ? Campaign.trustworthiness : 82 };
  }

  function createCoalition(name, initialMember) {
    const pf = _pf();
    const ally = initialMember && initialMember !== pf ? initialMember : _rivals()[0];
    state.coalition = {
      name: name || 'Nghĩa Minh Thảo Phạt',
      leader: pf,
      members: [pf, ally],
      votes: []
    };
    if (typeof Campaign !== 'undefined') {
      Campaign.coalitionMembers = [...state.coalition.members];
    }
    state.diploLogs.unshift(`Thành lập Liên Minh "${state.coalition.name}" cùng ${FACTION_NAMES[ally] || ally}.`);
    renderModal();
    return state.coalition;
  }

  function inviteToCoalition(factionId) {
    if (!state.coalition || !factionId || state.coalition.members.includes(factionId)) return false;
    state.coalition.members.push(factionId);
    if (typeof Campaign !== 'undefined') Campaign.coalitionMembers = [...state.coalition.members];
    state.diploLogs.unshift(`Kết nạp ${FACTION_NAMES[factionId] || factionId} vào Liên Minh "${state.coalition.name}".`);
    renderModal();
    return true;
  }

  function voteCoalitionAction(proposalType, targetFaction) {
    if (!state.coalition) return null;
    const yesVotes = state.coalition.members.length; // player + allied consensus
    const passed = yesVotes >= 2;
    const record = {
      proposalType: proposalType || 'joint_war',
      targetFaction: targetFaction || _rivals().find(f => !state.coalition.members.includes(f)) || 'BM',
      yesVotes,
      totalVotes: state.coalition.members.length,
      passed
    };
    state.coalition.votes.unshift(record);
    if (passed && record.proposalType === 'joint_war' && typeof Campaign !== 'undefined' && Campaign.diplo) {
      Campaign.diplo[record.targetFaction] = 'war';
    }
    state.diploLogs.unshift(`Biểu quyết Liên Minh (${record.yesVotes}/${record.totalVotes} tán thành): ${record.proposalType} đối với ${record.targetFaction}.`);
    renderModal();
    return record;
  }

  // -------------------------------------------------------------------------
  // 3. THREE KINGDOMS ENDGAME (3 EMPERORS, 3 IMPERIAL SEATS & ABDICATION)
  // -------------------------------------------------------------------------
  function proclaimThreeEmperors(force = false) {
    if (state.threeEmperors.active) return state.threeEmperors;
    const pr = computePrestige();
    if (!force && !pr.canProclaimEmperor) return null;

    const pf = _pf();
    const candidates = [pf, ..._rivals()].sort((a, b) => _factionPower(b) - _factionPower(a));
    const top3 = [pf, ...candidates.filter(f => f !== pf).slice(0, 2)];

    const seats = top3.map((fid, idx) => {
      const fCities = _factionCities(fid);
      const cap = fCities.find(c => c.isCapital === fid) || fCities[0] || { id: `seat_${fid}`, name: `Đế Đô ${fid}` };
      return {
        emperorFaction: fid,
        title: idx === 0 ? `Đại ${FACTION_NAMES[fid] || fid} Hoàng Đế` : `Đế Quốc ${FACTION_NAMES[fid] || fid}`,
        cityId: cap.id,
        cityName: cap.name,
        capturedBy: fid
      };
    });

    state.threeEmperors = {
      active: true,
      proclaimedTurn: typeof Campaign !== 'undefined' ? (Campaign.turn || 1) : 1,
      seats,
      unifiedWinner: null
    };

    if (typeof Campaign !== 'undefined') {
      Campaign.emperorState = { proclaimed: true, seats: seats.map(s => ({ faction: s.emperorFaction, cityId: s.cityId, cityName: s.cityName })) };
    }
    state.diploLogs.unshift(`THIÊN HẠ TAM PHÂN XƯNG ĐẾ! 3 Đế Đô thiết lập: ${seats.map(s => s.cityName).join(' · ')}.`);
    renderModal();
    return state.threeEmperors;
  }

  function demandAbdication(emperorFaction, force = false) {
    if (!state.threeEmperors.active) return { ok: false, reason: 'not_endgame' };
    const seat = state.threeEmperors.seats.find(s => s.emperorFaction === emperorFaction && s.capturedBy !== _pf());
    if (!seat) return { ok: false, reason: 'invalid_emperor_seat' };

    const ratio = _factionPower(_pf()) / _factionPower(emperorFaction);
    if (!force && ratio < 2.2) return { ok: false, reason: 'enemy_too_strong', ratio: Math.round(ratio * 100) / 100 };

    seat.capturedBy = _pf();
    let taken = 0;
    if (typeof Campaign !== 'undefined') {
      for (const c of (Campaign.cities || [])) {
        if (c.owner === emperorFaction) {
          c.owner = _pf();
          taken++;
        }
      }
    }

    const heldSeats = state.threeEmperors.seats.filter(s => s.capturedBy === _pf()).length;
    if (heldSeats >= 3) {
      state.threeEmperors.unifiedWinner = _pf();
    }
    state.diploLogs.unshift(`Bức thoái vị ${FACTION_NAMES[emperorFaction] || emperorFaction} thành công! Tiếp quản Đế Đô ${seat.cityName} & ${taken} thành (${heldSeats}/3 Đế Đô).`);
    renderModal();
    return { ok: true, seatCaptured: seat.cityName, citiesTaken: taken, heldSeats, unified: heldSeats >= 3 };
  }

  function processTurn() {
    let tributeTotal = 0;
    for (const v of state.vassalsV66) {
      if (!v.annexed) {
        tributeTotal += v.tributePerTurn;
      }
    }
    if (tributeTotal > 0 && typeof Campaign !== 'undefined') {
      Campaign.gold = (Number(Campaign.gold) || 0) + tributeTotal;
    }
    // Refresh Imperial Seat ownership from Campaign.cities
    if (state.threeEmperors.active && typeof Campaign !== 'undefined' && Array.isArray(Campaign.cities)) {
      for (const s of state.threeEmperors.seats) {
        const c = Campaign.cities.find(x => x.id === s.cityId);
        if (c) s.capturedBy = c.owner;
      }
      const held = state.threeEmperors.seats.filter(s => s.capturedBy === _pf()).length;
      if (held >= 3) state.threeEmperors.unifiedWinner = _pf();
    }
    // Decrement active treaties
    for (const ag of state.activeAgreements) ag.turnsLeft = Math.max(0, ag.turnsLeft - 1);
    state.activeAgreements = state.activeAgreements.filter(ag => ag.turnsLeft > 0);
    return { tributeTotal, activeVassals: state.vassalsV66.filter(v => !v.annexed).length };
  }

  // -------------------------------------------------------------------------
  // UI MODAL & HUD BUTTON
  // -------------------------------------------------------------------------
  function openModal(tab = 'negotiate') {
    state.activeTab = ['negotiate', 'vassal_coalition', 'three_emperors'].includes(tab) ? tab : 'negotiate';
    state.modalOpen = true;
    const host = document.getElementById('tw3kV66DiploEmperorModal');
    if (host) {
      host.classList.remove('hidden');
      renderModal();
    }
    return true;
  }

  function closeModal() {
    state.modalOpen = false;
    const host = document.getElementById('tw3kV66DiploEmperorModal');
    if (host) host.classList.add('hidden');
    return true;
  }

  function renderModal() {
    const host = document.getElementById('tw3kV66DiploEmperorModal');
    if (!host) return;
    const ev = evaluateDeal();
    const pr = computePrestige();
    const rivals = _rivals();

    let bodyHtml = '';
    if (state.activeTab === 'negotiate') {
      bodyHtml = `
        <div class="v66-panel">
          <div class="v66-section-lbl">Chọn Đối Tác Đàm Phán</div>
          ${rivals.map(r => `<button type="button" class="v66-btn ${state.targetFaction === r ? 'gold' : ''}" data-v66-target="${r}">${FACTION_NAMES[r] || r} (${r})</button>`).join('')}
          <div class="v66-section-lbl" style="margin-top:8px">Điều Khoản Đang Ghép (${state.draftClauses.length})</div>
          <div style="font-size:12px;color:#e5d8bf">
            ${state.draftClauses.length ? state.draftClauses.map(c => `<div>• ${c.label}${c.amount > 1 ? ` (${c.amount})` : ''}</div>`).join('') : '<div>Chưa chọn điều khoản nào.</div>'}
          </div>
          <div class="v66-score-pill ${ev.willAccept ? 'pos' : 'neg'}">
            <span>Điểm Giao Kèo</span>
            <span>${ev.score >= 0 ? '+' : ''}${ev.score} ${ev.willAccept ? '(Chấp Nhận)' : '(Từ Chối)'}</span>
          </div>
          <button type="button" class="v66-btn gold" id="v66MakeWorkBtn">Cân Bằng Giao Kèo (Make This Work)</button>
          <button type="button" class="v66-btn crimson" id="v66SignDealBtn">Đóng Ấn Ký Kết Giao Kèo</button>
        </div>
        <div class="v66-panel">
          <div class="v66-section-lbl">Kho Điều Khoản Ngoại Giao Đa Chiều</div>
          <div class="v66-clause-grid">
            ${Object.values(CLAUSE_CATALOG).map(c => `<button type="button" class="v66-btn" data-v66-clause="${c.id}"><strong>${c.name}</strong></button>`).join('')}
          </div>
          <div class="v66-section-lbl" style="margin-top:10px">Nhật Ký Ngoại Giao</div>
          <div style="font-size:12px;color:#d6c8ad;line-height:1.5">
            ${(state.diploLogs.slice(0, 5).map(l => `<div>• ${l}</div>`).join('')) || '<div>• Chưa có giao kèo nào được ký.</div>'}
          </div>
        </div>
      `;
    } else if (state.activeTab === 'vassal_coalition') {
      bodyHtml = `
        <div class="v66-panel">
          <div class="v66-section-lbl">Chư Hầu Đang Triều Cống (${state.vassalsV66.filter(v => !v.annexed).length})</div>
          ${state.vassalsV66.filter(v => !v.annexed).map(v => `
            <div class="v66-seat-card">
              <strong>${FACTION_NAMES[v.faction] || v.faction}</strong>
              <span style="font-size:12px;color:#86efac">Triều cống: +${v.tributePerTurn} Bạc/lượt · Trung thành ${v.loyalty}</span>
              <button type="button" class="v66-btn crimson" data-v66-annex="${v.faction}">Sáp Nhập Chư Hầu (-18 Uy Tín)</button>
            </div>
          `).join('') || '<div style="font-size:12px;color:#b8aa92">Chưa có phe chư hầu nào.</div>'}
        </div>
        <div class="v66-panel">
          <div class="v66-section-lbl">Liên Minh & Biểu Quyết Hội Minh</div>
          ${state.coalition ? `
            <div style="font-size:15px;font-weight:700;color:#f4d58d">${state.coalition.name} (${state.coalition.members.join(' · ')})</div>
            <button type="button" class="v66-btn gold" id="v66VoteWarBtn">Biểu Quyết Tuyên Chiến Chung</button>
          ` : `<button type="button" class="v66-btn gold" id="v66CreateCoalitionBtn">Lập Liên Minh Thảo Phạt</button>`}
        </div>
      `;
    } else {
      bodyHtml = `
        <div class="v66-panel">
          <div class="v66-section-lbl">Thang Cấp Bá Nghiệp & Uy Danh</div>
          <div style="font-size:20px;font-weight:700;color:#f4d58d">${pr.rank.name}</div>
          <div style="font-size:13px;color:#d6c8ad">Uy Danh hiện tại: <strong>${pr.prestige} / 480</strong></div>
          <button type="button" class="v66-btn crimson" id="v66ProclaimBtn">${state.threeEmperors.active ? 'ĐÃ XƯNG ĐẾ TAM QUỐC' : 'Xưng Đế — Khai Mở Hồi Kết Tam Đế'}</button>
        </div>
        <div class="v66-panel">
          <div class="v66-section-lbl">3 Đế Đô Thiên Hạ (Chiếm 3/3 Để Thống Nhất)</div>
          <div class="v66-seat-grid">
            ${state.threeEmperors.seats.map(s => `
              <div class="v66-seat-card">
                <strong style="color:#f4d58d">${s.title}</strong>
                <div style="font-size:12px">Đế Đô: ${s.cityName}</div>
                <div style="font-size:11px;color:#86efac">Đang nắm giữ: ${s.capturedBy}</div>
                ${s.capturedBy !== _pf() ? `<button type="button" class="v66-btn gold" data-v66-abdicate="${s.emperorFaction}">Bức Thoái Vị</button>` : ''}
              </div>
            `).join('') || '<div style="font-size:12px;color:#b8aa92">Đạt 480 Uy Danh để khởi động Hồi Kết Tam Đế.</div>'}
          </div>
        </div>
      `;
    }

    host.innerHTML = `
      <div class="v66-header">
        <div class="v66-title">
          <h2>ĐẠI ĐIỆN ĐÀM PHÁN ĐA ĐIỀU KHOẢN & TAM ĐẾ HẬU KỲ (v66.0)</h2>
          <p>Make This Work Auto-Balancer · Chư Hầu & Hội Minh · Xưng Đế Tam Quốc (3 Đế Đô)</p>
        </div>
        <div class="v66-tabs">
          <button type="button" class="v66-tab-btn ${state.activeTab === 'negotiate' ? 'active' : ''}" id="v66TabNeg">Đàm Phán Đa Điều Khoản</button>
          <button type="button" class="v66-tab-btn ${state.activeTab === 'vassal_coalition' ? 'active' : ''}" id="v66TabVas">Chư Hầu & Liên Minh</button>
          <button type="button" class="v66-tab-btn ${state.activeTab === 'three_emperors' ? 'active' : ''}" id="v66TabEmp">Tam Đế Hậu Kỳ</button>
          <button type="button" class="v66-close-btn" id="v66CloseBtn">Đóng</button>
        </div>
      </div>
      <div class="v66-body">${bodyHtml}</div>
    `;

    const bind = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
    bind('v66TabNeg', () => openModal('negotiate'));
    bind('v66TabVas', () => openModal('vassal_coalition'));
    bind('v66TabEmp', () => openModal('three_emperors'));
    bind('v66CloseBtn', closeModal);
    bind('v66MakeWorkBtn', makeThisWork);
    bind('v66SignDealBtn', executeDeal);
    bind('v66CreateCoalitionBtn', () => createCoalition('Nghĩa Minh Trung Nguyên', rivals[0]));
    bind('v66VoteWarBtn', () => voteCoalitionAction('joint_war', rivals[1] || 'BM'));
    bind('v66ProclaimBtn', () => proclaimThreeEmperors(false));

    host.querySelectorAll('[data-v66-target]').forEach(el => el.addEventListener('click', () => setTargetFaction(el.getAttribute('data-v66-target'))));
    host.querySelectorAll('[data-v66-clause]').forEach(el => el.addEventListener('click', () => addClause(el.getAttribute('data-v66-clause'))));
    host.querySelectorAll('[data-v66-annex]').forEach(el => el.addEventListener('click', () => annexVassal(el.getAttribute('data-v66-annex'))));
    host.querySelectorAll('[data-v66-abdicate]').forEach(el => el.addEventListener('click', () => demandAbdication(el.getAttribute('data-v66-abdicate'))));
  }

  function injectHudButton() {
    const hudHost = document.getElementById('tw3kHudV58Host');
    if (!hudHost) return;
    const topRight = hudHost.querySelector('.tw3k-v58-top-right') || hudHost.querySelector('.tw3k-v58-top-bar');
    if (!topRight || document.getElementById('v66OpenDiploEmperorTopBtn')) return;
    const btn = document.createElement('button');
    btn.id = 'v66OpenDiploEmperorTopBtn';
    btn.type = 'button';
    btn.className = 'v66-top-btn';
    btn.textContent = 'Đàm Phán & Tam Đế';
    btn.addEventListener('click', () => openModal('negotiate'));
    topRight.appendChild(btn);
  }

  function exportSaveData() {
    return {
      version: VERSION,
      activeAgreements: _deepClone(state.activeAgreements),
      vassalsV66: _deepClone(state.vassalsV66),
      coalition: _deepClone(state.coalition),
      threeEmperors: _deepClone(state.threeEmperors),
      diploLogs: _deepClone(state.diploLogs.slice(0, 30))
    };
  }

  function importSaveData(data) {
    if (!data || typeof data !== 'object') return false;
    if (Array.isArray(data.activeAgreements)) state.activeAgreements = _deepClone(data.activeAgreements);
    if (Array.isArray(data.vassalsV66)) state.vassalsV66 = _deepClone(data.vassalsV66);
    if (data.coalition !== undefined) state.coalition = _deepClone(data.coalition);
    if (data.threeEmperors) state.threeEmperors = _deepClone(data.threeEmperors);
    if (Array.isArray(data.diploLogs)) state.diploLogs = _deepClone(data.diploLogs);
    renderModal();
    return true;
  }

  function hookCampaign() {
    if (typeof Campaign === 'undefined' || Campaign.__v66Hooked) return;
    Campaign.__v66Hooked = true;
    if (typeof Campaign.endTurn === 'function') {
      const origEnd = Campaign.endTurn.bind(Campaign);
      Campaign.endTurn = function patchedEndTurnV66(...args) {
        const res = origEnd(...args);
        processTurn();
        return res;
      };
    }
  }

  function mount() {
    state.mounted = true;
    hookCampaign();
    injectHudButton();
    return getState();
  }

  function getState() {
    const pr = computePrestige();
    return {
      version: VERSION,
      mounted: state.mounted,
      modalOpen: state.modalOpen,
      activeTab: state.activeTab,
      clausesCatalogCount: Object.keys(CLAUSE_CATALOG).length,
      vassalsCount: state.vassalsV66.filter(v => !v.annexed).length,
      hasCoalition: Boolean(state.coalition),
      threeEmperorsActive: state.threeEmperors.active,
      imperialSeatsCount: state.threeEmperors.seats.length,
      prestige: pr.prestige,
      rankName: pr.rank.name
    };
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => setTimeout(() => mount(), 95));
  }

  return {
    VERSION,
    CLAUSE_CATALOG,
    PRESTIGE_RANKS,
    mount,
    getState,
    openModal,
    closeModal,
    computePrestige,
    setTargetFaction,
    addClause,
    clearClauses,
    evaluateDeal,
    makeThisWork,
    executeDeal,
    makeVassal,
    annexVassal,
    createCoalition,
    inviteToCoalition,
    voteCoalitionAction,
    proclaimThreeEmperors,
    demandAbdication,
    processTurn,
    exportSaveData,
    importSaveData
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KDiploEmperorV66 = TW3KDiploEmperorV66;
}
