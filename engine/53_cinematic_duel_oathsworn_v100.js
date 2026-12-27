/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 100 (v100.0)
 * Cinematic Duel System (3-Act Wuxia Auto-Duel + Split-Screen 2K Portrait Stage)
 * & Oathsworn Revenge (Huyết Thệ Báo Thù + Canonical & Dynamic Brotherhood Bonds)
 * Hard Rule: MICRO_ALLOWED = false (All duel policies locked once battle starts)
 * ============================================================================ */

const TW3KCinematicDuelOathswornV100 = (() => {
  'use strict';

  const VERSION = '100.0.0';
  const MICRO_ALLOWED = false;
  const STORAGE_KEY = 'tw3k_v100_duel_oathsworn';

  const DUEL_POLICIES_3_V100 = {
    honor_accept: {
      id: 'honor_accept',
      name: 'Chấp Nhận Khiêu Chiến',
      enName: 'Honor Code',
      icon: '⚔️',
      minWinProb: 0.35,
      openingAtkMult: 1.0,
      victoryMoraleSwing: 18,
      refuseMoralePenalty: -4,
      desc: 'Tự động nghênh chiến khi tỷ lệ thắng ≥ 35%; thắng đơn đấu tăng +18 sĩ khí toàn quân.'
    },
    aggressive_challenge: {
      id: 'aggressive_challenge',
      name: 'Chủ Động Khiêu Chiến',
      enName: 'Aggressive Duelist',
      icon: '🔥',
      minWinProb: 0.0,
      openingAtkMult: 1.10,
      victoryMoraleSwing: 22,
      refuseMoralePenalty: 0,
      desc: 'Chủ động phát động đơn đấu với tướng địch gần nhất (+10% uy lực khai chiêu, +22 sĩ khí khi thắng).'
    },
    refuse_duel: {
      id: 'refuse_duel',
      name: 'Từ Chối Đơn Đấu',
      enName: 'Hold Formation',
      icon: '🛡️',
      minWinProb: 1.01,
      openingAtkMult: 1.0,
      victoryMoraleSwing: 0,
      refuseMoralePenalty: -4,
      desc: 'Khước từ mọi lời thách đấu để bảo toàn chủ tướng (-4 sĩ khí tức thì nhưng giữ chặt đội hình).'
    }
  };

  const SIGNATURE_TECHNIQUES_V100 = {
    tu_phuong_nien:  { name: 'Đại Hoàng Đình • Xuân Lôi Đao', mult: 1.24, quote: 'Thế tử Bắc Lương ở đây, kẻ nào dám bước lên!' },
    ly_thuan_cuong:  { name: 'Nhất Kiếm Tiên Nhân Quỳ',       mult: 1.32, quote: 'Thiên bất sinh Lý Thuần Cương, kiếm đạo vạn cổ như trường dạ!' },
    vuong_tien_chi:  { name: 'Hải Thượng Độc Tôn Quyền',      mult: 1.34, quote: 'Võ Đế Thành đầu thành sáu mươi năm, ngươi là người thứ mấy?' },
    dang_thai_a:     { name: 'Phi Kiếm Thập Nhị Đạo',         mult: 1.30, quote: 'Thử xem phi kiếm Đào Hoa Đảo nhanh hay mệnh ngươi cứng!' },
    tran_chi_bao:    { name: 'Mai Tử Tửu • Bá Vương Thương',  mult: 1.26, quote: 'Bạch Y Binh Tiên xuất thương, vạn quân không cản nổi!' },
    thac_bat_bo_tat: { name: 'Bắc Mãng Vô Địch Đao',          mult: 1.30, quote: 'Thảo nguyên Bắc Mãng chỉ tin vào cường giả!' },
    tao_truong_khanh:{ name: 'Nho Thánh Thanh Y Tụ Càn Khôn', mult: 1.28, quote: 'Tây Sở tuy mất, khí tiết nho sinh vẫn bất diệt!' },
    nam_cung_pho_xa: { name: 'Song Đao Thập Cửu Đình',        mult: 1.29, quote: 'Xuân Lôi, Tú Đông ra vỏ — mười chín đao đoạt hồn!' },
    tu_yen_binh:     { name: 'Đông Việt Kiếm Trì • Nhược Thủy', mult: 1.25, quote: 'Hộ vệ thế tử, lấy thân chắn vạn kỵ!' },
    vien_ta_tong:    { name: 'Thiết Kỵ Trường Mâu Phá Trận',  mult: 1.20, quote: 'Bắc Lương thiết kỵ chưa từng biết lui bước!' },
    tru_loc_son:     { name: 'Trọng Giáp Sơn Nhạc Trảm',      mult: 1.18, quote: 'Dám đụng đến Bắc Lương, bước qua xác ta trước!' }
  };

  const ELEMENT_FALLBACK_TECHNIQUES = {
    fire:  { name: 'Liệt Hỏa Phần Thiên Trảm', mult: 1.18, quote: 'Hỏa thế ngút trời, nhất kích phá trận!' },
    wood:  { name: 'Thanh Long Yển Nguyệt Thế', mult: 1.18, quote: 'Chiến ý bất tuyệt, sinh tử phân minh!' },
    metal: { name: 'Canh Kim Phá Giáp Thương', mult: 1.16, quote: 'Thép rèn trăm lửa, cứng hơn vạn thuẫn!' },
    water: { name: 'Hàn Giang Tuyết Ảnh Kiếm', mult: 1.15, quote: 'Mưu định hậu động, một kiếm phong hầu!' },
    earth: { name: 'Hậu Thổ Trấn Nhạc Đao',    mult: 1.15, quote: 'Vững như Thái Sơn, chấn nhiếp tam quân!' }
  };

  const CANONICAL_OATHSWORN_BONDS_V100 = [
    { a: 'tu_phuong_nien', b: 'khuong_ne',      title: 'Sinh Tử Tương Y' },
    { a: 'tu_phuong_nien', b: 'tu_yen_binh',    title: 'Huyết Mạch Huynh Đệ' },
    { a: 'tu_phuong_nien', b: 'on_hoa',         title: 'Giang Hồ Tri Kỷ' },
    { a: 'tu_kieu_tre',    b: 'tran_chi_bao',   title: 'Nghĩa Phụ Nghĩa Tử' },
    { a: 'vien_ta_tong',   b: 'tru_loc_son',    title: 'Bắc Lương Song Bích' },
    { a: 'ly_thuan_cuong', b: 'tu_phuong_nien', title: 'Sư Đồ Kiếm Đạo' },
    { a: 'thac_bat_bo_tat',b: 'ho_lac_khoi',    title: 'Bắc Mãng Lang Minh' }
  ];

  const state = {
    mounted: false,
    duelPolicy: 'honor_accept',
    lockedInBattle: false,
    duelHistory: [],
    bloodFeuds: [], // [{ avengerId, killerId, fallenId, createdAt }]
    activeOverlayDuel: null,
    totalDuelsSimulated: 0,
    totalRevengesTriggered: 0
  };

  function isBattleRunning() {
    if (typeof App !== 'undefined' && App && App.phase && App.phase !== 'deploy') {
      return true;
    }
    return Boolean(state.lockedInBattle);
  }

  function loadPersisted() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d.duelPolicy && DUEL_POLICIES_3_V100[d.duelPolicy]) state.duelPolicy = d.duelPolicy;
      if (Array.isArray(d.bloodFeuds)) state.bloodFeuds = d.bloodFeuds.slice(-30);
      if (Array.isArray(d.duelHistory)) state.duelHistory = d.duelHistory.slice(-20);
    } catch (_) {
      // ignore storage errors
    }
  }

  function savePersisted() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        duelPolicy: state.duelPolicy,
        bloodFeuds: state.bloodFeuds.slice(-30),
        duelHistory: state.duelHistory.slice(-20)
      }));
    } catch (_) {
      // ignore storage errors
    }
  }

  function setDuelPolicy(policyId) {
    if (isBattleRunning()) {
      return { ok: false, reason: 'LOCKED_0_MICRO', message: 'Chính sách đấu tướng đã khóa khi khai chiến (0-Micro).' };
    }
    if (!DUEL_POLICIES_3_V100[policyId]) {
      return { ok: false, reason: 'INVALID_POLICY' };
    }
    state.duelPolicy = policyId;
    savePersisted();
    return { ok: true, policyId, policy: DUEL_POLICIES_3_V100[policyId] };
  }

  function setBattleLock(locked) {
    state.lockedInBattle = Boolean(locked);
    return state.lockedInBattle;
  }

  function resolveGeneralPortrait(genId) {
    if (!genId || genId === 'none') return './assets/portraits/tu_kieu_bust.webp';
    if (typeof window !== 'undefined' && window.TW3KHeroicFullBodyCompleteV93?.getFullBodyPortrait) {
      const fb = window.TW3KHeroicFullBodyCompleteV93.getFullBodyPortrait(genId);
      if (fb) return fb;
    }
    if (typeof window !== 'undefined' && window.TW3KUniqueFullBodyExceptionalV87?.getFullBodyPortrait) {
      const ufb = window.TW3KUniqueFullBodyExceptionalV87.getFullBodyPortrait(genId);
      if (ufb) return ufb;
    }
    if (typeof window !== 'undefined' && window.TW3KPortraits201CompleteV81?.getPortraitPath) {
      const p = window.TW3KPortraits201CompleteV81.getPortraitPath(genId);
      if (p) return p;
    }
    return './assets/portraits/tu_kieu_bust.webp';
  }

  function getGeneralInfo(genId) {
    const g = (typeof GENERALS !== 'undefined' && GENERALS && GENERALS[genId]) ? GENERALS[genId] : null;
    const elem = (typeof getGeneralElement === 'function') ? getGeneralElement(genId) : { id: 'earth', name: 'Thổ (Thống Soái)' };
    const tech = SIGNATURE_TECHNIQUES_V100[genId] || ELEMENT_FALLBACK_TECHNIQUES[elem.id] || ELEMENT_FALLBACK_TECHNIQUES.earth;
    return {
      id: genId || 'unknown',
      name: g?.name || genId || 'Vô Danh Tướng',
      atk: g?.atk ?? 78,
      def: g?.def ?? 75,
      cmd: g?.cmd ?? 74,
      element: elem,
      technique: tech,
      portrait: resolveGeneralPortrait(genId)
    };
  }

  function areOathsworn(genA, genB) {
    if (!genA || !genB || genA === genB) return false;
    const canon = CANONICAL_OATHSWORN_BONDS_V100.find(
      (b) => (b.a === genA && b.b === genB) || (b.a === genB && b.b === genA)
    );
    if (canon) return { bonded: true, source: 'canonical', title: canon.title };

    if (typeof window !== 'undefined' && window.TW3KCourtOathswornV75?.isOathsworn) {
      if (window.TW3KCourtOathswornV75.isOathsworn(genA, genB)) {
        return { bonded: true, source: 'dynamic_court', title: 'Kết Nghĩa Kim Lan' };
      }
    }
    return { bonded: false, source: null, title: null };
  }

  function hasBloodFeud(avengerId, killerId) {
    return state.bloodFeuds.some((f) => f.avengerId === avengerId && f.killerId === killerId);
  }

  function makeDeterministicRand(seedNum) {
    let s = (seedNum >>> 0) || 1002026;
    return () => {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function estimateDuelWinProbability(attGenId, defGenId) {
    const a = getGeneralInfo(attGenId);
    const d = getGeneralInfo(defGenId);
    const wx = typeof getWuxingDuelMult === 'function' ? getWuxingDuelMult(attGenId, defGenId) : { mult: 1.0, relation: 'neutral', label: '' };
    const aScore = (a.atk * 1.2 + a.def * 0.8 + a.cmd * 0.3) * wx.mult * (hasBloodFeud(attGenId, defGenId) ? 1.15 : 1.0);
    const dScore = (d.atk * 1.2 + d.def * 0.8 + d.cmd * 0.3) * (hasBloodFeud(defGenId, attGenId) ? 1.15 : 1.0);
    const prob = aScore / Math.max(1, aScore + dScore);
    return Number(Math.max(0.05, Math.min(0.95, prob)).toFixed(3));
  }

  function simulateCinematicDuel(attUnit, defUnit, context = {}) {
    const attGenId = typeof attUnit === 'string' ? attUnit : (attUnit?.general || attUnit?.id || 'tu_phuong_nien');
    const defGenId = typeof defUnit === 'string' ? defUnit : (defUnit?.general || defUnit?.id || 'thac_bat_bo_tat');
    const policy = DUEL_POLICIES_3_V100[context.policyId || state.duelPolicy] || DUEL_POLICIES_3_V100.honor_accept;
    const winProb = estimateDuelWinProbability(attGenId, defGenId);

    if (policy.id === 'refuse_duel' || winProb < policy.minWinProb) {
      return {
        ok: true,
        accepted: false,
        refused: true,
        policyId: policy.id,
        winProb,
        moralePenalty: policy.refuseMoralePenalty,
        summary: `${getGeneralInfo(attGenId).name} chọn giữ trận địa, khước từ đơn đấu (${policy.refuseMoralePenalty} sĩ khí).`
      };
    }

    const a = getGeneralInfo(attGenId);
    const d = getGeneralInfo(defGenId);
    const wxA = typeof getWuxingDuelMult === 'function' ? getWuxingDuelMult(attGenId, defGenId) : { mult: 1.0, label: '' };
    const wxD = typeof getWuxingDuelMult === 'function' ? getWuxingDuelMult(defGenId, attGenId) : { mult: 1.0, label: '' };
    const feudA = hasBloodFeud(attGenId, defGenId) ? 1.15 : 1.0;
    const feudD = hasBloodFeud(defGenId, attGenId) ? 1.15 : 1.0;

    const seed = context.seed || (attGenId.length * 997 + defGenId.length * 313 + 100);
    const rand = makeDeterministicRand(seed);

    let hpA = 100;
    let hpD = 100;
    const rounds = [];
    const actNames = [
      'Hiệp 1 — Khai Chiêu Thăm Dò',
      'Hiệp 2 — Tuyệt Kỹ Đỉnh Phong',
      'Hiệp 3 — Quyết Đấu Sinh Tử'
    ];

    for (let r = 0; r < 3; r++) {
      const isUltimate = r === 1;
      const openBoost = r === 0 ? policy.openingAtkMult : 1.0;
      const techMultA = isUltimate ? a.technique.mult : 1.0;
      const techMultD = isUltimate ? d.technique.mult : 1.0;

      const dmgToD = Math.max(10, Math.round(
        ((a.atk * 0.42 - d.def * 0.16) * wxA.mult * openBoost * techMultA * feudA) * (0.88 + rand() * 0.28)
      ));
      const dmgToA = Math.max(10, Math.round(
        ((d.atk * 0.42 - a.def * 0.16) * wxD.mult * techMultD * feudD) * (0.88 + rand() * 0.28)
      ));

      hpD = Math.max(0, hpD - dmgToD);
      hpA = Math.max(0, hpA - dmgToA);

      rounds.push({
        round: r + 1,
        actTitle: actNames[r],
        attackerSkill: isUltimate ? a.technique.name : 'Chiêu Thức Cơ Bản',
        defenderSkill: isUltimate ? d.technique.name : 'Chiêu Thức Cơ Bản',
        dmgToDefender: dmgToD,
        dmgToAttacker: dmgToA,
        hpAttackerAfter: hpA,
        hpDefenderAfter: hpD,
        vfx: isUltimate ? 'gold_slash_shockwave' : 'steel_clash_sparks',
        narration: isUltimate
          ? `${a.name} tung tuyệt kỹ 【${a.technique.name}】 gây ${dmgToD}% sát thương; ${d.name} đáp trả bằng 【${d.technique.name}】 gây ${dmgToA}%!`
          : `${a.name} và ${d.name} giao phong nảy lửa (${dmgToD}% vs ${dmgToA}% sát thương).`
      });

      if (hpA <= 0 || hpD <= 0) break;
    }

    const attackerWon = hpA >= hpD;
    const winner = attackerWon ? a : d;
    const loser = attackerWon ? d : a;
    const loserHp = attackerWon ? hpD : hpA;
    const loserStatus = loserHp <= 0 ? 'slain' : loserHp <= 25 ? 'wounded' : 'retreated';

    const record = {
      ok: true,
      accepted: true,
      refused: false,
      policyId: policy.id,
      wuxingNote: wxA.label || wxD.label || 'Ngũ Hành Cân Bằng',
      attacker: { id: a.id, name: a.name, portrait: a.portrait, hpRemaining: hpA, technique: a.technique.name, quote: a.technique.quote },
      defender: { id: d.id, name: d.name, portrait: d.portrait, hpRemaining: hpD, technique: d.technique.name, quote: d.technique.quote },
      winnerId: winner.id,
      winnerName: winner.name,
      loserId: loser.id,
      loserName: loser.name,
      loserStatus,
      moraleSwingWinner: policy.victoryMoraleSwing || 18,
      moraleSwingLoser: -22,
      rounds,
      timestamp: Date.now()
    };

    state.activeOverlayDuel = record;
    state.totalDuelsSimulated++;
    state.duelHistory.push({
      winnerId: record.winnerId,
      loserId: record.loserId,
      loserStatus: record.loserStatus,
      rounds: record.rounds.length
    });
    savePersisted();

    return record;
  }

  function applyOathswornProximityAura(battleState) {
    if (!battleState || !Array.isArray(battleState.units)) {
      return { ok: false, activeBonds: 0 };
    }
    let activeBonds = 0;
    const units = battleState.units;
    for (let i = 0; i < units.length; i++) {
      for (let j = i + 1; j < units.length; j++) {
        const u1 = units[i];
        const u2 = units[j];
        if (u1.faction !== u2.faction || !u1.general || !u2.general) continue;
        const bond = areOathsworn(u1.general, u2.general);
        if (bond.bonded) {
          activeBonds++;
          [u1, u2].forEach((u) => {
            if (!u._v100OathAuraApplied) {
              u.buffAtk = Number(((u.buffAtk || 1) * 1.08).toFixed(3));
              u.buffDef = Number(((u.buffDef || 1) * 1.08).toFixed(3));
              u.morale = Math.min(100, (u.morale || 70) + 8);
              u._v100OathAuraApplied = true;
              u.oathBondTitle = bond.title;
            }
          });
        }
      }
    }
    return { ok: true, activeBonds };
  }

  function triggerOathswornRevenge(fallenUnit, killerUnit, battleState) {
    if (!fallenUnit || !battleState || !Array.isArray(battleState.units)) {
      return { ok: false, triggeredCount: 0, avengers: [] };
    }
    const fallenGen = fallenUnit.general || fallenUnit.id;
    const killerGen = killerUnit?.general || killerUnit?.id || null;
    const avengers = [];

    battleState.units.forEach((u) => {
      if (u.faction !== fallenUnit.faction || u.id === fallenUnit.id || u.routed || (u.hp !== undefined && u.hp <= 0)) {
        return;
      }
      const bond = areOathsworn(fallenGen, u.general);
      if (!bond.bonded) return;

      u.oathswornRevengeActive = true;
      u.oathBondTitle = bond.title;
      u.buffAtk = Number(((u.buffAtk || 1) * 1.35).toFixed(3));
      u.buffSpeed = Number(((u.buffSpeed || 1) * 1.20).toFixed(3));
      u.morale = 100;
      u.moraleImmune = true;
      u.vengeanceTargetId = killerUnit?.id || null;
      u.vengeanceBonusVsKiller = 1.25;
      u.statusLabel = 'Huyết Thệ Báo Thù!';

      avengers.push({
        unitId: u.id,
        generalId: u.general,
        bondTitle: bond.title,
        killerId: killerGen
      });

      if (killerGen && !hasBloodFeud(u.general, killerGen)) {
        state.bloodFeuds.push({
          avengerId: u.general,
          killerId: killerGen,
          fallenId: fallenGen,
          createdAt: Date.now()
        });
      }
    });

    if (avengers.length > 0) {
      state.totalRevengesTriggered += avengers.length;
      if (battleState.stats) {
        battleState.stats.oathswornRevenges = (battleState.stats.oathswornRevenges || 0) + avengers.length;
      }
      savePersisted();
    }

    return {
      ok: true,
      triggeredCount: avengers.length,
      avengers,
      proclamation: avengers.length > 0
        ? `HUYẾT THỆ BÁO THÙ! ${avengers.map((a) => getGeneralInfo(a.generalId).name).join(', ')} cuồng nộ báo thù cho ${getGeneralInfo(fallenGen).name} (+35% ATK, +20% Tốc Độ, Bất Khuất)!`
        : ''
    };
  }

  function renderDuelOverlayHtml(duelRecord) {
    const d = duelRecord || state.activeOverlayDuel;
    if (!d || !d.accepted) {
      return '<div class="p-4 bg-[#140d0a] border border-[#8c6632] rounded text-[#e8d9bd] text-sm">Chưa có trận Đấu Tướng điện ảnh nào đang diễn ra.</div>';
    }
    const roundsHtml = d.rounds.map((r) => `
      <div class="p-2 rounded bg-[#1d120e] border border-[#5a3b2c] text-xs mb-1.5">
        <div class="font-bold text-[#f3d285]">${r.actTitle}</div>
        <div class="text-[#e6d5b8] mt-0.5">${r.narration}</div>
      </div>`).join('');

    return `<div class="max-w-4xl w-full bg-[#120b09] border-2 border-[#d4af37] rounded-lg p-5 text-[#f2e6d0] shadow-2xl">
      <div class="text-center border-b border-[#5a3b2c] pb-3 mb-4">
        <div class="text-xs uppercase tracking-widest text-[#d4af37]">ĐẤU TƯỚNG ĐIỆN ẢNH • TỰ ĐỘNG 0-MICRO (v100.0)</div>
        <h3 class="text-xl font-bold text-[#f8de97] mt-1">${d.attacker.name} ⚔️ ${d.defender.name}</h3>
        <div class="text-xs text-[#cbb89d] mt-0.5">${d.wuxingNote}</div>
      </div>
      <div class="grid grid-cols-2 gap-4 mb-4">
        <div class="bg-[#1b110d] border border-[#8c6632] rounded p-3 text-center">
          <img src="${d.attacker.portrait}" alt="${d.attacker.name}" class="h-44 mx-auto object-contain rounded" />
          <div class="font-bold text-[#f3d285] mt-2">${d.attacker.name}</div>
          <div class="text-xs text-amber-300">Tuyệt kỹ: ${d.attacker.technique}</div>
          <div class="text-xs text-emerald-300 mt-1">Sinh lực còn: ${d.attacker.hpRemaining}%</div>
        </div>
        <div class="bg-[#1b110d] border border-[#8c6632] rounded p-3 text-center">
          <img src="${d.defender.portrait}" alt="${d.defender.name}" class="h-44 mx-auto object-contain rounded" />
          <div class="font-bold text-[#f3d285] mt-2">${d.defender.name}</div>
          <div class="text-xs text-amber-300">Tuyệt kỹ: ${d.defender.technique}</div>
          <div class="text-xs text-rose-300 mt-1">Sinh lực còn: ${d.defender.hpRemaining}%</div>
        </div>
      </div>
      <div class="mb-3">${roundsHtml}</div>
      <div class="p-2.5 rounded bg-[#2a1510] border border-[#d4af37] text-center text-sm font-bold text-[#f8de97]">
        🏆 Thắng trận: ${d.winnerName} (+${d.moraleSwingWinner} Sĩ khí toàn quân) • ${d.loserName}: ${d.loserStatus === 'slain' ? 'Trọng thương gục ngã' : d.loserStatus === 'wounded' ? 'Bị thương nặng' : 'Thoái lui về trận'}
      </div>
    </div>`;
  }

  function mount() {
    if (state.mounted) return { ok: true, alreadyMounted: true };
    loadPersisted();
    state.mounted = true;
    return {
      ok: true,
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      policiesCount: Object.keys(DUEL_POLICIES_3_V100).length,
      canonicalBondsCount: CANONICAL_OATHSWORN_BONDS_V100.length,
      signatureTechniquesCount: Object.keys(SIGNATURE_TECHNIQUES_V100).length
    };
  }

  function getTelemetry() {
    return {
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      mounted: state.mounted,
      duelPolicy: state.duelPolicy,
      lockedInBattle: isBattleRunning(),
      totalPolicies: Object.keys(DUEL_POLICIES_3_V100).length,
      totalCanonicalBonds: CANONICAL_OATHSWORN_BONDS_V100.length,
      totalSignatureTechniques: Object.keys(SIGNATURE_TECHNIQUES_V100).length,
      totalDuelsSimulated: state.totalDuelsSimulated,
      totalRevengesTriggered: state.totalRevengesTriggered,
      activeBloodFeuds: state.bloodFeuds.length
    };
  }

  const api = {
    VERSION,
    MICRO_ALLOWED,
    DUEL_POLICIES_3_V100,
    SIGNATURE_TECHNIQUES_V100,
    CANONICAL_OATHSWORN_BONDS_V100,
    mount,
    setDuelPolicy,
    setBattleLock,
    areOathsworn,
    hasBloodFeud,
    estimateDuelWinProbability,
    simulateCinematicDuel,
    applyOathswornProximityAura,
    triggerOathswornRevenge,
    renderDuelOverlayHtml,
    getTelemetry
  };

  if (typeof window !== 'undefined') {
    window.TW3KCinematicDuelOathswornV100 = api;
  }

  return api;
})();
