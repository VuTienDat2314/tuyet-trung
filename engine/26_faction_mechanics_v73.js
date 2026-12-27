/* ============================================================================
   TW3K UNIQUE FACTION MECHANICS & EXCLUSIVE RESOURCES v73.0 (Phase 73)
   - 6 Major Factions (BL, LD, BM, TS, WD, VD) each with unique 0-100 resource,
     4 passive Tiers, and 2 Exclusive Active Powers (12 strategic powers total)
   - Proxy War (Ly Duong), Peaceful Confederation (Tay So), Steppe Momentum (Bac Mang),
     Iron Cavalry Prestige (Bac Liang), Dao Balance (Vo Dang), Sword Intent (Vu De Thanh)
   - HARD RULE: MICRO_ALLOWED = false preserved across all systems
   ============================================================================ */
const TW3KFactionMechanicsV73 = (function createTw3kFactionMechanicsV73() {
  'use strict';

  const STORAGE_KEY = 'tw3k_faction_mechanics_v73';

  const TIERS = [
    { level: 1, min: 0,  name: 'Khởi Thế',  mult: 0.25 },
    { level: 2, min: 25, name: 'Tụ Lực',    mult: 0.50 },
    { level: 3, min: 50, name: 'Thịnh Thế', mult: 0.75 },
    { level: 4, min: 80, name: 'Đỉnh Phong', mult: 1.00 },
  ];

  const FACTION_MECHANICS = {
    BL: {
      factionId: 'BL',
      factionName: 'Bắc Lương Vương Phủ',
      resourceId: 'thiet_ky_uy_the',
      resourceName: 'Thiết Kỵ Uy Thế',
      color: '#dc2626',
      startVal: 60,
      turnDelta: 6,
      passiveDesc: 'Tăng lực xung phong Thiết Kỵ (tối đa +25%), giảm phí duy trì kỵ binh (-20%).',
      powers: [
        { id: 'trieu_tap_dai_tuyet_long_ky', name: 'Triệu Tập Đại Tuyết Long Kỵ', cost: 35, desc: '+20% sĩ khí trận kế tiếp & hồi quân tinh nhuệ.' },
        { id: 'phong_toa_bien_ai', name: 'Phong Tỏa Biên Ải', cost: 25, desc: '+25 Quân Lương & miễn nhiễm hao quân mùa đông.' },
      ],
    },
    LD: {
      factionId: 'LD',
      factionName: 'Ly Dương Hoàng Triều',
      resourceId: 'de_vuong_tam_thuat',
      resourceName: 'Đế Vương Tâm Thuật',
      color: '#d97706',
      startVal: 65,
      turnDelta: 7,
      passiveDesc: 'Tăng trọng số ngoại giao (+20) và tốc độ xây Mạng Lưới Gián Điệp v65 (+25%).',
      powers: [
        { id: 'kich_chien_uy_nhiem', name: 'Kích Chiến Ủy Nhiệm (Proxy War)', cost: 40, desc: 'Khiêu khích hai phe khác đánh lẫn nhau (-45 quan hệ & khai chiến).' },
        { id: 'chieu_chi_chia_re', name: 'Chiếu Chỉ Chia Rẽ', cost: 25, desc: 'Hạ uy tín ngoại giao phe địch & tiêu hao -20 quân lương địch.' },
      ],
    },
    BM: {
      factionId: 'BM',
      factionName: 'Bắc Mãng Vương Đình',
      resourceId: 'thao_nguyen_cuong_trieu',
      resourceName: 'Thảo Nguyên Cuồng Triều',
      color: '#2563eb',
      startVal: 55,
      turnDelta: -8, // Decays when idle at peace, surges on victory/raid!
      passiveDesc: 'Tăng chiến lợi phẩm cướp phá (+30%) & sát thương xung phong (+20%); giảm -8/lượt nếu không giao chiến.',
      powers: [
        { id: 'cuop_pha_than_toc', name: 'Cướp Phá Thần Tốc', cost: 30, desc: 'Đột kích biên giới thu +750 Ngân Lượng & +20 Quân Lương.' },
        { id: 'tong_tien_cong_thao_nguyen', name: 'Tổng Tiến Công Thảo Nguyên', cost: 45, desc: '+25% tốc độ hành quân & sức phá cổng Công Thành 3D.' },
      ],
    },
    TS: {
      factionId: 'TS',
      factionName: 'Tây Sở Phục Quốc',
      resourceId: 'phuc_quoc_nghia_khi',
      resourceName: 'Phục Quốc Nghĩa Khí',
      color: '#7c3aed',
      startVal: 60,
      turnDelta: 6,
      passiveDesc: 'Tăng tỷ lệ lập liên minh (+25) và ổn định Trật Tự Công Cộng (+20%).',
      powers: [
        { id: 'thon_tinh_hoa_binh', name: 'Thôn Tính Hòa Bình', cost: 50, desc: 'Hợp nhất thành trì đồng minh không đổ máu (+1 thành & +40 Uy Danh).' },
        { id: 'hieu_trieu_hao_kiet', name: 'Hiệu Triệu Hào Kiệt', cost: 25, desc: 'Quyên góp hào phú (+400 Ngân Lượng & +15 Quân Lương).' },
      ],
    },
    WD: {
      factionId: 'WD',
      factionName: 'Võ Đang & Giang Hồ',
      resourceId: 'thien_dao_can_bang',
      resourceName: 'Thiên Đạo Cân Bằng',
      color: '#0d9488',
      startVal: 62,
      turnDelta: 5,
      passiveDesc: 'Tăng thu nhập thương mại (+25%) và Uy Tín Ngoại Giao (+20).',
      powers: [
        { id: 'dieu_dinh_hoa_binh', name: 'Điều Đình Hòa Bình', cost: 35, desc: 'Hòa giải chiến tranh & tăng +35 quan hệ với phe mục tiêu.' },
        { id: 'thai_cuc_ho_thanh', name: 'Thái Cực Hộ Thành', cost: 25, desc: '+25% phòng thủ thành trì & hồi +20 Quân Lương.' },
      ],
    },
    VD: {
      factionId: 'VD',
      factionName: 'Vũ Đế Thành (Vương Tiên Chi)',
      resourceId: 'vo_dich_kiem_y',
      resourceName: 'Vô Địch Kiếm Ý',
      color: '#b45309',
      startVal: 70,
      turnDelta: 5,
      passiveDesc: 'Tăng sức mạnh Đấu Tướng Tự Động v69 (+35%) và thưởng +30 Uy Danh mỗi trận thắng đấu tướng.',
      powers: [
        { id: 'doc_co_thach_dau', name: 'Độc Cô Thách Đấu', cost: 30, desc: '+40 Uy Danh & tăng +25% công lực Đấu Tướng Tự Động kế tiếp.' },
        { id: 'kiem_khi_tran_ap', name: 'Kiếm Khí Trấn Áp', cost: 35, desc: 'Uy hiếp quân địch trước trận (-18% sĩ khí khởi đầu của địch).' },
      ],
    },
  };

  let _activeFaction = 'BL';
  let _values = {};
  let _proxyWars = [];
  let _confederations = 0;
  let _duelAttackBonus = 0;
  let _moraleBuffNextBattle = 0;
  let _enemyMoraleDebuff = 0;
  let _prestigeEarned = 0;
  let _powerUseLog = [];
  let _mounted = false;

  function _initDefaults() {
    _values = {};
    for (const fid of Object.keys(FACTION_MECHANICS)) {
      _values[fid] = FACTION_MECHANICS[fid].startVal;
    }
  }

  function _clamp(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return 50;
    return Math.max(0, Math.min(100, Math.round(n)));
  }

  function _saveState() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          activeFaction: _activeFaction,
          values: _values,
          proxyWars: _proxyWars,
          confederations: _confederations,
          duelAttackBonus: _duelAttackBonus,
          prestigeEarned: _prestigeEarned,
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
      if (d && d.values) {
        for (const fid of Object.keys(FACTION_MECHANICS)) {
          if (Number.isFinite(d.values[fid])) _values[fid] = _clamp(d.values[fid]);
        }
      }
      if (d && FACTION_MECHANICS[d.activeFaction]) _activeFaction = d.activeFaction;
      if (Array.isArray(d.proxyWars)) _proxyWars = d.proxyWars;
      if (Number.isFinite(d.confederations)) _confederations = d.confederations;
      if (Number.isFinite(d.duelAttackBonus)) _duelAttackBonus = d.duelAttackBonus;
      if (Number.isFinite(d.prestigeEarned)) _prestigeEarned = d.prestigeEarned;
    } catch (_) {}
  }

  function setActiveFaction(factionId) {
    if (!FACTION_MECHANICS[factionId]) return false;
    _activeFaction = factionId;
    _saveState();
    renderHudBar();
    return true;
  }

  function getResource(factionId = _activeFaction) {
    if (!FACTION_MECHANICS[factionId]) return 0;
    if (!Number.isFinite(_values[factionId])) _values[factionId] = FACTION_MECHANICS[factionId].startVal;
    return _values[factionId];
  }

  function addResource(factionId, delta) {
    if (!FACTION_MECHANICS[factionId]) return false;
    _values[factionId] = _clamp(getResource(factionId) + Number(delta || 0));
    _saveState();
    renderHudBar();
    return _values[factionId];
  }

  function getTierInfo(factionId = _activeFaction) {
    const val = getResource(factionId);
    let tier = TIERS[0];
    for (const t of TIERS) {
      if (val >= t.min) tier = t;
    }
    return Object.assign({ value: val }, tier);
  }

  function advanceTurn(didFightMap = {}) {
    for (const fid of Object.keys(FACTION_MECHANICS)) {
      const cfg = FACTION_MECHANICS[fid];
      const fought = Boolean(didFightMap[fid]);
      // Bac Mang surges +14 if fought, decays -8 if idle
      const delta = (fid === 'BM' && fought) ? 14 : cfg.turnDelta;
      _values[fid] = _clamp(getResource(fid) + delta);
    }
    _saveState();
    renderHudBar();
    return Object.assign({}, _values);
  }

  function usePower(factionId, powerId, opts = {}) {
    const cfg = FACTION_MECHANICS[factionId];
    if (!cfg) return { ok: false, reason: 'invalid_faction' };
    const power = cfg.powers.find((p) => p.id === powerId);
    if (!power) return { ok: false, reason: 'invalid_power' };

    const cur = getResource(factionId);
    if (cur < power.cost) return { ok: false, reason: 'insufficient_resource', current: cur, required: power.cost };

    _values[factionId] = _clamp(cur - power.cost);
    const result = { ok: true, factionId, powerId, remaining: _values[factionId], effect: '' };

    if (powerId === 'trieu_tap_dai_tuyet_long_ky') {
      _moraleBuffNextBattle += 20;
      result.effect = '+20% sĩ khí trận kế tiếp (Đại Tuyết Long Kỵ)';
    } else if (powerId === 'phong_toa_bien_ai') {
      result.suppliesAdded = 25;
      result.effect = '+25 Quân Lương & miễn nhiễm hao quân mùa đông';
    } else if (powerId === 'kich_chien_uy_nhiem') {
      const a = opts.targetA || 'BM';
      const b = opts.targetB || 'TS';
      const pw = { instigator: factionId, targetA: a, targetB: b, relationPenalty: -45, active: true };
      _proxyWars.push(pw);
      result.proxyWar = pw;
      result.effect = `Kích chiến ủy nhiệm thành công: ${a} vs ${b} (-45 quan hệ)`;
    } else if (powerId === 'chieu_chi_chia_re') {
      result.enemySupplyDrain = -20;
      result.effect = 'Hạ uy tín & tiêu hao -20 quân lương địch';
    } else if (powerId === 'cuop_pha_than_toc') {
      if (typeof Campaign !== 'undefined' && Campaign && Number.isFinite(Campaign.gold)) Campaign.gold += 750;
      result.goldAdded = 750;
      result.effect = '+750 Ngân Lượng & +20 Quân Lương cướp phá';
    } else if (powerId === 'tong_tien_cong_thao_nguyen') {
      result.siegeBonus = 25;
      result.effect = '+25% tốc độ hành quân & sức phá cổng Công Thành';
    } else if (powerId === 'thon_tinh_hoa_binh') {
      _confederations += 1;
      _prestigeEarned += 40;
      result.confederations = _confederations;
      result.prestigeAdded = 40;
      result.effect = 'Thôn tính hòa bình thành công (+1 lãnh thổ, +40 Uy Danh)';
    } else if (powerId === 'hieu_trieu_hao_kiet') {
      if (typeof Campaign !== 'undefined' && Campaign && Number.isFinite(Campaign.gold)) Campaign.gold += 400;
      result.goldAdded = 400;
      result.effect = '+400 Ngân Lượng & +15 Quân Lương hào kiệt';
    } else if (powerId === 'dieu_dinh_hoa_binh') {
      result.relationGain = 35;
      result.effect = 'Điều đình hòa bình (+35 quan hệ ngoại giao)';
    } else if (powerId === 'thai_cuc_ho_thanh') {
      result.defenseBonus = 25;
      result.effect = '+25% phòng thủ thành trì & hồi +20 Quân Lương';
    } else if (powerId === 'doc_co_thach_dau') {
      _duelAttackBonus += 25;
      _prestigeEarned += 40;
      result.duelAttackBonus = _duelAttackBonus;
      result.prestigeAdded = 40;
      result.effect = '+40 Uy Danh & +25% công lực Đấu Tướng Tự Động';
    } else if (powerId === 'kiem_khi_tran_ap') {
      _enemyMoraleDebuff += 18;
      result.enemyMoraleDebuff = _enemyMoraleDebuff;
      result.effect = 'Uy hiếp địch quân (-18% sĩ khí khởi đầu)';
    }

    _powerUseLog.push({ factionId, powerId, effect: result.effect });
    if (typeof TW3KDynamicAudioV70 !== 'undefined') {
      try { TW3KDynamicAudioV70.playSfx('jade_seal'); } catch (_) {}
    }

    _saveState();
    renderHudBar();
    return result;
  }

  function renderHudBar() {
    if (typeof document === 'undefined') return;
    const host = document.getElementById('tw3kV73FactionMechanicBar');
    if (!host) return;

    const cfg = FACTION_MECHANICS[_activeFaction];
    const tier = getTierInfo(_activeFaction);
    const cur = tier.value;

    const powerBtns = cfg.powers.map((p) =>
      `<button type="button" class="tw3k-v73-pbtn" data-v73-power="${p.id}" ${cur < p.cost ? 'disabled' : ''} title="${p.desc}">⚡ ${p.name} (-${p.cost})</button>`
    ).join('');

    const facTabs = Object.keys(FACTION_MECHANICS).map((fid) =>
      `<button type="button" class="tw3k-v73-ftab ${fid === _activeFaction ? 'active' : ''}" data-v73-fac="${fid}">${fid}</button>`
    ).join('');

    host.innerHTML = `
      <div class="tw3k-v73-bar">
        <div class="tw3k-v73-head">
          <span class="tw3k-v73-title">👑 ${cfg.factionName} · ${cfg.resourceName}: <strong>${cur}/100</strong></span>
          <span class="tw3k-v73-tier">Bậc ${tier.level}: ${tier.name}</span>
          <div class="tw3k-v73-ftabs">${facTabs}</div>
        </div>
        <div class="tw3k-v73-meter"><div class="tw3k-v73-fill" style="width:${cur}%;background:${cfg.color}"></div></div>
        <div class="tw3k-v73-actions">${powerBtns}</div>
      </div>
    `;
    host.classList.remove('hidden');

    if (typeof host.querySelectorAll === 'function') {
      host.querySelectorAll('[data-v73-fac]').forEach((b) => { b.onclick = () => setActiveFaction(b.dataset.v73Fac); });
      host.querySelectorAll('[data-v73-power]').forEach((b) => { b.onclick = () => usePower(_activeFaction, b.dataset.v73Power); });
    }
  }

  function resetAll() {
    _initDefaults();
    _proxyWars = [];
    _confederations = 0;
    _duelAttackBonus = 0;
    _moraleBuffNextBattle = 0;
    _enemyMoraleDebuff = 0;
    _prestigeEarned = 0;
    _powerUseLog = [];
    _saveState();
    renderHudBar();
    return true;
  }

  function getTelemetry() {
    return {
      version: '73.0',
      factionCount: Object.keys(FACTION_MECHANICS).length,
      totalPowers: Object.values(FACTION_MECHANICS).reduce((s, f) => s + f.powers.length, 0),
      activeFaction: _activeFaction,
      activeValue: getResource(_activeFaction),
      activeTier: getTierInfo(_activeFaction).name,
      proxyWarsCount: _proxyWars.length,
      confederations: _confederations,
      duelAttackBonus: _duelAttackBonus,
      prestigeEarned: _prestigeEarned,
      powersUsed: _powerUseLog.length,
    };
  }

  function mount() {
    if (_mounted) return;
    _mounted = true;
    _initDefaults();
    _loadState();
    renderHudBar();
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
      try { mount(); } catch (_) {}
    });
  }

  return {
    reloadFromStorage() { try { _loadState(); return true; } catch (_) { return false; } },
    version: '73.0',
    TIERS,
    FACTION_MECHANICS,
    mount,
    setActiveFaction,
    getResource,
    addResource,
    getTierInfo,
    advanceTurn,
    usePower,
    renderHudBar,
    resetAll,
    getTelemetry,
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KFactionMechanicsV73 = TW3KFactionMechanicsV73;
}
