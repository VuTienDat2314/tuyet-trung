// =========================================================================
// PHASE 51 UI: 3x5 WU XING SKILL GRID INSPECTOR, TRAITS, TITLES & GUANXI
// =========================================================================

(function attachPhase51UI() {
  if (typeof Campaign === 'undefined') return;

  Campaign._v51SelectedGenId = 'tu_phuong_nien';
  Campaign._v51GuanxiFilter = 'all';

  Campaign.renderProgressionInspectorV51 = function() {
    const rosterBody = document.getElementById('generalRosterBody');
    if (!rosterBody) return;

    let wrap = document.getElementById('tw3kCharInspectorV51');
    const isNewWrap = !wrap;
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'tw3kCharInspectorV51';
    }

    const genId = (GENERALS[this._v51SelectedGenId] && this._v51SelectedGenId !== 'none')
      ? this._v51SelectedGenId : 'tu_phuong_nien';
    const g = GENERALS[genId];
    const st = this.ensureGeneralProgV51(genId);
    const grid = this.getSkillGridForGeneral(genId);
    const traits = this.getGeneralTraitsV51(genId);
    const bonuses = this.getGeneralV51Bonuses(genId);
    const nextXp = st.level < 10 ? XP_LEVEL_THRESHOLDS_V51[st.level] : XP_LEVEL_THRESHOLDS_V51[9];
    const xpPct = st.level >= 10 ? 100 : Math.min(100, Math.round((st.xp / Math.max(1, nextXp)) * 100));

    // Build selector of recruited + top canon generals
    const all200 = this.getAllRoster200 ? this.getAllRoster200() : Object.values(GENERALS).filter(x => x && x.id !== 'none');
    const selectable = all200.slice(0, 40);
    if (!selectable.some(x => x.id === genId) && g) selectable.unshift(g);

    const gridHtml = grid.map(node => {
      const isUnlocked = st.unlockedSkills.includes(node.id);
      const isAvail = !isUnlocked && this.canUnlockSkillNode(genId, node.id);
      const cls = isUnlocked ? 'unlocked' : (isAvail ? 'available' : 'locked');
      const icon = isUnlocked ? '✦' : (isAvail ? '◈' : '◇');
      return `<button type="button" data-v51-skill="${node.id}" title="${node.desc}" class="v51-skill-node ${cls}">
        <div class="text-[10px] font-bold leading-tight text-stone-900">${icon} ${node.name}</div>
        <div class="text-[9px] text-stone-600 mt-0.5 line-clamp-2">${node.desc}</div>
      </button>`;
    }).join('');

    const traitsHtml = traits.map(tr => {
      const cls = tr.polarity === 'positive' ? 'v51-trait-pos' : (tr.polarity === 'negative' ? 'v51-trait-neg' : 'v51-trait-neu');
      return `<span class="v51-trait-chip ${cls}" title="${tr.desc}">${tr.name}</span>`;
    }).join('');

    const titleOptions = Object.values(COURT_TITLES_V51).map(t => {
      const holders = this.getTitleHolders(t.id);
      const full = holders.length >= t.maxHolders && st.titleId !== t.id;
      const sel = st.titleId === t.id ? 'selected' : '';
      return `<option value="${t.id}" ${sel} ${full ? 'disabled' : ''}>${t.name} (${t.cost}B | ${holders.length}/${t.maxHolders})</option>`;
    }).join('');

    wrap.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#d6cbb8]">
        <div>
          <div class="text-xs font-extrabold text-[#7c1d1d] tracking-wide">☯ HỒ SƠ NGŨ HÀNH 3×5 · TÍNH CÁCH & TƯỚC VỊ (v51)</div>
          <div class="text-[10px] text-stone-600">Cấp <b>${st.level}/10</b> · XP ${st.xp}/${nextXp} · Điểm Kỹ Năng: <b class="text-[#9b1c1c]">${st.skillPoints}</b> · Hài lòng: <b>${st.satisfaction ?? 78}</b></div>
        </div>
        <div class="flex items-center gap-1.5">
          <select id="v51GenSelect" class="text-[11px] bg-white border border-[#cbbda3] rounded px-1.5 py-1 font-bold text-stone-800">
            ${selectable.map(x => `<option value="${x.id}" ${x.id === genId ? 'selected' : ''}>${x.name} (${x.wxClass || 'earth'})</option>`).join('')}
          </select>
          <button type="button" id="v51TrainXpBtn" class="text-[10px] font-bold px-2 py-1 rounded bg-amber-700 hover:bg-amber-800 text-amber-50">Huấn Luyện (+120 XP)</button>
        </div>
      </div>

      <div class="w-full h-1.5 bg-[#e2d8c5] rounded-full overflow-hidden my-1.5">
        <div class="h-full bg-amber-600" style="width:${xpPct}%"></div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 my-1.5 text-[10px]">
        <div class="flex flex-wrap items-center gap-1">
          <span class="font-bold text-stone-700">Tính cách (${traits.length}/5):</span>
          ${traitsHtml}
        </div>
        <div class="flex items-center gap-1">
          <select id="v51TitleSelect" class="text-[10px] bg-white border border-[#cbbda3] rounded px-1.5 py-0.5">
            <option value="">-- Phong Tước Vị --</option>
            ${titleOptions}
          </select>
          <button type="button" id="v51GrantTitleBtn" class="text-[10px] font-bold px-2 py-0.5 rounded bg-[#1c1917] text-amber-100">Sắc Phong</button>
          ${st.titleId ? `<button type="button" id="v51RevokeTitleBtn" class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-800 border border-red-300">Bãi Miễn</button>` : ''}
        </div>
      </div>

      <div class="text-[10px] text-stone-700 bg-[#f3ede0] px-2 py-1 rounded border border-[#dfd4be] mb-1">
        <b>Tổng cộng V51:</b> Công +${bonuses.atk} · Thủ +${bonuses.def} · HP +${bonuses.hp} · Sĩ khí +${bonuses.morale} · Xung kích +${Math.round(bonuses.charge*100)}% · Hồi chiêu -${Math.round(bonuses.cdReduce*100)}% · Thuế +${Math.round(bonuses.adminTax*100)}%
      </div>

      <div class="v51-skill-grid">${gridHtml}</div>
    `;
    if (isNewWrap) {
      if (typeof rosterBody.insertBefore === 'function' && rosterBody.firstChild) rosterBody.insertBefore(wrap, rosterBody.firstChild);
      else rosterBody.appendChild(wrap);
    }

    document.getElementById('v51GenSelect')?.addEventListener('change', (e) => {
      this._v51SelectedGenId = e.target.value;
      this.renderProgressionInspectorV51();
    });
    document.getElementById('v51TrainXpBtn')?.addEventListener('click', () => {
      this.grantGeneralXp(genId, 120);
      this.renderProgressionInspectorV51();
    });
    document.getElementById('v51GrantTitleBtn')?.addEventListener('click', () => {
      const tid = document.getElementById('v51TitleSelect')?.value;
      if (tid && this.grantCourtTitle(genId, tid)) this.renderProgressionInspectorV51();
    });
    document.getElementById('v51RevokeTitleBtn')?.addEventListener('click', () => {
      if (this.revokeCourtTitle(genId)) this.renderProgressionInspectorV51();
    });
    wrap.querySelectorAll('[data-v51-skill]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (this.unlockSkillNode(genId, btn.dataset.v51Skill)) this.renderProgressionInspectorV51();
      });
    });
  };

  Campaign.renderGuanxiMatrixV51 = function() {
    const gxEl = document.getElementById('guanxiList');
    if (!gxEl) return;
    this.ensureGuanxiMatrix();

    let wrap = document.getElementById('tw3kGuanxiMatrixV51');
    const isNewGx = !wrap;
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'tw3kGuanxiMatrixV51';
    }

    const filter = this._v51GuanxiFilter || 'all';
    const entries = Object.values(this.guanxiMatrix).map(rec => ({
      ...this.getGuanxiBetween(rec.a, rec.b),
      nameA: GENERALS[rec.a]?.name || rec.a,
      nameB: GENERALS[rec.b]?.name || rec.b,
    })).filter(e => {
      if (filter === 'oathsworn') return e.tier === 'oathsworn';
      if (filter === 'friend') return e.tier === 'friend' || e.tier === 'fond';
      if (filter === 'nemesis') return e.tier === 'nemesis' || e.tier === 'rival';
      return true;
    }).sort((x, y) => Math.abs(y.score) - Math.abs(x.score));

    const rowsHtml = entries.slice(0, 18).map(e => {
      const pct = Math.round(((e.score + 100) / 200) * 100);
      const fillColor = e.score >= 40 ? '#059669' : (e.score <= -45 ? '#b91c1c' : '#d97706');
      return `<div class="bg-[#faf6ed] px-2.5 py-1.5 rounded border border-[#d6cbb8] flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div>
          <span class="font-bold text-stone-900">${e.nameA}</span>
          <span class="text-stone-400 mx-1">↔</span>
          <span class="font-bold text-stone-900">${e.nameB}</span>
          <span class="text-[10px] text-stone-500 ml-1">(Tương hợp tính cách: ${e.traitCompat >= 0 ? '+' : ''}${e.traitCompat})</span>
        </div>
        <div class="flex items-center gap-2">
          <div class="v51-guanxi-bar"><div class="v51-guanxi-fill" style="width:${pct}%;background:${fillColor}"></div></div>
          <span class="text-[10px] font-bold px-1.5 py-0.5 rounded border ${e.badge}">${e.label} (${e.score > 0 ? '+' : ''}${e.score})</span>
          <button type="button" data-v51-gift="${e.a}|${e.b}" class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300">Kết Giao (40B)</button>
        </div>
      </div>`;
    }).join('');

    wrap.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div class="text-xs font-extrabold text-[#7c1d1d]">🩸 MẠNG QUAN HỆ SỐNG (ORGANIC GUANXI — ${Object.keys(this.guanxiMatrix).length} MỐI QUAN HỆ)</div>
        <div class="flex gap-1 text-[10px]">
          ${[['all','Tất cả'],['oathsworn','Kim Lan'],['friend','Tri Kỷ'],['nemesis','Thù Địch']].map(([k, lbl]) =>
            `<button type="button" data-v51-gx-filter="${k}" class="px-2 py-0.5 rounded font-bold border ${filter===k ? 'bg-[#1c1917] text-amber-100 border-[#1c1917]' : 'bg-white text-stone-700 border-[#cbbda3]'}">${lbl}</button>`
          ).join('')}
        </div>
      </div>
      <div class="space-y-1.5">${rowsHtml}</div>
    `;
    if (isNewGx) gxEl.appendChild(wrap);

    wrap.querySelectorAll('[data-v51-gx-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        this._v51GuanxiFilter = btn.dataset.v51GxFilter;
        this.renderGuanxiMatrixV51();
      });
    });
    wrap.querySelectorAll('[data-v51-gift]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (this.gold < 40) return;
        const [a, b] = btn.dataset.v51Gift.split('|');
        this.gold -= 40;
        this.modifyGuanxi(a, b, 15, 'Tặng rượu kết giao tại Triều Đình');
        this.renderGuanxiMatrixV51();
      });
    });
  };

  // Hook into openCourtModal
  const _origOpenCourt = Campaign.openCourtModal;
  if (typeof _origOpenCourt === 'function') {
    Campaign.openCourtModal = function(...args) {
      const res = _origOpenCourt.apply(this, args);
      this.renderProgressionInspectorV51();
      this.renderGuanxiMatrixV51();
      return res;
    };
  }
})();
