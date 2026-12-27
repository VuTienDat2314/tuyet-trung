/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 79 (v79.0)
 * Campaign Chronicle & Post-Campaign Timeline Replay + Electron JSON Mod Loader
 * Hard Rule: MICRO_ALLOWED = false (Even Community Mods Cannot Enable Micro!)
 * ============================================================================ */

const TW3KChronicleModLoaderV79 = (() => {
  'use strict';

  const STORAGE_KEY = 'tuyet_trung_v79_chronicle_mods_v1';
  const MICRO_ALLOWED = false;

  const BUILTIN_SAMPLE_MODS = [
    {
      id: 'mod_bac_luong_tinh_nhue',
      name: 'Bắc Lương Thiết Kỵ Tinh Nhuệ',
      version: '1.0.0',
      author: 'Cộng Đồng Tuyết Trung',
      description: 'Bổ sung danh tướng kỵ binh tinh nhuệ Từ Yển Binh (Hoàng Kim Giáp) và ngân khố khởi đầu +500 vàng.',
      microAllowed: false,
      startingGoldDelta: 500,
      generals: [
        {
          id: 'mod_gen_tu_yen_binh_elite',
          name: 'Từ Yển Binh (Hoàng Kim Giáp)',
          title: 'Bắc Lương Kim Giáp Đô Thống',
          faction: 'BL',
          cmd: 92,
          martial: 94,
          realm: 'Chỉ Huyền Đỉnh Phong'
        }
      ]
    },
    {
      id: 'mod_xuan_thu_kiem_dao',
      name: 'Xuân Thu Kiếm Đạo Khai Thiên',
      version: '1.0.0',
      author: 'Cộng Đồng Tuyết Trung',
      description: 'Bổ sung truyền nhân Thanh Sam Kiếm Thần vào danh sách danh tướng giang hồ.',
      microAllowed: false,
      startingGoldDelta: 250,
      generals: [
        {
          id: 'mod_gen_kiem_than_truyen_nhan',
          name: 'Thanh Sam Kiếm Khách',
          title: 'Truyền Nhân Lý Thuần Cương',
          faction: 'any',
          cmd: 86,
          martial: 96,
          realm: 'Thiên Tượng Cảnh'
        }
      ]
    }
  ];

  const FACTION_META = {
    BL: { name: 'Bắc Lương', color: '#3b82f6' },
    BM: { name: 'Bắc Mãng', color: '#ef4444' },
    LD: { name: 'Ly Dương', color: '#eab308' },
    TS: { name: 'Tây Sở', color: '#a855f7' },
    WD: { name: 'Võ Đang', color: '#22c55e' },
    VD: { name: 'Võ Đế Thành', color: '#f97316' }
  };

  let _mounted = false;
  let _timeline = [];
  let _replayIndex = 0;
  let _discoveredMods = [];
  let _activeModIds = [];
  let _injectedGeneralIds = {};

  function _defaultTimeline() {
    return [
      {
        turn: 1,
        season: 'Xuân · Năm 1',
        category: 'campaign',
        headline: 'Từ Phượng Niên kế vị Bắc Lương Vương, 30 vạn Thiết Kỵ tập kết tại Thanh Lương.',
        territories: { BL: 6, BM: 7, LD: 8, TS: 4, WD: 3, VD: 2 },
        gold: 1850
      },
      {
        turn: 5,
        season: 'Hạ · Năm 2',
        category: 'diplomacy',
        headline: 'Ký kết Hiệp Ước Thông Thương cùng Võ Đang Sơn, mở Trà Mã Cổ Đạo (+420 vàng/lượt).',
        territories: { BL: 7, BM: 7, LD: 8, TS: 3, WD: 3, VD: 2 },
        gold: 2420
      },
      {
        turn: 12,
        season: 'Đông · Năm 3',
        category: 'battle',
        headline: 'Đại chiến 3v2 tại Cự Lộc Đạo trong Bão Tuyết: Đại Tuyết Long Kỵ phá tan tiền quân Bắc Mãng.',
        territories: { BL: 10, BM: 5, LD: 7, TS: 3, WD: 3, VD: 2 },
        gold: 3150
      },
      {
        turn: 18,
        season: 'Thu · Năm 5',
        category: 'court',
        headline: 'Lý Nghĩa Sơn nhậm chức Thừa Tướng; Từ Phượng Niên & Lý Thuần Cương Kết Nghĩa Kim Lan.',
        territories: { BL: 13, BM: 4, LD: 6, TS: 2, WD: 3, VD: 2 },
        gold: 4100
      },
      {
        turn: 26,
        season: 'Xuân · Năm 7',
        category: 'emperor',
        headline: 'Bắc Lương thu phục Thái An Thành, bước vào Kỷ Nguyên Tam Quốc Tranh Đế!',
        territories: { BL: 17, BM: 4, LD: 3, TS: 2, WD: 2, VD: 2 },
        gold: 5640
      }
    ];
  }

  function _saveState() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        timeline: _timeline.slice(-120),
        replayIndex: _replayIndex,
        activeModIds: _activeModIds
      }));
    } catch (_) {}
  }

  function _loadState() {
    try {
      if (typeof localStorage === 'undefined') { resetAll(); return; }
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) { resetAll(); return; }
      const d = JSON.parse(raw);
      _timeline = Array.isArray(d.timeline) && d.timeline.length > 0 ? d.timeline : _defaultTimeline();
      _replayIndex = Number.isFinite(d.replayIndex) ? Math.max(0, Math.min(_timeline.length - 1, d.replayIndex)) : 0;
      _activeModIds = Array.isArray(d.activeModIds) ? d.activeModIds : [];
      _discoveredMods = BUILTIN_SAMPLE_MODS.map(m => Object.assign({}, m));
    } catch (_) {
      resetAll();
    }
  }

  function resetAll() {
    // Clean any previously injected mod generals
    for (const ids of Object.values(_injectedGeneralIds)) {
      for (const gid of ids) {
        if (typeof GENERALS !== 'undefined' && GENERALS[gid]) delete GENERALS[gid];
      }
    }
    _injectedGeneralIds = {};
    _timeline = _defaultTimeline();
    _replayIndex = _timeline.length - 1;
    _discoveredMods = BUILTIN_SAMPLE_MODS.map(m => Object.assign({}, m));
    _activeModIds = [];
    _saveState();
  }

  function recordTurnSnapshot({ turn, season = 'Xuân', category = 'campaign', headline = '', territories = null, gold = 0 } = {}) {
    const t = Number.isFinite(turn) ? Math.max(1, Math.round(turn)) : (_timeline.length ? _timeline[_timeline.length - 1].turn + 1 : 1);
    const prevTerr = _timeline.length ? _timeline[_timeline.length - 1].territories : { BL: 6, BM: 7, LD: 8, TS: 4, WD: 3, VD: 2 };
    const snap = {
      turn: t,
      season: String(season || 'Xuân'),
      category: String(category || 'campaign'),
      headline: String(headline || `Lượt ${t}: Điều quân củng cố biên cương.`),
      territories: territories && typeof territories === 'object' ? Object.assign({}, territories) : Object.assign({}, prevTerr),
      gold: Number.isFinite(gold) ? Math.round(gold) : 0
    };
    _timeline.push(snap);
    _replayIndex = _timeline.length - 1;
    _saveState();
    renderModal();
    return { ok: true, snapshot: snap, totalFrames: _timeline.length };
  }

  function seekTimelineTurn(index) {
    if (!_timeline.length) return { ok: false, reason: 'EMPTY_TIMELINE' };
    const idx = Math.max(0, Math.min(_timeline.length - 1, Math.round(Number(index) || 0)));
    _replayIndex = idx;
    _saveState();
    renderModal();
    return { ok: true, index: _replayIndex, frame: _timeline[_replayIndex] };
  }

  function stepReplay(delta = 1) {
    return seekTimelineTurn(_replayIndex + (Number(delta) || 1));
  }

  function getReplayFrame(index = _replayIndex) {
    if (!_timeline.length) return null;
    const idx = Math.max(0, Math.min(_timeline.length - 1, index));
    const f = _timeline[idx];
    const totalTerr = Object.values(f.territories).reduce((s, v) => s + (Number(v) || 0), 0) || 1;
    const shares = {};
    for (const [fid, cnt] of Object.entries(f.territories)) {
      shares[fid] = Number(((cnt / totalTerr) * 100).toFixed(1));
    }
    return Object.assign({}, f, { index: idx, totalFrames: _timeline.length, totalTerritories: totalTerr, shares });
  }

  function exportChronicleMarkdown() {
    const lines = [
      '# BIÊN NIÊN SỬ CHIẾN DỊCH — TUYẾT TRUNG HÃN ĐAO HÀNH (v79.0)',
      '',
      `- Tổng số mốc lịch sử: **${_timeline.length}**`,
      `- Luật chiến trường: **Tactical Auto-Battler (MICRO_ALLOWED = false)**`,
      ''
    ];
    for (const f of _timeline) {
      const terrStr = Object.entries(f.territories).map(([k, v]) => `${k}:${v}`).join(' · ');
      lines.push(`## Lượt ${f.turn} (${f.season}) — [${f.category.toUpperCase()}]`);
      lines.push(`- **Sự kiện**: ${f.headline}`);
      lines.push(`- **Lãnh thổ**: ${terrStr} | **Ngân khố**: ${f.gold} vàng`);
      lines.push('');
    }
    return lines.join('\n');
  }

  function validateModManifest(manifest) {
    const errors = [];
    if (!manifest || typeof manifest !== 'object') {
      return { valid: false, errors: ['INVALID_JSON_OBJECT'] };
    }
    if (!manifest.id || typeof manifest.id !== 'string' || !/^[a-z0-9_]+$/i.test(manifest.id)) {
      errors.push('INVALID_MOD_ID');
    }
    if (!manifest.name || typeof manifest.name !== 'string') {
      errors.push('MISSING_MOD_NAME');
    }
    if (manifest.microAllowed === true) {
      errors.push('MICRO_MOD_FORBIDDEN');
    }
    if (manifest.startingGoldDelta !== undefined && (!Number.isFinite(manifest.startingGoldDelta) || Math.abs(manifest.startingGoldDelta) > 10000)) {
      errors.push('GOLD_DELTA_OUT_OF_RANGE');
    }
    if (manifest.generals !== undefined && !Array.isArray(manifest.generals)) {
      errors.push('INVALID_GENERALS_ARRAY');
    }
    return { valid: errors.length === 0, errors };
  }

  function applyMod(manifest) {
    const check = validateModManifest(manifest);
    if (!check.valid) return { ok: false, errors: check.errors };
    if (_activeModIds.includes(manifest.id)) {
      return { ok: true, alreadyActive: true, modId: manifest.id };
    }

    // Register in discovered list if custom
    if (!_discoveredMods.some(m => m.id === manifest.id)) {
      _discoveredMods.push(Object.assign({}, manifest));
    }

    const injected = [];
    if (Array.isArray(manifest.generals) && typeof GENERALS !== 'undefined') {
      for (const g of manifest.generals) {
        if (g && g.id && !GENERALS[g.id]) {
          GENERALS[g.id] = Object.assign({
            cluster: 'mod',
            origin: 'mod',
            tier: 'heroic',
            wxClass: 'fire',
            cmd: 85,
            martial: 85
          }, g);
          injected.push(g.id);
        }
      }
    }
    _injectedGeneralIds[manifest.id] = injected;

    if (Number.isFinite(manifest.startingGoldDelta) && typeof Campaign !== 'undefined' && Number.isFinite(Campaign.gold)) {
      Campaign.gold += manifest.startingGoldDelta;
    }

    _activeModIds.push(manifest.id);
    _saveState();
    renderModal();
    return { ok: true, modId: manifest.id, injectedGenerals: injected.length };
  }

  function disableMod(modId) {
    const idx = _activeModIds.indexOf(modId);
    if (idx < 0) return { ok: false, reason: 'MOD_NOT_ACTIVE' };
    const injected = _injectedGeneralIds[modId] || [];
    for (const gid of injected) {
      if (typeof GENERALS !== 'undefined' && GENERALS[gid]) {
        delete GENERALS[gid];
      }
    }
    delete _injectedGeneralIds[modId];
    _activeModIds.splice(idx, 1);
    _saveState();
    renderModal();
    return { ok: true, modId, removedGenerals: injected.length };
  }

  async function scanElectronModsAsync() {
    try {
      if (typeof window !== 'undefined' && window.TW3KDesktopAPI && typeof window.TW3KDesktopAPI.listModsNative === 'function') {
        const res = await window.TW3KDesktopAPI.listModsNative();
        if (res && res.ok && Array.isArray(res.mods)) {
          for (const m of res.mods) {
            if (validateModManifest(m).valid && !_discoveredMods.some(x => x.id === m.id)) {
              _discoveredMods.push(m);
            }
          }
          renderModal();
          return { ok: true, source: 'electron_ipc', count: _discoveredMods.length };
        }
      }
    } catch (_) {}
    return { ok: true, source: 'builtin_fallback', count: _discoveredMods.length };
  }

  function openModal() {
    renderModal();
    const host = document.getElementById('tw3kV79ChronicleModModal');
    if (host) host.classList.remove('hidden');
  }

  function closeModal() {
    const host = document.getElementById('tw3kV79ChronicleModModal');
    if (host) host.classList.add('hidden');
  }

  function renderModal() {
    if (typeof document === 'undefined') return;
    const host = document.getElementById('tw3kV79ChronicleModModal');
    if (!host) return;
    const frame = getReplayFrame(_replayIndex);

    const terrBars = frame ? Object.entries(frame.territories).map(([fid, cnt]) => {
      const meta = FACTION_META[fid] || { name: fid, color: '#c69a53' };
      const pct = frame.shares[fid] || 0;
      return `
        <div class="tw3k-v79-bar-row">
          <span class="tw3k-v79-fname">${meta.name} (${cnt} thành · ${pct}%)</span>
          <div class="tw3k-v79-bar-bg"><div class="tw3k-v79-bar-fill" style="width:${pct}%;background:${meta.color}"></div></div>
        </div>
      `;
    }).join('') : '';

    const modRows = _discoveredMods.map(m => {
      const active = _activeModIds.includes(m.id);
      return `
        <div class="tw3k-v79-mod-row ${active ? 'active' : ''}">
          <div>
            <strong>${m.name}</strong> <span>(v${m.version} · ${m.author})</span>
            <div class="tw3k-v79-mod-desc">${m.description || ''}</div>
          </div>
          <button type="button" class="tw3k-v79-btn ${active ? 'warn' : 'ok'}" data-v79-togglemod="${m.id}">
            ${active ? 'Tắt Mod' : 'Kích Hoạt Mod'}
          </button>
        </div>
      `;
    }).join('');

    host.innerHTML = `
      <div class="tw3k-v79-backdrop">
        <div class="tw3k-v79-panel">
          <div class="tw3k-v79-header">
            <div>
              <h2>📜 BIÊN NIÊN SỬ CHIẾN DỊCH, PHÁT LẠI DÒNG THỜI GIAN & MOD LOADER (v79.0)</h2>
              <p>Tua lại lịch sử thống nhất thiên hạ qua từng lượt & Nạp Mod JSON an toàn từ thư mục mods/ (0 Micro)</p>
            </div>
            <button type="button" class="tw3k-v79-close" data-v79-close="1">✕ Đóng</button>
          </div>

          <div class="tw3k-v79-grid2">
            <section class="tw3k-v79-box">
              <h3>1. PHÁT LẠI DÒNG THỜI GIAN (LƯỢT ${frame ? frame.turn : 1} — ${frame ? frame.season : ''})</h3>
              <div class="tw3k-v79-headline">${frame ? frame.headline : ''}</div>
              <div class="tw3k-v79-bars">${terrBars}</div>
              <div class="tw3k-v79-controls">
                <button type="button" class="tw3k-v79-btn" data-v79-step="-1">◀ Lượt Trước</button>
                <span>Mốc ${_replayIndex + 1} / ${_timeline.length}</span>
                <button type="button" class="tw3k-v79-btn" data-v79-step="1">Lượt Sau ▶</button>
              </div>
            </section>

            <section class="tw3k-v79-box">
              <h3>2. TRÌNH NẠP MOD JSON ELECTRON (mods/ · ${_activeModIds.length}/${_discoveredMods.length} ĐANG BẬT)</h3>
              <div class="tw3k-v79-mod-list">${modRows}</div>
              <div class="tw3k-v79-safe-note">Kiểm định an toàn: Mọi Mod cố bật microAllowed=true sẽ bị từ chối tự động (MICRO_MOD_FORBIDDEN).</div>
            </section>
          </div>
        </div>
      </div>
    `;

    if (typeof host.querySelectorAll === 'function') {
      host.querySelectorAll('[data-v79-step]').forEach(b => {
        b.onclick = () => stepReplay(Number(b.dataset.v79Step));
      });
      host.querySelectorAll('[data-v79-togglemod]').forEach(b => {
        b.onclick = () => {
          const id = b.dataset.v79Togglemod;
          if (_activeModIds.includes(id)) disableMod(id);
          else {
            const m = _discoveredMods.find(x => x.id === id);
            if (m) applyMod(m);
          }
        };
      });
      const cBtn = host.querySelector('[data-v79-close]');
      if (cBtn) cBtn.onclick = () => closeModal();
    }
  }

  function getTelemetry() {
    return {
      version: '79.0',
      microAllowed: MICRO_ALLOWED,
      timelineFrames: _timeline.length,
      replayIndex: _replayIndex,
      discoveredMods: _discoveredMods.length,
      activeMods: _activeModIds.length
    };
  }

  function mount() {
    if (_mounted) return;
    _mounted = true;
    _loadState();
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
      try { mount(); } catch (_) {}
    });
  }

  return {
    reloadFromStorage() { try { _loadState(); return true; } catch (_) { return false; } },
    version: '79.0',
    MICRO_ALLOWED,
    BUILTIN_SAMPLE_MODS,
    mount,
    resetAll,
    recordTurnSnapshot,
    seekTimelineTurn,
    stepReplay,
    getReplayFrame,
    getTimeline: () => _timeline,
    exportChronicleMarkdown,
    validateModManifest,
    applyMod,
    disableMod,
    getDiscoveredMods: () => _discoveredMods,
    getActiveModIds: () => _activeModIds.slice(),
    scanElectronModsAsync,
    openModal,
    closeModal,
    renderModal,
    getTelemetry
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KChronicleModLoaderV79 = TW3KChronicleModLoaderV79;
}
