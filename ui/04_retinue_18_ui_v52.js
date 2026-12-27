// =========================================================================
// PHASE 52 UI: 3-GENERAL RETINUE (3x6 = 18 UNITS) & 24 ELITE UNIT RECRUITER
// =========================================================================

(function attachPhase52RetinueUI() {
  if (typeof Campaign === 'undefined') return;

  Campaign._v52SelectedArmyId = null;
  Campaign._v52RecruitSlot = 0;

  Campaign.renderRetinue18UI = function() {
    const rosterBody = document.getElementById('generalRosterBody');
    if (!rosterBody) return;

    const pf = this.playerFaction || 'BL';
    const myArmies = (this.armies || []).filter(a => a.faction === pf);
    if (myArmies.length === 0) return;

    const army = myArmies.find(a => a.id === this._v52SelectedArmyId) || myArmies[0];
    this._v52SelectedArmyId = army.id;
    this.ensureArmyRetinuesV52(army);
    const sum = this.getArmyRetinueSummary(army.id);

    let wrap = document.getElementById('tw3kRetinue18Wrap');
    const isNew = !wrap;
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'tw3kRetinue18Wrap';
    }

    const all200 = this.getAllRoster200 ? this.getAllRoster200() : Object.values(GENERALS).filter(x => x && x.id !== 'none');
    const genPool = all200.slice(0, 35);

    const colsHtml = army.retinues.map((r, slotIdx) => {
      const g = r.generalId ? GENERALS[r.generalId] : null;
      const slotName = slotIdx === 0 ? 'Tướng Chính (Trung Quân)' : (slotIdx === 1 ? 'Tướng Tả Dực' : 'Tướng Hữu Dực');
      const unitsHtml = r.units.map((ur, uIdx) => {
        const u = ELITE_UNITS_24[ur.unitId];
        if (!u) return '';
        return `<div class="v52-unit-card">
          <div class="truncate">
            <span class="v52-wx-dot v52-wx-${u.wx} mr-1"></span>
            <b>${u.name}</b> <span class="text-stone-500">(C:${u.atk}/T:${u.def})</span>
          </div>
          <button type="button" data-v52-dismiss="${slotIdx}|${uIdx}" class="text-[9px] px-1 rounded bg-red-100 text-red-800 hover:bg-red-200">✕</button>
        </div>`;
      }).join('');

      return `<div class="v52-retinue-col">
        <div class="flex items-center justify-between gap-1 mb-1">
          <span class="text-[10px] font-bold text-[#7c1d1d]">${slotName}</span>
          <span class="text-[10px] font-bold text-stone-600">${r.units.length}/6 đạo</span>
        </div>
        <select data-v52-slot-gen="${slotIdx}" class="w-full text-[10px] bg-white border border-[#cbbda3] rounded px-1 py-0.5 mb-1.5 font-bold">
          <option value="none">-- Trống --</option>
          ${genPool.map(x => `<option value="${x.id}" ${x.id === r.generalId ? 'selected' : ''}>${x.name} (${x.wxClass || 'earth'})</option>`).join('')}
        </select>
        <div class="space-y-1 mb-1.5">${unitsHtml || '<div class="text-[10px] text-stone-400 italic">Chưa có binh chủng</div>'}</div>
        ${r.generalId && r.units.length < 6 ? `<button type="button" data-v52-pick-slot="${slotIdx}" class="w-full text-[10px] font-bold py-0.5 rounded border ${this._v52RecruitSlot === slotIdx ? 'bg-[#1c1917] text-amber-100 border-[#1c1917]' : 'bg-amber-50 text-amber-900 border-amber-300'}">+ Chiêu Mộ Vào Bộ Đội ${slotIdx + 1}</button>` : ''}
      </div>`;
    }).join('');

    const activeSlot = Math.max(0, Math.min(2, this._v52RecruitSlot || 0));
    const activeGenId = army.retinues[activeSlot]?.generalId;
    const availUnits = this.getAvailableEliteUnitsForGeneral(activeGenId, army.faction);
    const recruitListHtml = availUnits.slice(0, 12).map(u => {
      return `<div class="bg-white border border-[#dfd4be] rounded px-2 py-1 flex items-center justify-between gap-1 text-[10px]">
        <div class="truncate">
          <span class="v52-wx-dot v52-wx-${u.wx} mr-1"></span>
          <b>${u.name}</b> <span class="text-stone-500">(${u.cost}B · C:${u.atk}/T:${u.def})</span>
        </div>
        <button type="button" data-v52-recruit="${u.id}" ${!u.canRecruit ? 'disabled' : ''} title="${u.recruitReason}" class="px-1.5 py-0.5 rounded font-bold ${u.canRecruit ? 'bg-emerald-700 text-white hover:bg-emerald-800' : 'bg-stone-200 text-stone-400 cursor-not-allowed'}">Chiêu</button>
      </div>`;
    }).join('');

    wrap.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-[#d6cbb8]">
        <div>
          <div class="text-xs font-extrabold text-[#7c1d1d]">⚔ QUÂN ĐOÀN 3 TƯỚNG RETINUE (3×6 = 18 ĐẠO) & 24 TINH BINH (v52)</div>
          <div class="text-[10px] text-stone-700">
            Quân số: <b>${sum.totalUnits}/18 đạo</b> · Duy trì: <b>${sum.totalUpkeep}B/lượt</b> · Chiến lực: <b>${sum.powerRating}</b> ·
            Hòa hợp 3 Tướng: <b class="text-emerald-800">${sum.harmony.label}</b>
          </div>
        </div>
        <div class="flex items-center gap-1.5 text-[10px]">
          <select id="v52ArmySelect" class="bg-white border border-[#cbbda3] rounded px-1.5 py-0.5 font-bold">
            ${myArmies.map(a => `<option value="${a.id}" ${a.id === army.id ? 'selected' : ''}>${a.name || a.id}</option>`).join('')}
          </select>
          <select id="v52FormationSelect" class="bg-white border border-[#cbbda3] rounded px-1.5 py-0.5 font-bold">
            ${Object.values(RETINUE_FORMATIONS_V52).map(f => `<option value="${f.id}" ${f.id === army.formationId ? 'selected' : ''}>Trận: ${f.name}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="v52-retinue-cols">${colsHtml}</div>

      <div class="mt-2 pt-2 border-t border-dashed border-[#cbbda3]">
        <div class="text-[10px] font-bold text-stone-700 mb-1">Chiêu Mộ Tinh Binh (24 loại) cho Bộ Đội ${activeSlot + 1} (${activeGenId ? (GENERALS[activeGenId]?.name || activeGenId) : 'Chưa chọn tướng'}):</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-1">${recruitListHtml}</div>
      </div>
    `;

    if (isNew) rosterBody.appendChild(wrap);

    document.getElementById('v52ArmySelect')?.addEventListener('change', (e) => {
      this._v52SelectedArmyId = e.target.value;
      this.renderRetinue18UI();
    });
    document.getElementById('v52FormationSelect')?.addEventListener('change', (e) => {
      this.setArmyFormationV52(army.id, e.target.value);
      this.renderRetinue18UI();
    });
    wrap.querySelectorAll('[data-v52-slot-gen]').forEach(sel => {
      sel.addEventListener('change', () => {
        this.assignGeneralToRetinue(army.id, Number(sel.dataset.v52SlotGen), sel.value);
        this.renderRetinue18UI();
      });
    });
    wrap.querySelectorAll('[data-v52-pick-slot]').forEach(btn => {
      btn.addEventListener('click', () => {
        this._v52RecruitSlot = Number(btn.dataset.v52PickSlot);
        this.renderRetinue18UI();
      });
    });
    wrap.querySelectorAll('[data-v52-recruit]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (this.recruitUnitToRetinue(army.id, activeSlot, btn.dataset.v52Recruit)) this.renderRetinue18UI();
      });
    });
    wrap.querySelectorAll('[data-v52-dismiss]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [sIdx, uIdx] = btn.dataset.v52Dismiss.split('|').map(Number);
        if (this.dismissUnitFromRetinue(army.id, sIdx, uIdx)) this.renderRetinue18UI();
      });
    });
  };

  const _origOpenCourt = Campaign.openCourtModal;
  if (typeof _origOpenCourt === 'function') {
    Campaign.openCourtModal = function(...args) {
      const res = _origOpenCourt.apply(this, args);
      this.renderRetinue18UI();
      return res;
    };
  }
})();
