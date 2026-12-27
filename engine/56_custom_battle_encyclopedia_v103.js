/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 103 (v103.0)
 * Custom Battle Builder (Free Skirmish Setup + 4 Historical Dream-Match Presets)
 * & Full Encyclopedia (201 Generals, 120 Ancillaries, 24 Elite Units, 8 Formations, 7 Battlefields)
 * Hard Rule: MICRO_ALLOWED = false
 * ============================================================================ */

const TW3KCustomBattleEncyclopediaV103 = (() => {
  'use strict';

  const VERSION = '103.0.0';
  const MICRO_ALLOWED = false;
  const DEFAULT_BUDGET = 6000;

  const UNIT_COSTS_V103 = {
    infantry:  650,
    spear:     700,
    archer:    750,
    heavy_cav: 1100,
    siege:     1200
  };

  const CUSTOM_PRESETS_4_V103 = {
    culocdo_clash: {
      id: 'culocdo_clash',
      name: 'Đại Chiến Cự Lộc Độ (Bắc Lương vs Bắc Mãng)',
      playerFaction: 'BL',
      enemyFaction: 'BM',
      battlefieldId: 'beimang_snowfield',
      weather: 'snow',
      nightBattle: false,
      battleMode: 'romance',
      playerFormation: 'wedge_cavalry',
      enemyFormation: 'ngulan',
      blSquads: [
        { id: 'cb_bl1', name: 'Đại Tuyết Long Kỵ', type: 'heavy_cav', general: 'tu_phuong_nien', gambit: 'charge' },
        { id: 'cb_bl2', name: 'Bắc Lương Thiết Kỵ', type: 'heavy_cav', general: 'vien_ta_tong', gambit: 'flank' },
        { id: 'cb_bl3', name: 'Trọng Giáp Trường Thương', type: 'spear', general: 'tru_loc_son', gambit: 'hold' },
        { id: 'cb_bl4', name: 'Liên Châu Nỏ Thủ', type: 'archer', general: 'tu_vi_hung', gambit: 'hold' }
      ],
      bmSquads: [
        { id: 'cb_bm1', name: 'Bắc Mãng Hắc Kỵ', type: 'heavy_cav', general: 'thac_bat_bo_tat', gambit: 'charge' },
        { id: 'cb_bm2', name: 'Thảo Nguyên Lang Kỵ', type: 'heavy_cav', general: 'ho_lac_khoi', gambit: 'flank' },
        { id: 'cb_bm3', name: 'Thiết Bích Bộ Binh', type: 'infantry', general: 'dong_trac', gambit: 'hold' },
        { id: 'cb_bm4', name: 'Cung Kỵ Thảo Nguyên', type: 'archer', general: 'bac_mang_quoc_su', gambit: 'hold' }
      ]
    },
    wudicheng_legends: {
      id: 'wudicheng_legends',
      name: 'Võ Đế Thành Đỉnh Phong Kiếm Quyết',
      playerFaction: 'BL',
      enemyFaction: 'VD',
      battlefieldId: 'wudicheng_coast',
      weather: 'clear',
      nightBattle: false,
      battleMode: 'romance',
      playerFormation: 'nhanhanh',
      enemyFormation: 'phuongvien',
      blSquads: [
        { id: 'cb_bl1', name: 'Kiếm Thần Hộ Vệ', type: 'infantry', general: 'ly_thuan_cuong', gambit: 'duel_seek' },
        { id: 'cb_bl2', name: 'Đào Hoa Phi Kiếm Đội', type: 'archer', general: 'dang_thai_a', gambit: 'hold' },
        { id: 'cb_bl3', name: 'Xuân Lôi Song Đao Kỵ', type: 'heavy_cav', general: 'nam_cung_pho_xa', gambit: 'flank' }
      ],
      bmSquads: [
        { id: 'cb_bm1', name: 'Võ Đế Thành Thiết Vệ', type: 'infantry', general: 'vuong_tien_chi', gambit: 'duel_seek' },
        { id: 'cb_bm2', name: 'Đông Hải Trường Thương', type: 'spear', general: 'vu_tan_lang', gambit: 'hold' },
        { id: 'cb_bm3', name: 'Hải Ngạn Cung Thủ', type: 'archer', general: 'lau_hoang', gambit: 'hold' }
      ]
    },
    guangling_ambush: {
      id: 'guangling_ambush',
      name: 'Quảng Lăng Giang Hỏa Tiễn Phục Kích',
      playerFaction: 'TS',
      enemyFaction: 'LD',
      battlefieldId: 'guangling_river',
      weather: 'clear',
      nightBattle: true,
      battleMode: 'records',
      playerFormation: 'loose_skirmish',
      enemyFormation: 'turtle_shield',
      blSquads: [
        { id: 'cb_bl1', name: 'Đại Kích Quân Tây Sở', type: 'spear', general: 'tao_truong_khanh', gambit: 'hold' },
        { id: 'cb_bl2', name: 'Hỏa Tiễn Thủy Quân', type: 'archer', general: 'khuong_ne', gambit: 'hunt_ranged' },
        { id: 'cb_bl3', name: 'Phục Kích Khinh Kỵ', type: 'heavy_cav', general: 'luu_tung_dao', gambit: 'flank' }
      ],
      bmSquads: [
        { id: 'cb_bm1', name: 'Ly Dương Ngự Lâm Quân', type: 'infantry', general: 'co_kiem_duong', gambit: 'hold' },
        { id: 'cb_bm2', name: 'Thần Cơ Nỏ Triều Đình', type: 'archer', general: 'han_dieu_tu', gambit: 'hold' },
        { id: 'cb_bm3', name: 'Cấm Quân Thiết Kỵ', type: 'heavy_cav', general: 'nguy_thuc_duong', gambit: 'charge' }
      ]
    },
    night_forest_raid: {
      id: 'night_forest_raid',
      name: 'Dạ Chiến Rừng Sâu • Bạch Y Binh Tiên',
      playerFaction: 'BL',
      enemyFaction: 'LD',
      battlefieldId: 'night_forest_ambush',
      weather: 'clear',
      nightBattle: true,
      battleMode: 'romance',
      playerFormation: 'spear_wall',
      enemyFormation: 'truongxa',
      blSquads: [
        { id: 'cb_bl1', name: 'Bạch Y Thương Đội', type: 'spear', general: 'tran_chi_bao', gambit: 'hold' },
        { id: 'cb_bl2', name: 'Bắc Lương Tử Sĩ', type: 'infantry', general: 'tu_yen_binh', gambit: 'ambush' },
        { id: 'cb_bl3', name: 'Phượng Tự Doanh Kỵ', type: 'heavy_cav', general: 'te_duong_quoc', gambit: 'flank' }
      ],
      bmSquads: [
        { id: 'cb_bm1', name: 'Trung Nguyên Bộ Quân', type: 'infantry', general: 'lu_bach_khiet', gambit: 'charge' },
        { id: 'cb_bm2', name: 'Quảng Lăng Nỏ Binh', type: 'archer', general: 'truong_cu_loc', gambit: 'hold' },
        { id: 'cb_bm3', name: 'Thái An Thiết Kỵ', type: 'heavy_cav', general: 'trieu_tuan', gambit: 'charge' }
      ]
    }
  };

  const state = {
    mounted: false,
    activeConfig: null,
    customBattlesLaunched: 0,
    encyclopediaSearches: 0,
    panelOpen: false,
    activeCategory: 'generals',
    searchQuery: '',
    escBound: false
  };

  function normalizeVi(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .trim();
  }

  function calculateArmyCost(squads) {
    if (!Array.isArray(squads)) return 0;
    return squads.reduce((sum, sq) => sum + (UNIT_COSTS_V103[sq.type] || 700), 0);
  }

  function validateCustomConfig(cfg) {
    if (!cfg || typeof cfg !== 'object') return { valid: false, reason: 'EMPTY_CONFIG' };
    const bl = Array.isArray(cfg.blSquads) ? cfg.blSquads : [];
    const bm = Array.isArray(cfg.bmSquads) ? cfg.bmSquads : [];
    if (bl.length < 1 || bl.length > 6 || bm.length < 1 || bm.length > 6) {
      return { valid: false, reason: 'SQUAD_COUNT_OUT_OF_RANGE' };
    }
    const budget = cfg.budgetMax || DEFAULT_BUDGET;
    const blCost = calculateArmyCost(bl);
    const bmCost = calculateArmyCost(bm);
    if (blCost > budget || bmCost > budget) {
      return { valid: false, reason: 'BUDGET_EXCEEDED', blCost, bmCost, budget };
    }
    return { valid: true, blCost, bmCost, budget };
  }

  function launchCustomBattle(presetIdOrConfig) {
    const cfg = typeof presetIdOrConfig === 'string'
      ? CUSTOM_PRESETS_4_V103[presetIdOrConfig]
      : presetIdOrConfig;
    const val = validateCustomConfig(cfg);
    if (!val.valid) return { ok: false, ...val };

    const W = typeof FIELD_W !== 'undefined' ? FIELD_W : 1120;
    const H = typeof FIELD_H !== 'undefined' ? FIELD_H : 620;

    const blSquads = cfg.blSquads.map((sq, idx) => ({
      ...sq,
      rx: sq.rx ?? 0.24,
      ry: sq.ry ?? Number((0.18 + (idx / Math.max(1, cfg.blSquads.length - 1 || 1)) * 0.64).toFixed(3))
    }));
    const bmSquads = cfg.bmSquads.map((sq, idx) => ({
      ...sq,
      rx: sq.rx ?? 0.76,
      ry: sq.ry ?? Number((0.18 + (idx / Math.max(1, cfg.bmSquads.length - 1 || 1)) * 0.64).toFixed(3))
    }));

    if (typeof window !== 'undefined' && window.TW3KFormationsOrdersV99?.applyFormationLayout) {
      window.TW3KFormationsOrdersV99.applyFormationLayout(blSquads, cfg.playerFormation || 'nhanhanh', W, H);
    }

    let battleState = null;
    if (typeof createBattleState === 'function') {
      battleState = createBattleState({
        seed: cfg.seed || 1032026,
        weather: cfg.weather || 'clear',
        nightBattle: Boolean(cfg.nightBattle),
        battleMode: cfg.battleMode || 'romance',
        formationId: cfg.playerFormation || 'nhanhanh',
        terrains: [],
        blSquads,
        bmSquads
      });
      if (typeof window !== 'undefined' && window.TW3KFormationsOrdersV99?.applyPreBattleConfigToBattleState) {
        window.TW3KFormationsOrdersV99.applyPreBattleConfigToBattleState(battleState, {
          formationId: cfg.playerFormation || 'nhanhanh',
          enemyFormationId: cfg.enemyFormation || 'ngulan'
        });
      }
      if (typeof window !== 'undefined' && window.TW3KCinematicDuelOathswornV100?.applyOathswornProximityAura) {
        window.TW3KCinematicDuelOathswornV100.applyOathswornProximityAura(battleState);
      }
    }

    let ambient = null;
    if (typeof window !== 'undefined' && window.TW3KAudioExpansionV102?.playAmbient) {
      const aRes = window.TW3KAudioExpansionV102.playAmbient({
        isNight: Boolean(cfg.nightBattle),
        terrain: cfg.battlefieldId === 'guangling_river' ? 'river' : cfg.battlefieldId === 'wudicheng_coast' ? 'coast' : cfg.weather === 'snow' ? 'snow' : 'plain'
      });
      if (aRes.ok) ambient = aRes.ambient;
    }

    state.activeConfig = cfg;
    state.customBattlesLaunched++;

    return {
      ok: true,
      microAllowed: MICRO_ALLOWED,
      blCost: val.blCost,
      bmCost: val.bmCost,
      battlefieldId: cfg.battlefieldId || 'central_plains',
      ambientId: ambient ? ambient.id : null,
      battleState
    };
  }

  function getEncyclopediaCounts() {
    const generals = (typeof GENERALS !== 'undefined' && GENERALS)
      ? Object.keys(GENERALS).filter((k) => k !== 'none').length
      : 0;
    const ancillaries = (typeof ANCILLARIES !== 'undefined' && ANCILLARIES)
      ? Object.keys(ANCILLARIES).length
      : 0;
    const units = (typeof ELITE_UNITS_24 !== 'undefined' && ELITE_UNITS_24)
      ? Object.keys(ELITE_UNITS_24).length
      : 0;
    const formations = (typeof window !== 'undefined' && window.TW3KFormationsOrdersV99?.PRE_BATTLE_FORMATIONS_8_V99)
      ? Object.keys(window.TW3KFormationsOrdersV99.PRE_BATTLE_FORMATIONS_8_V99).length
      : 0;
    const battlefields = (typeof window !== 'undefined' && window.TW3KEventsBattlefieldsV98?.BATTLEFIELDS_7_V98)
      ? Object.keys(window.TW3KEventsBattlefieldsV98.BATTLEFIELDS_7_V98).length
      : 0;
    return { generals, ancillaries, units, formations, battlefields };
  }

  function searchEncyclopedia(category, query = '', filters = {}) {
    state.encyclopediaSearches++;
    const q = normalizeVi(query);
    let items = [];

    if (category === 'generals' && typeof GENERALS !== 'undefined' && GENERALS) {
      items = Object.entries(GENERALS)
        .filter(([id]) => id !== 'none')
        .map(([id, g]) => ({ id, ...g }));
      if (filters.tier) items = items.filter((g) => g.tier === filters.tier);
      if (filters.faction) items = items.filter((g) => g.faction === filters.faction);
      if (filters.wxClass) items = items.filter((g) => g.wxClass === filters.wxClass);
    } else if (category === 'ancillaries' && typeof ANCILLARIES !== 'undefined' && ANCILLARIES) {
      items = Object.entries(ANCILLARIES).map(([id, a]) => ({ id, ...a }));
      if (filters.slot) items = items.filter((a) => a.slot === filters.slot);
      if (filters.rarity) items = items.filter((a) => a.rarity === filters.rarity);
    } else if (category === 'units' && typeof ELITE_UNITS_24 !== 'undefined' && ELITE_UNITS_24) {
      items = Object.entries(ELITE_UNITS_24).map(([id, u]) => ({ id, ...u }));
      if (filters.type) items = items.filter((u) => u.type === filters.type || u.baseType === filters.type);
    } else if (category === 'formations' && typeof window !== 'undefined' && window.TW3KFormationsOrdersV99?.PRE_BATTLE_FORMATIONS_8_V99) {
      items = Object.values(window.TW3KFormationsOrdersV99.PRE_BATTLE_FORMATIONS_8_V99);
    } else if (category === 'battlefields' && typeof window !== 'undefined' && window.TW3KEventsBattlefieldsV98?.BATTLEFIELDS_7_V98) {
      items = Object.values(window.TW3KEventsBattlefieldsV98.BATTLEFIELDS_7_V98);
    }

    if (q) {
      items = items.filter((it) => {
        const hay = normalizeVi(`${it.id || ''} ${it.name || ''} ${it.title || ''} ${it.bio || ''} ${it.desc || ''} ${it.trait || ''}`);
        return hay.includes(q);
      });
    }

    return {
      ok: true,
      category,
      query,
      total: items.length,
      results: items
    };
  }

  function renderEncyclopediaHtml(category = 'generals', query = '') {
    const counts = getEncyclopediaCounts();
    const res = searchEncyclopedia(category, query);
    const preview = res.results.slice(0, 12).map((it) => `
      <div class="p-2.5 rounded bg-[#1b110d] border border-[#5a3b2c]">
        <div class="font-bold text-[#f3d285] text-sm">${it.name || it.id}</div>
        <div class="text-[11px] text-[#cbb89d]">${it.title || it.rarity || it.type || it.terrain || ''}</div>
        <div class="text-[11px] text-[#a7957e] mt-1">${it.bio || it.desc || it.bonus || ''}</div>
      </div>`).join('');

    return `<div class="max-w-5xl w-full bg-[#120b09] border-2 border-[#d4af37] rounded-lg p-5 text-[#f2e6d0] shadow-2xl">
      <div class="flex items-center justify-between border-b border-[#5a3b2c] pb-3 mb-3">
        <div>
          <h3 class="text-lg font-bold text-[#f3d285]">📚 Bách Khoa Toàn Thư Tuyết Trung</h3>
          <div class="text-xs text-[#cbb89d]">${counts.generals} Danh Tướng • ${counts.ancillaries} Bảo Vật • ${counts.units} Tinh Binh • ${counts.formations} Trận Pháp • ${counts.battlefields} Chiến Trường</div>
        </div>
        <span class="px-2 py-1 rounded bg-[#2a1812] border border-[#d4af37] text-xs text-[#f3d285]">Tìm thấy: ${res.total}</span>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">${preview}</div>
    </div>`;
  }

  const ENCYCLOPEDIA_TABS_VN = [
    { id: 'generals', label: 'Danh Tướng' },
    { id: 'ancillaries', label: 'Bảo Vật' },
    { id: 'units', label: 'Tinh Binh' },
    { id: 'formations', label: 'Trận Pháp' },
    { id: 'battlefields', label: 'Chiến Trường' }
  ];

  function hasDom() {
    return typeof document !== 'undefined' && document.body && typeof document.createElement === 'function';
  }

  function updatePanelResults() {
    if (!hasDom()) return;
    const host = document.getElementById('v103ContentHost');
    if (host) {
      host.innerHTML = renderEncyclopediaHtml(state.activeCategory, state.searchQuery);
    }
    const modal = document.getElementById('tw3kV103CustomEncyclopediaModal');
    if (modal) {
      modal.querySelectorAll('[data-v103-cat]').forEach((btn) => {
        const isActive = btn.dataset.v103Cat === state.activeCategory;
        btn.style.background = isActive ? 'linear-gradient(180deg, #7f1d1d, #561313)' : 'rgba(34, 24, 17, 0.92)';
        btn.style.borderColor = isActive ? '#e6be6c' : 'rgba(196, 155, 82, 0.34)';
        btn.style.color = isActive ? '#fff5dc' : '#d8c5a3';
      });
    }
  }

  function ensureEncyclopediaModal() {
    if (!hasDom()) return null;
    let modal = document.getElementById('tw3kV103CustomEncyclopediaModal');
    if (modal && modal.querySelector && modal.querySelector('#v103ContentHost')) {
      return modal;
    }

    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'tw3kV103CustomEncyclopediaModal';
      document.body.appendChild(modal);
    }
    modal.classList && modal.classList.remove('hidden');
    modal.style.cssText = 'display:none;position:fixed;inset:0;z-index:9960;background:rgba(8,6,5,0.84);backdrop-filter:blur(4px);align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,sans-serif;color:#f2e4c7;';

    const tabsHtml = ENCYCLOPEDIA_TABS_VN.map((t) =>
      `<button type="button" data-v103-cat="${t.id}" style="padding:6px 12px;border-radius:5px;border:1px solid rgba(196,155,82,0.34);background:rgba(34,24,17,0.92);color:#d8c5a3;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;">${t.label}</button>`
    ).join('');

    modal.innerHTML = `
      <div role="dialog" aria-label="Bách Khoa Toàn Thư" style="width:980px;max-width:96vw;max-height:88vh;display:flex;flex-direction:column;gap:12px;background:linear-gradient(180deg,#1a130e,#0f0b08);border:1.5px solid rgba(212,175,100,0.58);border-radius:10px;padding:16px 18px;box-shadow:0 20px 60px rgba(0,0,0,0.82);overflow:hidden;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid rgba(196,155,82,0.28);padding-bottom:10px;">
          <div style="font-family:'Noto Serif',Georgia,serif;font-size:18px;font-weight:800;color:#f7e6c2;">Bách Khoa Toàn Thư Tuyết Trung</div>
          <button type="button" id="v103CloseBtn" style="padding:5px 12px;border-radius:5px;border:1px solid rgba(196,155,82,0.45);background:rgba(54,28,22,0.92);color:#f5e5c4;font-size:12px;font-weight:700;cursor:pointer;">✕ Đóng</button>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">${tabsHtml}</div>
          <input id="v103SearchInput" type="search" placeholder="Tìm danh tướng, bảo vật, tinh binh..." style="flex:1;min-width:220px;max-width:340px;padding:7px 11px;border-radius:5px;border:1px solid rgba(196,155,82,0.42);background:rgba(15,11,8,0.94);color:#f5e8cc;font-size:12px;outline:none;" />
        </div>
        <div id="v103ContentHost" style="flex:1;min-height:0;overflow-y:auto;padding-right:4px;"></div>
      </div>
    `;

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closePanel();
    });
    const closeBtn = document.getElementById('v103CloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', () => closePanel());

    modal.querySelectorAll('[data-v103-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeCategory = btn.dataset.v103Cat || 'generals';
        updatePanelResults();
      });
    });

    const searchInput = document.getElementById('v103SearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        state.searchQuery = searchInput.value || '';
        updatePanelResults();
      });
    }

    if (!state.escBound) {
      state.escBound = true;
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && state.panelOpen) {
          closePanel();
        }
      });
    }

    return modal;
  }

  function openPanel(tab = 'encyclopedia') {
    const validCats = ENCYCLOPEDIA_TABS_VN.map((t) => t.id);
    if (validCats.includes(tab)) state.activeCategory = tab;
    else if (!validCats.includes(state.activeCategory)) state.activeCategory = 'generals';

    state.panelOpen = true;
    const modal = ensureEncyclopediaModal();
    if (modal) {
      modal.classList && modal.classList.remove('hidden');
      modal.style.display = 'flex';
      const searchInput = document.getElementById('v103SearchInput');
      if (searchInput) searchInput.value = state.searchQuery;
      updatePanelResults();
    }
    return { ok: true, open: true, category: state.activeCategory };
  }

  function closePanel() {
    state.panelOpen = false;
    if (hasDom()) {
      const modal = document.getElementById('tw3kV103CustomEncyclopediaModal');
      if (modal) {
        modal.style.display = 'none';
        modal.classList && modal.classList.add('hidden');
      }
    }
    return { ok: true, open: false };
  }

  function mount() {
    if (state.mounted) return { ok: true, alreadyMounted: true };
    state.mounted = true;
    return {
      ok: true,
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      presetsCount: Object.keys(CUSTOM_PRESETS_4_V103).length,
      counts: getEncyclopediaCounts()
    };
  }

  function getTelemetry() {
    return {
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      mounted: state.mounted,
      totalPresets: Object.keys(CUSTOM_PRESETS_4_V103).length,
      customBattlesLaunched: state.customBattlesLaunched,
      encyclopediaSearches: state.encyclopediaSearches,
      counts: getEncyclopediaCounts()
    };
  }

  const api = {
    VERSION,
    MICRO_ALLOWED,
    DEFAULT_BUDGET,
    UNIT_COSTS_V103,
    CUSTOM_PRESETS_4_V103,
    mount,
    calculateArmyCost,
    validateCustomConfig,
    launchCustomBattle,
    getEncyclopediaCounts,
    searchEncyclopedia,
    renderEncyclopediaHtml,
    openPanel,
    closePanel,
    getTelemetry
  };

  if (typeof window !== 'undefined') {
    window.TW3KCustomBattleEncyclopediaV103 = api;
  }

  return api;
})();
