// =========================================================================
// PHASE 53 ENGINE: 36 COMMANDERY BUILDINGS, 15 WU XING ASSIGNMENTS,
// & 40-NODE PLUM-BLOSSOM REFORM TREE
// =========================================================================

(function attachPhase53CivicReformsEngine() {
  if (typeof Campaign === 'undefined') return;

  Campaign.ensureReformsV53 = function() {
    if (!Array.isArray(this.unlockedReformsV53)) this.unlockedReformsV53 = [];
    if (typeof this.reformPointsV53 !== 'number' || Number.isNaN(this.reformPointsV53)) {
      this.reformPointsV53 = 2;
    }
    return this.unlockedReformsV53;
  };

  Campaign.getPlumReformById = function(reformId) {
    return PLUM_REFORMS_40.find(r => r.id === reformId) || null;
  };

  Campaign.canUnlockPlumReformV53 = function(reformId) {
    this.ensureReformsV53();
    const r = this.getPlumReformById(reformId);
    if (!r) return false;
    if (this.unlockedReformsV53.includes(reformId)) return false;
    if (r.prereq && !this.unlockedReformsV53.includes(r.prereq)) return false;
    return this.reformPointsV53 >= (r.cost || 1);
  };

  Campaign.unlockPlumReformV53 = function(reformId) {
    if (!this.canUnlockPlumReformV53(reformId)) return false;
    const r = this.getPlumReformById(reformId);
    this.reformPointsV53 -= (r.cost || 1);
    this.unlockedReformsV53.push(reformId);
    if (typeof this.log === 'function') {
      this.log(`MAI HOA KHAI NỞ (Cải Cách v53): Lĩnh ngộ [${r.name}] — ${r.desc}`, 'bl');
    }
    return true;
  };

  Campaign.getReformTotalsV53 = function() {
    this.ensureReformsV53();
    const t = {
      food: 0, commerce: 0, industry: 0, taxPct: 0, po: 0, corruptionMod: 0,
      atkPct: 0, defPct: 0, upkeepMod: 0, supply: 0, recruitCostMod: 0, garrisonAtk: 0, assignmentSlots: 0
    };
    for (const rid of this.unlockedReformsV53) {
      const r = this.getPlumReformById(rid);
      if (!r || !r.effects) continue;
      for (const k of Object.keys(t)) {
        if (typeof r.effects[k] === 'number' && !Number.isNaN(r.effects[k])) t[k] += r.effects[k];
      }
    }
    return t;
  };

  // --- 36 Commandery Buildings ---
  Campaign.ensureCityBuildingsV53 = function(cityId) {
    if (!this.cityBuildingsV53) this.cityBuildingsV53 = {};
    if (!Array.isArray(this.cityBuildingsV53[cityId])) {
      this.cityBuildingsV53[cityId] = ['b_wood_1'];
    }
    return this.cityBuildingsV53[cityId];
  };

  Campaign.canBuildCommanderyBuilding = function(cityId, buildingId) {
    const b = COMMANDERY_BUILDINGS_36[buildingId];
    if (!b) return { ok: false, reason: 'Công trình không tồn tại' };
    const built = this.ensureCityBuildingsV53(cityId);
    if (built.includes(buildingId)) return { ok: false, reason: 'Đã xây dựng' };
    this.ensureReformsV53();
    if (b.reformReq && !this.unlockedReformsV53.includes(b.reformReq)) {
      const rName = this.getPlumReformById(b.reformReq)?.name || b.reformReq;
      return { ok: false, reason: `Cần Cải Cách Mai Hoa: ${rName}` };
    }
    if (b.prereq && !built.includes(b.prereq)) {
      const pName = COMMANDERY_BUILDINGS_36[b.prereq]?.name || b.prereq;
      return { ok: false, reason: `Cần xây trước: ${pName}` };
    }
    // New chain takes a slot (max 6 slots per commandery); upgrading replaces prereq in-place
    if (!b.prereq && built.length >= 6) {
      return { ok: false, reason: 'Đã đạt giới hạn 6 ô công trình của quận' };
    }
    if (this.gold < b.cost) {
      return { ok: false, reason: `Không đủ bạc (cần ${b.cost}B)` };
    }
    return { ok: true, reason: 'Sẵn sàng xây dựng' };
  };

  Campaign.constructCommanderyBuilding = function(cityId, buildingId) {
    const chk = this.canBuildCommanderyBuilding(cityId, buildingId);
    if (!chk.ok) return false;
    const b = COMMANDERY_BUILDINGS_36[buildingId];
    const built = this.ensureCityBuildingsV53(cityId);
    this.gold -= b.cost;
    if (b.prereq) {
      const idx = built.indexOf(b.prereq);
      if (idx !== -1) built[idx] = buildingId;
      else built.push(buildingId);
    } else {
      built.push(buildingId);
    }
    if (typeof this.log === 'function') {
      this.log(`XÂY DỰNG QUẬN HUYỆN: Hoàn thành [${b.name}] tại ${cityId} (-${b.cost} Bạc).`, 'bl');
    }
    return true;
  };

  // --- 15 Wu Xing Assignments ---
  Campaign.ensureAssignmentsV53 = function() {
    if (!Array.isArray(this.activeAssignmentsV53)) this.activeAssignmentsV53 = [];
    return this.activeAssignmentsV53;
  };

  Campaign.getMaxAssignmentSlotsV53 = function() {
    const rf = this.getReformTotalsV53();
    return 2 + (rf.assignmentSlots || 0);
  };

  Campaign.getAvailableAssignmentsForGeneral = function(genId) {
    const g = GENERALS[genId];
    const wx = g?.wxClass || 'earth';
    return Object.values(WU_XING_ASSIGNMENTS_15).map(a => ({
      ...a,
      matchedWx: a.wx === wx,
      canAssign: a.wx === wx || a.id.endsWith('_1'),
    }));
  };

  Campaign.startAssignmentV53 = function(cityId, genId, assignmentId) {
    this.ensureAssignmentsV53();
    const asg = WU_XING_ASSIGNMENTS_15[assignmentId];
    const g = GENERALS[genId];
    if (!asg || !g || g.id === 'none' || !cityId) return false;
    if (this.activeAssignmentsV53.length >= this.getMaxAssignmentSlotsV53()) return false;
    if (this.activeAssignmentsV53.some(x => x.genId === genId)) return false;
    if (asg.wx !== g.wxClass && !asg.id.endsWith('_1')) return false;

    this.activeAssignmentsV53.push({
      cityId, genId, assignmentId, remainingTurns: asg.duration || 4, wx: asg.wx
    });
    if (typeof this.ensureGeneralProgV51 === 'function') {
      const st = this.ensureGeneralProgV51(genId);
      st.satisfaction = Math.min(100, (st.satisfaction ?? 78) + (asg.satBonus || 6));
    }
    if (typeof this.log === 'function') {
      this.log(`CÔNG VỤ NGŨ HÀNH: Điều phái ${g.name} thực hiện [${asg.name}] tại ${cityId} (${asg.duration} lượt).`, 'bl');
    }
    return true;
  };

  Campaign.tickAssignmentsV53 = function() {
    this.ensureAssignmentsV53();
    const completed = [];
    const remaining = [];
    for (const item of this.activeAssignmentsV53) {
      item.remainingTurns -= 1;
      if (item.remainingTurns <= 0) {
        completed.push(item);
        if (typeof this.grantGeneralXp === 'function') {
          this.grantGeneralXp(item.genId, 90);
        }
      } else {
        remaining.push(item);
      }
    }
    this.activeAssignmentsV53 = remaining;
    return completed;
  };

  Campaign.getCityCivicTotalsV53 = function(cityId) {
    const totals = {
      food: 0, commerce: 0, industry: 0, taxPct: 0, po: 0,
      corruptionMod: 0, garrisonAtk: 0, recruitCostMod: 0, supply: 0, buildingCount: 0
    };
    const addEff = (eff) => {
      if (!eff) return;
      for (const k of Object.keys(totals)) {
        if (k !== 'buildingCount' && typeof eff[k] === 'number' && !Number.isNaN(eff[k])) totals[k] += eff[k];
      }
    };
    const built = this.ensureCityBuildingsV53(cityId);
    totals.buildingCount = built.length;
    for (const bid of built) {
      const b = COMMANDERY_BUILDINGS_36[bid];
      if (b) addEff(b.effects);
    }
    this.ensureAssignmentsV53();
    for (const item of this.activeAssignmentsV53) {
      if (item.cityId === cityId) {
        const asg = WU_XING_ASSIGNMENTS_15[item.assignmentId];
        if (asg) addEff(asg.effects);
      }
    }
    addEff(this.getReformTotalsV53());
    return totals;
  };

  // Hook into startNewCampaign & endTurn so v53 state initializes and ticks cleanly
  const _origStart = Campaign.startNewCampaign;
  if (typeof _origStart === 'function') {
    Campaign.startNewCampaign = function(...args) {
      const r = _origStart.apply(this, args);
      this.cityBuildingsV53 = {};
      this.activeAssignmentsV53 = [];
      this.unlockedReformsV53 = [];
      this.reformPointsV53 = 2;
      return r;
    };
  }
})();
