/* ============================================================================
   TW3K FACTION AI PERSONALITIES, BRANCHING NARRATIVE EVENTS & ADVISOR v71.0
   - 6 Distinct Faction AI Personality Archetypes (BL/BM/LD/TS/WD/VD)
   - 6 Branching Tuyet Trung Han Dao Hanh Narrative Dilemmas with real effects
   - Strategic Advisor & 6-Step Guided Tutorial (Quan Su Ly Nghia Son)
   - HARD RULE: MICRO_ALLOWED = false preserved across all modules
   ============================================================================ */
const TW3KAINarrativeAdvisorV71 = (function createTw3kAINarrativeAdvisorV71() {
  'use strict';

  const MICRO_ALLOWED = false;
  const STORAGE_KEY = 'tw3k_narrative_advisor_v71';

  const FACTION_AI_PROFILES = {
    BL: {
      id: 'BL',
      name: 'Bắc Lương Vương Phủ',
      archetype: 'Thủ Biên Cố Thổ · Thiết Kỵ Phản Công',
      traits: { aggression: 62, expansion: 55, diplomacy: 68, treachery: 15, economy: 78, espionage: 64 },
      preferredStance: 'fortify',
      summary: 'Giữ vững biên ải tây bắc, bảo vệ tuyến quân lương và phản kích khi địch suy yếu.',
    },
    BM: {
      id: 'BM',
      name: 'Bắc Mãng Vương Đình',
      archetype: 'Thiết Kỵ Nam Hạ · Bành Trướng Cuồng Bạo',
      traits: { aggression: 95, expansion: 92, diplomacy: 28, treachery: 60, economy: 48, espionage: 52 },
      preferredStance: 'march',
      summary: 'Chủ động tuyên chiến, dồn kỵ binh cướp phá quân lương và áp đảo biên giới Bắc Lương.',
    },
    LD: {
      id: 'LD',
      name: 'Ly Dương Hoàng Triều',
      archetype: 'Đế Vương Tâm Thuật · Mưu Lược Chia Rẽ',
      traits: { aggression: 58, expansion: 74, diplomacy: 85, treachery: 78, economy: 86, espionage: 90 },
      preferredStance: 'ambush',
      summary: 'Ưa chuộng cài cắm gián điệp, thu phục chư hầu và kiềm chế đối thủ bằng chính trị.',
    },
    TS: {
      id: 'TS',
      name: 'Tây Sở Phục Quốc',
      archetype: 'Hào Kiệt Phục Thù · Liên Minh Kháng Địch',
      traits: { aggression: 82, expansion: 70, diplomacy: 72, treachery: 22, economy: 60, espionage: 55 },
      preferredStance: 'march',
      summary: 'Kiên định chống Ly Dương, tích cực lập liên minh và trọng nghĩa khí võ lâm.',
    },
    WD: {
      id: 'WD',
      name: 'Võ Đang & Giang Hồ Đại Phái',
      archetype: 'Ẩn Thế Cân Bằng · Ngoại Giao Trung Lập',
      traits: { aggression: 30, expansion: 34, diplomacy: 88, treachery: 12, economy: 82, espionage: 45 },
      preferredStance: 'fortify',
      summary: 'Ưu tiên hòa bình, thương mại và chỉ xuất thủ khi đại cục thiên hạ mất cân bằng.',
    },
    VD: {
      id: 'VD',
      name: 'Vũ Đế Thành (Vương Tiên Chi)',
      archetype: 'Vô Địch Cô Cao · Thách Đấu Anh Hùng',
      traits: { aggression: 45, expansion: 25, diplomacy: 50, treachery: 5, economy: 76, espionage: 20 },
      preferredStance: 'fortify',
      summary: 'Không màng tranh đoạt đất đai nhỏ lẻ, nhưng sẵn sàng thách đấu khi một Đế Quốc trỗi dậy.',
    },
  };

  const NARRATIVE_EVENTS = [
    {
      id: 'ev_bach_y_an',
      chapter: 'Hồi I · Nghi Án Kinh Thành',
      title: 'Bạch Y Án — Bí Mật Về Vương Phi Ngô Tố',
      portrait: './assets/portraits/xu_fengnian_bust.webp',
      desc: 'Mật thám Bắc Lương báo về: năm xưa tại Kinh Thành, Khâm Thiên Giám và vài đại thần Ly Dương từng nhúng tay vào Bạch Y Án. Thế tử Từ Phượng Niên sẽ xử trí ra sao?',
      choices: [
        {
          id: 'investigate_secret',
          label: 'Bí mật điều tra Khâm Thiên Giám',
          detail: '+25 Mạng Lưới Gián Điệp · +20 Uy Danh · -15 Quan hệ Ly Dương · Mở nhánh cốt truyện Ngô Tố',
          effects: { gold: -200, prestige: 20, supplies: 0, diploLD: -15, flag: 'flag_wu_su_truth' },
        },
        {
          id: 'bide_time',
          label: 'Nhẫn nhịn tích trữ quân lương',
          detail: '+600 Ngân Lượng · +25 Quân Lương · Giữ ổn định biên ải',
          effects: { gold: 600, prestige: 5, supplies: 25, diploLD: 5, flag: 'flag_patient_heir' },
        },
        {
          id: 'denounce_court',
          label: 'Công khai chất vấn Triều Đình Ly Dương',
          detail: '+45 Uy Danh · +15% Sĩ Khí Bắc Lương · -35 Quan hệ Ly Dương',
          effects: { gold: 0, prestige: 45, supplies: 0, diploLD: -35, flag: 'flag_open_defiance' },
        },
      ],
    },
    {
      id: 'ev_the_tap_bac_luong',
      chapter: 'Hồi II · Chiếu Chỉ Thế Tập',
      title: 'Chiếu Chỉ Thế Tập Bắc Lương Vương',
      portrait: './assets/portraits/ly_nghia_son_bust.webp',
      desc: 'Sứ giả Ly Dương mang chiếu chỉ đến Thanh Lương Sơn, vừa ban tước vừa ngầm cài điều khoản cắt giảm binh quyền 30 vạn thiết kỵ.',
      choices: [
        {
          id: 'accept_tactfully',
          label: 'Thụ phong ngoài mặt, giữ thực quyền trong tay',
          detail: '+350 Ngân Lượng · +20 Quan hệ Ly Dương · +15 Uy Danh',
          effects: { gold: 350, prestige: 15, supplies: 10, diploLD: 20, flag: 'flag_tactful_duke' },
        },
        {
          id: 'burn_edict',
          label: 'Đốt chiếu chỉ trước ba quân Bắc Lương',
          detail: '+65 Uy Danh · +20 Quân Lương từ hào phú · -40 Quan hệ Ly Dương',
          effects: { gold: 0, prestige: 65, supplies: 20, diploLD: -40, flag: 'flag_iron_banner' },
        },
      ],
    },
    {
      id: 'ev_ly_thuan_cuong_xuat_son',
      chapter: 'Hồi III · Kiếm Đạo Trường Dạ',
      title: 'Lý Thuần Cương Xuất Sơn — Một Tiếng Kiếm Lai',
      portrait: './assets/portraits/li_chungang_bust.webp',
      voiceId: 'ly_thuan_cuong',
      desc: 'Lão Kiếm Thần áo da cừu rời thính triều đình dưới lòng đất Thanh Lương Sơn, sẵn lòng đồng hành nếu Thế tử có đủ thành ý.',
      choices: [
        {
          id: 'gift_sword',
          label: 'Dâng danh kiếm Mộc Mã Ngưu, bái sư cầu đạo',
          detail: '-450 Ngân Lượng · +40 Uy Danh · Tăng mạnh sức mạnh Đấu Tướng Tự Động',
          effects: { gold: -450, prestige: 40, supplies: 0, diploLD: 0, flag: 'flag_sword_saint_ally' },
        },
        {
          id: 'guard_palace',
          label: 'Mời làm khách khanh trấn giữ Thanh Lương Sơn',
          detail: '+25 Uy Danh · +15 Phòng thủ Thành Trì',
          effects: { gold: 0, prestige: 25, supplies: 10, diploLD: 0, flag: 'flag_palace_guardian' },
        },
      ],
    },
    {
      id: 'ev_cu_bac_thanh_nguy_cap',
      chapter: 'Hồi IV · Thiết Kỵ Bắc Mãng',
      title: 'Cự Bắc Thành Nguy Cấp — 40 Vạn Kỵ Binh Nam Hạ',
      portrait: './assets/portraits/ho_duyen_dai_quan_bust.webp',
      voiceId: 'thac_bat_bo_tat',
      desc: 'Quân tiên phong Bắc Mãng áp sát Cự Bắc Thành giữa bão tuyết. Tướng giữ thành cầu viện khẩn cấp!',
      choices: [
        {
          id: 'cavalry_relief',
          label: 'Điều Đại Tuyết Long Kỵ chi viện thần tốc',
          detail: '+55 Uy Danh · -20 Quân Lương · Khí thế toàn quân dâng cao',
          effects: { gold: -250, prestige: 55, supplies: -20, diploLD: 10, flag: 'flag_snow_cavalry_charge' },
        },
        {
          id: 'burn_enemy_supply',
          label: 'Cố thủ thành cao, phái kỳ binh đốt kho lương Bắc Mãng',
          detail: '+35 Uy Danh · +20 Quân Lương thu được · Giảm mạnh sức công thành địch',
          effects: { gold: 200, prestige: 35, supplies: 20, diploLD: 0, flag: 'flag_raided_mang_supply' },
        },
      ],
    },
    {
      id: 'ev_luong_chau_han_han',
      chapter: 'Hồi V · Dân Tâm & Quân Lương',
      title: 'Bão Tuyết Lương Châu — Nạn Đói Biên Ải',
      portrait: './assets/portraits/cavalry_warlord_bust.webp',
      desc: 'Mùa đông kéo dài khiến nhiều châu huyện thiếu lương. Kho Bắc Lương chỉ đủ chọn một trong hai phương án trước mắt.',
      choices: [
        {
          id: 'relief_people',
          label: 'Mở kho cứu tế bá tánh ba châu',
          detail: '-500 Ngân Lượng · +40 Uy Danh · Ổn định trật tự hậu phương',
          effects: { gold: -500, prestige: 40, supplies: -10, diploLD: 10, flag: 'flag_benevolent_lord' },
        },
        {
          id: 'prioritize_army',
          label: 'Ưu tiên quân lương cho tiền tuyến chống Bắc Mãng',
          detail: '+35 Quân Lương · +150 Thuế chiến thời · -10 Uy Danh',
          effects: { gold: 150, prestige: -10, supplies: 35, diploLD: 0, flag: 'flag_war_economy' },
        },
      ],
    },
    {
      id: 'ev_vo_de_thanh_thach_dau',
      chapter: 'Hồi VI · Đỉnh Cao Thiên Hạ',
      title: 'Thư Khiêu Chiến Từ Vũ Đế Thành',
      portrait: './assets/portraits/xu_fengnian_bust.webp',
      desc: 'Vương Tiên Chi nghe danh Bắc Lương quật khởi, sai người gửi thư hẹn luận kiếm trên đầu Vũ Đế Thành.',
      choices: [
        {
          id: 'accept_duel',
          label: 'Nhận lời quyết đấu — Khẳng định bá khí Bắc Lương',
          detail: '+85 Uy Danh · Mở khóa danh hiệu Độc Cô Kiếm Ý',
          effects: { gold: 0, prestige: 85, supplies: 0, diploLD: 0, flag: 'flag_wudicheng_duel' },
        },
        {
          id: 'diplomatic_respect',
          label: 'Hồi thư kính trọng, kết giao giữ hậu phương yên ổn',
          detail: '+450 Ngân Lượng · +25 Uy Danh · +30 Quan hệ Vũ Đế Thành',
          effects: { gold: 450, prestige: 25, supplies: 15, diploLD: 0, flag: 'flag_wudicheng_truce' },
        },
      ],
    },
  ];

  const TUTORIAL_STEPS = [
    { id: 'step_stance_supply', title: '1. Thế Hành Quân & Quân Lương', hint: 'Chọn thế Hành Quân / Hạ Trại và theo dõi thanh Quân Lương để tránh hao quân mùa đông.' },
    { id: 'step_spy_network', title: '2. Cài Cắm Gián Điệp Nằm Vùng', hint: 'Phái điệp viên sang phe địch tích lũy Mạng Lưới để Đầu Độc Lương Thảo hoặc Mở Cổng Thành.' },
    { id: 'step_diplomacy', title: '3. Ngoại Giao Đa Điều Khoản', hint: 'Dùng nút “Tự Cân Bằng Điều Khoản” để ký thương ước, liên minh hoặc thu phục chư hầu.' },
    { id: 'step_formation_25d', title: '4. Dàn 6 Đội Hình Tiền Chiến', hint: 'Chọn 1 trong 6 đội hình trước trận — quân đội tự động giao chiến hoàn toàn.' },
    { id: 'step_duel_siege', title: '5. Đấu Tướng Tự Động & Công Thành', hint: 'Khai mở Đấu Tướng Tự Động để giành +18% sĩ khí và dùng Hồi Hồi Pháo phá cổng thành.' },
    { id: 'step_narrative', title: '6. Quyết Đoán Cốt Truyện Tuyết Trung', hint: 'Mỗi lựa chọn trong sự kiện phân nhánh đều mở khóa cờ cốt truyện và thưởng chiến lược lâu dài.' },
  ];

  let _resolvedEvents = {};
  let _narrativeFlags = [];
  let _completedSteps = {};
  let _activeEventId = null;
  let _prestigeBonus = 0;
  let _advisorOpen = false;
  let _mounted = false;

  function _saveState() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          resolvedEvents: _resolvedEvents,
          narrativeFlags: _narrativeFlags,
          completedSteps: _completedSteps,
          prestigeBonus: _prestigeBonus,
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
      if (d && typeof d === 'object') {
        if (d.resolvedEvents) _resolvedEvents = d.resolvedEvents;
        if (Array.isArray(d.narrativeFlags)) _narrativeFlags = d.narrativeFlags;
        if (d.completedSteps) _completedSteps = d.completedSteps;
        if (Number.isFinite(d.prestigeBonus)) _prestigeBonus = d.prestigeBonus;
      }
    } catch (_) {}
  }

  /* ---------------- FACTION AI DECISION ENGINE ---------------- */
  function evaluateFactionIntent(factionId, worldState = {}) {
    const prof = FACTION_AI_PROFILES[factionId];
    if (!prof) return null;
    const t = prof.traits;
    const gold = Number.isFinite(worldState.gold) ? worldState.gold : 2500;
    const supplies = Number.isFinite(worldState.supplies) ? worldState.supplies : 75;
    const threat = Number.isFinite(worldState.threat) ? worldState.threat : 50;

    let action = 'fortify_economy';
    let priorityScore = 50;
    let reason = prof.summary;

    if (supplies < 35) {
      action = 'encamp_resupply';
      priorityScore = 94;
      reason = `${prof.name} thiếu quân lương (${supplies}/100), lập tức hạ trại tiếp vận.`;
    } else if (t.aggression >= 80 && threat <= 75) {
      action = 'declare_war_and_raid';
      priorityScore = Math.min(99, Math.round(t.aggression * 0.7 + t.expansion * 0.3));
      reason = `${prof.name} (${prof.archetype}) phát động chiến dịch tiến công biên giới.`;
    } else if (t.espionage >= 80 && t.treachery >= 70) {
      action = 'infiltrate_and_vassalize';
      priorityScore = Math.min(96, Math.round(t.espionage * 0.6 + t.diplomacy * 0.4));
      reason = `${prof.name} ưu tiên cài gián điệp nằm vùng và ép chư hầu thần phục.`;
    } else if (t.diplomacy >= 80 && t.aggression < 45) {
      action = 'broker_coalition_peace';
      priorityScore = Math.round(t.diplomacy * 0.85);
      reason = `${prof.name} thúc đẩy thương ước và liên minh giữ thế cân bằng thiên hạ.`;
    } else if (gold < 1200) {
      action = 'tax_and_trade';
      priorityScore = 82;
      reason = `${prof.name} củng cố ngân khố và thương đạo.`;
    } else {
      action = 'defend_frontier';
      priorityScore = Math.round((t.economy + t.diplomacy) * 0.5);
      reason = `${prof.name} củng cố thành trì và chờ thời cơ phản công.`;
    }

    return {
      factionId: prof.id,
      factionName: prof.name,
      archetype: prof.archetype,
      action,
      priorityScore,
      preferredStance: prof.preferredStance,
      reason,
    };
  }

  /* ---------------- BRANCHING NARRATIVE EVENTS ---------------- */
  function getNextUnresolvedEvent() {
    return NARRATIVE_EVENTS.find((ev) => !_resolvedEvents[ev.id]) || null;
  }

  function triggerEvent(eventId) {
    const ev = NARRATIVE_EVENTS.find((e) => e.id === eventId) || getNextUnresolvedEvent();
    if (!ev) return null;
    _activeEventId = ev.id;

    if (typeof TW3KDynamicAudioV70 !== 'undefined') {
      try {
        TW3KDynamicAudioV70.playSfx('scroll_open');
        if (ev.voiceId) TW3KDynamicAudioV70.playHeroVoice(ev.voiceId);
      } catch (_) {}
    }

    renderEventModal();
    return ev;
  }

  function resolveEventChoice(eventId, choiceId) {
    const ev = NARRATIVE_EVENTS.find((e) => e.id === eventId);
    if (!ev) return { ok: false, reason: 'event_not_found' };
    if (_resolvedEvents[eventId]) return { ok: false, reason: 'already_resolved' };

    const ch = ev.choices.find((c) => c.id === choiceId);
    if (!ch) return { ok: false, reason: 'choice_not_found' };

    const eff = ch.effects || {};
    if (typeof Campaign !== 'undefined' && Campaign && Number.isFinite(Campaign.gold) && Number.isFinite(eff.gold)) {
      Campaign.gold = Math.max(0, Campaign.gold + eff.gold);
    }
    if (Number.isFinite(eff.prestige)) {
      _prestigeBonus += eff.prestige;
    }
    if (eff.flag && !_narrativeFlags.includes(eff.flag)) {
      _narrativeFlags.push(eff.flag);
    }

    _resolvedEvents[eventId] = {
      choiceId: ch.id,
      label: ch.label,
      flag: eff.flag || null,
      prestigeDelta: eff.prestige || 0,
      goldDelta: eff.gold || 0,
    };
    _completedSteps.step_narrative = true;
    _activeEventId = null;

    if (typeof TW3KDynamicAudioV70 !== 'undefined') {
      try { TW3KDynamicAudioV70.playSfx('jade_seal'); } catch (_) {}
    }

    _saveState();
    renderEventModal();
    renderAdvisorPanel();

    return {
      ok: true,
      eventId,
      choiceId: ch.id,
      flag: eff.flag || null,
      prestigeTotalBonus: _prestigeBonus,
      resolvedCount: Object.keys(_resolvedEvents).length,
    };
  }

  /* ---------------- STRATEGIC ADVISOR & TUTORIAL ---------------- */
  function completeTutorialStep(stepId) {
    if (!TUTORIAL_STEPS.some((s) => s.id === stepId)) return false;
    _completedSteps[stepId] = true;
    _saveState();
    renderAdvisorPanel();
    return true;
  }

  function getContextualAdvice() {
    const tips = [];
    const pf = (typeof Campaign !== 'undefined' && Campaign && Campaign.playerFaction) ? Campaign.playerFaction : 'BL';
    const advisorMap = {
      BL: { advisorName: 'Lý Nghĩa Sơn', advisorTitle: 'Bắc Lương Đệ Nhất Mưu Sĩ', genId: 'ly_nghia_son', portrait: './assets/portraits/ly_nghia_son_bust.webp', rivalHint: 'Ly Dương / Bắc Mãng' },
      LD: { advisorName: 'Trương Cự Lộc', advisorTitle: 'Ly Dương Nội Các Thủ Phụ', genId: 'truong_cu_loc', portrait: './assets/portraits/ly_nghia_son_bust.webp', rivalHint: 'Bắc Lương / Tây Sở' },
      TS: { advisorName: 'Tào Trường Khanh', advisorTitle: 'Tây Sở Thanh Y Nho Thánh', genId: 'tao_truong_khanh', portrait: './assets/portraits/ly_nghia_son_bust.webp', rivalHint: 'Ly Dương / Bắc Mãng' },
      BM: { advisorName: 'Bắc Mãng Quốc Sư', advisorTitle: 'Bắc Mãng Nam Triều Mưu Chủ', genId: 'tran_chi_bao', portrait: './assets/portraits/ly_nghia_son_bust.webp', rivalHint: 'Bắc Lương / Ly Dương' },
      WD: { advisorName: 'Hồng Tẩy Tượng', advisorTitle: 'Võ Đang Sơn Chưởng Giáo', genId: 'hong_tay_tuong', portrait: './assets/portraits/ly_nghia_son_bust.webp', rivalHint: 'các thế lực lân cận' },
      VD: { advisorName: 'Võ Đế Thành Mưu Sĩ', advisorTitle: 'Đông Hải Thành Chủ Thân Tín', genId: 'vuong_tien_chi', portrait: './assets/portraits/ly_nghia_son_bust.webp', rivalHint: 'Ly Dương / Bắc Mãng' },
    };
    const meta = advisorMap[pf] || advisorMap.BL;
    const resolvedPortrait = (typeof TW3KArtPackV57 !== 'undefined' && typeof TW3KArtPackV57.getPortraitPath === 'function')
      ? TW3KArtPackV57.getPortraitPath(meta.genId, 'bust')
      : meta.portrait;
    const gold = (typeof Campaign !== 'undefined' && Campaign && Number.isFinite(Campaign.gold)) ? Campaign.gold : 2500;
    if (gold < 1000) {
      tips.push('Ngân khố đang cạn (< 1.000 lượng): hãy ký thương ước ở Phủ Ngoại Giao hoặc mở thương điếm.');
    } else {
      tips.push(`Ngân khố dồi dào (${gold} lượng): thích hợp chiêu mộ tinh binh hoặc phái gián điệp sang ${meta.rivalHint}.`);
    }
    const pendingEv = getNextUnresolvedEvent();
    if (pendingEv) {
      tips.push(`Sự kiện cốt truyện đang chờ quyết đoán: “${pendingEv.title}”.`);
    } else {
      tips.push('Đã hoàn tất toàn bộ 6 sự kiện cốt truyện Tuyết Trung — sẵn sàng tiến tới Xưng Đế!');
    }
    tips.push('Mẹo chiến thuật: Chọn sẵn 1 trong 6 đội hình trước khi Khai Chiến và bật Đấu Tướng Tự Động để giành +18% sĩ khí.');
    return {
      advisorName: meta.advisorName,
      advisorTitle: meta.advisorTitle,
      portrait: resolvedPortrait,
      completedSteps: Object.keys(_completedSteps).length,
      totalSteps: TUTORIAL_STEPS.length,
      tips,
    };
  }

  /* ---------------- UI MODALS & ADVISOR PANEL ---------------- */
  function renderEventModal() {
    if (typeof document === 'undefined') return;
    const host = document.getElementById('tw3kV71EventModal');
    if (!host) return;

    const ev = NARRATIVE_EVENTS.find((e) => e.id === _activeEventId);
    if (!ev) {
      host.classList.add('hidden');
      host.innerHTML = '';
      return;
    }

    const choiceHtml = ev.choices.map((c) => `
      <button type="button" class="tw3k-v71-choice" data-v71-ev="${ev.id}" data-v71-ch="${c.id}">
        <div class="tw3k-v71-choice-title">❖ ${c.label}</div>
        <div class="tw3k-v71-choice-detail">${c.detail}</div>
      </button>
    `).join('');

    host.innerHTML = `
      <div class="tw3k-v71-backdrop">
        <div class="tw3k-v71-modal">
          <div class="tw3k-v71-chap">${ev.chapter}</div>
          <div class="tw3k-v71-head">
            <img class="tw3k-v71-port" src="${ev.portrait}" alt="${ev.title}" />
            <div>
              <h3 class="tw3k-v71-title">${ev.title}</h3>
              <p class="tw3k-v71-desc">${ev.desc}</p>
            </div>
          </div>
          <div class="tw3k-v71-choices">${choiceHtml}</div>
        </div>
      </div>
    `;
    host.classList.remove('hidden');

    if (typeof host.querySelectorAll === 'function') {
      host.querySelectorAll('[data-v71-ch]').forEach((btn) => {
        btn.onclick = () => resolveEventChoice(btn.dataset.v71Ev, btn.dataset.v71Ch);
      });
    }
  }

  function renderAdvisorPanel() {
    if (typeof document === 'undefined') return;
    const host = document.getElementById('tw3kV71AdvisorPanel');
    if (!host) return;

    const adv = getContextualAdvice();
    const stepsHtml = TUTORIAL_STEPS.map((s) => {
      const done = Boolean(_completedSteps[s.id]);
      return `<div class="tw3k-v71-step ${done ? 'done' : ''}" data-v71-step="${s.id}">
        <span>${done ? '✓' : '○'} ${s.title}</span>
      </div>`;
    }).join('');

    host.innerHTML = `
      <div class="tw3k-v71-adv-card">
        <div class="tw3k-v71-adv-top">
          <img class="tw3k-v71-adv-port" src="${adv.portrait}" alt="${adv.advisorName}" />
          <div>
            <div class="tw3k-v71-adv-name">📜 Quân Sư ${adv.advisorName}</div>
            <div class="tw3k-v71-adv-sub">${adv.advisorTitle} · ${adv.completedSteps}/${adv.totalSteps} mục tiêu</div>
          </div>
          <button type="button" class="tw3k-v71-ev-btn" data-v71-open-ev="1">⚡ Sự Kiện</button>
        </div>
        <div class="tw3k-v71-adv-tip">${adv.tips[0]}</div>
        <div class="tw3k-v71-steps">${stepsHtml}</div>
      </div>
    `;
    host.classList.remove('hidden');

    if (typeof host.querySelectorAll === 'function') {
      const evBtn = host.querySelector('[data-v71-open-ev]');
      if (evBtn) evBtn.onclick = () => triggerEvent();
      host.querySelectorAll('[data-v71-step]').forEach((el) => {
        el.onclick = () => completeTutorialStep(el.dataset.v71Step);
      });
    }
  }

  function resetCampaignState() {
    _resolvedEvents = {};
    _narrativeFlags = [];
    _activeEventId = null;
    _prestigeBonus = 0;
    _saveState();
    renderEventModal();
    renderAdvisorPanel();
    return true;
  }

  function getTelemetry() {
    return {
      version: '71.0',
      aiFactionCount: Object.keys(FACTION_AI_PROFILES).length,
      narrativeEventCount: NARRATIVE_EVENTS.length,
      resolvedEventCount: Object.keys(_resolvedEvents).length,
      narrativeFlags: _narrativeFlags.slice(),
      prestigeBonus: _prestigeBonus,
      tutorialCompleted: Object.keys(_completedSteps).length,
      tutorialTotal: TUTORIAL_STEPS.length,
    };
  }

  function mount() {
    if (_mounted) return;
    _mounted = true;
    _loadState();
    renderAdvisorPanel();
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
      try { mount(); } catch (_) {}
    });
  }

  function computeStrategicOrders(campaign, factionId) {
    const out = {
      factionId,
      retreatCityId: null,
      pincerTargetId: null,
      hegemonFactionId: null,
      shouldCoalition: false,
      shouldSueForPeace: false,
      peaceOffer: null,
    };
    if (!campaign || !Array.isArray(campaign.cities) || !factionId) return out;
    const cities = campaign.cities;
    const armies = Array.isArray(campaign.armies) ? campaign.armies : [];
    const pf = campaign.playerFaction || 'BL';
    const ownedCities = cities.filter((c) => c.owner === factionId);
    if (!ownedCities.length) return out;
    const fArmies = armies.filter((a) => a.faction === factionId);

    // 1. Hegemon containment coalition
    const counts = {};
    for (const c of cities) {
      if (c.owner && c.owner !== 'REBEL') counts[c.owner] = (counts[c.owner] || 0) + 1;
    }
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    if (sorted.length >= 2) {
      const [topFac, topCnt] = sorted[0];
      const secondCnt = sorted[1][1];
      if (topCnt >= 6 && topCnt - secondCnt >= 3) {
        out.hegemonFactionId = topFac;
        out.shouldCoalition = factionId !== topFac;
      }
    }

    // 2. Retreat to defend threatened capital or last <= 2 cities
    const fInfo = (typeof FACTIONS !== 'undefined' && FACTIONS[factionId]) ? FACTIONS[factionId] : null;
    const criticalCities = ownedCities.length <= 2
      ? ownedCities
      : ownedCities.filter((c) => c.id === fInfo?.capitalId || c.isCapital === factionId);
    for (const cc of criticalCities) {
      const besieged = Boolean(campaign.sieges && campaign.sieges[cc.id]);
      const adjHostile = (cc.links || []).some((lid) => {
        const lCity = cities.find((x) => x.id === lid);
        if (!lCity) return false;
        return armies.some((a) => a.cityId === lid && a.faction !== factionId && a.faction !== 'REBEL' && (a.faction !== pf ? true : campaign.diplo?.[factionId] === 'war'));
      });
      if (besieged || adjHostile) {
        out.retreatCityId = cc.id;
        break;
      }
    }

    // 3. Coordinated pincer on weakest reachable enemy city when >= 2 armies
    if (fArmies.length >= 2) {
      const candidateIds = new Set();
      for (const a of fArmies) {
        const origin = cities.find((c) => c.id === a.cityId);
        if (!origin || !Array.isArray(origin.links)) continue;
        for (const lid of origin.links) {
          const target = cities.find((c) => c.id === lid);
          if (!target || target.owner === factionId) continue;
          if (target.owner === pf && campaign.diplo?.[factionId] === 'ally') continue;
          candidateIds.add(lid);
        }
      }
      let bestId = null;
      let bestScore = Infinity;
      for (const cid of candidateIds) {
        const c = cities.find((x) => x.id === cid);
        const defA = armies.find((a) => a.cityId === cid && a.faction === c.owner);
        const defHp = defA ? (defA.squads || []).reduce((s, sq) => s + (sq.currentHp || 0), 0) : 0;
        const score = defHp + (c.wallLvl || 1) * 400 + (c.owner === out.hegemonFactionId ? -600 : 0);
        if (score < bestScore) {
          bestScore = score;
          bestId = cid;
        }
      }
      out.pincerTargetId = bestId;
    }

    // 4. Proactive peace offer when weakened and at war with player
    if (campaign.diplo?.[factionId] === 'war') {
      const initCnt = campaign.initialCityCounts?.[factionId] || 3;
      const lostHalf = ownedCities.length <= Math.max(1, Math.floor(initCnt * 0.5));
      const allBattered = fArmies.length === 0 || fArmies.every((a) => {
        const sqs = a.squads || [];
        if (!sqs.length) return true;
        const avgRatio = sqs.reduce((s, sq) => {
          const maxH = (typeof UNIT_TYPES !== 'undefined' && UNIT_TYPES[sq.type]?.maxHp) ? UNIT_TYPES[sq.type].maxHp * (sq.countScale || 1) : 1200;
          return s + (sq.currentHp || 0) / Math.max(1, maxH);
        }, 0) / sqs.length;
        return avgRatio < 0.40;
      });
      if (lostHalf || allBattered) {
        out.shouldSueForPeace = true;
        out.peaceOffer = { gold: 240, food: 180 };
      }
    }

    return out;
  }

  return {
    MICRO_ALLOWED,
    version: '71.0',
    FACTION_AI_PROFILES,
    NARRATIVE_EVENTS,
    TUTORIAL_STEPS,
    mount,
    evaluateFactionIntent,
    computeStrategicOrders,
    getNextUnresolvedEvent,
    triggerEvent,
    resolveEventChoice,
    completeTutorialStep,
    getContextualAdvice,
    renderEventModal,
    renderAdvisorPanel,
    resetCampaignState,
    getTelemetry,
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KAINarrativeAdvisorV71 = TW3KAINarrativeAdvisorV71;
}
