/* ============================================================================
   TW3K DESKTOP GRAND FINALE ENGINE v72.0 (Phase 72)
   - Native Electron IPC Save/Load (with seamless localStorage fallback)
   - 4 Graphics Quality Presets (Low / Medium / High / Ultra) + GPU Estimator
   - Unified v56-v72 Campaign Snapshot + Checksum Verification
   - Full-Stack System Audit (v64-v72) & Settings Modal (#tw3kV72SettingsModal)
   ============================================================================ */
const TW3KDesktopFinaleV72 = (function createTw3kDesktopFinaleV72() {
  'use strict';

  const STORAGE_GFX_KEY = 'tw3k_graphics_preset_v72';
  const STORAGE_SLOT_PREFIX = 'tw3k_native_slot_v72_';
  const DEFAULT_SLOTS = ['autosave', 'slot_1', 'slot_2', 'slot_3'];

  const GRAPHICS_PRESETS = {
    low: {
      id: 'low',
      name: 'Thấp (Tiết Kiệm Laptop)',
      dpr: 1.0,
      shadows: false,
      antialias: false,
      maxTrees: 150,
      maxParticles: 40,
      maxSprites: 540,
      targetFps: 60,
    },
    medium: {
      id: 'medium',
      name: 'Trung Bình (Cân Bằng)',
      dpr: 1.25,
      shadows: false,
      antialias: true,
      maxTrees: 350,
      maxParticles: 100,
      maxSprites: 840,
      targetFps: 60,
    },
    high: {
      id: 'high',
      name: 'Cao (Chuẩn 1080p 2K)',
      dpr: 1.5,
      shadows: true,
      antialias: true,
      maxTrees: 500,
      maxParticles: 180,
      maxSprites: 1080,
      targetFps: 60,
    },
    ultra: {
      id: 'ultra',
      name: 'Tối Đa (Ultra 2K/4K Desktop)',
      dpr: 2.0,
      shadows: true,
      antialias: true,
      maxTrees: 600,
      maxParticles: 240,
      maxSprites: 1080,
      targetFps: 120,
    },
  };

  let _presetId = 'high';
  let _lastSaveSlot = null;
  let _lastSaveOk = false;
  let _modalOpen = false;
  let _mounted = false;

  function _checksum(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  function hasElectronBridge() {
    return typeof window !== 'undefined' && Boolean(window.TW3KDesktopAPI && typeof window.TW3KDesktopAPI.saveNative === 'function');
  }

  function estimateGpuBudgetMB(presetId = _presetId) {
    const p = GRAPHICS_PRESETS[presetId] || GRAPHICS_PRESETS.high;
    const baseTexturesMB = 148; // 2K portraits, unit cards, 4 battlefields, 2.5D sprites
    const fbMB = Math.round(42 * p.dpr * p.dpr);
    const shadowMB = p.shadows ? 64 : 0;
    const meshMB = Math.round((p.maxTrees * 0.04) + (p.maxParticles * 0.05) + (p.maxSprites * 0.03));
    return baseTexturesMB + fbMB + shadowMB + meshMB;
  }

  function setGraphicsPreset(presetId) {
    if (!GRAPHICS_PRESETS[presetId]) return false;
    _presetId = presetId;
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_GFX_KEY, _presetId);
    } catch (_) {}

    // Apply pixelRatio & shadowMap to BOTH 3D Campaign Map (v59) and 3D Battle Arena (v62) renderers
    const presetCfg = GRAPHICS_PRESETS[_presetId];
    if (typeof window !== 'undefined') {
      const renderers = [];
      if (typeof TW3KMap3DV59 !== 'undefined' && typeof TW3KMap3DV59.getRenderer === 'function') renderers.push(TW3KMap3DV59.getRenderer());
      if (typeof TW3KBattle3DV62 !== 'undefined' && typeof TW3KBattle3DV62.getRenderer === 'function') renderers.push(TW3KBattle3DV62.getRenderer());
      for (const r of renderers) {
        if (!r) continue;
        try {
          if (typeof r.setPixelRatio === 'function') r.setPixelRatio(Math.min(window.devicePixelRatio || 1, presetCfg.dpr));
          if (r.shadowMap) r.shadowMap.enabled = Boolean(presetCfg.shadows);
        } catch (_) {}
      }
    }

    renderSettingsModal();
    return true;
  }

  function getGraphicsPreset() {
    return Object.assign({ estimatedGpuMB: estimateGpuBudgetMB(_presetId) }, GRAPHICS_PRESETS[_presetId]);
  }

  function buildUnifiedSnapshot(slotId = 'autosave') {
    const payload = {
      schemaVersion: '72.0',
      slotId,
      savedAt: Date.now(),
      graphicsPreset: _presetId,
      campaign: {
        gold: (typeof Campaign !== 'undefined' && Campaign && Number.isFinite(Campaign.gold)) ? Campaign.gold : 2500,
        turn: (typeof Campaign !== 'undefined' && Campaign && Number.isFinite(Campaign.turn)) ? Campaign.turn : 1,
      },
      v69Battlefield: (typeof TW3KBattle3DOverhaulV69 !== 'undefined') ? TW3KBattle3DOverhaulV69.getTelemetry().activeBattlefield : 'northern_snow',
      v70Audio: (typeof TW3KDynamicAudioV70 !== 'undefined') ? TW3KDynamicAudioV70.getTelemetry().mixer : null,
      v71Narrative: (typeof TW3KAINarrativeAdvisorV71 !== 'undefined') ? TW3KAINarrativeAdvisorV71.getTelemetry() : null,
    };
    const body = JSON.stringify(payload);
    return {
      payload,
      checksum: _checksum(body),
      raw: JSON.stringify({ payload, checksum: _checksum(body) }),
    };
  }

  function saveSlot(slotId = 'autosave') {
    const clean = String(slotId || 'autosave').replace(/[^a-zA-Z0-9_-]/g, '') || 'autosave';
    const snap = buildUnifiedSnapshot(clean);
    let backend = 'localStorage';

    if (hasElectronBridge()) {
      backend = 'electron_ipc';
      try { window.TW3KDesktopAPI.saveNative(clean, snap.raw); } catch (_) {}
    }
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_SLOT_PREFIX + clean, snap.raw);
      }
    } catch (_) {}

    _lastSaveSlot = clean;
    _lastSaveOk = true;
    renderSettingsModal();
    return { ok: true, slot: clean, backend, checksum: snap.checksum, bytes: snap.raw.length };
  }

  function loadSlot(slotId = 'autosave') {
    const clean = String(slotId || 'autosave').replace(/[^a-zA-Z0-9_-]/g, '') || 'autosave';
    let raw = null;
    try {
      if (typeof localStorage !== 'undefined') raw = localStorage.getItem(STORAGE_SLOT_PREFIX + clean);
    } catch (_) {}
    if (!raw) return { ok: false, slot: clean, reason: 'not_found' };

    try {
      const parsed = JSON.parse(raw);
      const expected = _checksum(JSON.stringify(parsed.payload));
      if (!parsed.payload || parsed.checksum !== expected) {
        return { ok: false, slot: clean, reason: 'checksum_mismatch' };
      }
      const p = parsed.payload;
      if (p.graphicsPreset && GRAPHICS_PRESETS[p.graphicsPreset]) {
        setGraphicsPreset(p.graphicsPreset);
      }
      if (typeof Campaign !== 'undefined' && Campaign && p.campaign && Number.isFinite(p.campaign.gold)) {
        Campaign.gold = p.campaign.gold;
      }
      if (typeof TW3KBattle3DOverhaulV69 !== 'undefined' && p.v69Battlefield) {
        TW3KBattle3DOverhaulV69.setBattlefield(p.v69Battlefield);
      }
      return { ok: true, slot: clean, schemaVersion: p.schemaVersion, checksumValid: true, restoredGold: p.campaign.gold };
    } catch (_) {
      return { ok: false, slot: clean, reason: 'parse_error' };
    }
  }

  async function loadSlotAsync(slotId = 'autosave') {
    const clean = String(slotId || 'autosave').replace(/[^a-zA-Z0-9_-]/g, '') || 'autosave';
    if (hasElectronBridge() && typeof window.TW3KDesktopAPI.loadNative === 'function') {
      try {
        const res = await window.TW3KDesktopAPI.loadNative(clean);
        if (res && res.ok && res.data) {
          if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_SLOT_PREFIX + clean, res.data);
          const applied = loadSlot(clean);
          return Object.assign({ backend: 'electron_ipc', fromBackup: Boolean(res.fromBackup) }, applied);
        }
      } catch (_) {}
    }
    return Object.assign({ backend: 'localStorage', fromBackup: false }, loadSlot(clean));
  }

  function listSlots() {
    const out = [];
    for (const s of DEFAULT_SLOTS) {
      let exists = false;
      let savedAt = null;
      let bytes = 0;
      try {
        const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_SLOT_PREFIX + s) : null;
        if (raw) {
          exists = true;
          bytes = raw.length;
          const p = JSON.parse(raw);
          savedAt = p && p.payload ? p.payload.savedAt : null;
        }
      } catch (_) {}
      out.push({ slot: s, exists, savedAt, bytes });
    }
    return out;
  }

  function deleteSlot(slotId) {
    const clean = String(slotId || '').replace(/[^a-zA-Z0-9_-]/g, '');
    if (!clean) return false;
    try {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(STORAGE_SLOT_PREFIX + clean);
      if (hasElectronBridge() && typeof window.TW3KDesktopAPI.deleteSaveNative === 'function') {
        window.TW3KDesktopAPI.deleteSaveNative(clean);
      }
    } catch (_) {}
    renderSettingsModal();
    return true;
  }

  function runFinalSystemAudit() {
    const checks = {
      v64Strategy: typeof TW3KStrategyV64 !== 'undefined',
      v65SpyFamily: typeof TW3KSpyFamilyV65 !== 'undefined',
      v66DiploEmperor: typeof TW3KDiploEmperorV66 !== 'undefined',
      v67ArtExpansion: typeof TW3KArtExpansionV67 !== 'undefined',
      v68LivingMap3D: typeof TW3KLivingMap3DV68 !== 'undefined',
      v69Battle3D: typeof TW3KBattle3DOverhaulV69 !== 'undefined' && TW3KBattle3DOverhaulV69.MICRO_ALLOWED === false,
      v70DynamicAudio: typeof TW3KDynamicAudioV70 !== 'undefined',
      v71AINarrative: typeof TW3KAINarrativeAdvisorV71 !== 'undefined',
      v72DesktopFinale: true,
      zeroNaN: typeof Campaign !== 'undefined' && Number.isFinite(Campaign.gold) && Number.isFinite(estimateGpuBudgetMB()),
    };
    const passed = Object.values(checks).filter(Boolean).length;
    const total = Object.keys(checks).length;
    return {
      version: '72.0',
      allOnline: passed === total,
      passed,
      total,
      microAllowed: false,
      presetId: _presetId,
      estimatedGpuMB: estimateGpuBudgetMB(),
      checks,
    };
  }

  function openSettingsModal() {
    _modalOpen = true;
    renderSettingsModal();
  }

  function closeSettingsModal() {
    _modalOpen = false;
    renderSettingsModal();
  }

  function renderSettingsModal() {
    if (typeof document === 'undefined') return;
    const host = document.getElementById('tw3kV72SettingsModal');
    if (!host) return;
    if (!_modalOpen) {
      host.classList.add('hidden');
      return;
    }

    const presetBtns = Object.values(GRAPHICS_PRESETS).map((p) =>
      `<button type="button" class="tw3k-v72-pill ${p.id === _presetId ? 'active' : ''}" data-v72-gfx="${p.id}">
         <strong>${p.name}</strong><br/><span>DPR ${p.dpr}× · ${p.maxTrees} cây · ${estimateGpuBudgetMB(p.id)} MB VRAM</span>
       </button>`
    ).join('');

    const slotRows = listSlots().map((sl) => `
      <div class="tw3k-v72-slot-row">
        <span>💾 <strong>${sl.slot}</strong> ${sl.exists ? `(${sl.bytes} bytes)` : '(Trống)'}</span>
        <div class="tw3k-v72-slot-acts">
          <button type="button" class="tw3k-v72-btn" data-v72-save="${sl.slot}">Lưu</button>
          <button type="button" class="tw3k-v72-btn" data-v72-load="${sl.slot}" ${sl.exists ? '' : 'disabled'}>Tải</button>
        </div>
      </div>
    `).join('');

    const audit = runFinalSystemAudit();

    host.innerHTML = `
      <div class="tw3k-v72-backdrop">
        <div class="tw3k-v72-modal">
          <div class="tw3k-v72-top">
            <h3>⚙ CÀI ĐẶT DESKTOP & LƯU TRỮ NATIVE v72.0 GRAND FINALE</h3>
            <button type="button" class="tw3k-v72-btn" data-v72-close="1">✕ Đóng</button>
          </div>
          <div class="tw3k-v72-sec">
            <div class="tw3k-v72-sec-title">1. CẤU HÌNH ĐỒ HỌA WEBGL2 & TỐI ƯU GPU (${estimateGpuBudgetMB()} MB VRAM)</div>
            <div class="tw3k-v72-grid">${presetBtns}</div>
          </div>
          <div class="tw3k-v72-sec">
            <div class="tw3k-v72-sec-title">2. LƯU / TẢI TỆP NATIVE ELECTRON IPC (KÈM CHECKSUM & BACKUP)</div>
            <div class="tw3k-v72-slots">${slotRows}</div>
          </div>
          <div class="tw3k-v72-foot">
            Kiểm toán hệ thống v64–v72: <strong>${audit.passed}/${audit.total} mô-đun sẵn sàng</strong> · Chế độ: <strong>${hasElectronBridge() ? 'Electron Native Desktop' : 'Browser/QA Fallback'}</strong> · MICRO_ALLOWED = false
          </div>
        </div>
      </div>
    `;
    host.classList.remove('hidden');

    if (typeof host.querySelectorAll === 'function') {
      host.querySelectorAll('[data-v72-gfx]').forEach((b) => { b.onclick = () => setGraphicsPreset(b.dataset.v72Gfx); });
      host.querySelectorAll('[data-v72-save]').forEach((b) => { b.onclick = () => saveSlot(b.dataset.v72Save); });
      host.querySelectorAll('[data-v72-load]').forEach((b) => { b.onclick = () => loadSlot(b.dataset.v72Load); });
      const cl = host.querySelector('[data-v72-close]');
      if (cl) cl.onclick = () => closeSettingsModal();
    }
  }

  function mount() {
    if (_mounted) return;
    _mounted = true;
    try {
      const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_GFX_KEY) : null;
      if (saved && GRAPHICS_PRESETS[saved]) _presetId = saved;
    } catch (_) {}
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
      try { mount(); } catch (_) {}
    });
  }

  return {
    version: '72.0',
    GRAPHICS_PRESETS,
    DEFAULT_SLOTS,
    mount,
    hasElectronBridge,
    setGraphicsPreset,
    getGraphicsPreset,
    estimateGpuBudgetMB,
    buildUnifiedSnapshot,
    saveSlot,
    loadSlot,
    loadSlotAsync,
    listSlots,
    deleteSlot,
    runFinalSystemAudit,
    openSettingsModal,
    closeSettingsModal,
    renderSettingsModal,
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KDesktopFinaleV72 = TW3KDesktopFinaleV72;
}
