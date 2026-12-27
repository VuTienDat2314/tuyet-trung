// =========================================================================
// PHASE 50 UI: 200-CHARACTER TUYẾT TRUNG COMPENDIUM & RECRUITMENT PANEL
// =========================================================================

(function attachPhase50RosterUI() {
  if (typeof Campaign === 'undefined') return;

  Campaign.rosterFilters = { cluster: 'all', wxClass: 'all', origin: 'all', query: '' };

  Campaign.renderRoster200Panel = function() {
    const body = document.getElementById('generalRosterBody');
    if (!body) return;

    const stats = this.getRoster200Stats();
    const list = this.getAvailableRosterPool(this.rosterFilters);
    const preview = list.slice(0, 36);

    const wxColors = { fire: '#c53024', wood: '#23704b', water: '#1d4ed8', earth: '#b47b09', metal: '#6b21a8' };
    const wxNames  = { fire: 'Hỏa', wood: 'Mộc', water: 'Thủy', earth: 'Thổ', metal: 'Kim' };

    const cardsHtml = preview.map(g => {
      const tMeta = CHARACTER_TIERS[g.tier] || CHARACTER_TIERS.named;
      const cMeta = CHARACTER_CLUSTERS[g.cluster] || { name: g.cluster, color: '#57534e' };
      const recruited = this.isGeneralRecruited(g.id);
      const canBuy = !recruited && this.gold >= tMeta.cost;
      return `<div class="bg-white/90 rounded-lg border border-[#d6cbb8] p-2 flex flex-col justify-between gap-1.5">
        <div>
          <div class="flex items-center justify-between gap-1">
            <span class="font-serif-vn font-bold text-[11.5px] text-stone-900 truncate">${g.name}</span>
            <span class="px-1.5 py-0.5 rounded text-[9px] font-bold text-white shrink-0" style="background:${wxColors[g.wxClass] || '#57534e'}">${wxNames[g.wxClass] || 'Hành'}</span>
          </div>
          <div class="text-[9.5px] font-semibold truncate" style="color:${cMeta.color}">${g.title} &middot; ${cMeta.name}</div>
          <div class="text-[9.5px] text-stone-600 mt-0.5">Thống Soái <strong>${g.cmd}</strong> &middot; Vũ Lực <strong>${g.martial}</strong> &middot; <span style="color:${tMeta.color}">${tMeta.name}</span></div>
          <div class="text-[9px] text-stone-500 mt-0.5 line-clamp-2">${g.bio || g.realm || ''}</div>
        </div>
        <div class="flex items-center justify-between gap-1 pt-1 border-t border-stone-200/80">
          <span class="text-[9px] font-mono text-stone-500">${g.origin === 'canon' ? 'Nguyên tác' : 'Sáng tạo'}</span>
          ${recruited
            ? '<span class="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9.5px] font-bold">✓ Trong Triều</span>'
            : `<button type="button" data-recruit-200="${g.id}" class="roster200-recruit-btn px-2 py-0.5 rounded bg-[#9b1c1c] hover:bg-[#7f1d1d] disabled:opacity-40 text-amber-100 text-[9.5px] font-bold" ${canBuy ? '' : 'disabled'}>Chiêu Mộ (${tMeta.cost}B)</button>`
          }
        </div>
      </div>`;
    }).join('');

    const html = `
      <div id="tw3kRoster200Wrap" class="tw3k-armory-wrap sm:col-span-2 space-y-2.5">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <div class="font-serif-vn font-bold text-sm text-[#9b1c1c]">📜 Danh Bộ ${stats.total} Nhân Vật Tuyết Trung (${stats.canon} Nguyên Tác &middot; ${stats.original} Sáng Tạo)</div>
            <div class="text-[10px] text-stone-600">Đang hiển thị ${preview.length}/${list.length} nhân vật phù hợp bộ lọc</div>
          </div>
          <div class="flex items-center gap-1.5 flex-wrap">
            <select id="roster200ClusterSel" class="px-2 py-1 rounded border border-[#cbbca2] bg-white text-stone-900 text-[10.5px]">
              <option value="all">Tất cả 10 cụm thế lực</option>
              ${Object.values(CHARACTER_CLUSTERS).map(c => `<option value="${c.id}" ${this.rosterFilters.cluster === c.id ? 'selected' : ''}>${c.name} (${stats.byCluster[c.id] || 0})</option>`).join('')}
            </select>
            <select id="roster200WxSel" class="px-2 py-1 rounded border border-[#cbbca2] bg-white text-stone-900 text-[10.5px]">
              <option value="all">5 Ngũ Hành</option>
              ${Object.entries(wxNames).map(([k, v]) => `<option value="${k}" ${this.rosterFilters.wxClass === k ? 'selected' : ''}>${v} (${stats.byWx[k] || 0})</option>`).join('')}
            </select>
            <select id="roster200OriginSel" class="px-2 py-1 rounded border border-[#cbbca2] bg-white text-stone-900 text-[10.5px]">
              <option value="all" ${this.rosterFilters.origin === 'all' ? 'selected' : ''}>Tất cả nguồn</option>
              <option value="canon" ${this.rosterFilters.origin === 'canon' ? 'selected' : ''}>Nguyên tác (${stats.canon})</option>
              <option value="original" ${this.rosterFilters.origin === 'original' ? 'selected' : ''}>Sáng tạo (${stats.original})</option>
            </select>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-64 overflow-y-auto pr-1">
          ${cardsHtml}
        </div>
      </div>`;

    const existing = document.getElementById('tw3kRoster200Wrap');
    if (existing && typeof existing.remove === 'function') existing.remove();
    body.innerHTML = html + body.innerHTML;

    document.getElementById('roster200ClusterSel')?.addEventListener('change', (e) => { this.rosterFilters.cluster = e.target.value; this.renderRoster200Panel(); });
    document.getElementById('roster200WxSel')?.addEventListener('change', (e) => { this.rosterFilters.wxClass = e.target.value; this.renderRoster200Panel(); });
    document.getElementById('roster200OriginSel')?.addEventListener('change', (e) => { this.rosterFilters.origin = e.target.value; this.renderRoster200Panel(); });
    body.querySelectorAll('.roster200-recruit-btn').forEach(btn => btn.addEventListener('click', () => {
      if (this.recruitFromRoster200(btn.dataset.recruit200)) this.renderRoster200Panel();
    }));
  };

  const origOpenCourt = Campaign.openCourtModal;
  if (typeof origOpenCourt === 'function') {
    Campaign.openCourtModal = function() {
      const res = origOpenCourt.apply(this, arguments);
      this.renderRoster200Panel();
      return res;
    };
  }
})();
