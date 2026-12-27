// =========================================================================
// PHASE 52 ENGINE: 3-GENERAL RETINUE (3x6 = 18 UNITS), 24 ELITE UNIT TYPES,
// GUANXI RETINUE HARMONY & PRE-BATTLE AUTO-BATTLER COMPILER
// =========================================================================

(function attachPhase52RetinueEngine() {
  if (typeof Campaign === 'undefined') return;

  const DEFAULT_STARTER_BY_WX = {
    fire:  ['u_khinh_ky_dot_kich', 'u_hoa_tien_xung_ky'],
    wood:  ['u_thanh_chau_ho_ve', 'u_huong_dung_truc_thuong'],
    water: ['u_bac_luong_truong_cung', 'u_thuy_su_hoa_tien_no'],
    earth: ['u_tho_ty_ho_ve', 'u_thanh_chau_ho_ve'],
    metal: ['u_cam_y_am_ve', 'u_huyen_giap_thuan_binh'],
  };

  let _uidSeq = 1;
  function _makeUnitRec(unitId) {
    return { uid: `u52_${_uidSeq++}`, unitId, hpPct: 1.0, xp: 0, musterTurns: 0 };
  }

  Campaign._getArmyById = function(armyId) {
    return (this.armies || []).find(a => a.id === armyId) || null;
  };

  Campaign.ensureArmyRetinuesV52 = function(army) {
    if (!army) return null;
    if (!army.formationId || !RETINUE_FORMATIONS_V52[army.formationId]) {
      army.formationId = 'hollow_square';
    }
    if (!Array.isArray(army.retinues) || army.retinues.length !== 3) {
      // Seed 3 Retinue slots from existing army.squads generals
      const seenGens = [];
      for (const sq of (army.squads || [])) {
        if (sq.general && sq.general !== 'none' && !seenGens.includes(sq.general)) {
          seenGens.push(sq.general);
        }
      }
      if (seenGens.length === 0 && army.generalId && army.generalId !== 'none') {
        seenGens.push(army.generalId);
      }
      if (seenGens.length === 0) {
        const leader = FACTIONS[army.faction]?.leaderId;
        if (leader && GENERALS[leader]) seenGens.push(leader);
      }

      army.retinues = [0, 1, 2].map(slot => {
        const gid = seenGens[slot] || null;
        const units = [];
        if (gid) {
          const wx = GENERALS[gid]?.wxClass || 'earth';
          const starters = DEFAULT_STARTER_BY_WX[wx] || DEFAULT_STARTER_BY_WX.earth;
          starters.forEach(uid => units.push(_makeUnitRec(uid)));
        }
        return { slot, generalId: gid, units };
      });
    }
    return army.retinues;
  };

  Campaign.canGeneralRecruitUnitV52 = function(genId, unitId, factionId) {
    const u = ELITE_UNITS_24[unitId];
    if (!u) return { ok: false, reason: 'Đơn vị không tồn tại' };
    const pf = factionId || this.playerFaction || 'BL';
    if (Array.isArray(u.factionLock) && u.factionLock.length > 0 && !u.factionLock.includes(pf)) {
      return { ok: false, reason: `Chỉ dành cho thế lực: ${u.factionLock.join(', ')}` };
    }
    if (u.tier === 'militia') return { ok: true, reason: 'Dân binh phổ thông' };
    const g = GENERALS[genId];
    if (!g || g.id === 'none') return { ok: false, reason: 'Cần có tướng dẫn dắt bộ đội' };
    const st = typeof this.ensureGeneralProgV51 === 'function' ? this.ensureGeneralProgV51(genId) : { level: 1 };
    if (st.level < (u.minGenLevel || 1)) {
      return { ok: false, reason: `Yêu cầu tướng đạt Cấp ${u.minGenLevel}` };
    }
    if (u.tier === 'imperial_guard' && g.wxClass !== u.wx && st.level < 6) {
      return { ok: false, reason: `Tinh binh Hoàng Triều yêu cầu hệ ${u.wx} hoặc Cấp 6+` };
    }
    if ((u.tier === 'elite' || u.tier === 'regular') && g.wxClass !== u.wx && st.level < (u.minGenLevel + 2)) {
      return { ok: false, reason: `Khác hệ Ngũ Hành (${u.wx}), cần Cấp ${u.minGenLevel + 2}+` };
    }
    return { ok: true, reason: 'Đủ điều kiện chiêu mộ' };
  };

  Campaign.getAvailableEliteUnitsForGeneral = function(genId, factionId) {
    return Object.values(ELITE_UNITS_24).map(u => {
      const check = this.canGeneralRecruitUnitV52(genId, u.id, factionId);
      return { ...u, canRecruit: check.ok, recruitReason: check.reason };
    });
  };

  Campaign.assignGeneralToRetinue = function(armyId, slotIdx, genId) {
    const army = this._getArmyById(armyId);
    if (!army || slotIdx < 0 || slotIdx > 2) return false;
    if (genId && genId !== 'none' && !GENERALS[genId]) return false;
    this.ensureArmyRetinuesV52(army);

    // Prevent same general occupying two slots in the same army
    if (genId && genId !== 'none') {
      army.retinues.forEach((r, idx) => {
        if (idx !== slotIdx && r.generalId === genId) r.generalId = null;
      });
    }
    const target = army.retinues[slotIdx];
    target.generalId = (genId && genId !== 'none') ? genId : null;
    if (target.generalId && target.units.length === 0) {
      const wx = GENERALS[target.generalId]?.wxClass || 'earth';
      const starters = DEFAULT_STARTER_BY_WX[wx] || DEFAULT_STARTER_BY_WX.earth;
      starters.forEach(uid => target.units.push(_makeUnitRec(uid)));
    }
    return true;
  };

  Campaign.recruitUnitToRetinue = function(armyId, slotIdx, unitId) {
    const army = this._getArmyById(armyId);
    if (!army || slotIdx < 0 || slotIdx > 2) return false;
    this.ensureArmyRetinuesV52(army);
    const ret = army.retinues[slotIdx];
    if (!ret || !ret.generalId) return false;
    if (ret.units.length >= 6) return false; // Max 6 per retinue -> 18 per army
    const u = ELITE_UNITS_24[unitId];
    if (!u) return false;
    const chk = this.canGeneralRecruitUnitV52(ret.generalId, unitId, army.faction);
    if (!chk.ok) return false;
    if (this.gold < u.cost) return false;

    this.gold -= u.cost;
    ret.units.push(_makeUnitRec(unitId));
    if (typeof this.log === 'function') {
      this.log(`CHIÊU MỘ TINH BINH: [${u.name}] gia nhập bộ đội của ${GENERALS[ret.generalId]?.name || ret.generalId} (-${u.cost} Bạc).`, 'bl');
    }
    return true;
  };

  Campaign.dismissUnitFromRetinue = function(armyId, slotIdx, unitIdx) {
    const army = this._getArmyById(armyId);
    if (!army || slotIdx < 0 || slotIdx > 2) return false;
    this.ensureArmyRetinuesV52(army);
    const ret = army.retinues[slotIdx];
    if (!ret || unitIdx < 0 || unitIdx >= ret.units.length) return false;
    ret.units.splice(unitIdx, 1);
    return true;
  };

  Campaign.setArmyFormationV52 = function(armyId, formationId) {
    const army = this._getArmyById(armyId);
    if (!army || !RETINUE_FORMATIONS_V52[formationId]) return false;
    army.formationId = formationId;
    return true;
  };

  Campaign.evaluateArmyRetinueHarmony = function(armyId) {
    const army = this._getArmyById(armyId);
    if (!army) return { status: 'neutral', label: 'Bình Thường', atkPct: 0, defPct: 0, moraleFlat: 0, pairs: [] };
    this.ensureArmyRetinuesV52(army);
    const gens = army.retinues.map(r => r.generalId).filter(Boolean);
    let atkPct = 0, defPct = 0, moraleFlat = 0;
    let hasOath = false, hasNemesis = false, hasFriend = false;
    const pairs = [];

    for (let i = 0; i < gens.length; i++) {
      for (let j = i + 1; j < gens.length; j++) {
        const gx = typeof this.getGuanxiBetween === 'function'
          ? this.getGuanxiBetween(gens[i], gens[j])
          : { tier: 'neutral', score: 0, label: 'Bình Thường' };
        pairs.push(gx);
        if (gx.tier === 'oathsworn') { hasOath = true; atkPct += 0.15; moraleFlat += 15; }
        else if (gx.tier === 'friend') { hasFriend = true; atkPct += 0.08; moraleFlat += 8; }
        else if (gx.tier === 'nemesis') { hasNemesis = true; defPct -= 0.05; moraleFlat -= 10; }
        else if (gx.tier === 'rival') { moraleFlat -= 4; }
      }
    }

    let status = 'neutral', label = 'Hòa Hợp Bình Thường';
    if (hasNemesis && !hasOath) { status = 'discord'; label = 'Bất Hòa Nội Bộ'; }
    else if (hasOath) { status = 'oathsworn'; label = 'Hiệp Đồng Kim Lan'; }
    else if (hasFriend) { status = 'harmonious'; label = 'Đồng Tâm Hiệp Lực'; }

    return { status, label, atkPct, defPct, moraleFlat, pairs };
  };

  Campaign.getArmyRetinueSummary = function(armyId) {
    const army = this._getArmyById(armyId);
    if (!army) return null;
    this.ensureArmyRetinuesV52(army);
    const harmony = this.evaluateArmyRetinueHarmony(armyId);
    let totalUnits = 0, generalCount = 0, totalUpkeep = 0, powerRating = 0, moraleSum = 0;
    for (const r of army.retinues) {
      if (r.generalId) generalCount++;
      for (const ur of r.units) {
        const u = ELITE_UNITS_24[ur.unitId];
        if (!u) continue;
        totalUnits++;
        totalUpkeep += u.upkeep;
        moraleSum += u.morale + harmony.moraleFlat;
        powerRating += Math.round((u.maxHp * 0.12 + u.atk * 4 + u.def * 3 + u.chargeBonus * 2) * (ur.hpPct || 1));
      }
    }
    return {
      armyId: army.id,
      generalCount,
      totalUnits,
      maxUnits: 18,
      totalUpkeep,
      avgMorale: totalUnits > 0 ? Math.round(moraleSum / totalUnits) : 0,
      harmony,
      formationId: army.formationId,
      powerRating: Math.round(powerRating * (1 + harmony.atkPct)),
    };
  };

  Campaign.buildBattleSquadsFromRetinue = function(armyId) {
    const army = this._getArmyById(armyId);
    if (!army) return [];
    this.ensureArmyRetinuesV52(army);
    const harmony = this.evaluateArmyRetinueHarmony(armyId);
    const form = RETINUE_FORMATIONS_V52[army.formationId] || RETINUE_FORMATIONS_V52.hollow_square;
    const fm = form.mods || {};
    const squads = [];

    for (const r of army.retinues) {
      const v51 = (r.generalId && typeof this.getGeneralV51Bonuses === 'function')
        ? this.getGeneralV51Bonuses(r.generalId)
        : { atk: 0, hp: 0, def: 0, speed: 0, morale: 0, charge: 0 };

      for (const ur of r.units) {
        const u = ELITE_UNITS_24[ur.unitId];
        if (!u) continue;
        const atk = Math.max(1, Math.round((u.atk + v51.atk * 0.35) * (1 + harmony.atkPct + (fm.atkPct || 0))));
        const def = Math.max(1, Math.round((u.def + v51.def * 0.35) * (1 + harmony.defPct + (fm.defPct || 0))));
        const maxHp = Math.max(100, Math.round((u.maxHp + v51.hp) * (ur.hpPct || 1)));
        const speed = Math.max(15, Math.round(u.speed * (1 + (v51.speed || 0) + (fm.speedPct || 0))));
        const charge = Math.max(0, Math.round(u.chargeBonus * (1 + (v51.charge || 0) + (fm.chargePct || 0))));
        const morale = Math.max(20, Math.round(u.morale + v51.morale + harmony.moraleFlat + (fm.moraleFlat || 0)));

        squads.push({
          uid: ur.uid,
          unitId: u.id,
          name: u.name,
          type: u.baseType,
          wx: u.wx,
          general: r.generalId || 'none',
          retinueSlot: r.slot,
          maxHp, atk, def, speed, range: u.range, chargeBonus: charge, morale,
          formationId: form.id,
        });
      }
    }
    return squads;
  };
})();
