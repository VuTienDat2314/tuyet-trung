/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 99 (v99.0)
 * Pre-Battle Formations (8 TW:3K Formations + Auto-Layout)
 * & Standing Orders (6 Autonomous AI Doctrines — Strictly 0-Micro)
 * Hard Rule: MICRO_ALLOWED = false (All orders locked once battle starts)
 * ============================================================================ */

const TW3KFormationsOrdersV99 = (() => {
  'use strict';

  const VERSION = '99.0.0';
  const MICRO_ALLOWED = false;
  const STORAGE_KEY = 'tw3k_v99_formations_orders';

  const PRE_BATTLE_FORMATIONS_8_V99 = {
    nhanhanh: {
      id: 'nhanhanh',
      name: 'Nhạn Hành Trận',
      enName: 'Goose Crescent',
      icon: '🦅',
      category: 'flank',
      flankMult: 1.24,
      chargeMult: 1.10,
      defMult: 0.98,
      speedMult: 1.10,
      moraleBonus: 8,
      missileBlock: 0.05,
      chargeReflect: 0.0,
      counters: ['phuongvien', 'turtle_shield'],
      weakAgainst: ['wedge_cavalry', 'spear_wall'],
      desc: 'Hai cánh mở rộng hình chữ Nhân (人), ưu thế bọc hậu và bao vây đội hình chậm.',
      layout: {
        spear:     { rx: 0.27, ySpan: [0.36, 0.64] },
        infantry:  { rx: 0.25, ySpan: [0.24, 0.76] },
        heavy_cav: { rx: 0.30, ySpan: [0.10, 0.90] },
        archer:    { rx: 0.16, ySpan: [0.28, 0.72] },
        siege:     { rx: 0.09, ySpan: [0.40, 0.60] }
      }
    },
    ngulan: {
      id: 'ngulan',
      name: 'Ngư Lân Trận',
      enName: 'Fish Scale',
      icon: '🐟',
      category: 'assault',
      flankMult: 1.02,
      chargeMult: 1.26,
      defMult: 1.05,
      speedMult: 1.04,
      moraleBonus: 4,
      missileBlock: 0.10,
      chargeReflect: 0.10,
      counters: ['truongxa', 'loose_skirmish'],
      weakAgainst: ['spear_wall', 'phuongvien'],
      desc: 'Tập trung binh lực thành mũi nhọn trung lộ, phá vỡ tuyến phòng thủ mỏng.',
      layout: {
        spear:     { rx: 0.31, ySpan: [0.34, 0.66] },
        infantry:  { rx: 0.28, ySpan: [0.28, 0.72] },
        heavy_cav: { rx: 0.23, ySpan: [0.20, 0.80] },
        archer:    { rx: 0.15, ySpan: [0.32, 0.68] },
        siege:     { rx: 0.09, ySpan: [0.42, 0.58] }
      }
    },
    phuongvien: {
      id: 'phuongvien',
      name: 'Phương Viên Trận',
      enName: 'Square Ring',
      icon: '🛡️',
      category: 'defense',
      flankMult: 0.90,
      chargeMult: 0.85,
      defMult: 1.14,
      speedMult: 0.88,
      moraleBonus: 8,
      missileBlock: 0.18,
      chargeReflect: 0.25,
      counters: ['wedge_cavalry', 'nhanhanh'],
      weakAgainst: ['loose_skirmish', 'truongxa'],
      desc: 'Đội hình vuông kín bốn mặt, bảo vệ cung thủ ở lõi và giảm mạnh sát thương bọc hậu.',
      layout: {
        spear:     { rx: 0.28, ySpan: [0.22, 0.78] },
        infantry:  { rx: 0.24, ySpan: [0.18, 0.82] },
        heavy_cav: { rx: 0.18, ySpan: [0.14, 0.86] },
        archer:    { rx: 0.19, ySpan: [0.36, 0.64] },
        siege:     { rx: 0.11, ySpan: [0.42, 0.58] }
      }
    },
    truongxa: {
      id: 'truongxa',
      name: 'Trường Xà Trận',
      enName: 'Long Serpent',
      icon: '🐍',
      category: 'mobility',
      flankMult: 1.20,
      chargeMult: 1.16,
      defMult: 1.00,
      speedMult: 1.14,
      moraleBonus: 10,
      missileBlock: 0.08,
      chargeReflect: 0.0,
      counters: ['phuongvien', 'spear_wall'],
      weakAgainst: ['ngulan', 'turtle_shield'],
      desc: 'Đội hình cơ động đánh đầu đuôi ứng cứu lẫn nhau, tốc độ hành quân và áp sát cao nhất.',
      layout: {
        spear:     { rx: 0.29, ySpan: [0.20, 0.80] },
        infantry:  { rx: 0.24, ySpan: [0.16, 0.84] },
        heavy_cav: { rx: 0.32, ySpan: [0.12, 0.88] },
        archer:    { rx: 0.15, ySpan: [0.22, 0.78] },
        siege:     { rx: 0.09, ySpan: [0.38, 0.62] }
      }
    },
    turtle_shield: {
      id: 'turtle_shield',
      name: 'Quy Giáp Trận',
      enName: 'Turtle Shield Wall',
      icon: '🐢',
      category: 'defense',
      flankMult: 0.85,
      chargeMult: 0.80,
      defMult: 1.30,
      speedMult: 0.78,
      moraleBonus: 10,
      missileBlock: 0.45,
      chargeReflect: 0.20,
      counters: ['loose_skirmish', 'truongxa'],
      weakAgainst: ['nhanhanh', 'wedge_cavalry'],
      desc: 'Kết khiên nhiều tầng chuẩn TW:3K, triệt tiêu 45% sát thương cung tiễn và tăng 30% phòng thủ.',
      layout: {
        spear:     { rx: 0.26, ySpan: [0.28, 0.72] },
        infantry:  { rx: 0.29, ySpan: [0.25, 0.75] },
        heavy_cav: { rx: 0.17, ySpan: [0.18, 0.82] },
        archer:    { rx: 0.15, ySpan: [0.34, 0.66] },
        siege:     { rx: 0.09, ySpan: [0.42, 0.58] }
      }
    },
    wedge_cavalry: {
      id: 'wedge_cavalry',
      name: 'Phong Thỉ Thiết Kỵ',
      enName: 'Diamond Wedge',
      icon: '⚡',
      category: 'assault',
      flankMult: 1.15,
      chargeMult: 1.38,
      defMult: 0.90,
      speedMult: 1.18,
      moraleBonus: 8,
      missileBlock: 0.05,
      chargeReflect: 0.0,
      counters: ['loose_skirmish', 'nhanhanh'],
      weakAgainst: ['spear_wall', 'phuongvien'],
      desc: 'Đội hình mũi tên Thiết Kỵ Bắc Lương xé toang trung quân địch với +38% xung kích & +18% tốc độ.',
      layout: {
        heavy_cav: { rx: 0.34, ySpan: [0.26, 0.74] },
        infantry:  { rx: 0.25, ySpan: [0.22, 0.78] },
        spear:     { rx: 0.22, ySpan: [0.30, 0.70] },
        archer:    { rx: 0.14, ySpan: [0.30, 0.70] },
        siege:     { rx: 0.08, ySpan: [0.42, 0.58] }
      }
    },
    spear_wall: {
      id: 'spear_wall',
      name: 'Trường Thương Cự Mã',
      enName: 'Spear Wall Bracing',
      icon: '🔱',
      category: 'anti_cav',
      flankMult: 0.92,
      chargeMult: 0.90,
      defMult: 1.22,
      speedMult: 0.85,
      moraleBonus: 9,
      missileBlock: 0.15,
      chargeReflect: 0.65,
      counters: ['wedge_cavalry', 'ngulan'],
      weakAgainst: ['loose_skirmish', 'truongxa'],
      desc: 'Cắm thương lập hàng rào chống kỵ binh xung phong, phản 65% lực xung kích và +22% phòng thủ.',
      layout: {
        spear:     { rx: 0.31, ySpan: [0.18, 0.82] },
        infantry:  { rx: 0.24, ySpan: [0.26, 0.74] },
        heavy_cav: { rx: 0.18, ySpan: [0.12, 0.88] },
        archer:    { rx: 0.15, ySpan: [0.28, 0.72] },
        siege:     { rx: 0.09, ySpan: [0.42, 0.58] }
      }
    },
    loose_skirmish: {
      id: 'loose_skirmish',
      name: 'Tản Binh Phục Tiễn',
      enName: 'Loose Skirmish',
      icon: '🏹',
      category: 'ranged',
      flankMult: 1.14,
      chargeMult: 1.00,
      defMult: 0.92,
      speedMult: 1.12,
      moraleBonus: 6,
      missileBlock: 0.35,
      chargeReflect: 0.0,
      counters: ['turtle_shield', 'spear_wall'],
      weakAgainst: ['wedge_cavalry', 'ngulan'],
      desc: 'Giãn cự ly hàng ngũ tránh pháo và tên mưa (-35% sát thương tầm xa), tối ưu hỏa lực cung nỏ.',
      layout: {
        archer:    { rx: 0.24, ySpan: [0.16, 0.84] },
        spear:     { rx: 0.28, ySpan: [0.24, 0.76] },
        infantry:  { rx: 0.20, ySpan: [0.20, 0.80] },
        heavy_cav: { rx: 0.15, ySpan: [0.10, 0.90] },
        siege:     { rx: 0.10, ySpan: [0.35, 0.65] }
      }
    }
  };

  const STANDING_ORDERS_6_V99 = {
    hold_line: {
      id: 'hold_line',
      name: 'Cố Thủ Trận Địa',
      enName: 'Hold the Line',
      icon: '🏰',
      gambitMap: 'hold',
      atkMult: 0.96,
      defMult: 1.20,
      speedMult: 0.90,
      flankMult: 0.95,
      rangedMult: 1.00,
      moraleBonus: 10,
      antiChargeBonus: 0.35,
      desc: 'Giữ chặt trận tuyến, +20% phòng thủ, +10 sĩ khí và giảm mạnh xung kích địch.'
    },
    vanguard_charge: {
      id: 'vanguard_charge',
      name: 'Toàn Quân Xung Phong',
      enName: 'All-Out Charge',
      icon: '⚔️',
      gambitMap: 'charge',
      atkMult: 1.22,
      defMult: 0.92,
      speedMult: 1.12,
      flankMult: 1.05,
      rangedMult: 0.95,
      moraleBonus: 6,
      antiChargeBonus: 0.0,
      desc: 'Đột kích toàn tuyến, +22% công phá xung kích và +12% tốc độ áp sát.'
    },
    flank_envelop: {
      id: 'flank_envelop',
      name: 'Vu Hồi Bọc Hậu',
      enName: 'Flank & Envelop',
      icon: '🌪️',
      gambitMap: 'flank',
      atkMult: 1.04,
      defMult: 0.96,
      speedMult: 1.10,
      flankMult: 1.25,
      rangedMult: 1.00,
      moraleBonus: 5,
      antiChargeBonus: 0.0,
      desc: 'Tự động vòng hai cánh tập kích sườn và hậu phương địch (+25% sát thương bọc hậu).'
    },
    focus_ranged: {
      id: 'focus_ranged',
      name: 'Diệt Cung Thủ & Khí Tài',
      enName: 'Hunt Ranged & Siege',
      icon: '🎯',
      gambitMap: 'hunt_ranged',
      atkMult: 1.14,
      defMult: 0.95,
      speedMult: 1.08,
      flankMult: 1.10,
      rangedMult: 1.05,
      moraleBonus: 4,
      antiChargeBonus: 0.0,
      desc: 'AI ưu tiên truy sát cung nỏ và xe công thành địch (+14% công kích mục tiêu tầm xa).'
    },
    protect_general: {
      id: 'protect_general',
      name: 'Hộ Giá Chủ Tướng',
      enName: 'Guard Commander',
      icon: '👑',
      gambitMap: 'hold',
      atkMult: 1.00,
      defMult: 1.18,
      speedMult: 0.96,
      flankMult: 1.00,
      rangedMult: 1.00,
      moraleBonus: 14,
      antiChargeBonus: 0.25,
      desc: 'Bám sát bảo vệ chủ soái, +18% phòng thủ và +14 sĩ khí chống vỡ trận.'
    },
    skirmish_kite: {
      id: 'skirmish_kite',
      name: 'Du Kích Xạ Tiễn',
      enName: 'Skirmish Fire-at-Will',
      icon: '🏹',
      gambitMap: 'hold',
      atkMult: 1.02,
      defMult: 0.94,
      speedMult: 1.10,
      flankMult: 1.05,
      rangedMult: 1.16,
      moraleBonus: 4,
      antiChargeBonus: 0.0,
      desc: 'Tối ưu xạ kích tầm xa (+16% sát thương cung nỏ) và tự giữ cự ly an toàn (0-Micro).'
    }
  };

  const SYNERGY_COMBOS_V99 = [
    {
      id: 'unbreakable_wall',
      name: 'Bức Tường Bất Hoại',
      formationId: 'turtle_shield',
      orderId: 'hold_line',
      bonusDef: 0.08,
      bonusMorale: 6,
      desc: 'Quy Giáp + Cố Thủ: +8% Phòng thủ & +6 Sĩ khí toàn quân'
    },
    {
      id: 'iron_cavalry_lance',
      name: 'Thiết Kỵ Xé Trận',
      formationId: 'wedge_cavalry',
      orderId: 'vanguard_charge',
      bonusAtk: 0.12,
      bonusSpeed: 0.06,
      desc: 'Phong Thỉ + Xung Phong: +12% Công kích & +6% Tốc độ'
    },
    {
      id: 'crescent_pincer',
      name: 'Gọng Kìm Nhạn Hành',
      formationId: 'nhanhanh',
      orderId: 'flank_envelop',
      bonusFlank: 0.14,
      bonusSpeed: 0.05,
      desc: 'Nhạn Hành + Bọc Hậu: +14% Bọc hậu & +5% Tốc độ'
    },
    {
      id: 'anti_cav_fortress',
      name: 'Cự Mã Phá Kỵ',
      formationId: 'spear_wall',
      orderId: 'protect_general',
      bonusDef: 0.10,
      bonusMorale: 8,
      desc: 'Trường Thương + Hộ Giá: +10% Phòng thủ & +8 Sĩ khí'
    },
    {
      id: 'rain_of_arrows',
      name: 'Mưa Tên Lạc Nhạn',
      formationId: 'loose_skirmish',
      orderId: 'skirmish_kite',
      bonusRanged: 0.12,
      bonusSpeed: 0.05,
      desc: 'Tản Binh + Du Kích Xạ Tiễn: +12% Sát thương tầm xa & +5% Tốc độ'
    }
  ];

  const state = {
    mounted: false,
    activeFormationId: 'nhanhanh',
    defaultArmyOrderId: 'hold_line',
    squadOrders: {},
    lockedInBattle: false,
    lastMatchup: null,
    lastAppliedAt: null
  };

  function isBattleRunning() {
    if (typeof App !== 'undefined' && App && App.phase && App.phase !== 'deploy') {
      return true;
    }
    return Boolean(state.lockedInBattle);
  }

  function registerIntoCoreFormations() {
    if (typeof FORMATIONS !== 'undefined' && FORMATIONS) {
      Object.values(PRE_BATTLE_FORMATIONS_8_V99).forEach((f) => {
        FORMATIONS[f.id] = {
          id: f.id,
          name: f.name,
          flankMult: f.flankMult,
          chargeMult: f.chargeMult,
          defMult: f.defMult,
          speedMult: f.speedMult,
          moraleBonus: f.moraleBonus,
          missileBlock: f.missileBlock,
          chargeReflect: f.chargeReflect
        };
      });
    }
  }

  function loadPersistedPrefs() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.activeFormationId && PRE_BATTLE_FORMATIONS_8_V99[parsed.activeFormationId]) {
        state.activeFormationId = parsed.activeFormationId;
      }
      if (parsed.defaultArmyOrderId && STANDING_ORDERS_6_V99[parsed.defaultArmyOrderId]) {
        state.defaultArmyOrderId = parsed.defaultArmyOrderId;
      }
      if (parsed.squadOrders && typeof parsed.squadOrders === 'object') {
        state.squadOrders = { ...parsed.squadOrders };
      }
    } catch (_) {
      // ignore storage errors
    }
  }

  function savePersistedPrefs() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        activeFormationId: state.activeFormationId,
        defaultArmyOrderId: state.defaultArmyOrderId,
        squadOrders: state.squadOrders
      }));
    } catch (_) {
      // ignore storage errors
    }
  }

  function setFormation(formationId) {
    if (isBattleRunning()) {
      return { ok: false, reason: 'LOCKED_0_MICRO', message: 'Đội hình đã khóa khi khai chiến (0-Micro).' };
    }
    if (!PRE_BATTLE_FORMATIONS_8_V99[formationId]) {
      return { ok: false, reason: 'INVALID_FORMATION' };
    }
    state.activeFormationId = formationId;
    savePersistedPrefs();
    if (typeof App !== 'undefined' && App && App.phase === 'deploy') {
      App.formationId = formationId;
      if (Array.isArray(App.configBL) && App.configBL.length > 0) {
        applyFormationLayout(App.configBL, formationId);
      }
    }
    return {
      ok: true,
      formationId,
      formation: PRE_BATTLE_FORMATIONS_8_V99[formationId],
      synergy: getActiveSynergy(formationId, state.defaultArmyOrderId)
    };
  }

  function setArmyStandingOrder(orderId) {
    if (isBattleRunning()) {
      return { ok: false, reason: 'LOCKED_0_MICRO', message: 'Mệnh lệnh đứng sẵn đã khóa khi khai chiến (0-Micro).' };
    }
    if (!STANDING_ORDERS_6_V99[orderId]) {
      return { ok: false, reason: 'INVALID_ORDER' };
    }
    state.defaultArmyOrderId = orderId;
    if (typeof App !== 'undefined' && App && Array.isArray(App.configBL)) {
      App.configBL.forEach((sq) => {
        state.squadOrders[sq.id] = orderId;
        sq.standingOrder = orderId;
        sq.gambit = STANDING_ORDERS_6_V99[orderId].gambitMap;
      });
    }
    savePersistedPrefs();
    return {
      ok: true,
      orderId,
      order: STANDING_ORDERS_6_V99[orderId],
      synergy: getActiveSynergy(state.activeFormationId, orderId)
    };
  }

  function setSquadStandingOrder(squadId, orderId) {
    if (isBattleRunning()) {
      return { ok: false, reason: 'LOCKED_0_MICRO', message: 'Mệnh lệnh đơn vị đã khóa khi khai chiến (0-Micro).' };
    }
    if (!squadId || !STANDING_ORDERS_6_V99[orderId]) {
      return { ok: false, reason: 'INVALID_SQUAD_OR_ORDER' };
    }
    state.squadOrders[squadId] = orderId;
    if (typeof App !== 'undefined' && App && Array.isArray(App.configBL)) {
      const sq = App.configBL.find((u) => u.id === squadId);
      if (sq) {
        sq.standingOrder = orderId;
        sq.gambit = STANDING_ORDERS_6_V99[orderId].gambitMap;
      }
    }
    savePersistedPrefs();
    return { ok: true, squadId, orderId, order: STANDING_ORDERS_6_V99[orderId] };
  }

  function applyFormationLayout(squads, formationId, fieldW, fieldH) {
    if (!Array.isArray(squads) || squads.length === 0) return [];
    const form = PRE_BATTLE_FORMATIONS_8_V99[formationId] || PRE_BATTLE_FORMATIONS_8_V99.nhanhanh;
    const W = fieldW || (typeof FIELD_W !== 'undefined' ? FIELD_W : 1120);
    const H = fieldH || (typeof FIELD_H !== 'undefined' ? FIELD_H : 620);

    const byType = {};
    squads.forEach((sq) => {
      const t = sq.type || 'infantry';
      if (!byType[t]) byType[t] = [];
      byType[t].push(sq);
    });

    Object.entries(byType).forEach(([type, list]) => {
      const slot = form.layout[type] || form.layout.infantry || { rx: 0.25, ySpan: [0.2, 0.8] };
      const [yMin, yMax] = slot.ySpan;
      list.forEach((sq, idx) => {
        const frac = list.length === 1 ? 0.5 : idx / (list.length - 1);
        const ry = yMin + frac * (yMax - yMin);
        sq.rx = Number(slot.rx.toFixed(3));
        sq.ry = Number(ry.toFixed(3));
        sq.x = Math.round(slot.rx * W);
        sq.y = Math.round(ry * H);
      });
    });

    return squads;
  }

  function evaluateFormationMatchup(playerFormationId, enemyFormationId) {
    const pForm = PRE_BATTLE_FORMATIONS_8_V99[playerFormationId] || PRE_BATTLE_FORMATIONS_8_V99.nhanhanh;
    const eForm = PRE_BATTLE_FORMATIONS_8_V99[enemyFormationId] || PRE_BATTLE_FORMATIONS_8_V99.ngulan;
    let verdict = 'neutral';
    let bonusPct = 0;
    let label = 'Cân Bằng Trận Pháp (0%)';

    if (pForm.counters.includes(eForm.id)) {
      verdict = 'advantage';
      bonusPct = 12;
      label = `${pForm.name} khắc chế ${eForm.name} (+12% hiệu quả chiến thuật)`;
    } else if (pForm.weakAgainst.includes(eForm.id)) {
      verdict = 'disadvantage';
      bonusPct = -10;
      label = `${pForm.name} bất lợi trước ${eForm.name} (-10% hiệu quả chiến thuật)`;
    }

    const result = {
      playerFormation: pForm.id,
      enemyFormation: eForm.id,
      verdict,
      bonusPct,
      label
    };
    state.lastMatchup = result;
    return result;
  }

  function getActiveSynergy(formationId, orderId) {
    const fid = formationId || state.activeFormationId;
    const oid = orderId || state.defaultArmyOrderId;
    return SYNERGY_COMBOS_V99.find((s) => s.formationId === fid && s.orderId === oid) || null;
  }

  function applyPreBattleConfigToBattleState(battleState, options = {}) {
    if (!battleState || !Array.isArray(battleState.units)) {
      return { ok: false, reason: 'INVALID_BATTLE_STATE' };
    }
    const formationId = options.formationId || battleState.formationId || state.activeFormationId;
    const form = PRE_BATTLE_FORMATIONS_8_V99[formationId] || PRE_BATTLE_FORMATIONS_8_V99.nhanhanh;
    const enemyFormId = options.enemyFormationId || 'ngulan';
    const matchup = evaluateFormationMatchup(form.id, enemyFormId);
    const synergy = getActiveSynergy(form.id, options.armyOrderId || state.defaultArmyOrderId);

    let affectedUnits = 0;
    battleState.formationId = form.id;
    battleState.v99Formation = form.id;
    battleState.v99Matchup = matchup;
    battleState.v99Synergy = synergy ? synergy.id : null;
    battleState.v99MicroLocked = true;

    battleState.units.forEach((u) => {
      if (u.faction !== 'BL') return;
      const orderId = state.squadOrders[u.id] || u.standingOrder || options.armyOrderId || state.defaultArmyOrderId;
      const order = STANDING_ORDERS_6_V99[orderId] || STANDING_ORDERS_6_V99.hold_line;

      u.standingOrder = order.id;
      u.gambit = order.gambitMap;
      u.missileBlock = Math.min(0.65, (u.missileBlock || 0) + form.missileBlock);
      u.chargeReflect = Math.min(0.75, (u.chargeReflect || 0) + form.chargeReflect + order.antiChargeBonus * 0.5);

      const matchupMult = 1 + (matchup.bonusPct / 100);
      const synAtk = synergy && synergy.bonusAtk ? (1 + synergy.bonusAtk) : 1;
      const synDef = synergy && synergy.bonusDef ? (1 + synergy.bonusDef) : 1;
      const synSpd = synergy && synergy.bonusSpeed ? (1 + synergy.bonusSpeed) : 1;
      const synFlk = synergy && synergy.bonusFlank ? (1 + synergy.bonusFlank) : 1;
      const synMorale = synergy && synergy.bonusMorale ? synergy.bonusMorale : 0;

      u.buffAtk = Number(((u.buffAtk || 1) * order.atkMult * synAtk * (matchup.bonusPct > 0 ? 1.05 : 1)).toFixed(3));
      u.buffDef = Number(((u.buffDef || 1) * order.defMult * synDef * matchupMult).toFixed(3));
      u.buffSpeed = Number(((u.buffSpeed || 1) * order.speedMult * synSpd).toFixed(3));
      u.buffFlank = Number(((u.buffFlank || 1) * order.flankMult * synFlk).toFixed(3));
      u.morale = Math.max(15, Math.min(100, Math.round((u.morale || 70) + order.moraleBonus + synMorale)));
      affectedUnits++;
    });

    state.lastAppliedAt = Date.now();
    return {
      ok: true,
      formationId: form.id,
      affectedUnits,
      matchup,
      synergy
    };
  }

  function renderModalHtml() {
    const activeForm = PRE_BATTLE_FORMATIONS_8_V99[state.activeFormationId] || PRE_BATTLE_FORMATIONS_8_V99.nhanhanh;
    const activeOrder = STANDING_ORDERS_6_V99[state.defaultArmyOrderId] || STANDING_ORDERS_6_V99.hold_line;
    const synergy = getActiveSynergy(activeForm.id, activeOrder.id);
    const locked = isBattleRunning();

    const formCards = Object.values(PRE_BATTLE_FORMATIONS_8_V99).map((f) => {
      const sel = f.id === activeForm.id ? 'border-[#d4af37] bg-[#2a1812]' : 'border-[#5a3b2c] bg-[#1a110e]';
      return `<button type="button" data-v99-form="${f.id}" ${locked ? 'disabled' : ''} class="text-left p-2.5 rounded border ${sel} transition">
        <div class="font-bold text-[#f3d285] text-sm">${f.icon} ${f.name}</div>
        <div class="text-[11px] text-[#cbb89d] mt-0.5">Xung ${Math.round(f.chargeMult * 100)}% • Thủ ${Math.round(f.defMult * 100)}% • Bọc ${Math.round(f.flankMult * 100)}% • Chống Tên ${Math.round(f.missileBlock * 100)}%</div>
        <div class="text-[11px] text-[#a7957e] mt-1">${f.desc}</div>
      </button>`;
    }).join('');

    const orderCards = Object.values(STANDING_ORDERS_6_V99).map((o) => {
      const sel = o.id === activeOrder.id ? 'border-[#d4af37] bg-[#2a1812]' : 'border-[#5a3b2c] bg-[#1a110e]';
      return `<button type="button" data-v99-order="${o.id}" ${locked ? 'disabled' : ''} class="text-left p-2.5 rounded border ${sel} transition">
        <div class="font-bold text-[#f3d285] text-sm">${o.icon} ${o.name}</div>
        <div class="text-[11px] text-[#cbb89d] mt-0.5">Công ${Math.round(o.atkMult * 100)}% • Thủ ${Math.round(o.defMult * 100)}% • Sĩ khí +${o.moraleBonus}</div>
        <div class="text-[11px] text-[#a7957e] mt-1">${o.desc}</div>
      </button>`;
    }).join('');

    return `<div class="max-w-5xl w-full bg-[#120c0a] border-2 border-[#b58b47] rounded-lg p-5 text-[#f2e6d0] shadow-2xl">
      <div class="flex items-center justify-between border-b border-[#5a3b2c] pb-3 mb-4">
        <div>
          <h3 class="text-lg font-bold text-[#f3d285]">⚔️ Bày Trận Tiền Chiến &amp; Mệnh Lệnh Đứng Sẵn (v99.0 — 0-Micro)</h3>
          <p class="text-xs text-[#cbb89d]">Mọi thiết lập đội hình và chỉ lệnh được khóa cứng ngay khi Khai Chiến — AI toàn quyền chấp hành.</p>
        </div>
        <span class="px-2.5 py-1 rounded text-xs font-semibold ${locked ? 'bg-red-900/70 text-red-200 border border-red-500' : 'bg-emerald-900/70 text-emerald-200 border border-emerald-500'}">
          ${locked ? '🔒 Đã Khóa 0-Micro' : '🟢 Đang Bày Trận'}
        </span>
      </div>
      <div class="mb-3 p-2.5 rounded bg-[#1f1410] border border-[#8c6632] text-xs">
        <span class="font-bold text-[#f3d285]">Hiệu ứng cộng hưởng:</span>
        ${synergy ? `<span class="text-emerald-300 font-semibold">${synergy.name}</span> — ${synergy.desc}` : 'Chọn cặp Trận Pháp &amp; Mệnh Lệnh tương hợp (ví dụ: Quy Giáp + Cố Thủ, Phong Thỉ + Xung Phong) để kích hoạt cộng hưởng.'}
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <div class="text-xs uppercase tracking-wider text-[#d4af37] font-bold mb-2">8 Trận Pháp Tiền Chiến TW:3K</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${formCards}</div>
        </div>
        <div>
          <div class="text-xs uppercase tracking-wider text-[#d4af37] font-bold mb-2">6 Mệnh Lệnh Đứng Sẵn (Standing Orders)</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${orderCards}</div>
        </div>
      </div>
    </div>`;
  }

  function syncFormationDropdown() {
    if (typeof document === 'undefined') return;
    const sel = document.getElementById('formationSelect');
    if (!sel || typeof sel.appendChild !== 'function') return;
    const existing = new Set(Array.from(sel.options || []).map((o) => o.value));
    Object.values(PRE_BATTLE_FORMATIONS_8_V99).forEach((f) => {
      if (!existing.has(f.id)) {
        const opt = document.createElement('option');
        opt.value = f.id;
        opt.textContent = `${f.icon} ${f.name}`;
        sel.appendChild(opt);
      }
    });
  }

  function mount() {
    if (state.mounted) return { ok: true, alreadyMounted: true };
    registerIntoCoreFormations();
    loadPersistedPrefs();
    syncFormationDropdown();

    if (typeof App !== 'undefined' && App && typeof App.resetBattle === 'function' && !App._v99WrappedReset) {
      const origReset = App.resetBattle.bind(App);
      App.resetBattle = function wrappedResetBattleV99() {
        state.lockedInBattle = false;
        const res = origReset();
        if (App.battle) {
          applyPreBattleConfigToBattleState(App.battle, {
            formationId: App.formationId || state.activeFormationId
          });
        }
        return res;
      };
      App._v99WrappedReset = true;
    }

    state.mounted = true;
    return {
      ok: true,
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      formationsCount: Object.keys(PRE_BATTLE_FORMATIONS_8_V99).length,
      ordersCount: Object.keys(STANDING_ORDERS_6_V99).length
    };
  }

  function setBattleLock(locked) {
    state.lockedInBattle = Boolean(locked);
    return state.lockedInBattle;
  }

  function getTelemetry() {
    return {
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      mounted: state.mounted,
      totalFormations: Object.keys(PRE_BATTLE_FORMATIONS_8_V99).length,
      totalStandingOrders: Object.keys(STANDING_ORDERS_6_V99).length,
      totalSynergies: SYNERGY_COMBOS_V99.length,
      activeFormationId: state.activeFormationId,
      defaultArmyOrderId: state.defaultArmyOrderId,
      lockedInBattle: isBattleRunning(),
      lastMatchup: state.lastMatchup
    };
  }

  if (typeof window !== 'undefined') {
    window.TW3KFormationsOrdersV99 = {
      VERSION,
      MICRO_ALLOWED,
      PRE_BATTLE_FORMATIONS_8_V99,
      STANDING_ORDERS_6_V99,
      SYNERGY_COMBOS_V99,
      mount,
      setFormation,
      setArmyStandingOrder,
      setSquadStandingOrder,
      applyFormationLayout,
      evaluateFormationMatchup,
      getActiveSynergy,
      applyPreBattleConfigToBattleState,
      setBattleLock,
      renderModalHtml,
      getTelemetry
    };
  }

  return {
    VERSION,
    MICRO_ALLOWED,
    PRE_BATTLE_FORMATIONS_8_V99,
    STANDING_ORDERS_6_V99,
    SYNERGY_COMBOS_V99,
    mount,
    setFormation,
    setArmyStandingOrder,
    setSquadStandingOrder,
    applyFormationLayout,
    evaluateFormationMatchup,
    getActiveSynergy,
    applyPreBattleConfigToBattleState,
    setBattleLock,
    renderModalHtml,
    getTelemetry
  };
})();
