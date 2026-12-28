/* ============================================================================
   TW3K IMPERIAL COURT, CHARACTER SATISFACTION & OATHSWORN BROTHERHOOD v75.0
   - 6 High Imperial Court Offices (Thua Tuong, Thai Uy, Dai Tu Nong, Dai Tu Khong,
     Thu Su Thanh Luong, Do Doc Bien Ai) with faction buffs & salary upkeep
   - Character Satisfaction (0-100) with Ambition Decay, Dismissal Grudge & Defection
   - Dynamic Oathsworn Brotherhood (3 shared battles -> Ket Nghia Kim Lan)
   - Auto-Battler Berserk Rage (+30% ATK, Unbreakable) when sworn brother falls
   - HARD RULE: MICRO_ALLOWED = false preserved across all systems
   ============================================================================ */
const TW3KCourtOathswornV75 = (function createTw3kCourtOathswornV75() {
  'use strict';

  const MICRO_ALLOWED = false;
  const STORAGE_KEY = 'tw3k_court_oathsworn_v75';

  const COURT_OFFICES = {
    thua_tuong: {
      id: 'thua_tuong', name: 'Thừa Tướng', subtitle: 'Quản Trị Thiên Hạ',
      salary: 180, satBonus: 22,
      buffs: { corruptionReductionPct: 12, taxBonusPct: 10 },
      desc: '-12% Tham nhũng Đế Chế · +10% Thuế · +22 Hài Lòng.',
    },
    thai_uy: {
      id: 'thai_uy', name: 'Thái Úy', subtitle: 'Thống Lĩnh Ba Quân',
      salary: 160, satBonus: 20,
      buffs: { armyMoralePct: 15, upkeepReductionPct: 10 },
      desc: '+15% Sĩ Khí toàn quân · -10% phí duy trì · +20 Hài Lòng.',
    },
    dai_tu_nong: {
      id: 'dai_tu_nong', name: 'Đại Tư Nông', subtitle: 'Chưởng Quản Lương Thảo',
      salary: 140, satBonus: 18,
      buffs: { nationalFoodBonus: 8, supplyBonus: 15 },
      desc: '+8 Lương thực quốc gia · +15 Quân Lương · +18 Hài Lòng.',
    },
    dai_tu_khong: {
      id: 'dai_tu_khong', name: 'Đại Tư Không', subtitle: 'Kiến Thiết Thành Trì',
      salary: 130, satBonus: 16,
      buffs: { buildCostReductionPct: 15, publicOrderBonus: 12 },
      desc: '-15% phí xây dựng · +12 Trật tự công cộng · +16 Hài Lòng.',
    },
    thai_thu_thanh_luong: {
      id: 'thai_thu_thanh_luong', name: 'Thứ Sử Thanh Lương', subtitle: 'Trấn Thủ Thủ Phủ',
      salary: 110, satBonus: 15,
      buffs: { taxBonusPct: 8, publicOrderBonus: 6 },
      desc: '+8% Thuế địa phương · +6 Trật tự · +15 Hài Lòng.',
    },
    do_doc_bien_ai: {
      id: 'do_doc_bien_ai', name: 'Đô Đốc Biên Ải', subtitle: 'Chỉ Huy Thiết Kỵ',
      salary: 120, satBonus: 15,
      buffs: { cavalryChargePct: 15, siegeDefensePct: 15 },
      desc: '+15% Xung phong Thiết Kỵ · +15% Thủ thành · +15 Hài Lòng.',
    },
  };

  function _createInitialGenerals() {
    return {
      tu_phuong_nien: { id: 'tu_phuong_nien', name: 'Từ Phượng Niên', role: 'Bắc Lương Thế Tử', isLeader: true, ambition: 'high', satisfaction: 95, officeId: null, status: 'active', portrait: './assets/portraits/xu_fengnian_bust.webp' },
      ly_nghia_son:   { id: 'ly_nghia_son',   name: 'Lý Nghĩa Sơn',   role: 'Đệ Nhất Mưu Sĩ',   isLeader: false, ambition: 'medium', satisfaction: 88, officeId: 'thua_tuong', status: 'active', portrait: './assets/portraits/ly_nghia_son_bust.webp' },
      tran_chi_bao:   { id: 'tran_chi_bao',   name: 'Trần Chi Báo',   role: 'Bạch Y Binh Tiên', isLeader: false, ambition: 'high', satisfaction: 62, officeId: 'thai_uy', status: 'active', portrait: './assets/portraits/cavalry_warlord_bust.webp' },
      ly_thuan_cuong: { id: 'ly_thuan_cuong', name: 'Lý Thuần Cương', role: 'Kiếm Thần',        isLeader: false, ambition: 'low', satisfaction: 78, officeId: null, status: 'active', portrait: './assets/portraits/li_chungang_bust.webp' },
      tu_yen_binh:    { id: 'tu_yen_binh',    name: 'Từ Yển Binh',    role: 'Thương Tiên',      isLeader: false, ambition: 'low', satisfaction: 84, officeId: 'do_doc_bien_ai', status: 'active', portrait: './assets/portraits/co_kiem_duong_bust.webp' },
      chu_loc_son:    { id: 'chu_loc_son',    name: 'Chử Lộc Sơn',    role: 'Thiên Lý Hộ Vệ',   isLeader: false, ambition: 'high', satisfaction: 72, officeId: 'dai_tu_nong', status: 'active', portrait: './assets/portraits/dong_ban_bust.webp' },
      nam_cung_pho_xa:{ id: 'nam_cung_pho_xa',name: 'Nam Cung Phộc Xạ',role: 'Thiên Hạ Đệ Nhất Đao', isLeader: false, ambition: 'medium', satisfaction: 68, officeId: null, status: 'active', portrait: './assets/portraits/nam_cung_pho_xa_bust.webp' },
      khuong_ne:      { id: 'khuong_ne',      name: 'Khương Nê',      role: 'Tây Sở Công Chúa', isLeader: false, ambition: 'low', satisfaction: 82, officeId: null, status: 'active', portrait: './assets/portraits/jiang_ni_bust.webp' },
    };
  }

  let _generals = _createInitialGenerals();
  let _sharedBattles = {}; // "heroA|heroB" -> count
  let _oathswornPairs = []; // [{ a, b, formedAtTurn }]
  let _activeRageBuffs = {}; // heroId -> { atkBonusPct: 30, unbreakable: true, triggeredBy }
  let _defectionLog = [];
  let _modalOpen = false;
  let _mounted = false;

  function _pairKey(a, b) {
    return a < b ? `${a}|${b}` : `${b}|${a}`;
  }

  function _clampSat(v) {
    return Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
  }

  function _saveState() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          generals: _generals,
          sharedBattles: _sharedBattles,
          oathswornPairs: _oathswornPairs,
          defectionLog: _defectionLog,
        }));
      }
    } catch (_) {}
  }

  function _loadState() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d && d.generals) _generals = d.generals;
      if (d && d.sharedBattles) _sharedBattles = d.sharedBattles;
      if (Array.isArray(d.oathswornPairs)) _oathswornPairs = d.oathswornPairs;
      if (Array.isArray(d.defectionLog)) _defectionLog = d.defectionLog;
    } catch (_) {}
  }

  function resetAll() {
    _generals = _createInitialGenerals();
    _sharedBattles = {};
    _oathswornPairs = [];
    _activeRageBuffs = {};
    _defectionLog = [];
    _saveState();
    renderModal();
    return true;
  }

  function ensureGeneralEntry(heroId) {
    if (!heroId || heroId === 'none') return null;
    if (_generals[heroId]) return _generals[heroId];
    const src = (typeof GENERALS !== 'undefined' && GENERALS[heroId]) ? GENERALS[heroId] : null;
    if (!src) return null;
    _generals[heroId] = {
      id: heroId,
      name: src.name || heroId,
      role: src.title || 'Danh Tướng',
      isLeader: false,
      ambition: 'medium',
      satisfaction: 76,
      officeId: null,
      status: 'active',
      portrait: './assets/portraits/xu_fengnian_bust.webp',
    };
    return _generals[heroId];
  }

  function getSatisfaction(heroId) {
    const g = _generals[heroId] || ensureGeneralEntry(heroId);
    return g ? _clampSat(g.satisfaction) : 78;
  }

  function getOathswornPairs() {
    return _oathswornPairs.map((p) => ({ ...p }));
  }

  function getOathswornPartners(heroId) {
    if (!heroId) return [];
    const list = [];
    for (const p of _oathswornPairs) {
      let pid = null;
      if (p.a === heroId) pid = p.b;
      else if (p.b === heroId) pid = p.a;
      if (pid) {
        const g = _generals[pid] || (typeof GENERALS !== 'undefined' ? GENERALS[pid] : null);
        list.push({ id: pid, name: g?.name || pid });
      }
    }
    return list;
  }

  function getActiveOffices() {
    const out = {};
    for (const g of Object.values(_generals)) {
      if (g.status === 'active' && g.officeId && COURT_OFFICES[g.officeId]) {
        out[g.officeId] = g.id;
      }
    }
    return out;
  }

  function syncCampaignTurn(campaign) {
    const bonuses = getCourtBonuses();
    const defections = [];
    if (!campaign || !Array.isArray(campaign.cities)) {
      return { bonuses, defections };
    }
    const pf = campaign.playerFaction || 'BL';
    const leaderId = (typeof campaign.getFactionInfo === 'function' ? campaign.getFactionInfo(pf)?.leaderId : null) || null;
    const rivalFacs = [...new Set(campaign.cities.map((c) => c.owner).filter((o) => o && o !== pf && o !== 'REBEL'))];
    const commandingIds = new Set();
    for (const a of (campaign.armies || [])) {
      if (a.faction !== pf) continue;
      for (const sq of (a.squads || [])) {
        if (sq.general && sq.general !== 'none') commandingIds.add(sq.general);
      }
    }
    const legacyAdmins = new Set(Object.values(campaign.courtPositions?.administrators || {}));
    const hasLegacyOffice = (id) =>
      campaign.courtPositions?.primeMinister === id ||
      campaign.courtPositions?.grandCommandant === id ||
      legacyAdmins.has(id);

    if (!campaign.generalStats) campaign.generalStats = {};
    if (!Array.isArray(campaign.defectedGenerals)) campaign.defectedGenerals = [];

    for (const g of Object.values(_generals)) {
      if (g.status !== 'active' || g.isLeader || g.id === leaderId) continue;
      const belongsToPlayer = commandingIds.has(g.id)
        || Boolean(g.officeId)
        || hasLegacyOffice(g.id)
        || (Array.isArray(campaign.recruitedGuests) && campaign.recruitedGuests.includes(g.id))
        || (typeof GENERALS !== 'undefined' && GENERALS[g.id]?.faction === pf);
      if (!belongsToPlayer) continue;

      const isCommanding = commandingIds.has(g.id);
      const hasOffice = Boolean(g.officeId) || hasLegacyOffice(g.id);
      if (!isCommanding && !hasOffice) {
        g.satisfaction = _clampSat(g.satisfaction - (g.ambition === 'high' ? 6 : 4));
      }
      const gs = campaign.generalStats[g.id] || (campaign.generalStats[g.id] = { level: 1, xp: 0, satisfaction: g.satisfaction, item: null, recentDefeats: 0 });
      if ((gs.recentDefeats || 0) > 0) {
        g.satisfaction = _clampSat(g.satisfaction - 6);
        gs.recentDefeats = Math.max(0, gs.recentDefeats - 1);
      }
      gs.satisfaction = g.satisfaction;

      if (g.satisfaction < 20) {
        const prevOffice = g.officeId;
        g.status = 'defected';
        g.officeId = null;
        if (campaign.courtPositions?.primeMinister === g.id) campaign.courtPositions.primeMinister = null;
        if (campaign.courtPositions?.grandCommandant === g.id) campaign.courtPositions.grandCommandant = null;
        if (campaign.courtPositions?.administrators) {
          for (const cid of Object.keys(campaign.courtPositions.administrators)) {
            if (campaign.courtPositions.administrators[cid] === g.id) delete campaign.courtPositions.administrators[cid];
          }
        }
        for (const a of (campaign.armies || [])) {
          if (a.faction === pf) {
            for (const sq of (a.squads || [])) {
              if (sq.general === g.id) sq.general = 'none';
            }
          }
        }
        if (Array.isArray(campaign.recruitedGuests)) {
          campaign.recruitedGuests = campaign.recruitedGuests.filter((id) => id !== g.id);
        }
        const joinedFaction = rivalFacs[0] || 'LD';
        const rivalArmy = (campaign.armies || []).find((a) => a.faction === joinedFaction);
        if (rivalArmy && Array.isArray(rivalArmy.squads)) {
          const emptySlot = rivalArmy.squads.find((sq) => !sq.general || sq.general === 'none');
          if (emptySlot) emptySlot.general = g.id;
        }
        const ev = { heroId: g.id, name: g.name, joinedFaction, prevOffice, satisfaction: g.satisfaction, turn: campaign.turn || 1 };
        _defectionLog.push(ev);
        campaign.defectedGenerals.push(ev);
        defections.push(ev);
        if (typeof campaign.log === 'function') {
          const rName = (typeof FACTIONS !== 'undefined' && FACTIONS[joinedFaction]?.shortName) || joinedFaction;
          campaign.log(`⚠ PHẢN BỘI ĐẦU QUÂN! Tướng ${g.name} bất mãn (Hài Lòng ${g.satisfaction}/100) đã bỏ phe đầu quân sang ${rName}!`, 'bm');
        }
      }
    }
    _saveState();
    return { bonuses, defections };
  }

  function exportSaveData() {
    const satisfaction = {};
    for (const [id, g] of Object.entries(_generals)) {
      satisfaction[id] = g.satisfaction;
    }
    return {
      courtOffices: getActiveOffices(),
      satisfaction,
      oathswornPairs: getOathswornPairs(),
      sharedBattles: { ..._sharedBattles },
      generals: JSON.parse(JSON.stringify(_generals)),
      defectionLog: _defectionLog.slice(-30),
    };
  }

  function importSaveData(data) {
    if (!data || typeof data !== 'object') return false;
    if (data.generals && typeof data.generals === 'object') {
      _generals = JSON.parse(JSON.stringify(data.generals));
    }
    if (data.satisfaction && typeof data.satisfaction === 'object') {
      for (const [id, val] of Object.entries(data.satisfaction)) {
        const g = _generals[id] || ensureGeneralEntry(id);
        if (g) g.satisfaction = _clampSat(val);
      }
    }
    if (data.courtOffices && typeof data.courtOffices === 'object') {
      for (const g of Object.values(_generals)) g.officeId = null;
      for (const [officeId, heroId] of Object.entries(data.courtOffices)) {
        const g = _generals[heroId] || ensureGeneralEntry(heroId);
        if (g && COURT_OFFICES[officeId]) g.officeId = officeId;
      }
    }
    if (Array.isArray(data.oathswornPairs)) {
      _oathswornPairs = data.oathswornPairs.map((p) => ({ ...p }));
    }
    if (data.sharedBattles && typeof data.sharedBattles === 'object') {
      _sharedBattles = { ...data.sharedBattles };
    }
    if (Array.isArray(data.defectionLog)) {
      _defectionLog = data.defectionLog.slice(-30);
    }
    _saveState();
    return true;
  }

  /* ---------------- COURT POSITIONS ---------------- */
  function appointMinister(officeId, heroId) {
    const office = COURT_OFFICES[officeId];
    const hero = _generals[heroId] || ensureGeneralEntry(heroId);
    if (!office || !hero || hero.status !== 'active') return { ok: false, reason: 'invalid_target' };

    // Remove previous occupant if any (with -20 grudge)
    for (const g of Object.values(_generals)) {
      if (g.officeId === officeId && g.id !== heroId) {
        g.officeId = null;
        g.satisfaction = _clampSat(g.satisfaction - 20);
      }
    }
    hero.officeId = officeId;
    hero.satisfaction = _clampSat(hero.satisfaction + office.satBonus);

    if (typeof TW3KDynamicAudioV70 !== 'undefined') {
      try { TW3KDynamicAudioV70.playSfx('jade_seal'); } catch (_) {}
    }
    _saveState();
    renderModal();
    return { ok: true, officeId, heroId, newSatisfaction: hero.satisfaction };
  }

  function dismissMinister(officeId) {
    const occupant = Object.values(_generals).find((g) => g.officeId === officeId);
    if (!occupant) return { ok: false, reason: 'office_vacant' };
    occupant.officeId = null;
    occupant.satisfaction = _clampSat(occupant.satisfaction - 20);
    _saveState();
    renderModal();
    return { ok: true, officeId, dismissedHeroId: occupant.id, newSatisfaction: occupant.satisfaction };
  }

  function getCourtBonuses() {
    const totals = {
      corruptionReductionPct: 0,
      taxBonusPct: 0,
      armyMoralePct: 0,
      upkeepReductionPct: 0,
      nationalFoodBonus: 0,
      supplyBonus: 0,
      buildCostReductionPct: 0,
      publicOrderBonus: 0,
      cavalryChargePct: 0,
      siegeDefensePct: 0,
      totalSalary: 0,
      filledOffices: 0,
    };
    for (const g of Object.values(_generals)) {
      if (g.status !== 'active' || !g.officeId || !COURT_OFFICES[g.officeId]) continue;
      const o = COURT_OFFICES[g.officeId];
      totals.filledOffices += 1;
      totals.totalSalary += o.salary;
      for (const [k, v] of Object.entries(o.buffs)) {
        if (Object.prototype.hasOwnProperty.call(totals, k)) totals[k] += v;
      }
    }
    return totals;
  }

  /* ---------------- SATISFACTION & DEFECTION ---------------- */
  function grantReward(heroId) {
    const hero = _generals[heroId] || ensureGeneralEntry(heroId);
    if (!hero || hero.status !== 'active') return { ok: false, reason: 'invalid_hero' };
    const cost = 300;
    if (typeof Campaign !== 'undefined' && Campaign && Number.isFinite(Campaign.gold)) {
      if (Campaign.gold < cost) return { ok: false, reason: 'insufficient_gold' };
      Campaign.gold -= cost;
    }
    hero.satisfaction = _clampSat(hero.satisfaction + 25);
    if (typeof TW3KDynamicAudioV70 !== 'undefined') {
      try { TW3KDynamicAudioV70.playSfx('gold_coin'); } catch (_) {}
    }
    _saveState();
    renderModal();
    return { ok: true, heroId, newSatisfaction: hero.satisfaction };
  }

  function adjustSatisfaction(heroId, delta) {
    const hero = _generals[heroId] || ensureGeneralEntry(heroId);
    if (!hero) return null;
    hero.satisfaction = _clampSat(hero.satisfaction + Number(delta || 0));
    _saveState();
    return hero.satisfaction;
  }

  function evaluateDefections() {
    const events = [];
    for (const g of Object.values(_generals)) {
      if (g.isLeader || g.status !== 'active') continue;
      // High-ambition generals without office lose -8 satisfaction per turn
      if (!g.officeId && g.ambition === 'high') {
        g.satisfaction = _clampSat(g.satisfaction - 8);
      }
      if (g.satisfaction <= 15) {
        g.status = 'defected';
        g.officeId = null;
        const ev = { heroId: g.id, name: g.name, joinedFaction: 'LD', retinueLost: 6 };
        _defectionLog.push(ev);
        events.push(ev);
      }
    }
    _saveState();
    renderModal();
    return events;
  }

  /* ---------------- DYNAMIC OATHSWORN BROTHERHOOD ---------------- */
  function isOathsworn(heroA, heroB) {
    const key = _pairKey(heroA, heroB);
    return _oathswornPairs.some((p) => _pairKey(p.a, p.b) === key);
  }

  function recordBattleTogether(heroA, heroB) {
    const gA = _generals[heroA] || ensureGeneralEntry(heroA);
    const gB = _generals[heroB] || ensureGeneralEntry(heroB);
    if (!heroA || !heroB || heroA === heroB || !gA || !gB) {
      return { ok: false, reason: 'invalid_pair' };
    }
    const key = _pairKey(heroA, heroB);
    _sharedBattles[key] = (_sharedBattles[key] || 0) + 1;
    let newlyForged = false;
    if (_sharedBattles[key] >= 3 && !isOathsworn(heroA, heroB)) {
      _oathswornPairs.push({ a: heroA, b: heroB, battles: _sharedBattles[key] });
      _generals[heroA].satisfaction = _clampSat(_generals[heroA].satisfaction + 15);
      _generals[heroB].satisfaction = _clampSat(_generals[heroB].satisfaction + 15);
      newlyForged = true;
    }
    _saveState();
    renderModal();
    return { ok: true, key, battlesTogether: _sharedBattles[key], oathsworn: isOathsworn(heroA, heroB), newlyForged };
  }

  function triggerOathswornRage(fallenHeroId) {
    const enraged = [];
    for (const p of _oathswornPairs) {
      let brotherId = null;
      if (p.a === fallenHeroId) brotherId = p.b;
      else if (p.b === fallenHeroId) brotherId = p.a;
      if (brotherId && _generals[brotherId] && _generals[brotherId].status === 'active') {
        _activeRageBuffs[brotherId] = { atkBonusPct: 30, unbreakable: true, triggeredBy: fallenHeroId };
        enraged.push({ heroId: brotherId, name: _generals[brotherId].name, atkBonusPct: 30, unbreakable: true });
      }
    }
    return enraged;
  }

  function openModal() { _modalOpen = true; renderModal(); }
  function closeModal() { _modalOpen = false; renderModal(); }

  function renderModal() {
    if (typeof document === 'undefined') return;
    const host = document.getElementById('tw3kV75CourtModal');
    if (!host) return;
    if (!_modalOpen) {
      host.classList.add('hidden');
      return;
    }

    const pf = (typeof Campaign !== 'undefined' && Campaign.playerFaction) ? Campaign.playerFaction : 'BL';
    if (typeof Campaign !== 'undefined' && typeof Campaign.getAvailableCourtGenerals === 'function') {
      Campaign.getAvailableCourtGenerals().forEach((gid) => ensureGeneralEntry(gid));
    }
    const facGenerals = Object.values(_generals).filter((g) => {
      if (!g) return false;
      const gFac = (typeof GENERALS !== 'undefined' && GENERALS[g.id]?.faction) || null;
      return gFac === pf || Boolean(g.officeId) || (pf === 'BL' && !gFac);
    });
    const shownGenerals = facGenerals.length > 0 ? facGenerals : Object.values(_generals);

    const bonuses = getCourtBonuses();
    const officeCards = Object.values(COURT_OFFICES).map((o) => {
      const occ = shownGenerals.find((g) => g.officeId === o.id && g.status === 'active')
        || Object.values(_generals).find((g) => g.officeId === o.id && g.status === 'active');
      return `
        <div class="tw3k-v75-office">
          <div class="tw3k-v75-otitle">🏛 ${o.name} <span>(${o.subtitle})</span></div>
          <div class="tw3k-v75-odesc">${o.desc}</div>
          <div class="tw3k-v75-oocc">
            ${occ ? `Đang giữ chức: <strong>${occ.name}</strong> (Hài lòng: ${occ.satisfaction}/100) <button type="button" class="tw3k-v75-btn" data-v75-dismiss="${o.id}">Bãi miễn</button>` : '<em>Chức vị đang trống</em>'}
          </div>
        </div>
      `;
    }).join('');

    const genRows = shownGenerals.map((g) => `
      <div class="tw3k-v75-grow ${g.satisfaction < 25 ? 'warn' : ''}">
        <span><strong>${g.name}</strong> (${g.role}) · Hài lòng: <strong>${g.satisfaction}/100</strong> · Trạng thái: ${g.status === 'active' ? 'Đang phục vụ' : 'ĐÃ PHẢN BỘI'}</span>
        ${g.status === 'active' ? `<button type="button" class="tw3k-v75-btn" data-v75-reward="${g.id}">🎁 Ban Thưởng (-300)</button>` : ''}
      </div>
    `).join('');

    host.innerHTML = `
      <div class="tw3k-v75-backdrop">
        <div class="tw3k-v75-modal">
          <div class="tw3k-v75-head">
            <h3>🏛 NỘI CÁC TRIỀU ĐÌNH, ĐỘ HÀI LÒNG & KẾT NGHĨA KIM LAN</h3>
            <button type="button" class="tw3k-v75-btn" data-v75-close="1">✕ Đóng</button>
          </div>
          <div class="tw3k-v75-sum">
            Chức vị đã bổ nhiệm: <strong>${bonuses.filledOffices}/6</strong> · Bổng lộc: <strong>${bonuses.totalSalary}/lượt</strong> · Cặp Kết Nghĩa Kim Lan: <strong>${_oathswornPairs.length}</strong>
          </div>
          <div class="tw3k-v75-grid">${officeCards}</div>
          <div class="tw3k-v75-glist">${genRows}</div>
        </div>
      </div>
    `;
    host.classList.remove('hidden');

    if (typeof host.querySelectorAll === 'function') {
      host.querySelectorAll('[data-v75-dismiss]').forEach((b) => { b.onclick = () => dismissMinister(b.dataset.v75Dismiss); });
      host.querySelectorAll('[data-v75-reward]').forEach((b) => { b.onclick = () => grantReward(b.dataset.v75Reward); });
      const cl = host.querySelector('[data-v75-close]');
      if (cl) cl.onclick = () => closeModal();
    }
  }

  function getTelemetry() {
    return {
      version: '75.0',
      officeCount: Object.keys(COURT_OFFICES).length,
      generalCount: Object.keys(_generals).length,
      oathswornCount: _oathswornPairs.length,
      defectedCount: _defectionLog.length,
      activeRageCount: Object.keys(_activeRageBuffs).length,
      bonuses: getCourtBonuses(),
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
    reloadFromStorage() { try { _loadState(); return true; } catch (_) { return false; } },
    version: '75.0',
    COURT_OFFICES,
    mount,
    resetAll,
    getGenerals: () => _generals,
    ensureGeneralEntry,
    getSatisfaction,
    getOathswornPairs,
    getOathswornPartners,
    getActiveOffices,
    syncCampaignTurn,
    exportSaveData,
    importSaveData,
    appointMinister,
    dismissMinister,
    getCourtBonuses,
    grantReward,
    adjustSatisfaction,
    evaluateDefections,
    recordBattleTogether,
    isOathsworn,
    triggerOathswornRage,
    openModal,
    closeModal,
    renderModal,
    getTelemetry,
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KCourtOathswornV75 = TW3KCourtOathswornV75;
}
