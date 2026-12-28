// =========================================================================
// PHASE 64 (v64.0): 2K FACTION SELECT SCREEN, 5 ARMY STANCES &
// PER-ARMY MILITARY SUPPLIES (0-100) LOGISTICS SYSTEM
// Strictly Grand Strategy + Tactical Auto-Battler (MICRO_ALLOWED = false)
// =========================================================================

const TW3KStrategyV64 = (function createStrategyV64() {
  const VERSION = '64.0';

  const FACTIONS_V64 = [
    {
      id: 'BL',
      engineFactionId: 'BL',
      name: 'Bắc Lương Vương Phủ',
      shortName: 'Bắc Lương',
      seal: '涼',
      color: '#b91c1c',
      leaderName: 'Từ Phượng Niên',
      leaderTitle: 'Bắc Lương Thế Tử • Tam Thập Vạn Thiết Kỵ',
      portrait: './assets/portraits/xu_fengnian_full.webp',
      difficulty: 'Trung Bình',
      region: 'Tây Bắc — Lăng Châu',
      mapPos: { x: 18, y: 42 },
      quote: 'Bắc Lương khổ hàn giáp thiên hạ, ba mươi vạn thiết kỵ chưa từng lùi bước!',
      mechanics: [
        'Bắc Lương Thiết Kỵ: Kỵ binh nặng +15% xung kích và giảm 20% hao lương mùa Đông.',
        'Khí Vận Vương Phủ: +10% tốc độ hồi phục quân đoàn đóng tại Tây Bắc.'
      ],
      signatureUnits: ['Đại Tuyết Long Kỵ (Kỵ Binh Siêu Nặng)', 'Bắc Lương Trọng Đao Vệ (Bộ Binh Thiết Giáp)']
    },
    {
      id: 'BM',
      engineFactionId: 'BM',
      name: 'Bắc Mãng Vương Đình',
      shortName: 'Bắc Mãng',
      seal: '莽',
      color: '#1d4ed8',
      leaderName: 'Thác Bạt Bồ Tát',
      leaderTitle: 'Quân Thần Bắc Mãng • Vô Địch Thảo Nguyên',
      portrait: './assets/portraits/tuoba_bodhisattva_full.webp',
      difficulty: 'Dễ',
      region: 'Thảo Nguyên Bắc Cương',
      mapPos: { x: 74, y: 18 },
      quote: 'Móng ngựa Bắc Mãng đạp tới đâu, đất trời Trung Nguyên phải đổi chủ tới đó.',
      mechanics: [
        'Cướp Lương Thảo Nguyên: Thế Cướp Lương thu thêm +25% Bạc và +5 Quân lương.',
        'Đại Quân Nam Hạ: Khởi đầu quân số đông đảo và tốc độ hành quân +10%.'
      ],
      signatureUnits: ['Đổng Gia Thiết Kỵ (Xung Phong)', 'Bắc Mãng Xạ Điêu Cung Kỵ (Kỵ Cung)']
    },
    {
      id: 'LD',
      engineFactionId: 'LD',
      name: 'Ly Dương Hoàng Triều',
      shortName: 'Ly Dương',
      seal: '離',
      color: '#b45309',
      leaderName: 'Cố Kiếm Đường',
      leaderTitle: 'Binh Thánh Xuân Thu • Trụ Quốc Đại Tướng Quân',
      portrait: './assets/portraits/cavalry_warlord_full.webp',
      difficulty: 'Trung Bình',
      region: 'Trung Nguyên — Thái An Thành',
      mapPos: { x: 58, y: 48 },
      quote: 'Thiên hạ chín châu quy về một mối, hoàng uy Ly Dương không dung phản nghịch.',
      mechanics: [
        'Quốc Khố Hoàng Triều: +20% thu thuế ngân khố và +15% uy tín ngoại giao.',
        'Cấm Vệ Trung Nguyên: Lính bộ binh & nỏ thủ tăng +10% phòng thủ thành trì.'
      ],
      signatureUnits: ['Thái An Cấm Vệ Quân (Bộ Binh Tinh Nhuệ)', 'Thần Cơ Nỏ Thủ (Xạ Thủ Công Thành)']
    },
    {
      id: 'TS',
      engineFactionId: 'TS',
      name: 'Tây Sở Phục Quốc',
      shortName: 'Tây Sở',
      seal: '楚',
      color: '#0f766e',
      leaderName: 'Tào Trường Khanh',
      leaderTitle: 'Thanh Y Nho Thánh • Độc Chiếm Bát Đẩu Phong Lưu',
      portrait: './assets/portraits/cao_changqing_full.webp',
      difficulty: 'Khó',
      region: 'Giang Hoài — Tây Sở Cố Đô',
      mapPos: { x: 52, y: 70 },
      quote: 'Đại Sở tuy mất, văn mạch vẫn còn; một áo xanh này đủ khuấy động càn khôn.',
      mechanics: [
        'Nho Thánh Mưu Lược: Mọi quân đoàn có tướng Thủy giảm thêm 10% tiêu hao tiếp vận.',
        'Phục Quốc Chi Tâm: +18% sĩ khí khi chiến đấu ở thế bị áp đảo quân số.'
      ],
      signatureUnits: ['Tây Sở Đại Kích Quân (Trường Kích)', 'Thanh Y Nho Vệ (Bộ Binh Sĩ Khí Cao)']
    },
    {
      id: 'WD',
      engineFactionId: 'LD',
      name: 'Vũ Đế Thành',
      shortName: 'Vũ Đế Thành',
      seal: '武',
      color: '#475569',
      leaderName: 'Vương Tiên Chi',
      leaderTitle: 'Thiên Hạ Đệ Nhị • Trấn Thủ Đông Hải 60 Năm',
      portrait: './assets/portraits/wang_xianzhi_full.webp',
      difficulty: 'Rất Khó',
      region: 'Đông Hải — Vũ Đế Thành',
      mapPos: { x: 86, y: 54 },
      quote: 'Lão phu trấn Vũ Đế Thành sáu mươi năm, kẻ muốn xưng thiên hạ đệ nhất cứ bước qua!',
      mechanics: [
        'Vô Địch Đông Hải: Chủ tướng hưởng +20% công thủ trong Đấu Tướng & Auto-Battler.',
        'Tinh Binh Độc Thành: Ít thành nhưng ngân khố khởi đầu +300 Bạc và sĩ khí bất khuất.'
      ],
      signatureUnits: ['Đông Hải Vũ Vệ (Tinh Binh Cận Chiến)', 'Thủy Sư Nỏ Thủ (Xạ Thủ Duyên Hải)']
    },
    {
      id: 'VD',
      engineFactionId: 'TS',
      name: 'Võ Đang Sơn',
      shortName: 'Võ Đang',
      seal: '道',
      color: '#047857',
      leaderName: 'Hồng Tẩy Tượng',
      leaderTitle: 'Lữ Tổ Chuyển Thế • Ngũ Bách Niên Đạo Gia Nhất Nhân',
      portrait: './assets/portraits/hong_xixiang_full.webp',
      difficulty: 'Khó',
      region: 'Trung Nguyên Nam — Võ Đang Sơn',
      mapPos: { x: 42, y: 60 },
      quote: 'Cưỡi hạc xuống Giang Nam, không vì vương bá, chỉ vì giữ trọn khí vận thương sinh.',
      mechanics: [
        'Đạo Gia Tích Cốc: Quân đoàn giảm 25% tiêu hao quân lương trên đất địch.',
        'Kiếm Trận Võ Đang: Tăng +15% phòng thủ khi dùng thế Hạ Trại hoặc Phục Kích.'
      ],
      signatureUnits: ['Võ Đang Kiếm Trận Vệ (Bộ Binh Phản Công)', 'Thái Cực Đạo Binh (Kìm Chân Kỵ Binh)']
    }
  ];

  const ERAS_V64 = [
    { id: 'culocdo', label: 'Cự Lộc Độ (Năm 1)' },
    { id: 'xuanthu', label: 'Xuân Thu (-30)' },
    { id: 'luongmang', label: 'Lương Mãng (+12)' }
  ];

  const DIFFICULTIES_V64 = [
    { id: 'easy', label: 'Dễ', goldBonus: 350, supplyDecayMult: 0.8 },
    { id: 'normal', label: 'Chuẩn', goldBonus: 0, supplyDecayMult: 1.0 },
    { id: 'hard', label: 'Khó', goldBonus: -150, supplyDecayMult: 1.15 },
    { id: 'legendary', label: 'Huyền Thoại', goldBonus: -250, supplyDecayMult: 1.3 }
  ];

  const BATTLE_MODES_V64 = [
    { id: 'romance', label: 'Diễn Nghĩa (Danh Tướng)' },
    { id: 'records', label: 'Chính Sử (Quân Đoàn)' }
  ];

  const STANCES = {
    normal: {
      id: 'normal',
      name: 'Hành Quân',
      icon: '⚑',
      moveMult: 1.0,
      moraleMod: 0,
      defMod: 0,
      replenishBonus: 0,
      supplyMod: 0,
      ambushChance: 0,
      raidGoldMin: 0,
      raidGoldMax: 0,
      canAttack: true,
      desc: 'Trạng thái tiêu chuẩn, cân bằng di chuyển và tiếp vận.'
    },
    forced_march: {
      id: 'forced_march',
      name: 'Cấp Hành',
      icon: '⚡',
      moveMult: 1.5,
      moraleMod: -15,
      defMod: -10,
      replenishBonus: 0,
      supplyMod: -12,
      ambushChance: 0,
      raidGoldMin: 0,
      raidGoldMax: 0,
      canAttack: false,
      desc: '+50% tầm di chuyển, -15% sĩ khí, -12 quân lương/lượt, không chủ động công thành.'
    },
    ambush: {
      id: 'ambush',
      name: 'Phục Kích',
      icon: '◈',
      moveMult: 0.6,
      moraleMod: 5,
      defMod: 10,
      replenishBonus: 0,
      supplyMod: -4,
      ambushChance: 0.75,
      enemyDefPenalty: -25,
      enemyMoralePenalty: -20,
      raidGoldMin: 0,
      raidGoldMax: 0,
      canAttack: true,
      desc: '65-85% mai phục địch (-25% Thủ & -20% Sĩ khí địch), tiêu hao -4 quân lương/lượt.'
    },
    encampment: {
      id: 'encampment',
      name: 'Hạ Trại',
      icon: '⛨',
      moveMult: 0.0,
      moraleMod: 8,
      defMod: 25,
      replenishBonus: 12,
      supplyMod: 15,
      ambushChance: 0,
      raidGoldMin: 0,
      raidGoldMax: 0,
      canAttack: false,
      desc: '+25% phòng thủ, +12% hồi quân, +15 quân lương/lượt ngay cả trên đất địch.'
    },
    raiding: {
      id: 'raiding',
      name: 'Cướp Lương',
      icon: '⚔',
      moveMult: 0.75,
      moraleMod: -8,
      defMod: -5,
      replenishBonus: 0,
      supplyMod: 20,
      ambushChance: 0,
      raidGoldMin: 180,
      raidGoldMax: 320,
      enemyOrderPenalty: -10,
      canAttack: true,
      desc: '+180-320 Bạc & +20 quân lương/lượt, -10 trật tự địch, -8% sĩ khí quân ta.'
    }
  };

  // Safe alias map back to legacy ARMY_STANCES keys so legacy Campaign.renderAll() never breaks
  const LEGACY_STANCE_MAP = {
    normal: 'march',
    forced_march: 'march',
    ambush: 'ambush',
    encampment: 'fortify',
    raiding: 'march'
  };

  const WATER_GENERAL_IDS = new Set([
    'tu_y_nham', 'ly_nghia_son', 'tao_truong_khanh', 'tran_chi_bao',
    'hong_xixiang', 'han_dieu_tu', 'diep_bach_quy', 'truong_cu_loc'
  ]);

  const state = {
    mounted: false,
    factionSelectOpen: false,
    selectedFactionId: 'BL',
    selectedEraId: 'culocdo',
    selectedDifficulty: 'normal',
    selectedBattleMode: 'romance',
    activeSubFactionId: 'BL',
    lastSupplyReport: [],
    totalRaidGoldEarned: 0
  };

  function _clamp(val, min, max) {
    const n = Number(val);
    if (!Number.isFinite(n)) return min;
    return Math.max(min, Math.min(max, n));
  }

  function _getFactionDef(id) {
    return FACTIONS_V64.find(f => f.id === id) || FACTIONS_V64[0];
  }

  function _hasWaterGeneral(army) {
    if (!army) return false;
    if (Array.isArray(army.squads)) {
      for (const sq of army.squads) {
        if (sq && sq.general && WATER_GENERAL_IDS.has(sq.general)) return true;
      }
    }
    if (Array.isArray(army.retinues)) {
      for (const r of army.retinues) {
        if (!r) continue;
        if (r.element === 'water' || WATER_GENERAL_IDS.has(r.generalId)) return true;
      }
    }
    return false;
  }

  function _isArmyInFriendlyTerritory(army) {
    if (typeof Campaign === 'undefined' || !army) return true;
    const cities = Campaign.cities || [];
    const cityId = army.cityId || army.atCityId;
    const city = cities.find(c => c.id === cityId);
    if (!city) return true;
    if (city.owner === army.faction) return true;
    if (Campaign.diplo && Campaign.diplo[city.owner] === 'ally') return true;
    return false;
  }

  function _getSupplyTier(supplies) {
    const s = _clamp(supplies, 0, 100);
    if (s >= 70) return { id: 'well_supplied', label: 'Sung Túc', color: '#22c55e', moraleMod: 5, attritionPct: 0 };
    if (s >= 30) return { id: 'normal', label: 'Ổn Định', color: '#eab308', moraleMod: 0, attritionPct: 0 };
    if (s >= 1) return { id: 'low', label: 'Cạn Lương', color: '#f97316', moraleMod: -15, attritionPct: 0 };
    return { id: 'attrition', label: 'Tuyệt Lương', color: '#ef4444', moraleMod: -25, attritionPct: 0.10 };
  }

  function _syncLegacyStanceKey(army) {
    if (!army) return;
    const mapped = LEGACY_STANCE_MAP[army.stanceV64] || 'march';
    if (typeof ARMY_STANCES !== 'undefined' && ARMY_STANCES[mapped]) {
      army.stance = mapped;
    } else if (typeof ARMY_STANCES !== 'undefined' && !ARMY_STANCES[army.stance]) {
      army.stance = 'march';
    }
  }

  function ensureArmyState(army) {
    if (!army) return null;
    if (!army.stanceV64 || !STANCES[army.stanceV64]) army.stanceV64 = 'normal';
    _syncLegacyStanceKey(army);
    if (typeof army.supplies !== 'number' || !Number.isFinite(army.supplies)) {
      army.supplies = 85;
    }
    army.supplies = _clamp(Math.round(army.supplies), 0, 100);
    army.supplyDelta = computeArmySupplyDelta(army);
    army.supplyTier = _getSupplyTier(army.supplies);
    return army;
  }

  function ensureAllArmiesState() {
    if (typeof Campaign === 'undefined' || !Array.isArray(Campaign.armies)) return [];
    return Campaign.armies.map(ensureArmyState);
  }

  function computeArmySupplyDelta(army, opts = {}) {
    if (!army) return 0;
    const stance = STANCES[army.stanceV64 || 'normal'] || STANCES.normal;
    const friendly = typeof opts.friendly === 'boolean' ? opts.friendly : _isArmyInFriendlyTerritory(army);
    const seasonObj = opts.season || (typeof Campaign !== 'undefined' && Campaign.getSeason ? Campaign.getSeason() : { id: 'spring' });
    const isWinter = seasonObj && (seasonObj.id === 'winter' || seasonObj.name === 'Đông' || seasonObj.name === 'Mùa Đông');

    let base = friendly ? 25 : -12;
    if (isWinter) base -= 10;
    let delta = base + (stance.supplyMod || 0);

    // Water-element general logistic reduction (-30% on negative drain)
    if (delta < 0 && _hasWaterGeneral(army)) {
      delta = Math.round(delta * 0.70);
    }
    // Sub-faction perks
    if (delta < 0 && state.activeSubFactionId === 'VD' && !friendly) {
      delta = Math.round(delta * 0.75);
    }
    if (delta < 0 && state.activeSubFactionId === 'BL' && isWinter) {
      delta = Math.round(delta * 0.80);
    }
    // Difficulty multiplier on negative supply drain for player armies
    if (typeof Campaign !== 'undefined' && army.faction === Campaign.playerFaction && delta < 0) {
      const diff = DIFFICULTIES_V64.find(d => d.id === state.selectedDifficulty) || DIFFICULTIES_V64[1];
      delta = Math.round(delta * diff.supplyDecayMult);
    }
    return Number.isFinite(delta) ? delta : 0;
  }

  function getSelectedPlayerArmy() {
    if (typeof Campaign === 'undefined' || !Array.isArray(Campaign.armies)) return null;
    const playerArmies = Campaign.armies.filter(a => a.faction === Campaign.playerFaction);
    if (!playerArmies.length) return null;
    let idx = 0;
    if (typeof TW3KHudV58 !== 'undefined' && typeof TW3KHudV58.getHudState === 'function') {
      const hs = TW3KHudV58.getHudState();
      if (hs && typeof hs.selectedArmyIdx === 'number') idx = hs.selectedArmyIdx;
    }
    const army = playerArmies[idx] || playerArmies[0];
    return ensureArmyState(army);
  }

  function setArmyStance(armyOrId, stanceId) {
    if (stanceId === 'encamp') stanceId = 'encampment';
    if (!STANCES[stanceId]) return null;
    let army = null;
    if (typeof armyOrId === 'string' && typeof Campaign !== 'undefined') {
      army = (Campaign.armies || []).find(a => a.id === armyOrId) || null;
    } else if (armyOrId && typeof armyOrId === 'object') {
      army = armyOrId;
    } else {
      army = getSelectedPlayerArmy();
    }
    if (!army) return null;
    ensureArmyState(army);
    const prevStance = army.stanceV64 || 'normal';
    if (typeof army.movesLeft !== 'number') {
      army.movesLeft = army.moved ? 0 : 1;
    }
    army.stanceV64 = stanceId;
    if (stanceId === 'forced_march' && prevStance !== 'forced_march' && army.movesLeft > 0) {
      army.movesLeft = Math.min(2, army.movesLeft + 1);
      army.moved = (army.movesLeft <= 0);
    } else if (stanceId === 'encampment') {
      army.movesLeft = 0;
      army.moved = true;
    } else if (prevStance === 'forced_march' && stanceId !== 'forced_march') {
      army.movesLeft = Math.min(1, army.movesLeft);
      army.moved = (army.movesLeft <= 0);
    }
    _syncLegacyStanceKey(army);
    army.supplyDelta = computeArmySupplyDelta(army);
    army.stanceModifiers = getStanceModifiers(army);
    renderStanceSupplyBar();
    return army;
  }

  function getStanceModifiers(army) {
    const a = ensureArmyState(army);
    if (!a) return { moveMult: 1, moraleMod: 0, defMod: 0, ambushChance: 0, canAttack: true };
    const st = STANCES[a.stanceV64 || 'normal'] || STANCES.normal;
    const tier = _getSupplyTier(a.supplies);
    let ambushChance = st.ambushChance || 0;
    if (ambushChance > 0 && typeof Campaign !== 'undefined') {
      const city = (Campaign.cities || []).find(c => c.id === (a.cityId || a.atCityId));
      if (city && (city.terrainKey === 'ambush_pass' || city.terrainKey === 'hill_fort')) {
        ambushChance = Math.min(0.85, ambushChance + 0.10);
      }
    }
    return {
      stanceId: st.id,
      moveMult: st.moveMult,
      moraleMod: st.moraleMod + tier.moraleMod,
      defMod: st.defMod + (state.activeSubFactionId === 'VD' && (st.id === 'encampment' || st.id === 'ambush') ? 15 : 0),
      replenishBonus: tier.id === 'low' || tier.id === 'attrition' ? 0 : st.replenishBonus + (tier.id === 'well_supplied' ? 5 : 0),
      ambushChance,
      canAttack: st.canAttack,
      supplyTier: tier.id
    };
  }

  function processTurnSupplies(opts = {}) {
    if (typeof Campaign === 'undefined' || !Array.isArray(Campaign.armies)) return [];
    const report = [];
    for (const army of Campaign.armies) {
      ensureArmyState(army);
      const delta = computeArmySupplyDelta(army, opts);
      const prev = army.supplies;
      army.supplies = _clamp(prev + delta, 0, 100);
      army.supplyDelta = computeArmySupplyDelta(army);
      const tier = _getSupplyTier(army.supplies);
      army.supplyTier = tier;

      let raidedGold = 0;
      let attritionLoss = 0;

      // Raiding stance loot
      if (army.stanceV64 === 'raiding' && army.faction === Campaign.playerFaction) {
        const baseLoot = 240 + ((Campaign.turn || 1) * 17) % 81; // deterministic 240..320
        raidedGold = state.activeSubFactionId === 'BM' ? Math.round(baseLoot * 1.25) : baseLoot;
        Campaign.gold = (Number(Campaign.gold) || 0) + raidedGold;
        state.totalRaidGoldEarned += raidedGold;
      }

      // Attrition at 0 supplies
      if (army.supplies === 0 && Array.isArray(army.squads)) {
        for (const sq of army.squads) {
          if (sq && typeof sq.currentHp === 'number' && sq.currentHp > 120) {
            const lost = Math.max(10, Math.round(sq.currentHp * 0.10));
            sq.currentHp = Math.max(120, sq.currentHp - lost);
            attritionLoss += lost;
          }
        }
        if (army.faction === Campaign.playerFaction && Array.isArray(Campaign.logs)) {
          Campaign.logs.push({
            turn: Campaign.turn || 1,
            season: Campaign.getSeason ? Campaign.getSeason().name : 'Đông',
            text: `Quân đoàn ${army.name || army.id} tuyệt lương (0/100), hao tổn ${attritionLoss} binh lực!`,
            type: 'danger'
          });
        }
      }

      // Encampment replenishment
      if (army.stanceV64 === 'encampment' && army.supplies >= 30 && Array.isArray(army.squads)) {
        for (const sq of army.squads) {
          if (sq && typeof sq.currentHp === 'number') {
            sq.currentHp = Math.min(1500, Math.round(sq.currentHp * 1.12));
          }
        }
      }

      report.push({
        armyId: army.id,
        stance: army.stanceV64,
        prevSupplies: prev,
        supplies: army.supplies,
        delta,
        tier: tier.id,
        raidedGold,
        attritionLoss
      });
    }
    state.lastSupplyReport = report;
    renderStanceSupplyBar();
    return report;
  }

  // -------------------------------------------------------------------------
  // 2K FACTION SELECT SCREEN
  // -------------------------------------------------------------------------
  function selectFaction(factionId) {
    const f = _getFactionDef(factionId);
    state.selectedFactionId = f.id;
    renderFactionSelect();
    return f;
  }

  function selectEra(eraId) {
    if (!ERAS_V64.some(e => e.id === eraId)) return state.selectedEraId;
    state.selectedEraId = eraId;
    renderFactionSelect();
    return state.selectedEraId;
  }

  function selectDifficulty(diffId) {
    if (!DIFFICULTIES_V64.some(d => d.id === diffId)) return state.selectedDifficulty;
    state.selectedDifficulty = diffId;
    renderFactionSelect();
    return state.selectedDifficulty;
  }

  function selectBattleMode(modeId) {
    if (!BATTLE_MODES_V64.some(m => m.id === modeId)) return state.selectedBattleMode;
    state.selectedBattleMode = modeId;
    renderFactionSelect();
    return state.selectedBattleMode;
  }

  function launchSelectedCampaign() {
    const f = _getFactionDef(state.selectedFactionId);
    state.activeSubFactionId = f.id;
    const diff = DIFFICULTIES_V64.find(d => d.id === state.selectedDifficulty) || DIFFICULTIES_V64[1];

    if (typeof Campaign !== 'undefined' && typeof Campaign.startNewCampaign === 'function') {
      Campaign.battleMode = state.selectedBattleMode;
      Campaign.difficultyV64 = state.selectedDifficulty;
      Campaign.subFactionV64 = f.id;
      Campaign.startNewCampaign(f.engineFactionId, false, state.selectedEraId);
      Campaign.gold = Math.max(200, (Number(Campaign.gold) || 1000) + diff.goldBonus + (f.id === 'WD' ? 300 : 0));
      ensureAllArmiesState();
    }
    closeFactionSelect();
    if (typeof TW3KHudV58 !== 'undefined' && typeof TW3KHudV58.refresh === 'function') {
      TW3KHudV58.refresh();
    }
    renderStanceSupplyBar();
    return {
      factionId: f.id,
      engineFactionId: f.engineFactionId,
      eraId: state.selectedEraId,
      difficulty: state.selectedDifficulty,
      battleMode: state.selectedBattleMode
    };
  }

  function openFactionSelect() {
    state.factionSelectOpen = true;
    const host = document.getElementById('tw3kV64FactionSelect');
    if (host) {
      host.classList.remove('hidden');
      renderFactionSelect();
    }
    return true;
  }

  function closeFactionSelect() {
    state.factionSelectOpen = false;
    const host = document.getElementById('tw3kV64FactionSelect');
    if (host) host.classList.add('hidden');
    return true;
  }

  function renderFactionSelect() {
    const host = document.getElementById('tw3kV64FactionSelect');
    if (!host) return;
    const cur = _getFactionDef(state.selectedFactionId);

    host.innerHTML = `
      <div class="v64-fs-backdrop"></div>
      <div class="v64-fs-header">
        <div class="v64-fs-title-wrap">
          <h1>TUYẾT TRUNG HÃN ĐAO HÀNH · CHỌN THẾ LỰC KHAI CỤC</h1>
          <p>Grand Strategy + Auto-Battler Chuẩn TW:3K (v64.0) · 6 Đại Thế Lực · 3 Kỷ Nguyên</p>
        </div>
        <div class="v64-fs-controls">
          <div class="v64-pill-group">
            ${ERAS_V64.map(e => `<button type="button" class="v64-pill-btn ${state.selectedEraId === e.id ? 'active' : ''}" data-v64-era="${e.id}">${e.label}</button>`).join('')}
          </div>
          <div class="v64-pill-group">
            ${DIFFICULTIES_V64.map(d => `<button type="button" class="v64-pill-btn ${state.selectedDifficulty === d.id ? 'active' : ''}" data-v64-diff="${d.id}">${d.label}</button>`).join('')}
          </div>
          <div class="v64-pill-group">
            ${BATTLE_MODES_V64.map(m => `<button type="button" class="v64-pill-btn ${state.selectedBattleMode === m.id ? 'active' : ''}" data-v64-mode="${m.id}">${m.label}</button>`).join('')}
          </div>
          <button type="button" class="v64-close-btn" id="v64CloseFactionSelectBtn">Đóng</button>
        </div>
      </div>

      <div class="v64-fs-body">
        <div class="v64-faction-list">
          ${FACTIONS_V64.map(f => `
            <button type="button" class="v64-faction-card ${f.id === cur.id ? 'selected' : ''}" data-v64-faction="${f.id}">
              <span class="v64-seal" style="background:${f.color};color:#fff8e7">${f.seal}</span>
              <span class="v64-fc-meta">
                <div class="v64-fc-name">${f.name}</div>
                <div class="v64-fc-leader">${f.leaderName} · ${f.region}</div>
                <span class="v64-fc-diff">Độ khó: ${f.difficulty}</span>
              </span>
            </button>
          `).join('')}
        </div>

        <div class="v64-center-stage">
          <img class="v64-hero-portrait" src="${cur.portrait}" alt="${cur.leaderName}">
          <div class="v64-hero-banner">
            <div>
              <div style="font-size:18px;font-weight:700;color:#f4d58d">${cur.leaderName} — ${cur.name}</div>
              <div style="font-size:12px;color:#cbbba0;margin-top:2px">${cur.leaderTitle}</div>
            </div>
            <div class="v64-hero-quote">“${cur.quote}”</div>
          </div>
        </div>

        <div class="v64-detail-panel">
          <div>
            <div class="v64-section-label">Vị trí Khởi đầu · ${cur.region}</div>
            <div class="v64-minimap-box">
              <div class="v64-minimap-pin" style="left:${cur.mapPos.x}%;top:${cur.mapPos.y}%;background:${cur.color}"></div>
            </div>
          </div>
          <div>
            <div class="v64-section-label">Cơ chế Độc quyền Thế lực</div>
            <ul class="v64-detail-list">
              ${cur.mechanics.map(m => `<li>${m}</li>`).join('')}
            </ul>
          </div>
          <div>
            <div class="v64-section-label">Tinh binh Biểu tượng</div>
            <ul class="v64-detail-list">
              ${cur.signatureUnits.map(u => `<li>${u}</li>`).join('')}
            </ul>
          </div>
          <button type="button" class="v64-launch-btn" id="v64LaunchCampaignBtn">
            XUẤT QUÂN KHAI CỤC — ${cur.shortName.toUpperCase()}
          </button>
        </div>
      </div>
    `;

    host.querySelectorAll('[data-v64-faction]').forEach(el => {
      el.addEventListener('click', () => selectFaction(el.getAttribute('data-v64-faction')));
    });
    host.querySelectorAll('[data-v64-era]').forEach(el => {
      el.addEventListener('click', () => selectEra(el.getAttribute('data-v64-era')));
    });
    host.querySelectorAll('[data-v64-diff]').forEach(el => {
      el.addEventListener('click', () => selectDifficulty(el.getAttribute('data-v64-diff')));
    });
    host.querySelectorAll('[data-v64-mode]').forEach(el => {
      el.addEventListener('click', () => selectBattleMode(el.getAttribute('data-v64-mode')));
    });
    const closeBtn = document.getElementById('v64CloseFactionSelectBtn');
    if (closeBtn) closeBtn.addEventListener('click', closeFactionSelect);
    const launchBtn = document.getElementById('v64LaunchCampaignBtn');
    if (launchBtn) launchBtn.addEventListener('click', launchSelectedCampaign);
  }

  // -------------------------------------------------------------------------
  // 5 ARMY STANCES + MILITARY SUPPLIES HUD BAR
  // -------------------------------------------------------------------------
  function renderStanceSupplyBar() {
    const bar = document.getElementById('tw3kV64StanceSupplyBar');
    if (!bar) return;
    const army = getSelectedPlayerArmy();
    if (!army) {
      bar.classList.add('hidden');
      return;
    }
    bar.classList.remove('hidden');
    const tier = _getSupplyTier(army.supplies);
    const delta = computeArmySupplyDelta(army);
    const deltaStr = delta >= 0 ? `+${delta}` : `${delta}`;
    const waterTag = _hasWaterGeneral(army) ? ' · Thủy Tướng -30%' : '';

    bar.innerHTML = `
      <div class="v64-stance-group">
        ${Object.values(STANCES).map(st => `
          <button type="button" class="v64-stance-btn ${army.stanceV64 === st.id ? 'active' : ''}" data-v64-stance="${st.id}" title="${st.desc}">
            <span>${st.icon}</span><span>${st.name}</span>
          </button>
        `).join('')}
      </div>
      <div class="v64-supply-box" title="Quân lương tiếp vận (0-100)${waterTag}">
        <span>Quân Lương</span>
        <div class="v64-supply-meter">
          <div class="v64-supply-fill" style="width:${army.supplies}%;background:${tier.color}"></div>
        </div>
        <span class="v64-supply-text">${army.supplies}/100 (${deltaStr})</span>
        <span class="v64-supply-badge" style="background:${tier.color}26;color:${tier.color}">${tier.label}</span>
      </div>
    `;

    bar.querySelectorAll('[data-v64-stance]').forEach(btn => {
      btn.addEventListener('click', () => {
        setArmyStance(army, btn.getAttribute('data-v64-stance'));
      });
    });
  }

  function injectTopBarButton() {
    const hudHost = document.getElementById('tw3kHudV58Host');
    if (!hudHost) return;
    const topRight = hudHost.querySelector('.tw3k-v58-top-right') || hudHost.querySelector('.tw3k-v58-top-bar');
    if (!topRight || document.getElementById('v64OpenFactionSelectTopBtn')) return;
    const btn = document.createElement('button');
    btn.id = 'v64OpenFactionSelectTopBtn';
    btn.type = 'button';
    btn.className = 'v64-top-faction-btn';
    btn.textContent = 'Chọn Phe 2K';
    btn.addEventListener('click', openFactionSelect);
    topRight.appendChild(btn);
  }

  // -------------------------------------------------------------------------
  // SAVE / LOAD & CAMPAIGN LIFECYCLE HOOKS
  // -------------------------------------------------------------------------
  function exportSaveData() {
    const armies = (typeof Campaign !== 'undefined' && Array.isArray(Campaign.armies)) ? Campaign.armies : [];
    return {
      version: VERSION,
      selectedFactionId: state.selectedFactionId,
      activeSubFactionId: state.activeSubFactionId,
      selectedEraId: state.selectedEraId,
      selectedDifficulty: state.selectedDifficulty,
      selectedBattleMode: state.selectedBattleMode,
      totalRaidGoldEarned: state.totalRaidGoldEarned,
      armies: armies.map(a => ({
        id: a.id,
        stanceV64: a.stanceV64 || 'normal',
        supplies: typeof a.supplies === 'number' ? a.supplies : 85
      }))
    };
  }

  function importSaveData(data) {
    if (!data || typeof data !== 'object') return false;
    if (data.selectedFactionId) state.selectedFactionId = data.selectedFactionId;
    if (data.activeSubFactionId) state.activeSubFactionId = data.activeSubFactionId;
    if (data.selectedEraId) state.selectedEraId = data.selectedEraId;
    if (data.selectedDifficulty) state.selectedDifficulty = data.selectedDifficulty;
    if (data.selectedBattleMode) state.selectedBattleMode = data.selectedBattleMode;
    if (typeof data.totalRaidGoldEarned === 'number') state.totalRaidGoldEarned = data.totalRaidGoldEarned;

    if (Array.isArray(data.armies) && typeof Campaign !== 'undefined' && Array.isArray(Campaign.armies)) {
      for (const saved of data.armies) {
        const army = Campaign.armies.find(a => a.id === saved.id);
        if (army) {
          army.stanceV64 = STANCES[saved.stanceV64] ? saved.stanceV64 : 'normal';
          _syncLegacyStanceKey(army);
          army.supplies = _clamp(saved.supplies, 0, 100);
          army.supplyDelta = computeArmySupplyDelta(army);
          army.supplyTier = _getSupplyTier(army.supplies);
        }
      }
    }
    renderStanceSupplyBar();
    return true;
  }

  function hookCampaign() {
    if (typeof Campaign === 'undefined') return;
    if (!Campaign.__v64Hooked) {
      Campaign.__v64Hooked = true;
      if (typeof Campaign.startNewCampaign === 'function') {
        const origStart = Campaign.startNewCampaign.bind(Campaign);
        Campaign.startNewCampaign = function patchedStartV64(...args) {
          const res = origStart(...args);
          ensureAllArmiesState();
          renderStanceSupplyBar();
          return res;
        };
      }
      if (typeof Campaign.endTurn === 'function') {
        const origEnd = Campaign.endTurn.bind(Campaign);
        Campaign.endTurn = function patchedEndTurnV64(...args) {
          const res = origEnd(...args);
          processTurnSupplies();
          return res;
        };
      }
    }
    if (typeof TW3KHudV58 !== 'undefined' && !TW3KHudV58.__v64Hooked && typeof TW3KHudV58.selectArmy === 'function') {
      TW3KHudV58.__v64Hooked = true;
      const origSel = TW3KHudV58.selectArmy;
      TW3KHudV58.selectArmy = function patchedSelectArmyV64(idx) {
        const res = origSel(idx);
        renderStanceSupplyBar();
        return res;
      };
    }
  }

  function mount() {
    state.mounted = true;
    hookCampaign();
    ensureAllArmiesState();
    injectTopBarButton();
    renderStanceSupplyBar();
    return getState();
  }

  function getState() {
    return {
      version: VERSION,
      mounted: state.mounted,
      factionSelectOpen: state.factionSelectOpen,
      selectedFactionId: state.selectedFactionId,
      activeSubFactionId: state.activeSubFactionId,
      selectedEraId: state.selectedEraId,
      selectedDifficulty: state.selectedDifficulty,
      selectedBattleMode: state.selectedBattleMode,
      factionsCount: FACTIONS_V64.length,
      stancesCount: Object.keys(STANCES).length,
      totalRaidGoldEarned: state.totalRaidGoldEarned,
      lastSupplyReportCount: state.lastSupplyReport.length
    };
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => mount(), 60);
    });
  }

  return {
    VERSION,
    FACTIONS_V64,
    ERAS_V64,
    DIFFICULTIES_V64,
    BATTLE_MODES_V64,
    STANCES,
    mount,
    getState,
    openFactionSelect,
    closeFactionSelect,
    selectFaction,
    selectEra,
    selectDifficulty,
    selectBattleMode,
    launchSelectedCampaign,
    ensureArmyState,
    ensureAllArmiesState,
    getSelectedPlayerArmy,
    setArmyStance,
    getStanceModifiers,
    computeArmySupplyDelta,
    processTurnSupplies,
    renderStanceSupplyBar,
    exportSaveData,
    importSaveData
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KStrategyV64 = TW3KStrategyV64;
}
