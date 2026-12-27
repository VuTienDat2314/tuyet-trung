// =========================================================================
// PHASE 50 ENGINE: 200-CHARACTER ROSTER DIRECTORY, FILTERING & RECRUITMENT
// =========================================================================

(function attachPhase50RosterEngine() {
  if (typeof Campaign === 'undefined') return;

  Campaign.getAllRoster200 = function() {
    return Object.values(GENERALS).filter(g => g && g.id !== 'none');
  };

  Campaign.getRoster200Stats = function() {
    const all = this.getAllRoster200();
    const byCluster = {};
    const byWx = {};
    const byTier = {};
    let canon = 0, original = 0;
    all.forEach(g => {
      if (g.origin === 'canon') canon++; else original++;
      byCluster[g.cluster] = (byCluster[g.cluster] || 0) + 1;
      byWx[g.wxClass] = (byWx[g.wxClass] || 0) + 1;
      byTier[g.tier] = (byTier[g.tier] || 0) + 1;
    });
    return { total: all.length, canon, original, byCluster, byWx, byTier };
  };

  Campaign.getAvailableRosterPool = function(filters = {}) {
    const all = this.getAllRoster200();
    const q = (filters.query || '').trim().toLowerCase();
    return all.filter(g => {
      if (filters.cluster && filters.cluster !== 'all' && g.cluster !== filters.cluster) return false;
      if (filters.wxClass && filters.wxClass !== 'all' && g.wxClass !== filters.wxClass) return false;
      if (filters.origin && filters.origin !== 'all' && g.origin !== filters.origin) return false;
      if (filters.tier && filters.tier !== 'all' && g.tier !== filters.tier) return false;
      if (filters.eraId && Array.isArray(g.eraIds) && !g.eraIds.includes(filters.eraId)) return false;
      if (q) {
        const hay = `${g.name} ${g.title} ${g.realm || ''} ${g.bio || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  };

  Campaign.isGeneralRecruited = function(genId) {
    const pf = this.playerFaction || 'BL';
    if ((this.recruitedGuests || []).includes(genId)) return true;
    if ((this.armies || []).some(a => a.faction === pf && a.generalId === genId)) return true;
    if (FACTIONS[pf]?.leaderId === genId) return true;
    return false;
  };

  Campaign.recruitFromRoster200 = function(genId) {
    const g = GENERALS[genId];
    if (!g || g.id === 'none') return false;
    if (this.isGeneralRecruited(genId)) return false;
    const tMeta = CHARACTER_TIERS[g.tier] || CHARACTER_TIERS.named;
    if (this.gold < tMeta.cost) return false;

    this.gold -= tMeta.cost;
    if (!Array.isArray(this.recruitedGuests)) this.recruitedGuests = [];
    this.recruitedGuests.push(genId);

    // Initialize 5-slot gear respecting world uniqueness for unique items
    this.getGeneralGear(genId);
    if (g.startGear) {
      Object.entries(g.startGear).forEach(([slot, itemId]) => {
        const it = ANCILLARIES[itemId];
        if (!it || it.slot !== slot) return;
        if (it.rarity === 'unique' && (this.findUniqueItemOwner(itemId) || (this.ownedItems || []).includes(itemId))) {
          return; // Already owned in world
        }
        this.generalStats[genId][slot] = itemId;
      });
    }

    if (typeof this.log === 'function') {
      this.log(`CHIÊU HIỀN NẠP SĨ! ${g.name} (${g.title} — ${tMeta.name}) đã quy thuận (-${tMeta.cost} Bạc)!`, 'bl');
    }
    if (typeof SoundFX !== 'undefined' && SoundFX.playDrum) SoundFX.playDrum();
    if (typeof this.renderAll === 'function') this.renderAll();
    return true;
  };
})();
