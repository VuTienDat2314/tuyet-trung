// =========================================================================
// PHASE 51 ENGINE: 3x5 WU XING SKILL GRID, 45 DYNAMIC TRAITS,
// 18 COURT TITLES & ORGANIC GUANXI MATRIX
// =========================================================================

(function attachPhase51ProgressionGuanxiEngine() {
  if (typeof Campaign === 'undefined') return;

  function _hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function _guanxiKey(a, b) {
    return a < b ? `${a}|${b}` : `${b}|${a}`;
  }

  function _scoreToGuanxiTier(score) {
    if (score >= 75) return { tier: 'oathsworn', label: 'Kết Nghĩa Kim Lan', badge: 'bg-emerald-100 text-emerald-800 border-emerald-300', battleBuff: { atk: 15, morale: 15 } };
    if (score >= 40) return { tier: 'friend',    label: 'Tri Kỷ Hiệp Đồng',  badge: 'bg-teal-100 text-teal-800 border-teal-300',       battleBuff: { atk: 8, morale: 8 } };
    if (score >= 15) return { tier: 'fond',      label: 'Thiện Cảm',         badge: 'bg-sky-100 text-sky-800 border-sky-300',          battleBuff: { atk: 0, morale: 4 } };
    if (score > -15) return { tier: 'neutral',   label: 'Bình Thường',       badge: 'bg-stone-100 text-stone-700 border-stone-300',    battleBuff: { atk: 0, morale: 0 } };
    if (score > -45) return { tier: 'rival',     label: 'Nghi Kỵ',           badge: 'bg-amber-100 text-amber-800 border-amber-300',    battleBuff: { atk: 0, morale: -4 } };
    return                  { tier: 'nemesis',   label: 'Thâm Thù Huyết Hận',badge: 'bg-red-100 text-[#9b1c1c] border-red-300',        battleBuff: { atk: 20, morale: -8 } };
  }

  Campaign._seedDefaultTraits = function(genId) {
    const g = GENERALS[genId];
    const wx = (g && g.wxClass) ? g.wxClass : 'earth';
    const allTraits = Object.values(PERSONALITY_TRAITS_45);
    const sameWx = allTraits.filter(t => t.wx === wx && t.polarity !== 'negative');
    const otherPool = allTraits.filter(t => t.wx !== wx);
    const h = _hashStr(genId || 'gen');
    const chosen = [];
    if (sameWx.length) chosen.push(sameWx[h % sameWx.length].id);
    // Pick 2nd trait non-conflicting
    for (let i = 0; i < otherPool.length; i++) {
      const cand = otherPool[(h + i * 7) % otherPool.length];
      if (!chosen.includes(cand.id) && !chosen.some(cid => (PERSONALITY_TRAITS_45[cid]?.conflictsWith || []).includes(cand.id))) {
        chosen.push(cand.id);
        break;
      }
    }
    // Unique/heroic tier gets a 3rd trait
    if (g && (g.tier === 'unique' || g.tier === 'heroic')) {
      for (let i = 0; i < allTraits.length; i++) {
        const cand = allTraits[(h + i * 13 + 5) % allTraits.length];
        if (cand.polarity === 'positive' && !chosen.includes(cand.id) && !chosen.some(cid => (PERSONALITY_TRAITS_45[cid]?.conflictsWith || []).includes(cand.id))) {
          chosen.push(cand.id);
          break;
        }
      }
    }
    return chosen;
  };

  Campaign.ensureGeneralProgV51 = function(genId) {
    if (!genId || genId === 'none') return null;
    if (!this.generalStats) this.generalStats = {};
    if (!this.generalStats[genId]) {
      this.generalStats[genId] = { level: 1, xp: 0, satisfaction: 78, weapon: null, armour: null, mount: null, follower: null, accessory: null };
    }
    const st = this.generalStats[genId];
    if (typeof st.level !== 'number' || st.level < 1) st.level = 1;
    if (typeof st.xp !== 'number' || Number.isNaN(st.xp)) st.xp = 0;
    if (typeof st.skillPoints !== 'number') st.skillPoints = Math.max(1, st.level);
    if (!Array.isArray(st.unlockedSkills)) st.unlockedSkills = [];
    if (!Array.isArray(st.traitsV51) || st.traitsV51.length === 0) {
      st.traitsV51 = this._seedDefaultTraits(genId);
    }
    if (st.titleId === undefined) st.titleId = null;
    return st;
  };

  Campaign.getSkillGridForGeneral = function(genId) {
    const g = GENERALS[genId];
    const wx = (g && g.wxClass && SKILL_GRID_3X5[g.wxClass]) ? g.wxClass : 'earth';
    return SKILL_GRID_3X5[wx];
  };

  Campaign.grantGeneralXp = function(genId, amount) {
    const st = this.ensureGeneralProgV51(genId);
    if (!st || !amount || amount <= 0) return { leveledUp: false, levelsGained: 0, level: st?.level || 1 };
    st.xp += Math.round(amount);
    let levelsGained = 0;
    while (st.level < 10 && st.xp >= XP_LEVEL_THRESHOLDS_V51[st.level]) {
      st.level += 1;
      st.skillPoints += 1;
      levelsGained += 1;
    }
    if (levelsGained > 0 && typeof this.log === 'function') {
      const gName = GENERALS[genId]?.name || genId;
      this.log(`THĂNG CẤP! ${gName} đạt Cấp ${st.level} (+${levelsGained} điểm kỹ năng Ngũ Hành).`, 'bl');
    }
    return { leveledUp: levelsGained > 0, levelsGained, level: st.level, xp: st.xp, skillPoints: st.skillPoints };
  };

  Campaign.canUnlockSkillNode = function(genId, nodeId) {
    const st = this.ensureGeneralProgV51(genId);
    if (!st || st.skillPoints < 1) return false;
    if (st.unlockedSkills.includes(nodeId)) return false;
    const grid = this.getSkillGridForGeneral(genId);
    const node = grid.find(n => n.id === nodeId);
    if (!node) return false;
    if (node.row === 0) return true;
    // Must have an adjacent node (|dr| <= 1 and |dc| <= 1) unlocked
    return st.unlockedSkills.some(uid => {
      const un = grid.find(n => n.id === uid);
      if (!un) return false;
      return Math.abs(un.row - node.row) <= 1 && Math.abs(un.col - node.col) <= 1;
    });
  };

  Campaign.unlockSkillNode = function(genId, nodeId) {
    if (!this.canUnlockSkillNode(genId, nodeId)) return false;
    const st = this.ensureGeneralProgV51(genId);
    st.unlockedSkills.push(nodeId);
    st.skillPoints -= 1;
    const grid = this.getSkillGridForGeneral(genId);
    const node = grid.find(n => n.id === nodeId);
    if (typeof this.log === 'function') {
      this.log(`KỸ NĂNG NGŨ HÀNH: ${GENERALS[genId]?.name || genId} lĩnh ngộ [${node?.name || nodeId}].`, 'bl');
    }
    return true;
  };

  Campaign.getGeneralTraitsV51 = function(genId) {
    const st = this.ensureGeneralProgV51(genId);
    if (!st) return [];
    return st.traitsV51.map(tid => PERSONALITY_TRAITS_45[tid]).filter(Boolean);
  };

  Campaign.awardDynamicTrait = function(genId, traitId, reason = '') {
    const st = this.ensureGeneralProgV51(genId);
    const tr = PERSONALITY_TRAITS_45[traitId];
    if (!st || !tr) return false;
    if (st.traitsV51.includes(traitId)) return false;
    if (st.traitsV51.length >= 5) return false;
    // Check conflict with existing traits
    const conflicts = st.traitsV51.some(cid => {
      const existing = PERSONALITY_TRAITS_45[cid];
      return (existing?.conflictsWith || []).includes(traitId) || (tr.conflictsWith || []).includes(cid);
    });
    if (conflicts) return false;
    st.traitsV51.push(traitId);
    if (tr.stats?.satisfaction) {
      st.satisfaction = Math.max(5, Math.min(100, (st.satisfaction ?? 78) + tr.stats.satisfaction));
    }
    if (typeof this.log === 'function') {
      this.log(`TÍNH CÁCH MỚI: ${GENERALS[genId]?.name || genId} hình thành [${tr.name}]${reason ? ` (${reason})` : ''}.`, 'bl');
    }
    return true;
  };

  Campaign.evaluateTraitCompatibility = function(genA, genB) {
    if (!genA || !genB || genA === genB) return 0;
    const trA = this.getGeneralTraitsV51(genA);
    const trB = this.getGeneralTraitsV51(genB);
    let score = 0;
    for (const a of trA) {
      for (const b of trB) {
        if (a.id === b.id) score += 8;
        if ((a.synergizesWith || []).includes(b.id) || (b.synergizesWith || []).includes(a.id)) score += 12;
        if ((a.conflictsWith || []).includes(b.id) || (b.conflictsWith || []).includes(a.id)) score -= 18;
      }
    }
    const gA = GENERALS[genA], gB = GENERALS[genB];
    if (gA && gB && gA.wxClass && gA.wxClass === gB.wxClass) score += 5;
    return Math.max(-50, Math.min(50, score));
  };

  // Court Titles
  Campaign.getTitleHolders = function(titleId) {
    if (!this.generalStats) return [];
    return Object.keys(this.generalStats).filter(gid => this.generalStats[gid]?.titleId === titleId);
  };

  Campaign.grantCourtTitle = function(genId, titleId) {
    const st = this.ensureGeneralProgV51(genId);
    const title = COURT_TITLES_V51[titleId];
    if (!st || !title) return false;
    if (st.titleId === titleId) return false;
    const holders = this.getTitleHolders(titleId);
    if (holders.length >= (title.maxHolders || 1)) return false;
    if (this.gold < title.cost) return false;
    this.gold -= title.cost;
    st.titleId = titleId;
    st.satisfaction = Math.min(100, (st.satisfaction ?? 78) + (title.satisfaction || 12));
    if (typeof this.log === 'function') {
      this.log(`SẮC PHONG TƯỚC VỊ: ${GENERALS[genId]?.name || genId} được phong [${title.name}] (+${title.satisfaction} Hài lòng).`, 'bl');
    }
    return true;
  };

  Campaign.revokeCourtTitle = function(genId) {
    const st = this.ensureGeneralProgV51(genId);
    if (!st || !st.titleId) return false;
    const oldName = COURT_TITLES_V51[st.titleId]?.name || st.titleId;
    st.titleId = null;
    st.satisfaction = Math.max(5, (st.satisfaction ?? 78) - 15);
    if (typeof this.log === 'function') {
      this.log(`BÃI MIỄN TƯỚC VỊ: Thu hồi tước [${oldName}] của ${GENERALS[genId]?.name || genId} (-15 Hài lòng).`, 'bm');
    }
    return true;
  };

  // Organic Guanxi Matrix
  Campaign.ensureGuanxiMatrix = function() {
    if (!this.guanxiMatrix || Object.keys(this.guanxiMatrix).length === 0) {
      this.guanxiMatrix = {};
      for (const seed of CANON_GUANXI_SEED_V51) {
        if (!GENERALS[seed.a] || !GENERALS[seed.b]) continue;
        const k = _guanxiKey(seed.a, seed.b);
        this.guanxiMatrix[k] = {
          a: seed.a < seed.b ? seed.a : seed.b,
          b: seed.a < seed.b ? seed.b : seed.a,
          score: seed.score,
          history: [seed.reason],
        };
      }
    }
    return this.guanxiMatrix;
  };

  Campaign.getGuanxiBetween = function(genA, genB) {
    this.ensureGuanxiMatrix();
    const k = _guanxiKey(genA, genB);
    const rec = this.guanxiMatrix[k];
    const baseScore = rec ? rec.score : 0;
    const traitCompat = this.evaluateTraitCompatibility(genA, genB);
    const effective = Math.max(-100, Math.min(100, baseScore + Math.round(traitCompat * 0.35)));
    const meta = _scoreToGuanxiTier(effective);
    return {
      a: genA, b: genB,
      baseScore,
      traitCompat,
      score: effective,
      ...meta,
      history: rec ? rec.history : [],
    };
  };

  Campaign.modifyGuanxi = function(genA, genB, delta, reason = '') {
    if (!genA || !genB || genA === genB || !GENERALS[genA] || !GENERALS[genB]) return null;
    this.ensureGuanxiMatrix();
    const k = _guanxiKey(genA, genB);
    if (!this.guanxiMatrix[k]) {
      this.guanxiMatrix[k] = {
        a: genA < genB ? genA : genB,
        b: genA < genB ? genB : genA,
        score: 0,
        history: [],
      };
    }
    const rec = this.guanxiMatrix[k];
    const oldTier = _scoreToGuanxiTier(rec.score).tier;
    rec.score = Math.max(-100, Math.min(100, rec.score + Math.round(delta)));
    if (reason) {
      rec.history.push(reason);
      if (rec.history.length > 6) rec.history.shift();
    }
    const newMeta = _scoreToGuanxiTier(rec.score);
    if (newMeta.tier !== oldTier && (newMeta.tier === 'oathsworn' || newMeta.tier === 'nemesis')) {
      if (!Array.isArray(this.dynamicBonds)) this.dynamicBonds = [];
      const nA = GENERALS[genA]?.name || genA;
      const nB = GENERALS[genB]?.name || genB;
      const bType = newMeta.tier === 'oathsworn' ? 'sworn' : 'nemesis';
      const label = `${nA} & ${nB} (${newMeta.label})`;
      if (!this.dynamicBonds.some(x => x.label === label)) {
        this.dynamicBonds.push({ type: bType, label, a: genA, b: genB });
      }
      if (typeof this.log === 'function') {
        this.log(`QUAN HỆ CHUYỂN BIẾN! ${label}.`, bType === 'sworn' ? 'bl' : 'bm');
      }
    }
    return this.getGuanxiBetween(genA, genB);
  };

  Campaign.getGeneralGuanxiList = function(genId) {
    this.ensureGuanxiMatrix();
    const out = [];
    for (const rec of Object.values(this.guanxiMatrix)) {
      if (rec.a === genId || rec.b === genId) {
        const other = rec.a === genId ? rec.b : rec.a;
        out.push({ otherId: other, otherName: GENERALS[other]?.name || other, ...this.getGuanxiBetween(genId, other) });
      }
    }
    return out.sort((x, y) => Math.abs(y.score) - Math.abs(x.score));
  };

  Campaign.recordSharedBattleGuanxi = function(genIds = [], won = true) {
    const uniq = [...new Set(genIds.filter(id => id && id !== 'none' && GENERALS[id]))];
    const updates = [];
    for (let i = 0; i < uniq.length; i++) {
      for (let j = i + 1; j < uniq.length; j++) {
        const compat = this.evaluateTraitCompatibility(uniq[i], uniq[j]);
        const baseDelta = won ? 12 : 5;
        const delta = Math.max(-10, Math.min(24, baseDelta + Math.round(compat * 0.2)));
        const res = this.modifyGuanxi(uniq[i], uniq[j], delta, won ? 'Cùng thắng trận sinh tử' : 'Cùng trải qua gian nguy');
        if (res) updates.push(res);
      }
    }
    return updates;
  };

  // Aggregate V51 Bonuses (3x5 Skills + 45 Traits + 18 Court Titles)
  Campaign.getGeneralV51Bonuses = function(genId) {
    const totals = {
      atk: 0, hp: 0, def: 0, speed: 0, morale: 0, ammo: 0,
      cdReduce: 0, charge: 0, adminTax: 0, po: 0, supply: 0, upkeepMod: 0, satisfaction: 0
    };
    const st = this.ensureGeneralProgV51(genId);
    if (!st) return totals;

    const addStats = (s) => {
      if (!s) return;
      for (const k of Object.keys(totals)) {
        if (typeof s[k] === 'number' && !Number.isNaN(s[k])) totals[k] += s[k];
      }
    };

    // 1. Unlocked 3x5 skills
    const grid = this.getSkillGridForGeneral(genId);
    for (const sid of st.unlockedSkills) {
      const node = grid.find(n => n.id === sid);
      if (node) addStats(node.stats);
    }

    // 2. Active traits
    for (const tid of st.traitsV51) {
      const tr = PERSONALITY_TRAITS_45[tid];
      if (tr) addStats(tr.stats);
    }

    // 3. Equipped court title
    if (st.titleId && COURT_TITLES_V51[st.titleId]) {
      addStats(COURT_TITLES_V51[st.titleId].stats);
    }

    // Clamp sensible bounds
    totals.cdReduce = Math.min(0.45, Math.max(-0.20, totals.cdReduce));
    totals.upkeepMod = Math.min(0.30, Math.max(-0.40, totals.upkeepMod));
    return totals;
  };

  // Hook into Campaign.init & startNewCampaign so guanxiMatrix is seeded cleanly
  const _origInit = Campaign.init;
  if (typeof _origInit === 'function') {
    Campaign.init = function(...args) {
      const r = _origInit.apply(this, args);
      this.guanxiMatrix = {};
      this.ensureGuanxiMatrix();
      return r;
    };
  }
  const _origStart = Campaign.startNewCampaign;
  if (typeof _origStart === 'function') {
    Campaign.startNewCampaign = function(...args) {
      const r = _origStart.apply(this, args);
      this.guanxiMatrix = {};
      this.ensureGuanxiMatrix();
      return r;
    };
  }
})();
