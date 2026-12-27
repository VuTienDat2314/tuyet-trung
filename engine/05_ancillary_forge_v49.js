// =========================================================================
// PHASE 49 ENGINE: 5-SLOT ANCILLARY MANAGEMENT, WORLD UNIQUENESS,
//                  POST-BATTLE LOOTING, ARMORY FORGING & TOTAL EVALUATOR
// =========================================================================

(function attachPhase49AncillaryEngine() {
  if (typeof Campaign === 'undefined') return;

  Campaign.getGeneralGear = function(genId) {
    if (!this.generalStats) this.generalStats = {};
    if (!this.generalStats[genId]) {
      this.generalStats[genId] = { level: 1, xp: 0, satisfaction: 78, weapon: null, armour: null, mount: null, follower: null, accessory: null };
    }
    const st = this.generalStats[genId];
    for (const sl of Object.keys(ANCILLARY_SLOTS)) {
      if (!(sl in st)) st[sl] = null;
    }
    return {
      weapon: st.weapon || null,
      armour: st.armour || null,
      mount: st.mount || null,
      follower: st.follower || null,
      accessory: st.accessory || null
    };
  };

  Campaign.findUniqueItemOwner = function(itemId) {
    if (!this.generalStats) return null;
    for (const [gid, st] of Object.entries(this.generalStats)) {
      for (const sl of Object.keys(ANCILLARY_SLOTS)) {
        if (st && st[sl] === itemId) return gid;
      }
    }
    return null;
  };

  Campaign.addAncillaryToVault = function(itemId) {
    const item = ANCILLARIES[itemId];
    if (!item) return false;
    if (!Array.isArray(this.ownedItems)) this.ownedItems = [];
    if (item.rarity === 'unique') {
      if (this.ownedItems.includes(itemId) || this.findUniqueItemOwner(itemId)) {
        return false; // World-unique item already exists in vault or equipped
      }
    }
    this.ownedItems.push(itemId);
    return true;
  };

  Campaign.equipAncillary5 = function(genId, itemId) {
    const item = ANCILLARIES[itemId];
    if (!item || !GENERALS[genId]) return false;
    const slot = item.slot;
    if (!ANCILLARY_SLOTS[slot]) return false;
    if (!Array.isArray(this.ownedItems)) this.ownedItems = [];

    const prevOwner = item.rarity === 'unique' ? this.findUniqueItemOwner(itemId) : null;
    const idx = this.ownedItems.indexOf(itemId);
    if (idx === -1 && !prevOwner) return false;
    if (prevOwner && prevOwner !== genId) {
      this.generalStats[prevOwner][slot] = null;
    }
    if (idx !== -1) this.ownedItems.splice(idx, 1);

    const gear = this.getGeneralGear(genId);
    const oldItemId = gear[slot];
    if (oldItemId && oldItemId !== itemId) {
      this.ownedItems.push(oldItemId);
    }
    this.generalStats[genId][slot] = itemId;
    if (typeof this.renderAll === 'function') this.renderAll();
    return true;
  };

  Campaign.unequipAncillary5 = function(genId, slot) {
    if (!ANCILLARY_SLOTS[slot] || !this.generalStats?.[genId]) return false;
    const cur = this.generalStats[genId][slot];
    if (!cur) return false;
    this.generalStats[genId][slot] = null;
    if (!Array.isArray(this.ownedItems)) this.ownedItems = [];
    if (ANCILLARIES[cur]?.rarity !== 'unique' || !this.ownedItems.includes(cur)) {
      this.ownedItems.push(cur);
    }
    if (typeof this.renderAll === 'function') this.renderAll();
    return true;
  };

  Campaign.getGeneralAncillarySummary = function(genId) {
    const gear = this.getGeneralGear(genId);
    const items = Object.values(gear).map(id => id ? ANCILLARIES[id] : null).filter(Boolean);
    const sets = typeof getActiveAncillarySets === 'function' ? getActiveAncillarySets(gear) : [];
    const totals = {
      martial: 0, cmd: 0, def: 0, morale: 0, goldBonus: 0, supplyBonus: 0,
      atkMult: 1, chargeMult: 1, speedMult: 1, equippedCount: items.length, sets
    };
    items.forEach(it => {
      totals.martial += it.martial || 0;
      totals.cmd += it.cmd || 0;
      totals.def += it.def || 0;
      totals.morale += it.morale || 0;
      totals.goldBonus += it.goldBonus || 0;
      totals.supplyBonus += it.supplyBonus || 0;
      if (it.atkMult) totals.atkMult *= it.atkMult;
      if (it.chargeMult) totals.chargeMult *= it.chargeMult;
      if (it.speedMult) totals.speedMult *= it.speedMult;
    });
    sets.forEach(st => {
      totals.martial += st.martial || 0;
      totals.cmd += st.cmd || 0;
      totals.def += st.def || 0;
      totals.morale += st.morale || 0;
      totals.goldBonus += st.goldBonus || 0;
      if (st.atkMult) totals.atkMult *= st.atkMult;
      if (st.chargeMult) totals.chargeMult *= st.chargeMult;
      if (st.speedMult) totals.speedMult *= st.speedMult;
    });
    return totals;
  };

  Campaign.lootAncillaryFromDefeated = function(defeatedGenId, seed = 1) {
    const gear = this.getGeneralGear(defeatedGenId);
    const equippedIds = Object.entries(gear).filter(([, id]) => Boolean(id));
    if (equippedIds.length > 0) {
      const pickIdx = Math.abs(seed) % equippedIds.length;
      const [slot, itemId] = equippedIds[pickIdx];
      this.generalStats[defeatedGenId][slot] = null;
      this.addAncillaryToVault(itemId);
      const it = ANCILLARIES[itemId];
      if (typeof this.log === 'function') {
        this.log(`CHIẾN LỢI PHẨM! Đoạt được [${ANCILLARY_RARITIES[it.rarity]?.name || 'Bảo Vật'}] ${it.name} từ ${GENERALS[defeatedGenId]?.name || defeatedGenId}!`, 'bl');
      }
      return itemId;
    }
    // Otherwise drop a pool item not yet owned (prioritizing refined/exceptional)
    const pool = Object.values(ANCILLARIES).filter(it =>
      it.rarity !== 'common' && (it.rarity !== 'unique' || (!this.ownedItems.includes(it.id) && !this.findUniqueItemOwner(it.id)))
    );
    if (!pool.length) return null;
    const picked = pool[Math.abs(seed * 31 + (this.turn || 1) * 7) % pool.length];
    this.addAncillaryToVault(picked.id);
    if (typeof this.log === 'function') {
      this.log(`CHIẾN LỢI PHẨM! Thu được ${picked.name} trên chiến trường!`, 'bl');
    }
    return picked.id;
  };

  Campaign.forgeAncillary = function(slot = 'weapon', rarity = 'refined') {
    if (!ANCILLARY_SLOTS[slot]) return null;
    const rMeta = ANCILLARY_RARITIES[rarity];
    if (!rMeta || rarity === 'unique' || rMeta.forgeCost <= 0) return null;
    if (this.gold < rMeta.forgeCost) return null;
    const pool = Object.values(ANCILLARIES).filter(it => it.slot === slot && it.rarity === rarity);
    if (!pool.length) return null;
    this.gold -= rMeta.forgeCost;
    const pick = pool[(this.ownedItems.length + (this.turn || 1) * 13) % pool.length];
    this.addAncillaryToVault(pick.id);
    if (typeof this.log === 'function') {
      this.log(`BÁCH CÔNG PHƯỜNG! Rèn thành công [${rMeta.name}] ${pick.name} (-${rMeta.forgeCost} Bạc).`, 'bl');
    }
    if (typeof SoundFX !== 'undefined' && SoundFX.playDrum) SoundFX.playDrum();
    if (typeof this.renderAll === 'function') this.renderAll();
    return pick.id;
  };
})();
