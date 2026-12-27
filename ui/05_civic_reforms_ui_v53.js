// =========================================================================
// PHASE 53 UI: 36 COMMANDERY BUILDINGS, 15 ASSIGNMENTS & 40-NODE PLUM TREE
// =========================================================================

(function attachPhase53CivicReformsUI() {
  if (typeof Campaign === 'undefined') return;

  Campaign._v53SelectedCityId = null;

  Campaign.renderCivicPanelV53 = function() {
    const courtBody = document.getElementById('imperialCourtBody');
    if (!courtBody) return;

    const pf = this.playerFaction || 'BL';
    const myCities = (this.cities || []).filter(c => c.owner === pf);
    if (myCities.length === 0) return;

    const city = myCities.find(c => c.id === this._v53SelectedCityId) || myCities[0];
    this._v53SelectedCityId = city.id;
    const built = this.ensureCityBuildingsV53(city.id);
    const totals = this.getCityCivicTotalsV53(city.id);
    this.ensureAssignmentsV53();

    let wrap = document.getElementById('tw3kCivicV53Wrap');
    const isNew = !wrap;
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'tw3kCivicV53Wrap';
    }

    const slotsHtml = [0, 1, 2, 3, 4, 5].map(i => {
      const bid = built[i];
      if (!bid) return `<div class="v53-bldg-slot empty">Ô ${i + 1}: Đất trống</div>`;
      const b = COMMANDERY_BUILDINGS_36[bid];
      return `<div class="v53-bldg-slot">
        <div class="font-bold text-stone-900">${b ? b.name : bid}</div>
        <div class="text-[9px] text-stone-500">Bậc ${b?.tier || 1} · Hệ ${b?.wx || 'wood'}</div>
      </div>`;
    }).join('');

    const buildableHtml = Object.values(COMMANDERY_BUILDINGS_36)
      .filter(b => !built.includes(b.id) && (!b.prereq || built.includes(b.prereq)))
      .slice(0, 8)
      .map(b => {
        const chk = this.canBuildCommanderyBuilding(city.id, b.id);
        return `<div class="bg-white border border-[#dfd4be] rounded px-2 py-1 flex items-center justify-between gap-1 text-[10px]">
          <div class="truncate"><b>${b.name}</b> <span class="text-stone-500">(${b.cost}B · ${b.prereq ? 'Nâng cấp' : 'Mới'})</span></div>
          <button type="button" data-v53-build="${b.id}" ${!chk.ok ? 'disabled' : ''} title="${chk.reason}" class="px-1.5 py-0.5 rounded font-bold ${chk.ok ? 'bg-amber-700 text-white' : 'bg-stone-200 text-stone-400'}">Xây</button>
        </div>`;
      }).join('');

    const activeAsgHtml = this.activeAssignmentsV53.map(a => {
      const meta = WU_XING_ASSIGNMENTS_15[a.assignmentId];
      const gName = GENERALS[a.genId]?.name || a.genId;
      return `<div class="bg-amber-50 border border-amber-200 rounded px-2 py-1 text-[10px] flex justify-between">
        <span><b>${gName}</b> → ${meta?.name || a.assignmentId} (${a.cityId})</span>
        <span class="font-bold text-amber-900">Còn ${a.remainingTurns} lượt</span>
      </div>`;
    }).join('') || '<div class="text-[10px] text-stone-500 italic">Chưa có tướng nào đi công vụ.</div>';

    wrap.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-[#d6cbb8]">
        <div>
          <div class="text-xs font-extrabold text-[#7c1d1d]">🏯 NỘI TRỊ QUẬN HUYỆN (36 CÔNG TRÌNH) & 15 CÔNG VỤ NGŨ HÀNH (v53)</div>
          <div class="text-[10px] text-stone-700">Lương +${totals.food} · TM +${totals.commerce} · CN +${totals.industry} · Thuế +${Math.round(totals.taxPct*100)}% · Trật tự +${totals.po} · Tham nhũng ${Math.round(totals.corruptionMod*100)}%</div>
        </div>
        <select id="v53CitySelect" class="text-[10px] bg-white border border-[#cbbda3] rounded px-1.5 py-0.5 font-bold">
          ${myCities.map(c => `<option value="${c.id}" ${c.id === city.id ? 'selected' : ''}>${c.name}</option>`).join('')}
        </select>
      </div>
      <div class="v53-slot-grid">${slotsHtml}</div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-1 mt-2">${buildableHtml}</div>
      <div class="mt-2 pt-2 border-t border-dashed border-[#cbbda3]">
        <div class="text-[10px] font-bold text-stone-700 mb-1">Công Vụ Đang Thi Hành (${this.activeAssignmentsV53.length}/${this.getMaxAssignmentSlotsV53()} slot):</div>
        <div class="space-y-1">${activeAsgHtml}</div>
      </div>
    `;

    if (isNew) courtBody.appendChild(wrap);

    document.getElementById('v53CitySelect')?.addEventListener('change', (e) => {
      this._v53SelectedCityId = e.target.value;
      this.renderCivicPanelV53();
    });
    wrap.querySelectorAll('[data-v53-build]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (this.constructCommanderyBuilding(city.id, btn.dataset.v53Build)) this.renderCivicPanelV53();
      });
    });
  };

  Campaign.renderPlumTree40UI = function() {
    const grid = document.getElementById('reformTreeGrid');
    if (!grid) return;
    this.ensureReformsV53();

    let wrap = document.getElementById('tw3kPlum40Wrap');
    const isNew = !wrap;
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'tw3kPlum40Wrap';
    }

    const branches = [
      { wx: 'fire',  label: '🔥 Nhánh Hỏa — Quân Sự (8)' },
      { wx: 'wood',  label: '🌿 Nhánh Mộc — Nông Nghiệp (8)' },
      { wx: 'water', label: '💧 Nhánh Thủy — Thương Mại & Mưu Lược (8)' },
      { wx: 'earth', label: '⛰ Nhánh Thổ — Hành Chính & Hoàng Quyền (8)' },
      { wx: 'metal', label: '⚔ Nhánh Kim — Công Nghiệp & Võ Đạo (8)' },
    ];

    const branchesHtml = branches.map(br => {
      const nodes = PLUM_REFORMS_40.filter(r => r.wx === br.wx);
      const nodesHtml = nodes.map(r => {
        const bloomed = this.unlockedReformsV53.includes(r.id);
        const ready = !bloomed && this.canUnlockPlumReformV53(r.id);
        const cls = bloomed ? 'bloomed' : (ready ? 'ready' : 'locked');
        return `<button type="button" data-v53-reform="${r.id}" class="v53-plum-node ${cls}">
          <div class="font-bold text-stone-900">${bloomed ? '🌸' : (ready ? '🌺' : '🌱')} ${r.name} <span class="text-[9px] text-amber-800">(${r.cost}đ)</span></div>
          <div class="text-[9px] text-stone-600 mt-0.5">${r.desc}</div>
        </button>`;
      }).join('');
      return `<div class="mb-2">
        <div class="text-[11px] font-bold text-[#7c1d1d] mb-1">${br.label}</div>
        <div class="v53-plum-branch">${nodesHtml}</div>
      </div>`;
    }).join('');

    wrap.innerHTML = `
      <div class="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#d6cbb8]">
        <div class="text-xs font-extrabold text-[#9b1c1c]">🌸 CÂY CẢI CÁCH MAI HOA 40 NÚT NGŨ HÀNH (v53)</div>
        <div class="text-[11px] font-bold text-stone-800">Điểm Cải Cách: <span class="text-[#9b1c1c]">${this.reformPointsV53}</span> · Đã nở: ${this.unlockedReformsV53.length}/40</div>
      </div>
      ${branchesHtml}
    `;

    if (isNew) grid.appendChild(wrap);

    wrap.querySelectorAll('[data-v53-reform]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (this.unlockPlumReformV53(btn.dataset.v53Reform)) this.renderPlumTree40UI();
      });
    });
  };

  const _origOpenCourt = Campaign.openCourtModal;
  if (typeof _origOpenCourt === 'function') {
    Campaign.openCourtModal = function(...args) {
      const res = _origOpenCourt.apply(this, args);
      this.renderCivicPanelV53();
      return res;
    };
  }
  const _origOpenReform = Campaign.openReformModal;
  if (typeof _origOpenReform === 'function') {
    Campaign.openReformModal = function(...args) {
      const res = _origOpenReform.apply(this, args);
      this.renderPlumTree40UI();
      return res;
    };
  }
})();
