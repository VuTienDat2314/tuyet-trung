/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 101 (v101.0)
 * TW:3K "Make This Work" Auto-Balancing Diplomacy Negotiation Engine
 * + 6 Faction Diplomatic Personalities, Trustworthiness & Ultimatum System
 * Hard Rule: MICRO_ALLOWED = false
 * ============================================================================ */

const TW3KDiplomacyMakeThisWorkV101 = (() => {
  'use strict';

  const VERSION = '101.0.0';
  const MICRO_ALLOWED = false;
  const STORAGE_KEY = 'tw3k_v101_diplo_make_this_work';

  const FACTION_PERSONALITIES_6_V101 = {
    BL: { id: 'BL', name: 'Bắc Lương Vương Phủ', trait: 'Thiết Huyết Trọng Nghĩa', goldWeight: 1.0, foodWeight: 1.1, ancillaryWeight: 1.15, honorSensitivity: 1.25 },
    BM: { id: 'BM', name: 'Bắc Mãng Vương Đình', trait: 'Hiếu Chiến Thảo Nguyên', goldWeight: 0.9, foodWeight: 1.35, ancillaryWeight: 1.0, honorSensitivity: 0.75 },
    LD: { id: 'LD', name: 'Ly Dương Hoàng Triều', trait: 'Đế Vương Đa Nghi', goldWeight: 1.15, foodWeight: 0.95, ancillaryWeight: 1.2, honorSensitivity: 1.15 },
    TS: { id: 'TS', name: 'Tây Sở Phục Quốc', trait: 'Phục Quốc Kiên Định', goldWeight: 1.05, foodWeight: 1.2, ancillaryWeight: 1.1, honorSensitivity: 1.2 },
    WD: { id: 'WD', name: 'Võ Đang Sơn', trait: 'Đạo Gia Trung Lập', goldWeight: 0.85, foodWeight: 1.0, ancillaryWeight: 1.35, honorSensitivity: 1.35 },
    VD: { id: 'VD', name: 'Võ Đế Thành', trait: 'Cô Ngạo Trọng Thực Lực', goldWeight: 0.8, foodWeight: 0.9, ancillaryWeight: 1.3, honorSensitivity: 1.0 },
    DV: { id: 'DV', name: 'Đại Việt Nam Quốc', trait: 'Hải Thương Khôn Khéo', goldWeight: 1.2, foodWeight: 1.0, ancillaryWeight: 1.15, honorSensitivity: 1.1 },
    TT: { id: 'TT', name: 'Tây Thục Hiểm Địa', trait: 'Cố Thủ Thiên Phủ', goldWeight: 1.05, foodWeight: 1.15, ancillaryWeight: 1.1, honorSensitivity: 1.2 },
    ND: { id: 'ND', name: 'Nam Đường Giang Nam', trait: 'Phong Nhã Trọng Tín', goldWeight: 1.1, foodWeight: 1.05, ancillaryWeight: 1.3, honorSensitivity: 1.35 },
    BH: { id: 'BH', name: 'Bắc Hán Biên Quan', trait: 'Cương Liệt Kháng Địch', goldWeight: 0.95, foodWeight: 1.25, ancillaryWeight: 1.05, honorSensitivity: 1.05 },
    DN: { id: 'DN', name: 'Đại Ngụy Trung Nguyên', trait: 'Bá Quyền Quyết Đoán', goldWeight: 1.1, foodWeight: 1.1, ancillaryWeight: 1.15, honorSensitivity: 0.9 },
    HS: { id: 'HS', name: 'Hậu Tống Hậu Tùy', trait: 'Tả Hữu Phùng Nguyên', goldWeight: 1.25, foodWeight: 1.0, ancillaryWeight: 1.2, honorSensitivity: 1.15 }
  };

  const DIPLO_CLAUSES_16_V101 = {
    non_aggression:       { id: 'non_aggression',       name: 'Hiệp Ước Bất Xâm Phạm',       kind: 'treaty', baseWeight: -5 },
    trade_agreement:      { id: 'trade_agreement',      name: 'Hiệp Ước Thông Thương',       kind: 'treaty', baseWeight: -2 },
    military_access:      { id: 'military_access',      name: 'Quyền Hành Quân Qua Cõi',     kind: 'treaty', baseWeight: -7 },
    peace_treaty:         { id: 'peace_treaty',         name: 'Hiệp Ước Đình Chiến',         kind: 'treaty', baseWeight: -12 },
    military_alliance:    { id: 'military_alliance',    name: 'Đồng Minh Quân Sự',           kind: 'treaty', baseWeight: -18 },
    demand_vassal:        { id: 'demand_vassal',        name: 'Đòi Xưng Thần Chư Hầu',       kind: 'treaty', baseWeight: -30 },
    offer_gold_once:      { id: 'offer_gold_once',      name: 'Tặng Bạc Một Lần',            kind: 'offer',  weightPerUnit: 0.025 },  // +2.5 / 100 gold
    demand_gold_once:     { id: 'demand_gold_once',     name: 'Đòi Bạc Một Lần',             kind: 'demand', weightPerUnit: -0.030 }, // -3.0 / 100 gold
    offer_gold_per_turn:  { id: 'offer_gold_per_turn',  name: 'Cống Bạc 10 Lượt',            kind: 'offer',  weightPerUnit: 0.16 },   // +3.2 / 20 gold/turn
    demand_gold_per_turn: { id: 'demand_gold_per_turn', name: 'Thu Bạc 10 Lượt',             kind: 'demand', weightPerUnit: -0.18 },
    offer_food_per_turn:  { id: 'offer_food_per_turn',  name: 'Cung Cấp Lương 10 Lượt',      kind: 'offer',  weightPerUnit: 0.35 },   // +3.5 / 10 food/turn
    demand_food_per_turn: { id: 'demand_food_per_turn', name: 'Thu Lương 10 Lượt',           kind: 'demand', weightPerUnit: -0.40 },
    offer_ancillary:      { id: 'offer_ancillary',      name: 'Tặng Bảo Vật Danh Khí',       kind: 'offer',  tierWeights: { common: 6, refined: 11, exceptional: 18, unique: 26 } },
    demand_ancillary:     { id: 'demand_ancillary',     name: 'Đòi Bảo Vật Danh Khí',        kind: 'demand', tierWeights: { common: -8, refined: -14, exceptional: -22, unique: -34 } },
    political_marriage:   { id: 'political_marriage',   name: 'Hôn Nhân Chính Trị',          kind: 'offer',  baseWeight: 16 },
    ceding_territory:     { id: 'ceding_territory',     name: 'Nhượng 1 Quận/Thành Trì',     kind: 'offer',  baseWeight: 28 }
  };

  const state = {
    mounted: false,
    trustworthiness: 15, // -100 to +100
    negotiationsCount: 0,
    dealsAcceptedCount: 0,
    ultimatumsIssued: 0,
    lastEvaluation: null,
    lastBalancedResult: null,
    history: []
  };

  function clamp(v, min, max) {
    const n = Number(v);
    if (!Number.isFinite(n)) return min;
    return Math.max(min, Math.min(max, n));
  }

  function loadPersisted() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (typeof d.trustworthiness === 'number') state.trustworthiness = clamp(d.trustworthiness, -100, 100);
      if (Array.isArray(d.history)) state.history = d.history.slice(-25);
    } catch (_) {
      // ignore storage errors
    }
  }

  function savePersisted() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        trustworthiness: state.trustworthiness,
        history: state.history.slice(-25)
      }));
    } catch (_) {
      // ignore storage errors
    }
  }

  function getTrustworthinessLabel(score = state.trustworthiness) {
    if (score >= 40) return 'Chính Nhân Quân Tử (+Uy Tín Cao)';
    if (score >= 10) return 'Đáng Tin Cậy';
    if (score >= -15) return 'Bình Thường';
    if (score >= -45) return 'Bất Tín (-Khó Đàm Phán)';
    return 'Phản Trắc Khét Tiếng (-Phạt Nặng)';
  }

  function adjustTrustworthiness(delta, reason = '') {
    state.trustworthiness = clamp(Math.round(state.trustworthiness + delta), -100, 100);
    state.history.push({ type: 'trust', delta, trustworthiness: state.trustworthiness, reason, at: Date.now() });
    savePersisted();
    return { ok: true, trustworthiness: state.trustworthiness, label: getTrustworthinessLabel() };
  }

  function setTrustworthiness(score) {
    state.trustworthiness = clamp(Math.round(Number(score) || 0), -100, 100);
    savePersisted();
    return { ok: true, trustworthiness: state.trustworthiness, label: getTrustworthinessLabel() };
  }

  function scoreClause(clause, personality) {
    const def = DIPLO_CLAUSES_16_V101[clause.id];
    if (!def) return 0;
    const p = personality || FACTION_PERSONALITIES_6_V101.LD;
    if (def.kind === 'treaty') {
      return def.baseWeight;
    }
    if (clause.id === 'offer_gold_once' || clause.id === 'demand_gold_once' || clause.id === 'offer_gold_per_turn' || clause.id === 'demand_gold_per_turn') {
      const amt = Math.max(0, Number(clause.amount || 0));
      return Number((amt * def.weightPerUnit * p.goldWeight).toFixed(2));
    }
    if (clause.id === 'offer_food_per_turn' || clause.id === 'demand_food_per_turn') {
      const amt = Math.max(0, Number(clause.amount || 0));
      return Number((amt * def.weightPerUnit * p.foodWeight).toFixed(2));
    }
    if (clause.id === 'offer_ancillary' || clause.id === 'demand_ancillary') {
      const tier = clause.tier || 'common';
      const w = def.tierWeights[tier] ?? def.tierWeights.common;
      return Number((w * p.ancillaryWeight).toFixed(2));
    }
    return Number((def.baseWeight || 0).toFixed(2));
  }

  function evaluateProposal(proposal, context = {}) {
    const targetFaction = proposal?.targetFaction || context.targetFaction || 'LD';
    const personality = FACTION_PERSONALITIES_6_V101[targetFaction] || FACTION_PERSONALITIES_6_V101.LD;
    const clauses = Array.isArray(proposal?.clauses) ? proposal.clauses : [];

    const baseClauseScore = Number(clauses.reduce((s, c) => s + scoreClause(c, personality), 0).toFixed(2));
    const relation = Number.isFinite(context.relation) ? context.relation : 0; // -100..+100
    const relationMod = Number(clamp(relation * 0.25, -25, 25).toFixed(2));

    const pStr = Math.max(1, Number(context.playerStrength || 100));
    const eStr = Math.max(1, Number(context.enemyStrength || 100));
    const powerBalanceMod = Number(clamp(((pStr / eStr) - 1) * 14, -15, 15).toFixed(2));

    const trust = Number.isFinite(context.trustworthiness) ? context.trustworthiness : state.trustworthiness;
    const rawTrustMod = trust >= 0 ? Math.min(10, trust * 0.15) : Math.max(-20, trust * 0.30);
    const trustworthinessMod = Number((rawTrustMod * personality.honorSensitivity).toFixed(2));

    const totalScore = Number((baseClauseScore + relationMod + powerBalanceMod + trustworthinessMod).toFixed(2));
    const accepted = totalScore >= 0;
    const deficit = accepted ? 0 : Number(Math.abs(totalScore).toFixed(2));

    const evalRes = {
      ok: true,
      targetFaction,
      factionName: personality.name,
      personalityTrait: personality.trait,
      accepted,
      totalScore,
      deficit,
      breakdown: {
        baseClauseScore,
        relationMod,
        powerBalanceMod,
        trustworthinessMod
      },
      verdictLabel: accepted
        ? `Chấp Thuận (+${totalScore.toFixed(1)} điểm)`
        : `Từ Chối (Thiếu ${deficit.toFixed(1)} điểm)`
    };
    state.lastEvaluation = evalRes;
    state.negotiationsCount++;
    return evalRes;
  }

  function makeThisWork(proposal, context = {}) {
    const baseClauses = Array.isArray(proposal?.clauses) ? proposal.clauses.map((c) => ({ ...c })) : [];
    const targetFaction = proposal?.targetFaction || context.targetFaction || 'LD';
    const personality = FACTION_PERSONALITIES_6_V101[targetFaction] || FACTION_PERSONALITIES_6_V101.LD;

    const initialEval = evaluateProposal({ targetFaction, clauses: baseClauses }, context);
    if (initialEval.accepted) {
      const res = {
        ok: true,
        solvable: true,
        alreadyAccepted: true,
        adjustments: [],
        balancedProposal: { targetFaction, clauses: baseClauses },
        initialEvaluation: initialEval,
        finalEvaluation: initialEval
      };
      state.lastBalancedResult = res;
      return res;
    }

    let remaining = initialEval.deficit;
    const adjustments = [];
    const balancedClauses = baseClauses.map((c) => ({ ...c }));

    // 1. Food per turn (cheapest high-value lever for food-hungry AI)
    const maxFood = Math.max(0, Math.floor(Number(context.availableFoodPerTurn ?? 30)));
    if (remaining > 0 && maxFood >= 5) {
      const ptsPerFood = DIPLO_CLAUSES_16_V101.offer_food_per_turn.weightPerUnit * personality.foodWeight;
      const neededFood = Math.ceil(remaining / ptsPerFood);
      const useFood = Math.min(maxFood, Math.max(5, Math.ceil(neededFood / 5) * 5));
      const gain = Number((useFood * ptsPerFood).toFixed(2));
      const clause = { id: 'offer_food_per_turn', amount: useFood, label: `Cung cấp ${useFood} Lương/lượt (10 lượt)` };
      balancedClauses.push(clause);
      adjustments.push({ ...clause, pointsAdded: gain });
      remaining = Math.max(0, Number((remaining - gain).toFixed(2)));
    }

    // 2. Gold per turn (10 turns)
    const maxGoldPerTurn = Math.max(0, Math.floor(Number(context.availableGoldPerTurn ?? 120)));
    if (remaining > 0 && maxGoldPerTurn >= 20) {
      const ptsPerGpt = DIPLO_CLAUSES_16_V101.offer_gold_per_turn.weightPerUnit * personality.goldWeight;
      const neededGpt = Math.ceil(remaining / ptsPerGpt);
      const useGpt = Math.min(maxGoldPerTurn, Math.max(20, Math.ceil(neededGpt / 10) * 10));
      const gain = Number((useGpt * ptsPerGpt).toFixed(2));
      const clause = { id: 'offer_gold_per_turn', amount: useGpt, label: `Cống ${useGpt} Bạc/lượt (10 lượt)` };
      balancedClauses.push(clause);
      adjustments.push({ ...clause, pointsAdded: gain });
      remaining = Math.max(0, Number((remaining - gain).toFixed(2)));
    }

    // 3. Lump-sum gold (cap at 70% of available gold so treasury stays safe)
    const maxGoldOnce = Math.max(0, Math.floor(Number(context.availableGold ?? 2000) * 0.70));
    if (remaining > 0 && maxGoldOnce >= 100) {
      const ptsPerGold = DIPLO_CLAUSES_16_V101.offer_gold_once.weightPerUnit * personality.goldWeight;
      const neededGold = Math.ceil(remaining / ptsPerGold);
      const useGold = Math.min(maxGoldOnce, Math.max(100, Math.ceil(neededGold / 50) * 50));
      const gain = Number((useGold * ptsPerGold).toFixed(2));
      const clause = { id: 'offer_gold_once', amount: useGold, label: `Tặng ${useGold} Bạc một lần` };
      balancedClauses.push(clause);
      adjustments.push({ ...clause, pointsAdded: gain });
      remaining = Math.max(0, Number((remaining - gain).toFixed(2)));
    }

    // 4. Spare ancillaries (sorted lowest tier first)
    const tierOrder = { common: 1, refined: 2, exceptional: 3, unique: 4 };
    const spareAncillaries = Array.isArray(context.availableAncillaries)
      ? [...context.availableAncillaries].sort((a, b) => (tierOrder[a.tier] || 1) - (tierOrder[b.tier] || 1))
      : [];
    for (const anc of spareAncillaries) {
      if (remaining <= 0) break;
      if (anc.tier === 'unique' && !context.allowUniqueAncillary) continue;
      const gain = scoreClause({ id: 'offer_ancillary', tier: anc.tier || 'common' }, personality);
      const clause = { id: 'offer_ancillary', tier: anc.tier || 'common', itemId: anc.id, label: `Tặng bảo vật ${anc.name || anc.id}` };
      balancedClauses.push(clause);
      adjustments.push({ ...clause, pointsAdded: gain });
      remaining = Math.max(0, Number((remaining - gain).toFixed(2)));
    }

    // 5. Political marriage (if allowed)
    if (remaining > 0 && context.allowMarriage) {
      const gain = scoreClause({ id: 'political_marriage' }, personality);
      const clause = { id: 'political_marriage', label: 'Hôn Nhân Chính Trị Liên Minh' };
      balancedClauses.push(clause);
      adjustments.push({ ...clause, pointsAdded: gain });
      remaining = Math.max(0, Number((remaining - gain).toFixed(2)));
    }

    // 6. Ceding territory (only if explicitly permitted)
    if (remaining > 0 && context.allowTerritory) {
      const gain = scoreClause({ id: 'ceding_territory' }, personality);
      const clause = { id: 'ceding_territory', label: 'Nhượng 1 Quận/Thành Trì' };
      balancedClauses.push(clause);
      adjustments.push({ ...clause, pointsAdded: gain });
      remaining = Math.max(0, Number((remaining - gain).toFixed(2)));
    }

    const finalEval = evaluateProposal({ targetFaction, clauses: balancedClauses }, context);
    const solvable = finalEval.accepted;

    const result = {
      ok: true,
      solvable,
      alreadyAccepted: false,
      adjustments,
      balancedProposal: { targetFaction, clauses: balancedClauses },
      initialEvaluation: initialEval,
      finalEvaluation: finalEval,
      remainingDeficit: finalEval.deficit,
      reason: solvable ? 'BALANCED_ACCEPTED' : 'INSUFFICIENT_LEVERAGE',
      advice: solvable
        ? `Đã tự động cân bằng điều khoản thành công (+${finalEval.totalScore.toFixed(1)} điểm).`
        : `Không đủ nguồn lực để thuyết phục ${personality.name} (còn thiếu ${finalEval.deficit.toFixed(1)} điểm). Hãy tăng quân lực, cải thiện quan hệ hoặc bổ sung ngân khố.`
    };

    if (solvable) state.dealsAcceptedCount++;
    state.lastBalancedResult = result;
    return result;
  }

  function issueUltimatum(proposal, context = {}) {
    const evalRes = evaluateProposal(proposal, context);
    const pStr = Math.max(1, Number(context.playerStrength || 100));
    const eStr = Math.max(1, Number(context.enemyStrength || 100));
    const strengthRatio = pStr / eStr;

    state.ultimatumsIssued++;
    adjustTrustworthiness(-18, `Phát Tối Hậu Thư tới ${evalRes.targetFaction}`);

    const coerced = evalRes.accepted || (evalRes.deficit <= 12 && strengthRatio >= 1.35);
    return {
      ok: true,
      accepted: coerced,
      warDeclared: !coerced,
      strengthRatio: Number(strengthRatio.toFixed(2)),
      trustworthinessPenalty: -18,
      trustworthinessAfter: state.trustworthiness,
      summary: coerced
        ? `${evalRes.factionName} khuất phục trước uy thế quân sự và chấp thuận Tối Hậu Thư (-18 Uy tín ngoại giao).`
        : `${evalRes.factionName} khước từ Tối Hậu Thư và chính thức TUYÊN CHIẾN!`
    };
  }

  function renderMakeThisWorkPanelHtml(balancedRes) {
    const r = balancedRes || state.lastBalancedResult;
    if (!r) {
      return '<div class="p-4 bg-[#140d0a] border border-[#8c6632] rounded text-[#e8d9bd] text-sm">Chọn phe và điều khoản để kích hoạt Tự Cân Bằng Điều Khoản.</div>';
    }
    const ev = r.finalEvaluation;
    const adjHtml = r.adjustments.length
      ? r.adjustments.map((a) => `<li class="text-xs text-emerald-300">+ ${a.label} (+${a.pointsAdded} điểm)</li>`).join('')
      : '<li class="text-xs text-[#cbb89d]">Không cần điều chỉnh thêm.</li>';

    return `<div class="max-w-3xl w-full bg-[#130c0a] border-2 border-[#d4af37] rounded-lg p-5 text-[#f2e6d0] shadow-2xl">
      <div class="flex items-center justify-between border-b border-[#5a3b2c] pb-3 mb-3">
        <div>
          <h3 class="text-lg font-bold text-[#f3d285]">⚖️ Đàm Phán Ngoại Giao — Tự Cân Bằng Điều Khoản</h3>
          <div class="text-xs text-[#cbb89d]">Đối tác: ${ev.factionName} • Tính cách: ${ev.personalityTrait}</div>
        </div>
        <span class="px-2.5 py-1 rounded text-xs font-bold ${ev.accepted ? 'bg-emerald-900/70 text-emerald-200 border border-emerald-500' : 'bg-rose-900/70 text-rose-200 border border-rose-500'}">
          ${ev.verdictLabel}
        </span>
      </div>
      <div class="grid grid-cols-4 gap-2 text-center text-xs mb-3">
        <div class="p-2 rounded bg-[#1d120e] border border-[#5a3b2c]">Điều khoản<div class="font-bold text-[#f3d285]">${ev.breakdown.baseClauseScore}</div></div>
        <div class="p-2 rounded bg-[#1d120e] border border-[#5a3b2c]">Quan hệ<div class="font-bold text-[#f3d285]">${ev.breakdown.relationMod}</div></div>
        <div class="p-2 rounded bg-[#1d120e] border border-[#5a3b2c]">Quân lực<div class="font-bold text-[#f3d285]">${ev.breakdown.powerBalanceMod}</div></div>
        <div class="p-2 rounded bg-[#1d120e] border border-[#5a3b2c]">Uy tín<div class="font-bold text-[#f3d285]">${ev.breakdown.trustworthinessMod}</div></div>
      </div>
      <div class="p-3 rounded bg-[#1b110d] border border-[#8c6632] mb-2">
        <div class="text-xs font-bold text-[#d4af37] mb-1">Điều Khoản Tự Cân Bằng Đề Xuất:</div>
        <ul class="space-y-1">${adjHtml}</ul>
      </div>
      <div class="text-xs text-[#e6d5b8]">${r.advice || ''}</div>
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
      clausesCount: Object.keys(DIPLO_CLAUSES_16_V101).length,
      personalitiesCount: Object.keys(FACTION_PERSONALITIES_6_V101).length
    };
  }

  function getTelemetry() {
    return {
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      mounted: state.mounted,
      totalClauses: Object.keys(DIPLO_CLAUSES_16_V101).length,
      totalPersonalities: 6,
      allPersonalities: Object.keys(FACTION_PERSONALITIES_6_V101).length,
      trustworthiness: state.trustworthiness,
      trustworthinessLabel: getTrustworthinessLabel(),
      negotiationsCount: state.negotiationsCount,
      dealsAcceptedCount: state.dealsAcceptedCount,
      ultimatumsIssued: state.ultimatumsIssued
    };
  }

  const api = {
    VERSION,
    MICRO_ALLOWED,
    FACTION_PERSONALITIES_6_V101,
    DIPLO_CLAUSES_16_V101,
    mount,
    evaluateProposal,
    makeThisWork,
    issueUltimatum,
    adjustTrustworthiness,
    setTrustworthiness,
    getTrustworthinessLabel,
    renderMakeThisWorkPanelHtml,
    getTelemetry
  };

  if (typeof window !== 'undefined') {
    window.TW3KDiplomacyMakeThisWorkV101 = api;
  }

  return api;
})();
