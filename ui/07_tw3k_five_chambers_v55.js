// =========================================================================
// PHASE 55 UI: 5 FULL-SCREEN TW:3K CHAMBERS (TW3KChambersV55)
// 1. Character Hall (5-Slot Paperdoll + 3x5 Grid + Portrait)
// 2. Court & Family Chamber (18 Titles + 36 Buildings + 15 Assignments)
// 3. Diplomacy Quick-Deal Chamber (Evaluation Bar + Vermilion Seal Stamp)
// 4. Plum-Blossom Reform Chamber (40-Node Full-Screen Tree)
// 5. 200-Hero Illustrated Compendium Chamber
// =========================================================================

const TW3KChambersV55 = (function createFiveChambers() {
  const CHAMBERS = [
    { id: 'character',  label: '🗡 Sảnh Nhân Vật' },
    { id: 'court',      label: '🏛 Triều Đình & Nội Trị' },
    { id: 'diplomacy',  label: '📜 Ngoại Giao Ấn Triện' },
    { id: 'reforms',    label: '🌸 Điện Cải Cách Mai Hoa' },
    { id: 'compendium', label: '📚 Tàng Kinh Các (200)' },
  ];

  const state = {
    open: false,
    activeChamber: 'character',
    selectedGenId: 'tu_phuong_nien',
    compCluster: 'all',
    compWx: 'all',
    compQuery: '',
    lastDealMsg: '',
  };

  function _ensureOverlay() {
    let el = document.getElementById('tw3kGrandChamberV55');
    if (!el) {
      el = document.createElement('div');
      el.id = 'tw3kGrandChamberV55';
      el.className = 'hidden';
      if (document.body && typeof document.body.appendChild === 'function') {
        document.body.appendChild(el);
      }
    }
    return el;
  }

  function evaluateQuickDealV55(targetFaction, dealType) {
    const diploMap = Campaign.diplo || {};
    const rel = typeof diploMap[targetFaction] === 'number' ? diploMap[targetFaction]
      : (typeof diploMap[targetFaction]?.relation === 'number' ? diploMap[targetFaction].relation : 0);
    const trust = typeof Campaign.trustworthiness === 'number' ? Campaign.trustworthiness : 60;
    const base = { trade: 12, peace: -8, alliance: -18, tribute: -25 }[dealType] ?? 0;
    const score = Math.max(-50, Math.min(50, Math.round(base + rel * 0.45 + (trust - 50) * 0.35)));
    return {
      targetFaction,
      dealType,
      score,
      willAccept: score >= 0,
      label: score >= 15 ? 'Chấp Thuận Ngay' : (score >= 0 ? 'Có Thể Thương Lượng' : 'Cự Tuyệt'),
    };
  }

  function _renderCharacterChamber() {
    const genId = (GENERALS[state.selectedGenId] && state.selectedGenId !== 'none') ? state.selectedGenId : 'tu_phuong_nien';
    const g = GENERALS[genId];
    const st = Campaign.ensureGeneralProgV51 ? Campaign.ensureGeneralProgV51(genId) : { level: 1, xp: 0, skillPoints: 1, unlockedSkills: [], satisfaction: 80 };
    const portrait = TW3KPortraitStudio.generatePortraitSVG(genId, 130);
    const grid = Campaign.getSkillGridForGeneral ? Campaign.getSkillGridForGeneral(genId) : [];
    const traits = Campaign.getGeneralTraitsV51 ? Campaign.getGeneralTraitsV51(genId) : [];
    const gxList = Campaign.getGeneralGuanxiList ? Campaign.getGeneralGuanxiList(genId) : [];
    const slots = [
      { k: 'weapon',    lbl: 'Vũ Khí' },
      { k: 'armour',    lbl: 'Giáp Trụ' },
      { k: 'mount',     lbl: 'Chiến Mã' },
      { k: 'follower',  lbl: 'Tùy Tùng' },
      { k: 'accessory', lbl: 'Phụ Kiện' },
    ];
    const eqHtml = slots.map(s => {
      const iid = st[s.k];
      const item = iid && typeof ANCILLARIES !== 'undefined' ? ANCILLARIES[iid] : null;
      return `<div class="bg-[#f4eee0] border border-[#d6cbb8] rounded px-2 py-1.5 text-[11px] flex justify-between items-center">
        <span class="font-bold text-stone-600">${s.lbl}:</span>
        <span class="font-bold ${item ? 'text-[#8c1d18]' : 'text-stone-400 italic'}">${item ? item.name : 'Trống'}</span>
      </div>`;
    }).join('');

    const gridHtml = grid.map(n => {
      const unl = st.unlockedSkills.includes(n.id);
      const avail = !unl && Campaign.canUnlockSkillNode && Campaign.canUnlockSkillNode(genId, n.id);
      return `<button type="button" data-v55-unlock-skill="${n.id}" class="v51-skill-node ${unl ? 'unlocked' : (avail ? 'available' : 'locked')}">
        <div class="text-[10px] font-bold text-stone-900">${unl ? '✦' : (avail ? '◈' : '◇')} ${n.name}</div>
        <div class="text-[9px] text-stone-600">${n.desc}</div>
      </button>`;
    }).join('');

    const all200 = Campaign.getAllRoster200 ? Campaign.getAllRoster200() : [];
    return `<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 max-w-6xl mx-auto">
      <div class="lg:col-span-5 v55-paper-card space-y-3">
        <div class="flex items-start gap-3">
          <div class="v54-portrait-frame">${portrait}</div>
          <div class="flex-1 min-w-0">
            <select id="v55CharPick" class="w-full text-xs font-bold bg-white border border-[#cbbda3] rounded px-2 py-1 mb-1">
              ${all200.slice(0, 60).map(x => `<option value="${x.id}" ${x.id === genId ? 'selected' : ''}>${x.name} (${x.wxClass})</option>`).join('')}
            </select>
            <div class="text-sm font-extrabold text-[#7c1d1d]">${g.name}</div>
            <div class="text-[11px] text-stone-600">${g.title || ''} · ${g.realm || ''}</div>
            <div class="text-[11px] mt-1">Cấp <b>${st.level}/10</b> · Điểm KN: <b class="text-[#9b1c1c]">${st.skillPoints}</b> · Hài lòng: <b>${st.satisfaction ?? 80}</b></div>
            <div class="flex flex-wrap gap-1 mt-1.5">${traits.map(t => `<span class="v51-trait-chip v51-trait-pos">${t.name}</span>`).join('')}</div>
          </div>
        </div>
        <div>
          <div class="text-xs font-bold text-[#7c1d1d] mb-1">⚔ 5 Ô Trang Bị Paperdoll (120 Bảo Vật)</div>
          <div class="space-y-1">${eqHtml}</div>
        </div>
      </div>
      <div class="lg:col-span-7 v55-paper-card space-y-3">
        <div class="text-xs font-extrabold text-[#7c1d1d]">☯ Lưới Kỹ Năng Ngũ Hành 3×5 (${g.wxClass || 'earth'})</div>
        <div class="v51-skill-grid">${gridHtml}</div>
        <div class="pt-2 border-t border-[#d6cbb8]">
          <div class="text-xs font-bold text-[#7c1d1d] mb-1">🩸 Quan Hệ Nổi Bật (${gxList.length})</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            ${gxList.slice(0, 6).map(x => `<div class="bg-[#f4eee0] px-2 py-1 rounded border border-[#d6cbb8] text-[10px] flex justify-between">
              <span class="font-bold">${x.otherName}</span>
              <span class="font-bold text-[#7c1d1d]">${x.label} (${x.score > 0 ? '+' : ''}${x.score})</span>
            </div>`).join('') || '<div class="text-[10px] text-stone-500 italic">Chưa ghi nhận quan hệ đặc biệt.</div>'}
          </div>
        </div>
      </div>
    </div>`;
  }

  function _renderCourtChamber() {
    const titles = Object.values(COURT_TITLES_V51 || {});
    const pf = Campaign.playerFaction || 'BL';
    const myCities = (Campaign.cities || []).filter(c => c.owner === pf);
    const asgs = Campaign.activeAssignmentsV53 || [];
    return `<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 max-w-6xl mx-auto">
      <div class="lg:col-span-7 v55-paper-card">
        <div class="text-xs font-extrabold text-[#7c1d1d] mb-2">👑 18 Tước Vị Triều Đình (Hoàng Triều · Đại Tước · Địa Phương)</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          ${titles.map(t => {
            const holders = Campaign.getTitleHolders ? Campaign.getTitleHolders(t.id) : [];
            const holderNames = holders.map(id => GENERALS[id]?.name || id).join(', ') || 'Còn trống';
            return `<div class="bg-[#f5efe2] border border-[#d6cbb8] rounded p-2 text-[10px]">
              <div class="font-bold text-stone-900">${t.name} <span class="text-amber-800">(${holders.length}/${t.maxHolders})</span></div>
              <div class="text-stone-600">${t.desc}</div>
              <div class="mt-0.5 text-[#8c1d18] font-bold">Đương nhiệm: ${holderNames}</div>
            </div>`;
          }).join('')}
        </div>
      </div>
      <div class="lg:col-span-5 space-y-3">
        <div class="v55-paper-card">
          <div class="text-xs font-extrabold text-[#7c1d1d] mb-2">🏯 Tổng Quan Quận Huyện (${myCities.length} Thành · 36 Công Trình)</div>
          <div class="space-y-1.5">
            ${myCities.slice(0, 6).map(c => {
              const tot = Campaign.getCityCivicTotalsV53 ? Campaign.getCityCivicTotalsV53(c.id) : { buildingCount: 1, food: 0, po: 0 };
              return `<div class="bg-[#f5efe2] border border-[#d6cbb8] rounded px-2 py-1 text-[10px] flex justify-between">
                <span class="font-bold">${c.name}</span>
                <span>${tot.buildingCount}/6 ô · Lương +${tot.food} · Trật tự +${tot.po}</span>
              </div>`;
            }).join('')}
          </div>
        </div>
        <div class="v55-paper-card">
          <div class="text-xs font-extrabold text-[#7c1d1d] mb-2">🧭 Công Vụ Ngũ Hành Đang Thi Hành (${asgs.length}/${Campaign.getMaxAssignmentSlotsV53 ? Campaign.getMaxAssignmentSlotsV53() : 2})</div>
          <div class="space-y-1 text-[10px]">
            ${asgs.map(a => `<div class="bg-amber-50 border border-amber-200 rounded px-2 py-1 flex justify-between">
              <span><b>${GENERALS[a.genId]?.name || a.genId}</b> · ${WU_XING_ASSIGNMENTS_15[a.assignmentId]?.name || a.assignmentId}</span>
              <span class="font-bold">Còn ${a.remainingTurns} lượt</span>
            </div>`).join('') || '<div class="text-stone-500 italic">Chưa có tướng nào đi công vụ.</div>'}
          </div>
        </div>
      </div>
    </div>`;
  }

  function _renderDiplomacyChamber() {
    const pf = Campaign.playerFaction || 'BL';
    const rivals = Object.values(FACTIONS || {}).filter(f => f && f.id !== pf);
    return `<div class="max-w-5xl mx-auto v55-paper-card space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#d6cbb8]">
        <div>
          <div class="text-sm font-extrabold text-[#7c1d1d]">📜 ĐẠI ĐIỆN NGOẠI GIAO QUICK-DEAL & ẤN TRIỆN SON</div>
          <div class="text-[11px] text-stone-600">Đánh giá tức thì khả năng chấp thuận hiệp ước theo điểm Tín Nhiệm & Quan Hệ.</div>
        </div>
        <div class="v55-seal-stamp">BẮC LƯƠNG QUỐC ẤN</div>
      </div>
      ${state.lastDealMsg ? `<div class="bg-emerald-50 border border-emerald-300 text-emerald-900 rounded px-3 py-1.5 text-xs font-bold">${state.lastDealMsg}</div>` : ''}
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        ${rivals.slice(0, 8).map(f => {
          const ev = evaluateQuickDealV55(f.id, 'trade');
          const pct = Math.round(((ev.score + 50) / 100) * 100);
          return `<div class="bg-[#f5efe2] border border-[#cbbda3] rounded-md p-2.5 space-y-1.5">
            <div class="flex items-center justify-between">
              <span class="font-extrabold text-xs text-stone-900">${f.name}</span>
              <span class="text-[10px] font-bold px-1.5 py-0.5 rounded ${ev.willAccept ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}">${ev.label} (${ev.score > 0 ? '+' : ''}${ev.score})</span>
            </div>
            <div class="v55-balance-track"><div class="v55-balance-needle" style="left:${pct}%"></div></div>
            <div class="flex flex-wrap gap-1 pt-1">
              <button type="button" data-v55-deal="${f.id}|trade" class="text-[10px] font-bold px-2 py-0.5 rounded bg-[#8c1d18] text-amber-50">Đóng Ấn Thông Thương</button>
              <button type="button" data-v55-deal="${f.id}|peace" class="text-[10px] font-bold px-2 py-0.5 rounded bg-[#1c1917] text-amber-100">Đề Nghị Hòa Ước</button>
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }

  function _renderReformsChamber() {
    Campaign.ensureReformsV53 && Campaign.ensureReformsV53();
    const branches = [
      { wx: 'fire',  label: '🔥 Hỏa — Quân Sự (8)' },
      { wx: 'wood',  label: '🌿 Mộc — Nông Nghiệp (8)' },
      { wx: 'water', label: '💧 Thủy — Thương Mại & Mưu Lược (8)' },
      { wx: 'earth', label: '⛰ Thổ — Hành Chính & Hoàng Quyền (8)' },
      { wx: 'metal', label: '⚔ Kim — Công Nghiệp & Võ Đạo (8)' },
    ];
    return `<div class="max-w-6xl mx-auto v55-paper-card space-y-3">
      <div class="flex items-center justify-between pb-2 border-b border-[#d6cbb8]">
        <div class="text-sm font-extrabold text-[#9b1c1c]">🌸 ĐIỆN CẢI CÁCH MAI HOA 40 NÚT TOÀN MÀN HÌNH</div>
        <div class="text-xs font-bold">Điểm Cải Cách: <span class="text-[#9b1c1c]">${Campaign.reformPointsV53 ?? 0}</span> · Đã khai nở: ${(Campaign.unlockedReformsV53 || []).length}/40</div>
      </div>
      ${branches.map(br => {
        const nodes = (PLUM_REFORMS_40 || []).filter(r => r.wx === br.wx);
        return `<div>
          <div class="text-xs font-bold text-[#7c1d1d] mb-1">${br.label}</div>
          <div class="v53-plum-branch">
            ${nodes.map(r => {
              const bloomed = (Campaign.unlockedReformsV53 || []).includes(r.id);
              const ready = !bloomed && Campaign.canUnlockPlumReformV53 && Campaign.canUnlockPlumReformV53(r.id);
              return `<button type="button" data-v55-reform="${r.id}" class="v53-plum-node ${bloomed ? 'bloomed' : (ready ? 'ready' : 'locked')}">
                <div class="font-bold text-stone-900">${bloomed ? '🌸' : (ready ? '🌺' : '🌱')} ${r.name} (${r.cost}đ)</div>
                <div class="text-[9px] text-stone-600">${r.desc}</div>
              </button>`;
            }).join('')}
          </div>
        </div>`;
      }).join('')}
    </div>`;
  }

  function _renderCompendiumChamber() {
    const pool = Campaign.getAvailableRosterPool
      ? Campaign.getAvailableRosterPool({ cluster: state.compCluster, wxClass: state.compWx, query: state.compQuery })
      : [];
    return `<div class="max-w-6xl mx-auto v55-paper-card space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#d6cbb8]">
        <div class="text-sm font-extrabold text-[#7c1d1d]">📚 TÀNG KINH CÁC — DANH BỘ 200 NHÂN VẬT TUYẾT TRUNG (${pool.length}/200)</div>
        <div class="flex flex-wrap gap-1.5 text-[11px]">
          <input id="v55CompSearch" type="text" value="${state.compQuery}" placeholder="Tìm tên nhân vật..." class="bg-white border border-[#cbbda3] rounded px-2 py-0.5" />
          <select id="v55CompWx" class="bg-white border border-[#cbbda3] rounded px-1.5 py-0.5 font-bold">
            <option value="all">Tất cả Ngũ Hành</option>
            <option value="fire" ${state.compWx==='fire'?'selected':''}>Hỏa</option>
            <option value="wood" ${state.compWx==='wood'?'selected':''}>Mộc</option>
            <option value="water" ${state.compWx==='water'?'selected':''}>Thủy</option>
            <option value="earth" ${state.compWx==='earth'?'selected':''}>Thổ</option>
            <option value="metal" ${state.compWx==='metal'?'selected':''}>Kim</option>
          </select>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        ${pool.slice(0, 24).map(g => {
          const portrait = TW3KPortraitStudio.generatePortraitSVG(g.id, 46);
          return `<div class="bg-[#f5efe2] border border-[#d6cbb8] rounded p-2 flex items-center gap-2 text-[10px]">
            <div class="v54-portrait-frame">${portrait}</div>
            <div class="flex-1 min-w-0">
              <div class="font-extrabold text-stone-900 truncate">${g.name}</div>
              <div class="text-stone-600 truncate">${g.title || g.realm || ''}</div>
              <button type="button" data-v55-inspect="${g.id}" class="mt-1 text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#1c1917] text-amber-100">Xem Hồ Sơ</button>
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }

  function render() {
    const el = _ensureOverlay();
    if (!state.open) {
      el.classList.add('hidden');
      return;
    }
    el.classList.remove('hidden');

    let bodyHtml = '';
    if (state.activeChamber === 'character') bodyHtml = _renderCharacterChamber();
    else if (state.activeChamber === 'court') bodyHtml = _renderCourtChamber();
    else if (state.activeChamber === 'diplomacy') bodyHtml = _renderDiplomacyChamber();
    else if (state.activeChamber === 'reforms') bodyHtml = _renderReformsChamber();
    else bodyHtml = _renderCompendiumChamber();

    el.innerHTML = `
      <div class="v55-chamber-header">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="font-extrabold text-amber-300 text-xs mr-2 tracking-wider">TUYẾT TRUNG · TW:3K ĐẠI ĐIỆN</span>
          ${CHAMBERS.map(c => `<button type="button" data-v55-tab="${c.id}" class="v55-chamber-tab ${state.activeChamber === c.id ? 'active' : ''}">${c.label}</button>`).join('')}
        </div>
        <div class="flex items-center gap-2 text-xs">
          <span class="text-amber-200 font-bold">💰 ${Math.round(Campaign.gold || 0)} Bạc</span>
          <button type="button" id="v55CloseChamberBtn" class="v54-cam-btn">✕ Đóng</button>
        </div>
      </div>
      <div class="v55-chamber-body">${bodyHtml}</div>
    `;

    el.querySelectorAll('[data-v55-tab]').forEach(btn => {
      btn.addEventListener('click', () => open(btn.dataset.v55Tab));
    });
    document.getElementById('v55CloseChamberBtn')?.addEventListener('click', close);
    document.getElementById('v55CharPick')?.addEventListener('change', (e) => {
      state.selectedGenId = e.target.value;
      render();
    });
    el.querySelectorAll('[data-v55-unlock-skill]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (Campaign.unlockSkillNode && Campaign.unlockSkillNode(state.selectedGenId, btn.dataset.v55UnlockSkill)) render();
      });
    });
    el.querySelectorAll('[data-v55-reform]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (Campaign.unlockPlumReformV53 && Campaign.unlockPlumReformV53(btn.dataset.v55Reform)) render();
      });
    });
    el.querySelectorAll('[data-v55-deal]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [fac, type] = btn.dataset.v55Deal.split('|');
        const ev = evaluateQuickDealV55(fac, type);
        state.lastDealMsg = `Đã đóng Ấn Triện gửi ${FACTIONS[fac]?.name || fac}: ${ev.label} (Điểm đánh giá: ${ev.score > 0 ? '+' : ''}${ev.score}).`;
        render();
      });
    });
    el.querySelectorAll('[data-v55-inspect]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.selectedGenId = btn.dataset.v55Inspect;
        open('character');
      });
    });
    document.getElementById('v55CompWx')?.addEventListener('change', (e) => {
      state.compWx = e.target.value;
      render();
    });
    document.getElementById('v55CompSearch')?.addEventListener('input', (e) => {
      state.compQuery = e.target.value;
      render();
    });
  }

  function open(chamberId = 'character', opts = {}) {
    if (opts.genId && GENERALS[opts.genId]) state.selectedGenId = opts.genId;
    state.activeChamber = CHAMBERS.some(c => c.id === chamberId) ? chamberId : 'character';
    state.open = true;
    render();
    return state.activeChamber;
  }

  function close() {
    state.open = false;
    render();
    return true;
  }

  return {
    CHAMBERS,
    state,
    open,
    close,
    render,
    evaluateQuickDealV55,
  };
})();

(function attachPhase55Hooks() {
  if (typeof Campaign === 'undefined') return;
  Campaign.openGrandChamberV55 = (chamberId, opts) => TW3KChambersV55.open(chamberId, opts);
  Campaign.closeGrandChamberV55 = () => TW3KChambersV55.close();

  // Add 5-Chamber Quick-Launch bar into the v54 Bottom Retinue Dock
  const _origDock = Campaign.renderBottomRetinueDockV54;
  if (typeof _origDock === 'function') {
    Campaign.renderBottomRetinueDockV54 = function(...args) {
      const res = _origDock.apply(this, args);
      const dock = document.getElementById('tw3kBottomRetinueDock') || document.getElementById('campaignCanvasWrap');
      if (dock && !dock.innerHTML.includes('tw3kChamberNavBarV55')) {
        const nav = document.createElement('div');
        nav.id = 'tw3kChamberNavBarV55';
        nav.className = 'flex flex-wrap items-center gap-1 mt-1.5 pt-1.5 border-t border-amber-700/40';
        nav.innerHTML = `<div id="tw3kChamberNavBarV55" class="flex flex-wrap items-center gap-1">` + TW3KChambersV55.CHAMBERS.map(c =>
          `<button type="button" data-v55-launch="${c.id}" class="v54-cam-btn">${c.label}</button>`
        ).join('') + `</div>`;
        dock.appendChild(nav);
        nav.querySelectorAll('[data-v55-launch]').forEach(btn => {
          btn.addEventListener('click', () => TW3KChambersV55.open(btn.dataset.v55Launch));
        });
      }
      return res;
    };
  }
})();
