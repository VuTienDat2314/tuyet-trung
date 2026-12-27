// =========================================================================
// PHASE 49 UI: 5-SLOT TW:3K PAPER-DOLL ARMORY & FORGE PANEL IN COURT MODAL
// =========================================================================

(function attachPhase49ArmoryUI() {
  if (typeof Campaign === 'undefined') return;

  Campaign.selectedArmoryGeneralId = null;
  Campaign.selectedArmorySlotFilter = 'all';

  Campaign.renderArmory5SlotPanel = function() {
    const genBody = document.getElementById('armoryShopBody');
    if (!genBody) return;

    const pf = this.playerFaction || 'BL';
    const myArmies = (this.armies || []).filter(a => a.faction === pf);
    const rosterIds = [...new Set([
      ...myArmies.map(a => a.generalId).filter(id => id && GENERALS[id]),
      ...(this.recruitedGuests || []).filter(id => GENERALS[id]),
      FACTIONS[pf]?.leaderId
    ].filter(Boolean))];

    if (!this.selectedArmoryGeneralId || !rosterIds.includes(this.selectedArmoryGeneralId)) {
      this.selectedArmoryGeneralId = rosterIds[0] || 'tu_phuong_nien';
    }
    const gid = this.selectedArmoryGeneralId;
    const gear = this.getGeneralGear(gid);
    const sum = this.getGeneralAncillarySummary(gid);

    const slotCards = Object.values(ANCILLARY_SLOTS).map(sl => {
      const itemId = gear[sl.id];
      const item = itemId ? ANCILLARIES[itemId] : null;
      const rKey = item?.rarity || 'common';
      const rMeta = ANCILLARY_RARITIES[rKey] || ANCILLARY_RARITIES.common;
      return `<div class="tw3k-slot-box ${item ? 'rarity-' + rKey : ''}" data-armory-slot="${sl.id}">
        <div class="flex items-center justify-between gap-1">
          <span class="text-[10px] font-bold uppercase text-stone-500">${sl.icon} ${sl.name}</span>
          ${item ? `<span class="rarity-pill rarity-pill-${rKey}">${rMeta.name}</span>` : '<span class="text-[9.5px] text-stone-400">Trống</span>'}
        </div>
        <div class="font-serif-vn font-bold text-[11.5px] text-stone-900 leading-snug">${item ? item.name : 'Chưa trang bị'}</div>
        <div class="text-[9.5px] text-stone-600 leading-tight">${item ? item.desc : 'Chọn vật phẩm trong kho bên dưới'}</div>
        ${item ? `<button type="button" data-unequip-slot="${sl.id}" class="armory-unequip-btn mt-1 px-1.5 py-0.5 rounded bg-stone-200 hover:bg-stone-300 text-stone-800 text-[9.5px] font-bold self-start">Tháo xuống</button>` : ''}
      </div>`;
    }).join('');

    const vaultItems = (this.ownedItems || []).map(id => ANCILLARIES[id]).filter(it =>
      it && (this.selectedArmorySlotFilter === 'all' || it.slot === this.selectedArmorySlotFilter)
    );

    const setsHtml = sum.sets.length
      ? sum.sets.map(st => `<span class="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-400 text-[10px] font-bold">✦ ${st.name}</span>`).join(' ')
      : '<span class="text-[10px] text-stone-500">Chưa kích hoạt Bộ Truyền Thuyết (0/20 bộ)</span>';

    const panelHtml = `
      <div id="tw3kArmory5SlotWrap" class="tw3k-armory-wrap sm:col-span-2 space-y-2.5">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <div class="font-serif-vn font-bold text-sm text-[#9b1c1c]">⚔ Thính Triều Võ Khố 5 Ô &amp; Bách Công Phường (v49 — 120 Trang Bị)</div>
            <div class="text-[10px] text-stone-600">Tổng cộng từ 5 ô: +${sum.martial} Vũ Lực &middot; +${sum.cmd} Thống Soái &middot; +${sum.def} Giáp &middot; +${sum.morale} Sĩ Khí &middot; +${sum.goldBonus} Bạc/lượt</div>
          </div>
          <select id="armoryGenSelect" class="px-2 py-1 rounded border border-[#cbbca2] bg-white text-stone-900 text-xs font-semibold">
            ${rosterIds.map(id => `<option value="${id}" ${id === gid ? 'selected' : ''}>${GENERALS[id]?.name || id}</option>`).join('')}
          </select>
        </div>

        <div class="tw3k-slot-grid">${slotCards}</div>

        <div class="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-[#d6cbb8]">
          <div class="flex items-center gap-1.5 flex-wrap">${setsHtml}</div>
          <div class="flex items-center gap-1 flex-wrap">
            <button type="button" data-forge-slot="weapon" data-forge-rarity="refined" class="armory-forge-btn px-2 py-1 rounded bg-blue-700 hover:bg-blue-800 text-white text-[10px] font-bold">🔨 Rèn Vũ Khí Tinh (220B)</button>
            <button type="button" data-forge-slot="armour" data-forge-rarity="exceptional" class="armory-forge-btn px-2 py-1 rounded bg-purple-700 hover:bg-purple-800 text-white text-[10px] font-bold">🛡 Rèn Giáp Cực Phẩm (380B)</button>
            <button type="button" data-forge-slot="accessory" data-forge-rarity="refined" class="armory-forge-btn px-2 py-1 rounded bg-amber-700 hover:bg-amber-800 text-white text-[10px] font-bold">📜 Chế Bảo Vật (220B)</button>
          </div>
        </div>

        <div class="space-y-1.5 pt-1 border-t border-[#d6cbb8]">
          <div class="flex items-center justify-between gap-1 flex-wrap">
            <span class="text-[10.5px] font-bold text-stone-700">Kho Bảo Vật Hiện Có (${vaultItems.length} món)</span>
            <div class="flex gap-1 flex-wrap">
              ${['all', 'weapon', 'armour', 'mount', 'follower', 'accessory'].map(sl => `
                <button type="button" data-slot-filter="${sl}" class="armory-filter-btn px-1.5 py-0.5 rounded text-[9.5px] font-bold ${this.selectedArmorySlotFilter === sl ? 'bg-[#1c1917] text-amber-100' : 'bg-stone-200 text-stone-700'}">${sl === 'all' ? 'Tất cả' : ANCILLARY_SLOTS[sl].name}</button>
              `).join('')}
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-40 overflow-y-auto pr-1">
            ${vaultItems.length ? vaultItems.map(it => `
              <div class="bg-white/85 rounded border p-1.5 flex items-center justify-between gap-1.5 rarity-${it.rarity || 'common'}">
                <div class="min-w-0">
                  <div class="text-[10.5px] font-bold text-stone-900 truncate">${ANCILLARY_SLOTS[it.slot]?.icon || ''} ${it.name}</div>
                  <div class="text-[9px] text-stone-600 truncate">${it.desc}</div>
                </div>
                <button type="button" data-equip-item="${it.id}" class="armory-equip-btn shrink-0 px-2 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[9.5px] font-bold">Trang bị</button>
              </div>
            `).join('') : '<div class="text-[10px] text-stone-500 italic col-span-full">Kho trống ở mục này — hãy rèn tại Bách Công Phường hoặc cướp sau trận đánh!</div>'}
          </div>
        </div>
      </div>`;

    // Append cleanly without duplicating
    const existing = document.getElementById('tw3kArmory5SlotWrap');
    if (existing && typeof existing.remove === 'function') existing.remove();
    genBody.innerHTML = panelHtml + genBody.innerHTML;

    const sel = document.getElementById('armoryGenSelect');
    if (sel) sel.addEventListener('change', () => { this.selectedArmoryGeneralId = sel.value; this.renderArmory5SlotPanel(); });
    genBody.querySelectorAll('.armory-equip-btn').forEach(b => b.addEventListener('click', () => {
      if (this.equipAncillary5(this.selectedArmoryGeneralId, b.dataset.equipItem)) this.renderArmory5SlotPanel();
    }));
    genBody.querySelectorAll('.armory-unequip-btn').forEach(b => b.addEventListener('click', () => {
      if (this.unequipAncillary5(this.selectedArmoryGeneralId, b.dataset.unequipSlot)) this.renderArmory5SlotPanel();
    }));
    genBody.querySelectorAll('.armory-forge-btn').forEach(b => b.addEventListener('click', () => {
      if (this.forgeAncillary(b.dataset.forgeSlot, b.dataset.forgeRarity)) this.renderArmory5SlotPanel();
    }));
    genBody.querySelectorAll('.armory-filter-btn').forEach(b => b.addEventListener('click', () => {
      this.selectedArmorySlotFilter = b.dataset.slotFilter;
      this.renderArmory5SlotPanel();
    }));
  };

  // Hook into Campaign.openCourtModal cleanly
  const origOpenCourt = Campaign.openCourtModal;
  if (typeof origOpenCourt === 'function') {
    Campaign.openCourtModal = function() {
      const res = origOpenCourt.apply(this, arguments);
      this.renderArmory5SlotPanel();
      return res;
    };
  }
})();
