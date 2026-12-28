// =========================================================================
// PHASE 65 (v65.0): UNDERCOVER SPY NETWORK (COVER & NETWORK) +
// DYNAMIC 3-GENERATION FAMILY TREE & POLITICAL MARRIAGE
// Strictly Grand Strategy + Tactical Auto-Battler (MICRO_ALLOWED = false)
// =========================================================================

const TW3KSpyFamilyV65 = (function createSpyFamilyV65() {
  const VERSION = '65.0';
  const MICRO_ALLOWED = false;
  const MAX_SPIES = 4;
  const ADOPT_COST = 400;

  const SPY_ROLES = {
    court_official: { id: 'court_official', name: 'Quan Triều Đình', coverGain: 8, networkGain: 10, desc: 'Thâm nhập nội các, tích lũy Mạng Lưới nhanh.' },
    general:        { id: 'general',        name: 'Tướng Lĩnh Quân Đoàn', coverGain: 7, networkGain: 9,  desc: 'Dễ đầu độc quân lương & phá hoại quân đội địch.' },
    administrator:  { id: 'administrator',  name: 'Thái Thú Quận Huyện',  coverGain: 9, networkGain: 8,  desc: 'Mở cổng thành nội ứng & kích động binh biến.' },
    heir_confidant: { id: 'heir_confidant', name: 'Sủng Thần Cận Vệ',     coverGain: 6, networkGain: 12, desc: 'Tiếp cận đầu não phe địch, mở khóa Ám Sát.' }
  };

  const SPY_ACTIONS = {
    reveal_fog: {
      id: 'reveal_fog', name: 'Thám Báo Toàn Bản Đồ',
      networkCost: 20, coverCost: 10,
      desc: 'Lộ toàn bộ quân số & vị trí quân đoàn phe địch trong 3 lượt.'
    },
    poison_supplies: {
      id: 'poison_supplies', name: 'Đầu Độc Quân Lương',
      networkCost: 30, coverCost: 15,
      desc: 'Trừ trực tiếp -35 Quân Lương của toàn bộ quân đoàn phe địch.'
    },
    sabotage_gates: {
      id: 'sabotage_gates', name: 'Mở Cổng Thành Nội Ứng',
      networkCost: 40, coverCost: 20,
      desc: 'Phá khóa cổng thành phe địch (-30% phòng thủ thành ở trận công thành tới).'
    },
    steal_ancillary: {
      id: 'steal_ancillary', name: 'Đánh Cắp Ngân Khố & Bảo Vật',
      networkCost: 35, coverCost: 25,
      desc: 'Tuồn +450 Bạc và mật tin về kho phe mình.'
    },
    incite_rebellion: {
      id: 'incite_rebellion', name: 'Kích Động Binh Biến',
      networkCost: 60, coverCost: 35,
      desc: 'Gây tiêu hao -12% binh lực một quân đoàn phe địch & giảm sĩ khí triều đình.'
    },
    assassinate_leader: {
      id: 'assassinate_leader', name: 'Ám Sát Chủ Soái',
      networkCost: 80, coverCost: 50,
      desc: 'Ám sát yếu nhân phe địch, gây nội loạn kéo dài và chấn động thiên hạ.'
    }
  };

  const FACTION_FAMILY_SEEDS = {
    BL: {
      clanName: 'Bắc Lương Từ Thị',
      ruler: { id: 'tu_kieu', name: 'Từ Kiêu', title: 'Bắc Lương Vương', age: 54, element: 'metal', portrait: './assets/portraits/cavalry_warlord_bust.webp', perk: '+10% Kỵ binh nặng' },
      spouse: { id: 'ngo_to', name: 'Ngô Tố', title: 'Bắc Lương Vương Phi (Tưởng Niệm)', age: 48, element: 'water', portrait: './assets/portraits/jiang_ni_bust.webp', perk: '+8% Sĩ khí Vương Phủ' },
      children: [
        { id: 'tu_phuong_nien', name: 'Từ Phượng Niên', title: 'Bắc Lương Thế Tử', age: 23, element: 'fire', isHeir: true, marriedTo: null, portrait: './assets/portraits/xu_fengnian_bust.webp', perk: '+15% Sĩ khí & +10% Đàm phán' },
        { id: 'tu_vi_hung', name: 'Từ Vị Hùng', title: 'Nhị Quận Chúa', age: 26, element: 'water', isHeir: false, marriedTo: null, portrait: './assets/portraits/jiang_ni_bust.webp', perk: '+15% Tốc độ tích lũy Mạng Gián Điệp' },
        { id: 'tu_long_tuong', name: 'Từ Long Tượng', title: 'Hoàng Man Nhi', age: 18, element: 'wood', isHeir: false, marriedTo: null, portrait: './assets/portraits/tuoba_bodhisattva_bust.webp', perk: '+20% Sức công phá Cận chiến' }
      ],
      gen3: [
        { id: 'tu_tieu_niem', name: 'Tiểu Địa Qua', title: 'Vương Tôn', age: 4, element: 'earth', parentId: 'tu_phuong_nien', perk: 'Khí vận đời thứ 3' }
      ]
    },
    BM: {
      clanName: 'Bắc Mãng Vương Đình',
      ruler: { id: 'mo_dung_nu_de', name: 'Mộ Dung Nữ Đế', title: 'Bắc Mãng Nữ Đế', age: 46, element: 'earth', portrait: './assets/portraits/jiang_ni_bust.webp', perk: '+15% Quân số chiêu mộ' },
      spouse: { id: 'thac_bat_bo_tat', name: 'Thác Bạt Bồ Tát', title: 'Bắc Mãng Quân Thần', age: 49, element: 'metal', portrait: './assets/portraits/tuoba_bodhisattva_bust.webp', perk: '+18% Xung kích Kỵ binh' },
      children: [
        { id: 'thac_bat_xuan', name: 'Thác Bạt Xuân', title: 'Thảo Nguyên Thế Tử', age: 22, element: 'fire', isHeir: true, marriedTo: null, portrait: './assets/portraits/tuoba_bodhisattva_bust.webp', perk: '+12% Tốc độ hành quân' },
        { id: 'da_luat_dong_viet', name: 'Da Luật Đông Việt', title: 'Nam Viện Vương Tôn', age: 24, element: 'wood', isHeir: false, marriedTo: null, portrait: './assets/portraits/cavalry_warlord_bust.webp', perk: '+10% Cướp lương thảo' }
      ],
      gen3: []
    },
    TS: {
      clanName: 'Tây Sở Hoàng Tộc',
      ruler: { id: 'khuong_ne', name: 'Khương Nê', title: 'Tây Sở Công Chúa', age: 21, element: 'water', portrait: './assets/portraits/jiang_ni_bust.webp', perk: '+18% Sĩ khí Phục Quốc' },
      spouse: { id: 'tao_truong_khanh', name: 'Tào Trường Khanh', title: 'Thanh Y Nho Thánh (Phụ Chính)', age: 44, element: 'water', portrait: './assets/portraits/cao_changqing_bust.webp', perk: '-20% Hao hụt tiếp vận' },
      children: [
        { id: 'so_the_tu', name: 'Tây Sở Đích Tự', title: 'Phục Quốc Thế Tử', age: 16, element: 'earth', isHeir: true, marriedTo: null, portrait: './assets/portraits/xu_fengnian_bust.webp', perk: '+12% Uy tín ngoại giao' }
      ],
      gen3: []
    },
    LD: {
      clanName: 'Ly Dương Triệu Thị',
      ruler: { id: 'trieu_don', name: 'Triệu Đôn', title: 'Ly Dương Hoàng Đế', age: 52, element: 'earth', portrait: './assets/portraits/cavalry_warlord_bust.webp', perk: '+20% Thuế quốc khố' },
      spouse: { id: 'trieu_hoang_hau', name: 'Ly Dương Hoàng Hậu', title: 'Mẫu Nghi Thiên Hạ', age: 47, element: 'water', portrait: './assets/portraits/jiang_ni_bust.webp', perk: '+10% Trật tự quận huyện' },
      children: [
        { id: 'trieu_trien', name: 'Triệu Triện', title: 'Đông Cung Thái Tử', age: 25, element: 'metal', isHeir: true, marriedTo: null, portrait: './assets/portraits/xu_fengnian_bust.webp', perk: '+15% Phòng thủ thành trì' },
        { id: 'trieu_phong_nha', name: 'Triệu Phong Nhã', title: 'Sui Châu Công Chúa', age: 22, element: 'water', isHeir: false, marriedTo: null, portrait: './assets/portraits/jiang_ni_bust.webp', perk: '+20% Hôn ước ngoại giao' }
      ],
      gen3: []
    }
  };

  const state = {
    mounted: false,
    modalOpen: false,
    activeTab: 'spy', // 'spy' | 'family'
    selectedSpyId: null,
    spies: [],
    intelRevealedFactions: {}, // { factionId: turnsRemaining }
    spyLogs: [],
    family: null,
    marriages: [],
    adoptedIds: [],
    generation: 1
  };

  function _clamp(v, min, max) {
    const n = Number(v);
    if (!Number.isFinite(n)) return min;
    return Math.max(min, Math.min(max, n));
  }

  function _deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function _getCurrentFactionId() {
    return (typeof Campaign !== 'undefined' && Campaign.playerFaction) ? Campaign.playerFaction : 'BL';
  }

  function _getEnemyFactions() {
    const pf = _getCurrentFactionId();
    if (typeof Campaign !== 'undefined' && Array.isArray(Campaign.cities) && Campaign.cities.length) {
      const owners = [...new Set(Campaign.cities.map(c => c.owner).filter(o => o && o !== pf && o !== 'REBEL'))];
      if (owners.length) return owners;
    }
    return ['BL', 'BM', 'LD', 'TS'].filter(f => f !== pf);
  }

  function initFamilyForFaction(factionId) {
    const fid = factionId || _getCurrentFactionId();
    const seed = FACTION_FAMILY_SEEDS[fid] || FACTION_FAMILY_SEEDS.BL;
    state.family = _deepClone(seed);
    state.marriages = [];
    state.adoptedIds = [];
    state.generation = 1;
    _syncLegacyFamily();
    return state.family;
  }

  function _syncLegacyFamily() {
    if (typeof Campaign === 'undefined' || !state.family) return;
    if (!Campaign.familyTree) {
      Campaign.familyTree = { rulerId: null, heirId: null, generation: 1, marriages: [] };
    }
    const heir = (state.family.children || []).find(c => c.isHeir) || (state.family.children || [])[0] || null;
    Campaign.familyTree.generation = state.generation;
    if (heir) Campaign.familyTree.heirIdV65 = heir.id;
    Campaign.familyTree.rulerIdV65 = state.family.ruler ? state.family.ruler.id : null;
  }

  // -------------------------------------------------------------------------
  // UNDERCOVER SPY NETWORK API
  // -------------------------------------------------------------------------
  function deploySpy(agentName, targetFaction, roleId = 'court_official', loyalty = 82, generalId = null) {
    if (state.spies.length >= MAX_SPIES) return null;
    const pf = _getCurrentFactionId();
    const tf = (targetFaction && targetFaction !== pf) ? targetFaction : _getEnemyFactions()[0];
    const role = SPY_ROLES[roleId] || SPY_ROLES.court_official;
    const id = `spy_v65_${Date.now()}_${state.spies.length + 1}`;
    const spy = {
      id,
      generalId: generalId || null,
      name: agentName || `Mật Thám #${state.spies.length + 1}`,
      targetFaction: tf,
      roleId: role.id,
      roleName: role.name,
      cover: 65,
      network: 30,
      loyalty: _clamp(loyalty, 0, 100),
      turnsDeployed: 0,
      status: 'active', // 'active' | 'extracted' | 'turncoat' | 'captured'
      turncoatRisk: loyalty < 40
    };
    state.spies.push(spy);
    state.selectedSpyId = spy.id;
    state.spyLogs.unshift(`Cài ${spy.name} (${role.name}) vào triều đình ${tf}.`);
    renderModal();
    return spy;
  }

  function extractSpy(spyId) {
    const idx = state.spies.findIndex(s => s.id === spyId);
    if (idx === -1) return null;
    const spy = state.spies[idx];
    spy.status = 'extracted';
    state.spies.splice(idx, 1);
    if (state.selectedSpyId === spyId) {
      state.selectedSpyId = state.spies[0] ? state.spies[0].id : null;
    }
    state.spyLogs.unshift(`Đã rút mật thám ${spy.name} khỏi ${spy.targetFaction} an toàn.`);
    renderModal();
    return spy;
  }

  function executeSpyAction(spyId, rawActionId, targetCityId = null) {
    const actionId = rawActionId === 'open_gates' ? 'sabotage_gates' : rawActionId;
    const spy = state.spies.find(s => s.id === spyId);
    const act = SPY_ACTIONS[actionId];
    if (!spy || !act || spy.status !== 'active') return { ok: false, reason: 'invalid_spy_or_action' };
    if (spy.network < act.networkCost || spy.cover < act.coverCost) {
      return { ok: false, reason: 'insufficient_cover_or_network', cover: spy.cover, network: spy.network };
    }

    spy.network = _clamp(spy.network - act.networkCost, 0, 100);
    spy.cover = _clamp(spy.cover - act.coverCost, 0, 100);
    let effectSummary = '';

    if (actionId === 'reveal_fog') {
      state.intelRevealedFactions[spy.targetFaction] = 3;
      effectSummary = `Mở tầm nhìn quân sự toàn bộ phe ${spy.targetFaction} trong 3 lượt.`;
    } else if (actionId === 'poison_supplies') {
      let affected = 0;
      let attrited = 0;
      if (typeof Campaign !== 'undefined' && Array.isArray(Campaign.armies)) {
        for (const a of Campaign.armies) {
          if (a.faction === spy.targetFaction) {
            const cur = typeof a.supplies === 'number' ? a.supplies : 85;
            a.supplies = _clamp(cur - 35, 0, 100);
            if (a.supplies <= 25 && Array.isArray(a.squads)) {
              for (const sq of a.squads) {
                if (sq && typeof sq.currentHp === 'number') {
                  sq.currentHp = Math.max(100, Math.round(sq.currentHp * 0.90));
                }
              }
              attrited++;
            }
            affected++;
          }
        }
      }
      effectSummary = `Đầu độc quân lương (-35) tại ${affected} quân đoàn phe ${spy.targetFaction}${attrited ? ` (${attrited} đoàn tiêu hao -10% quân số)` : ''}.`;
    } else if (actionId === 'sabotage_gates') {
      let targetCity = null;
      if (typeof Campaign !== 'undefined') {
        Campaign.spyGateSabotage = Campaign.spyGateSabotage || {};
        Campaign.spyGateSabotage[spy.targetFaction] = true;
        if (Array.isArray(Campaign.cities)) {
          targetCity = (targetCityId ? Campaign.cities.find(c => c.id === targetCityId) : null)
            || Campaign.cities.find(c => c.owner === spy.targetFaction)
            || null;
          if (targetCity) Campaign.spyGateSabotage[targetCity.id] = true;
        }
      }
      effectSummary = `Nội ứng mở cổng thành ${targetCity ? targetCity.name : spy.targetFaction} (-40% máu cổng ở trận Công Thành 3D tới).`;
    } else if (actionId === 'steal_ancillary') {
      if (typeof Campaign !== 'undefined') {
        Campaign.gold = (Number(Campaign.gold) || 0) + 450;
      }
      effectSummary = `Đánh cắp +450 Bạc và bảo vật từ kho phe ${spy.targetFaction}.`;
    } else if (actionId === 'incite_rebellion') {
      let lostTotal = 0;
      let targetCity = null;
      if (typeof Campaign !== 'undefined') {
        if (Array.isArray(Campaign.cities)) {
          targetCity = (targetCityId ? Campaign.cities.find(c => c.id === targetCityId) : null)
            || Campaign.cities.filter(c => c.owner === spy.targetFaction).sort((a, b) => (a.publicOrder ?? 75) - (b.publicOrder ?? 75))[0]
            || null;
          if (targetCity) {
            if (typeof Campaign.ensureCityFields === 'function') Campaign.ensureCityFields(targetCity);
            targetCity.publicOrder = Math.max(0, (targetCity.publicOrder ?? 70) - 40);
          }
        }
        if (Array.isArray(Campaign.armies)) {
          const targetArmy = Campaign.armies.find(a => a.faction === spy.targetFaction);
          if (targetArmy && Array.isArray(targetArmy.squads)) {
            for (const sq of targetArmy.squads) {
              if (sq && typeof sq.currentHp === 'number' && sq.currentHp > 150) {
                const dmg = Math.max(20, Math.round(sq.currentHp * 0.12));
                sq.currentHp = Math.max(150, sq.currentHp - dmg);
                lostTotal += dmg;
              }
            }
          }
        }
      }
      effectSummary = `Kích động binh biến tại ${targetCity ? `${targetCity.name} (-40 Dân Tâm, còn ${targetCity.publicOrder})` : spy.targetFaction}, tiêu hao ${lostTotal} binh lực địch.`;
    } else if (actionId === 'assassinate_leader') {
      if (typeof Campaign !== 'undefined') {
        Campaign.courtTrust = _clamp((Number(Campaign.courtTrust) || 60) + 10, 0, 100);
      }
      effectSummary = `Ám sát trọng thần phe ${spy.targetFaction} thành công, gây chấn động nội bộ địch!`;
    }

    if (typeof Campaign !== 'undefined' && typeof Campaign.log === 'function') {
      Campaign.log(`🕵 GIÁN ĐIỆP [${act.name}]: ${effectSummary}`, 'bl');
    }

    // Check blown cover after risky mission
    let compromised = false;
    if (spy.cover <= 0) {
      compromised = true;
      spy.status = spy.loyalty < 45 ? 'turncoat' : 'captured';
      state.spies = state.spies.filter(s => s.id !== spy.id);
      effectSummary += spy.status === 'turncoat'
        ? ` Cảnh báo: ${spy.name} đã phản bội thành Điệp Viên Hai Mang!`
        : ` Cảnh báo: ${spy.name} đã bị lộ bọc và bắt giữ!`;
    }

    state.spyLogs.unshift(`[${act.name}] ${effectSummary}`);
    renderModal();
    return { ok: true, actionId, spyId, remainingCover: spy.cover, remainingNetwork: spy.network, compromised, summary: effectSummary };
  }

  // -------------------------------------------------------------------------
  // DYNAMIC FAMILY TREE & POLITICAL MARRIAGE API
  // -------------------------------------------------------------------------
  function designateHeir(memberId) {
    if (!state.family) initFamilyForFaction();
    const allCandidates = [...(state.family.children || []), ...(state.family.gen3 || [])];
    const target = allCandidates.find(m => m.id === memberId);
    if (!target) return null;
    for (const c of allCandidates) c.isHeir = false;
    target.isHeir = true;
    _syncLegacyFamily();
    state.spyLogs.unshift(`Chỉ định ${target.name} làm Thế Tử kế vị của ${state.family.clanName}.`);
    renderModal();
    return target;
  }

  function arrangeMarriage(memberId, targetFaction, spouseName) {
    if (!state.family) initFamilyForFaction();
    const member = (state.family.children || []).find(c => c.id === memberId);
    if (!member || member.marriedTo) return null;
    const tf = targetFaction || _getEnemyFactions()[0];
    const sName = spouseName || `Quận Chúa / Công Tử ${tf}`;
    member.marriedTo = { faction: tf, spouseName: sName, turn: typeof Campaign !== 'undefined' ? (Campaign.turn || 1) : 1 };
    const record = { memberId: member.id, memberName: member.name, targetFaction: tf, spouseName: sName, diploBonus: 35 };
    state.marriages.push(record);
    if (typeof Campaign !== 'undefined') {
      if (Campaign.diplo && Campaign.diplo[tf] === 'war') Campaign.diplo[tf] = 'truce';
      Campaign.trustworthiness = _clamp((Number(Campaign.trustworthiness) || 100) + 5, 0, 100);
    }
    state.spyLogs.unshift(`Hôn ước chính trị: ${member.name} thành hôn cùng ${sName} (${tf}) (+35 Quan Hệ Ngoại Giao).`);
    renderModal();
    return record;
  }

  function adoptGeneral(generalId, generalName, element = 'metal') {
    if (!state.family) initFamilyForFaction();
    if (state.adoptedIds.includes(generalId)) return null;
    if (typeof Campaign !== 'undefined') {
      if ((Number(Campaign.gold) || 0) < ADOPT_COST) return null;
      Campaign.gold = (Number(Campaign.gold) || 0) - ADOPT_COST;
    }
    const adopted = {
      id: generalId || `adopted_${Date.now()}`,
      name: generalName || 'Nghĩa Tử Danh Tướng',
      title: 'Nghĩa Tử Vương Phủ',
      age: 25,
      element,
      isHeir: false,
      isAdopted: true,
      marriedTo: null,
      portrait: './assets/portraits/xu_fengnian_bust.webp',
      perk: '+30 Trung Thành & có quyền kế vị'
    };
    state.family.children.push(adopted);
    state.adoptedIds.push(adopted.id);
    state.spyLogs.unshift(`Nhận ${adopted.name} làm Nghĩa Tử Vương Phủ (-${ADOPT_COST} Bạc, +30 Trung Thành).`);
    renderModal();
    return adopted;
  }

  function triggerSuccession() {
    if (!state.family) initFamilyForFaction();
    const heir = (state.family.children || []).find(c => c.isHeir) || (state.family.children || [])[0];
    if (!heir) return null;
    const oldRulerName = state.family.ruler ? state.family.ruler.name : 'Tiên Vương';
    state.family.ruler = {
      id: heir.id,
      name: heir.name,
      title: `Tân Quân Chủ (Đời ${state.generation + 1})`,
      age: heir.age,
      element: heir.element,
      portrait: heir.portrait || './assets/portraits/xu_fengnian_bust.webp',
      perk: heir.perk
    };
    state.family.children = (state.family.children || []).filter(c => c.id !== heir.id);
    // Promote gen3 into children if needed
    if (Array.isArray(state.family.gen3) && state.family.gen3.length) {
      for (const g of state.family.gen3) {
        state.family.children.push({ ...g, isHeir: false, marriedTo: null });
      }
      state.family.gen3 = [];
    }
    if (state.family.children.length) state.family.children[0].isHeir = true;
    state.generation += 1;
    _syncLegacyFamily();
    state.spyLogs.unshift(`TRUYỀN NGÔI ĐỜI ${state.generation}: ${oldRulerName} nhường ngôi cho ${state.family.ruler.name}!`);
    renderModal();
    return { generation: state.generation, newRuler: state.family.ruler };
  }

  // -------------------------------------------------------------------------
  // TURN PROCESSING (COVER/NETWORK GROWTH, TURNCOAT CHECK, AGING & BIRTHS)
  // -------------------------------------------------------------------------
  function processTurn(turnKey = null) {
    const curTurn = turnKey ?? (typeof Campaign !== 'undefined' ? Campaign.turn : null);
    if (curTurn !== null && state.lastTickTurn === curTurn) {
      return { activeSpies: state.spies.length, generation: state.generation, skipped: true };
    }
    if (curTurn !== null) state.lastTickTurn = curTurn;
    // 1. Spy cover & network progression
    const surviving = [];
    for (const spy of state.spies) {
      if (spy.status !== 'active') continue;
      const role = SPY_ROLES[spy.roleId] || SPY_ROLES.court_official;
      spy.turnsDeployed += 1;
      spy.cover = _clamp(spy.cover + role.coverGain, 0, 100);
      spy.network = _clamp(spy.network + role.networkGain, 0, 100);
      if (spy.cover < 25 && spy.turnsDeployed >= 2 && Math.random() < 0.25) {
        spy.status = 'captured';
        state.spyLogs.unshift(`⚠ Bại lộ: Mật thám ${spy.name} tại ${spy.targetFaction} bị bắt giữ do độ Che Giấu thấp!`);
        if (typeof Campaign !== 'undefined' && typeof Campaign.log === 'function') {
          Campaign.log(`⚠ GIÁN ĐIỆP BẠI LỘ! Mật thám ${spy.name} tại ${spy.targetFaction} đã bị phát hiện và bắt giữ!`, 'bm');
        }
        continue;
      }
      // Turncoat check when loyalty is critically low (< 25)
      if (spy.loyalty < 25 && spy.turnsDeployed >= 2) {
        spy.status = 'turncoat';
        state.spyLogs.unshift(`Phản biến: Mật thám ${spy.name} tại ${spy.targetFaction} bị mua chuộc làm gián điệp hai mang!`);
        continue;
      }
      surviving.push(spy);
    }
    state.spies = surviving;

    // Decrement intel fog reveal counters
    for (const fid of Object.keys(state.intelRevealedFactions)) {
      state.intelRevealedFactions[fid] = Math.max(0, state.intelRevealedFactions[fid] - 1);
      if (state.intelRevealedFactions[fid] === 0) delete state.intelRevealedFactions[fid];
    }

    // 2. Family aging every 4 turns (1 year = 4 seasons)
    if (state.family && typeof Campaign !== 'undefined' && (Campaign.turn || 1) % 4 === 0) {
      if (state.family.ruler) state.family.ruler.age += 1;
      if (state.family.spouse) state.family.spouse.age += 1;
      for (const c of (state.family.children || [])) {
        c.age += 1;
        // Married children can produce Gen 3 heir (capped at 3)
        if (c.marriedTo && (state.family.gen3 || []).length < 3 && (Campaign.turn || 1) % 8 === 0) {
          state.family.gen3.push({
            id: `gen3_${c.id}_${Campaign.turn}`,
            name: `${c.name.split(' ')[0]} Thế Tôn`,
            title: 'Vương Tôn Mới Sinh',
            age: 1,
            element: c.element || 'earth',
            parentId: c.id,
            perk: 'Huyết mạch liên hôn (+5% Uy Danh)'
          });
        }
      }
      for (const g of (state.family.gen3 || [])) g.age += 1;
    }

    renderModal();
    return { activeSpies: state.spies.length, generation: state.generation };
  }

  // -------------------------------------------------------------------------
  // UI MODAL & HUD INTEGRATION
  // -------------------------------------------------------------------------
  function openModal(tab = 'spy') {
    if (!state.family) initFamilyForFaction();
    state.activeTab = tab === 'family' ? 'family' : 'spy';
    state.modalOpen = true;
    const host = document.getElementById('tw3kV65SpyFamilyModal');
    if (host) {
      host.classList.remove('hidden');
      renderModal();
    }
    return true;
  }

  function closeModal() {
    state.modalOpen = false;
    const host = document.getElementById('tw3kV65SpyFamilyModal');
    if (host) host.classList.add('hidden');
    return true;
  }

  function renderModal() {
    const host = document.getElementById('tw3kV65SpyFamilyModal');
    if (!host) return;
    if (!state.family) initFamilyForFaction();

    const selectedSpy = state.spies.find(s => s.id === state.selectedSpyId) || state.spies[0] || null;
    const enemies = _getEnemyFactions();

    const spyTabHtml = `
      <div class="v65-panel">
        <div class="v65-section-lbl">Đặc Vụ Đang Nằm Vùng (${state.spies.length}/${MAX_SPIES})</div>
        ${state.spies.length === 0
          ? `<div style="font-size:12px;color:#b8aa92">Chưa có mật thám nào được cài đặt. Hãy phái đặc vụ vào triều đình địch.</div>`
          : state.spies.map(s => `
            <div class="v65-spy-card ${selectedSpy && selectedSpy.id === s.id ? 'selected' : ''}" data-v65-select-spy="${s.id}">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <strong>${s.name}</strong>
                <span class="v65-badge">${s.targetFaction} · ${s.roleName}</span>
              </div>
              <div class="v65-meter-row">
                <span style="width:62px">Vỏ Bọc</span>
                <div class="v65-meter"><div class="v65-meter-fill" style="width:${s.cover}%;background:#38bdf8"></div></div>
                <span>${s.cover}</span>
              </div>
              <div class="v65-meter-row">
                <span style="width:62px">Mạng Lưới</span>
                <div class="v65-meter"><div class="v65-meter-fill" style="width:${s.network}%;background:#a855f7"></div></div>
                <span>${s.network}</span>
              </div>
            </div>
          `).join('')}
        <button type="button" class="v65-tab-btn active" id="v65QuickDeploySpyBtn">+ Phái Mật Thám Mới Vào ${enemies[0] || 'BM'}</button>
      </div>
      <div class="v65-panel">
        <div class="v65-section-lbl">6 Hành Động Gián Điệp Sâu (Yêu Cầu Vỏ Bọc & Mạng Lưới)</div>
        <div class="v65-action-grid">
          ${Object.values(SPY_ACTIONS).map(a => `
            <button type="button" class="v65-action-btn" data-v65-spy-action="${a.id}">
              <div style="font-weight:700;color:#f3d287">${a.name}</div>
              <div style="font-size:11px;color:#c7b89c;margin:3px 0">${a.desc}</div>
              <div style="font-size:10px;color:#a855f7">Chi phí: ${a.networkCost} Mạng Lưới · ${a.coverCost} Vỏ Bọc</div>
            </button>
          `).join('')}
        </div>
        ${selectedSpy ? `<button type="button" class="v65-close-btn" id="v65ExtractSpyBtn" style="align-self:flex-start;margin-top:6px">Rút Đặc Vụ ${selectedSpy.name} Về Nước</button>` : ''}
        <div class="v65-section-lbl" style="margin-top:8px">Nhật Ký Mật Báo</div>
        <div style="font-size:12px;color:#d6c8ad;line-height:1.5">
          ${(state.spyLogs.slice(0, 5).map(l => `<div>• ${l}</div>`).join('')) || '<div>• Chưa có mật báo mới.</div>'}
        </div>
      </div>
    `;

    const fam = state.family;
    const familyTabHtml = `
      <div class="v65-panel">
        <div class="v65-section-lbl">Quản Trị Vương Phủ · ${fam.clanName} (Đời ${state.generation})</div>
        <button type="button" class="v65-action-btn" id="v65AdoptBtn">
          <div style="font-weight:700;color:#f3d287">Nhận Nghĩa Tử Danh Tướng (-${ADOPT_COST} Bạc)</div>
          <div style="font-size:11px;color:#c7b89c">Thêm danh tướng vào gia phả, +30 Trung Thành & có quyền kế vị.</div>
        </button>
        <button type="button" class="v65-action-btn" id="v65SuccessionBtn">
          <div style="font-weight:700;color:#f3d287">Truyền Ngôi Kế Vị Sang Đời ${state.generation + 1}</div>
          <div style="font-size:11px;color:#c7b89c">Thế Tử chính thức đăng cơ, giữ trọn huyết mạch & uy danh.</div>
        </button>
        <div class="v65-section-lbl" style="margin-top:8px">Hôn Ước Chính Trị Đã Lập (${state.marriages.length})</div>
        <div style="font-size:12px;color:#d6c8ad">
          ${state.marriages.length ? state.marriages.map(m => `<div>• ${m.memberName} × ${m.spouseName} (${m.targetFaction}, +${m.diploBonus} Ngoại giao)</div>`).join('') : '<div>• Chưa có hôn ước liên minh nào.</div>'}
        </div>
      </div>
      <div class="v65-panel">
        <div class="v65-tree-canvas">
          <div>
            <div class="v65-section-lbl">Đời 1 — Quân Chủ & Phối Ngẫu</div>
            <div class="v65-gen-row">
              <div class="v65-member-card ruler">
                <span class="v65-badge">Quân Chủ · ${fam.ruler.age} tuổi</span>
                <strong>${fam.ruler.name}</strong>
                <div style="font-size:11px;color:#cbbba0">${fam.ruler.title} · ${fam.ruler.perk}</div>
              </div>
              ${fam.spouse ? `
              <div class="v65-member-card">
                <span class="v65-badge">Phối Ngẫu · ${fam.spouse.age} tuổi</span>
                <strong>${fam.spouse.name}</strong>
                <div style="font-size:11px;color:#cbbba0">${fam.spouse.title} · ${fam.spouse.perk}</div>
              </div>` : ''}
            </div>
          </div>
          <div>
            <div class="v65-section-lbl">Đời 2 — Thế Tử, Quận Chúa & Nghĩa Tử</div>
            <div class="v65-gen-row">
              ${(fam.children || []).map(c => `
                <div class="v65-member-card ${c.isHeir ? 'heir' : ''}">
                  <span class="v65-badge">${c.isHeir ? 'THẾ TỬ KẾ VỊ' : (c.isAdopted ? 'NGHĨA TỬ' : 'HOÀNG TỘC')} · ${c.age} tuổi</span>
                  <strong>${c.name}</strong>
                  <div style="font-size:11px;color:#cbbba0">${c.title} · ${c.perk}</div>
                  <div style="display:flex;gap:6px;margin-top:4px">
                    ${!c.isHeir ? `<button type="button" class="v65-close-btn" data-v65-heir="${c.id}">Lập Thế Tử</button>` : ''}
                    ${!c.marriedTo ? `<button type="button" class="v65-close-btn" data-v65-marry="${c.id}">Liên Hôn ${enemies[0] || 'LD'}</button>` : `<span class="v65-badge">Đã kết hôn (${c.marriedTo.faction})</span>`}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
          <div>
            <div class="v65-section-lbl">Đời 3 — Vương Tôn Kế Cận (${(fam.gen3 || []).length})</div>
            <div class="v65-gen-row">
              ${(fam.gen3 || []).length ? fam.gen3.map(g => `
                <div class="v65-member-card">
                  <span class="v65-badge">Đời 3 · ${g.age} tuổi</span>
                  <strong>${g.name}</strong>
                  <div style="font-size:11px;color:#cbbba0">${g.title} · ${g.perk}</div>
                </div>
              `).join('') : '<div style="font-size:12px;color:#b8aa92">Chưa có Vương Tôn đời 3. Liên hôn để sinh thế hệ kế cận.</div>'}
            </div>
          </div>
        </div>
      </div>
    `;

    host.innerHTML = `
      <div class="v65-header">
        <div class="v65-title">
          <h2>MẠNG LƯỚI MẬT THÁM & GIA PHẢ VƯƠNG PHỦ</h2>
          <p>Gián Điệp Nằm Vùng (Vỏ Bọc & Mạng Lưới) · Cây Gia Phả 3 Đời · Hôn Nhân Chính Trị</p>
        </div>
        <div class="v65-tabs">
          <button type="button" class="v65-tab-btn ${state.activeTab === 'spy' ? 'active' : ''}" id="v65TabSpy">Mạng Lưới Mật Thám</button>
          <button type="button" class="v65-tab-btn ${state.activeTab === 'family' ? 'active' : ''}" id="v65TabFamily">Gia Phả & Hôn Nhân</button>
          <button type="button" class="v65-close-btn" id="v65CloseModalBtn">Đóng</button>
        </div>
      </div>
      <div class="v65-body">
        ${state.activeTab === 'spy' ? spyTabHtml : familyTabHtml}
      </div>
    `;

    const tSpy = document.getElementById('v65TabSpy');
    if (tSpy) tSpy.addEventListener('click', () => openModal('spy'));
    const tFam = document.getElementById('v65TabFamily');
    if (tFam) tFam.addEventListener('click', () => openModal('family'));
    const cBtn = document.getElementById('v65CloseModalBtn');
    if (cBtn) cBtn.addEventListener('click', closeModal);
    const depBtn = document.getElementById('v65QuickDeploySpyBtn');
    if (depBtn) depBtn.addEventListener('click', () => deploySpy(`Thanh Điểu #${state.spies.length + 1}`, enemies[0] || 'BM', 'general', 85));
    const extBtn = document.getElementById('v65ExtractSpyBtn');
    if (extBtn && selectedSpy) extBtn.addEventListener('click', () => extractSpy(selectedSpy.id));
    const adoptBtn = document.getElementById('v65AdoptBtn');
    if (adoptBtn) adoptBtn.addEventListener('click', () => adoptGeneral(`tranchibao_${state.adoptedIds.length + 1}`, 'Trần Chi Báo (Nghĩa Tử)', 'metal'));
    const succBtn = document.getElementById('v65SuccessionBtn');
    if (succBtn) succBtn.addEventListener('click', () => triggerSuccession());

    host.querySelectorAll('[data-v65-select-spy]').forEach(el => {
      el.addEventListener('click', () => {
        state.selectedSpyId = el.getAttribute('data-v65-select-spy');
        renderModal();
      });
    });
    host.querySelectorAll('[data-v65-spy-action]').forEach(el => {
      el.addEventListener('click', () => {
        if (selectedSpy) executeSpyAction(selectedSpy.id, el.getAttribute('data-v65-spy-action'));
      });
    });
    host.querySelectorAll('[data-v65-heir]').forEach(el => {
      el.addEventListener('click', () => designateHeir(el.getAttribute('data-v65-heir')));
    });
    host.querySelectorAll('[data-v65-marry]').forEach(el => {
      el.addEventListener('click', () => arrangeMarriage(el.getAttribute('data-v65-marry'), enemies[0] || 'LD'));
    });
  }

  function injectHudButton() {
    const hudHost = document.getElementById('tw3kHudV58Host');
    if (!hudHost) return;
    const topRight = hudHost.querySelector('.tw3k-v58-top-right') || hudHost.querySelector('.tw3k-v58-top-bar');
    if (!topRight || document.getElementById('v65OpenSpyFamilyTopBtn')) return;
    const btn = document.createElement('button');
    btn.id = 'v65OpenSpyFamilyTopBtn';
    btn.type = 'button';
    btn.className = 'v65-top-btn';
    btn.textContent = 'Mật Thám & Gia Phả';
    btn.addEventListener('click', () => openModal('spy'));
    topRight.appendChild(btn);
  }

  // -------------------------------------------------------------------------
  // SAVE / LOAD & CAMPAIGN HOOKS
  // -------------------------------------------------------------------------
  function exportSaveData() {
    return {
      version: VERSION,
      spies: _deepClone(state.spies),
      intelRevealedFactions: _deepClone(state.intelRevealedFactions),
      spyLogs: _deepClone(state.spyLogs.slice(0, 30)),
      family: _deepClone(state.family),
      marriages: _deepClone(state.marriages),
      adoptedIds: _deepClone(state.adoptedIds),
      generation: state.generation
    };
  }

  function importSaveData(data) {
    if (!data || typeof data !== 'object') return false;
    if (Array.isArray(data.spies)) state.spies = _deepClone(data.spies);
    if (data.intelRevealedFactions) state.intelRevealedFactions = _deepClone(data.intelRevealedFactions);
    if (Array.isArray(data.spyLogs)) state.spyLogs = _deepClone(data.spyLogs);
    if (data.family) state.family = _deepClone(data.family);
    if (Array.isArray(data.marriages)) state.marriages = _deepClone(data.marriages);
    if (Array.isArray(data.adoptedIds)) state.adoptedIds = _deepClone(data.adoptedIds);
    if (typeof data.generation === 'number') state.generation = data.generation;
    _syncLegacyFamily();
    renderModal();
    return true;
  }

  function hookCampaign() {
    if (typeof Campaign === 'undefined' || Campaign.__v65Hooked) return;
    Campaign.__v65Hooked = true;
    if (typeof Campaign.startNewCampaign === 'function') {
      const origStart = Campaign.startNewCampaign.bind(Campaign);
      Campaign.startNewCampaign = function patchedStartV65(...args) {
        const res = origStart(...args);
        state.spies = [];
        state.intelRevealedFactions = {};
        state.spyLogs = [];
        initFamilyForFaction(Campaign.playerFaction);
        return res;
      };
    }
    if (typeof Campaign.endTurn === 'function') {
      const origEnd = Campaign.endTurn.bind(Campaign);
      Campaign.endTurn = function patchedEndTurnV65(...args) {
        const res = origEnd(...args);
        processTurn();
        return res;
      };
    }
  }

  function mount() {
    state.mounted = true;
    hookCampaign();
    if (!state.family) initFamilyForFaction();
    injectHudButton();
    return getState();
  }

  function getState() {
    return {
      version: VERSION,
      mounted: state.mounted,
      modalOpen: state.modalOpen,
      activeTab: state.activeTab,
      activeSpiesCount: state.spies.length,
      maxSpies: MAX_SPIES,
      actionsCount: Object.keys(SPY_ACTIONS).length,
      generation: state.generation,
      marriagesCount: state.marriages.length,
      adoptedCount: state.adoptedIds.length,
      clanName: state.family ? state.family.clanName : '',
      rulerName: state.family && state.family.ruler ? state.family.ruler.name : ''
    };
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => mount(), 80);
    });
  }

  return {
    VERSION,
    MICRO_ALLOWED,
    MAX_SPIES,
    ADOPT_COST,
    SPY_ROLES,
    SPY_ACTIONS,
    mount,
    getState,
    getActiveSpies: () => state.spies.map(s => ({ ...s })),
    openModal,
    closeModal,
    initFamilyForFaction,
    deploySpy,
    extractSpy,
    executeSpyAction,
    designateHeir,
    arrangeMarriage,
    adoptGeneral,
    triggerSuccession,
    processTurn,
    exportSaveData,
    importSaveData
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KSpyFamilyV65 = TW3KSpyFamilyV65;
}
