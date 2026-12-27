/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 77 (v77.0)
 * Multi-State 2.5D Gongbi Sprites (March / Attack / Fallen),
 * +16 Minor Faction & Sect 2K Portraits, and 3D Weather & Fire-Arrow Particle VFX
 * Hard Rule: MICRO_ALLOWED = false (Grand Strategy + Tactical Auto-Battler)
 * ============================================================================ */

const TW3KSpritesPortraitsVfxV77 = (() => {
  'use strict';

  const STORAGE_KEY = 'tuyet_trung_v77_visual_vfx_v1';
  const MICRO_ALLOWED = false;

  const UNIT_SPRITE_STATES = {
    infantry: {
      march: 'assets/battle_sprites/states/sprite_infantry_march.webp',
      attack: 'assets/battle_sprites/states/sprite_infantry_attack.webp',
      fallen: 'assets/battle_sprites/states/sprite_infantry_fallen.webp'
    },
    cavalry: {
      march: 'assets/battle_sprites/states/sprite_cavalry_march.webp',
      attack: 'assets/battle_sprites/states/sprite_cavalry_attack.webp',
      fallen: 'assets/battle_sprites/states/sprite_cavalry_fallen.webp'
    },
    archer: {
      march: 'assets/battle_sprites/states/sprite_archer_march.webp',
      attack: 'assets/battle_sprites/states/sprite_archer_attack.webp',
      fallen: 'assets/battle_sprites/states/sprite_archer_fallen.webp'
    },
    general: {
      march: 'assets/battle_sprites/states/sprite_general_march.webp',
      attack: 'assets/battle_sprites/states/sprite_general_attack.webp',
      fallen: 'assets/battle_sprites/states/sprite_general_fallen.webp'
    }
  };

  const MINOR_PORTRAITS_V77 = {
    ngo_to: { id: 'ngo_to', name: 'Ngô Tố', sect: 'Kiếm Đạo · Bắc Lương', path: 'assets/portraits/ngo_to_bust.webp' },
    ngo_luc_dinh: { id: 'ngo_luc_dinh', name: 'Ngô Lục Đỉnh', sect: 'Ngô Gia Kiếm Trủng', path: 'assets/portraits/ngo_luc_dinh_bust.webp' },
    te_luyen_hoa: { id: 'te_luyen_hoa', name: 'Tề Luyện Hoa', sect: 'Đao Giáp · Thư Thánh', path: 'assets/portraits/te_luyen_hoa_bust.webp' },
    hien_vien_kinh_thanh: { id: 'hien_vien_kinh_thanh', name: 'Hiên Viên Kính Thành', sect: 'Huy Sơn Thế Gia', path: 'assets/portraits/hien_vien_kinh_thanh_bust.webp' },
    trieu_tuyen_to: { id: 'trieu_tuyen_to', name: 'Triệu Tuyên Tố', sect: 'Long Hổ Sơn', path: 'assets/portraits/trieu_tuyen_to_bust.webp' },
    trieu_hi_bac: { id: 'trieu_hi_bac', name: 'Triệu Hi Bác', sect: 'Tử Y Thiên Sư', path: 'assets/portraits/trieu_hi_bac_bust.webp' },
    vuong_trong_lau: { id: 'vuong_trong_lau', name: 'Vương Trọng Lâu', sect: 'Võ Đang Sơn', path: 'assets/portraits/vuong_trong_lau_bust.webp' },
    ly_ngoc_phu: { id: 'ly_ngoc_phu', name: 'Lý Ngọc Phủ', sect: 'Võ Đang Kiếm Viện', path: 'assets/portraits/ly_ngoc_phu_bust.webp' },
    ly_dang_tam: { id: 'ly_dang_tam', name: 'Lý Đương Tâm', sect: 'Lưỡng Thiền Tự', path: 'assets/portraits/ly_dang_tam_bust.webp' },
    long_thu_tang: { id: 'long_thu_tang', name: 'Long Thụ Tăng Nhân', sect: 'Lạn Đà Sơn', path: 'assets/portraits/long_thu_tang_bust.webp' },
    bach_y_tang: { id: 'bach_y_tang', name: 'Bạch Y Tăng', sect: 'Lưỡng Thiền Tự', path: 'assets/portraits/bach_y_tang_bust.webp' },
    tay_vuc_phap_vuong: { id: 'tay_vuc_phap_vuong', name: 'Tây Vực Pháp Vương', sect: 'Tây Vực Mật Tông', path: 'assets/portraits/tay_vuc_phap_vuong_bust.webp' },
    truong_phu_dieu: { id: 'truong_phu_dieu', name: 'Trương Phù Diêu', sect: 'Nho Thánh Bách Gia', path: 'assets/portraits/truong_phu_dieu_bust.webp' },
    hoang_long_si: { id: 'hoang_long_si', name: 'Hoàng Long Sĩ', sect: 'Xuân Thu Tam Ma', path: 'assets/portraits/hoang_long_si_bust.webp' },
    te_duong_long: { id: 'te_duong_long', name: 'Tề Dương Long', sect: 'Thượng Âm Học Cung', path: 'assets/portraits/te_duong_long_bust.webp' },
    vu_tan_lang: { id: 'vu_tan_lang', name: 'Vu Tân Lang', sect: 'Võ Đế Thành', path: 'assets/portraits/vu_tan_lang_bust.webp' }
  };

  const VFX_PRESETS = {
    snow_blizzard: {
      id: 'snow_blizzard',
      name: 'Bão Tuyết 3D',
      color: '#e8f4ff',
      gravity: -2.4,
      windX: 3.2,
      baseCount: 320,
      size: 2.8
    },
    rain_downpour: {
      id: 'rain_downpour',
      name: 'Mưa Rào Xiên Gió 3D',
      color: '#9ec5e8',
      gravity: -16.5,
      windX: 2.6,
      baseCount: 420,
      size: 1.6
    },
    fire_arrow_volley: {
      id: 'fire_arrow_volley',
      name: 'Mưa Hỏa Tiễn & Tàn Lửa 3D',
      color: '#ff7a29',
      gravity: -9.8,
      windX: 1.4,
      baseCount: 160,
      size: 3.4
    }
  };

  const QUALITY_BUDGET = { low: 120, medium: 260, high: 480, ultra: 800 };

  let _mounted = false;
  let _activeVfx = 'snow_blizzard';
  let _previewState = 'attack';
  let _particles = [];
  let _fireArrows = [];
  let _simTimeSec = 0;

  function _getParticleBudget() {
    try {
      if (typeof TW3KDesktopFinaleV72 !== 'undefined' && typeof TW3KDesktopFinaleV72.getGraphicsPreset === 'function') {
        const preset = String(TW3KDesktopFinaleV72.getGraphicsPreset() || 'high').toLowerCase();
        if (QUALITY_BUDGET[preset]) return QUALITY_BUDGET[preset];
      }
    } catch (_) {}
    return QUALITY_BUDGET.high;
  }

  function resolveUnitSprite(unitType = 'infantry', state = 'march') {
    const key = UNIT_SPRITE_STATES[unitType] ? unitType : 'infantry';
    const st = UNIT_SPRITE_STATES[key][state] ? state : 'march';
    return UNIT_SPRITE_STATES[key][st];
  }

  function getSpriteStateForUnit({ hpRatio = 1, isAttacking = false, isMoving = true } = {}) {
    if (!Number.isFinite(hpRatio) || hpRatio <= 0) return 'fallen';
    if (isAttacking) return 'attack';
    return isMoving ? 'march' : 'march';
  }

  function getMinorPortrait(generalId) {
    return MINOR_PORTRAITS_V77[generalId] || null;
  }

  function bindMinorPortraitsToRoster() {
    let bound = 0;
    if (typeof GENERALS !== 'undefined' && GENERALS) {
      for (const [id, info] of Object.entries(MINOR_PORTRAITS_V77)) {
        if (GENERALS[id]) {
          GENERALS[id].portrait = info.path;
          GENERALS[id].portrait2k = info.path;
          bound++;
        }
      }
    }
    return bound;
  }

  function setActiveVfx(vfxId) {
    if (!VFX_PRESETS[vfxId]) return { ok: false, reason: 'INVALID_VFX' };
    _activeVfx = vfxId;
    _spawnWeatherParticles();
    _saveState();
    renderModal();
    return { ok: true, vfx: VFX_PRESETS[_activeVfx], particleCount: _particles.length };
  }

  function _spawnWeatherParticles() {
    const preset = VFX_PRESETS[_activeVfx] || VFX_PRESETS.snow_blizzard;
    const budget = _getParticleBudget();
    const count = Math.min(budget, preset.baseCount);
    _particles = [];
    for (let i = 0; i < count; i++) {
      _particles.push({
        x: ((i * 37) % 100) - 50,
        y: ((i * 19) % 40) + 2,
        z: ((i * 53) % 80) - 40,
        vx: preset.windX * (0.8 + ((i % 5) * 0.1)),
        vy: preset.gravity * (0.85 + ((i % 4) * 0.08)),
        vz: ((i % 3) - 1) * 0.4,
        life: 1.0
      });
    }
  }

  function spawnFireArrowVolley(count = 24, fromX = -28, toX = 28) {
    const safeCount = Math.max(1, Math.min(120, Number(count) || 24));
    for (let i = 0; i < safeCount; i++) {
      const spreadZ = ((i % 9) - 4) * 3.5;
      _fireArrows.push({
        x: fromX,
        y: 2.2,
        z: spreadZ,
        vx: (toX - fromX) / 1.8,
        vy: 9.2 + (i % 4) * 0.6,
        vz: ((i % 3) - 1) * 0.4,
        age: 0,
        maxAge: 2.0,
        active: true
      });
    }
    return { ok: true, spawned: safeCount, totalActiveArrows: _fireArrows.length };
  }

  function stepParticles(dtSec = 0.05) {
    const dt = Number.isFinite(dtSec) && dtSec > 0 ? Math.min(dtSec, 0.25) : 0.05;
    _simTimeSec = Number((_simTimeSec + dt).toFixed(3));
    const preset = VFX_PRESETS[_activeVfx] || VFX_PRESETS.snow_blizzard;

    for (const p of _particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0) {
        p.y = 40;
        p.x = ((p.x + 50) % 100) - 50;
      }
      if (p.x > 55) p.x = -55;
    }

    let landed = 0;
    for (const a of _fireArrows) {
      if (!a.active) continue;
      a.age += dt;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.vy += preset.gravity * dt;
      a.z += a.vz * dt;
      if (a.y <= 0 || a.age >= a.maxAge) {
        a.active = false;
        a.y = 0;
        landed++;
      }
    }
    _fireArrows = _fireArrows.filter(a => a.active);
    return {
      simTimeSec: _simTimeSec,
      activeParticles: _particles.length,
      activeFireArrows: _fireArrows.length,
      landedFireArrows: landed
    };
  }

  function setPreviewState(state) {
    if (state !== 'march' && state !== 'attack' && state !== 'fallen') return;
    _previewState = state;
    renderModal();
  }

  function _saveState() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        activeVfx: _activeVfx,
        previewState: _previewState
      }));
    } catch (_) {}
  }

  function _loadState() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (VFX_PRESETS[d.activeVfx]) _activeVfx = d.activeVfx;
      if (d.previewState === 'march' || d.previewState === 'attack' || d.previewState === 'fallen') {
        _previewState = d.previewState;
      }
    } catch (_) {}
  }

  function resetAll() {
    _activeVfx = 'snow_blizzard';
    _previewState = 'attack';
    _fireArrows = [];
    _simTimeSec = 0;
    _spawnWeatherParticles();
    bindMinorPortraitsToRoster();
    _saveState();
  }

  function openModal() {
    renderModal();
    const host = document.getElementById('tw3kV77VisualShowcaseModal');
    if (host) host.classList.remove('hidden');
  }

  function closeModal() {
    const host = document.getElementById('tw3kV77VisualShowcaseModal');
    if (host) host.classList.add('hidden');
  }

  function renderModal() {
    if (typeof document === 'undefined') return;
    const host = document.getElementById('tw3kV77VisualShowcaseModal');
    if (!host) return;

    const unitCards = Object.keys(UNIT_SPRITE_STATES).map(u => `
      <div class="tw3k-v77-sprite-card">
        <img src="./${resolveUnitSprite(u, _previewState)}" alt="${u} ${_previewState}" />
        <div class="tw3k-v77-sprite-label">${u.toUpperCase()} · ${_previewState.toUpperCase()}</div>
      </div>
    `).join('');

    const portraitCards = Object.values(MINOR_PORTRAITS_V77).map(p => `
      <div class="tw3k-v77-port-card">
        <img src="./${p.path}" alt="${p.name}" />
        <div class="tw3k-v77-port-name">${p.name}</div>
        <div class="tw3k-v77-port-sect">${p.sect}</div>
      </div>
    `).join('');

    const vfxBtns = Object.values(VFX_PRESETS).map(v => `
      <button type="button" class="tw3k-v77-pill ${v.id === _activeVfx ? 'active' : ''}" data-v77-vfxset="${v.id}">${v.name}</button>
    `).join('');

    host.innerHTML = `
      <div class="tw3k-v77-backdrop">
        <div class="tw3k-v77-panel">
          <div class="tw3k-v77-header">
            <div>
              <h2>✨ ĐỒ HỌA 2.5D ĐA TRẠNG THÁI, +16 CHÂN DUNG 2K & HẠT 3D VFX (v77.0)</h2>
              <p>Sprite Công Bút 3 trạng thái (Hành quân/Tấn công/Ngã ngựa), 16 Danh Tướng Phe Phụ & Hệ thống Hạt 3D</p>
            </div>
            <button type="button" class="tw3k-v77-close" data-v77-close="1">✕ Đóng</button>
          </div>

          <div class="tw3k-v77-section">
            <div class="tw3k-v77-row-head">
              <h3>1. SPRITE 2.5D ĐA TRẠNG THÁI (12 KHUNG HÌNH TRONG SUỐT)</h3>
              <div class="tw3k-v77-pills">
                <button type="button" class="tw3k-v77-pill ${_previewState === 'march' ? 'active' : ''}" data-v77-state="march">Hành Quân</button>
                <button type="button" class="tw3k-v77-pill ${_previewState === 'attack' ? 'active' : ''}" data-v77-state="attack">Tấn Công</button>
                <button type="button" class="tw3k-v77-pill ${_previewState === 'fallen' ? 'active' : ''}" data-v77-state="fallen">Ngã Ngựa</button>
              </div>
            </div>
            <div class="tw3k-v77-sprite-grid">${unitCards}</div>
          </div>

          <div class="tw3k-v77-section">
            <div class="tw3k-v77-row-head">
              <h3>2. HIỆU ỨNG HẠT 3D CHIẾN TRƯỜNG (${_particles.length} hạt · ${_fireArrows.length} hỏa tiễn đang bay)</h3>
              <div class="tw3k-v77-pills">
                ${vfxBtns}
                <button type="button" class="tw3k-v77-pill" data-v77-volley="1">🔥 Bắn Loạt 24 Hỏa Tiễn</button>
              </div>
            </div>
          </div>

          <div class="tw3k-v77-section">
            <h3>3. BỘ +16 CHÂN DUNG 2K DANH TƯỚNG PHE PHỤ & TÔNG MÔN GIANG HỒ</h3>
            <div class="tw3k-v77-port-grid">${portraitCards}</div>
          </div>
        </div>
      </div>
    `;

    if (typeof host.querySelectorAll === 'function') {
      host.querySelectorAll('[data-v77-state]').forEach(b => {
        b.onclick = () => setPreviewState(b.dataset.v77State);
      });
      host.querySelectorAll('[data-v77-vfxset]').forEach(b => {
        b.onclick = () => setActiveVfx(b.dataset.v77Vfxset);
      });
      const vBtn = host.querySelector('[data-v77-volley]');
      if (vBtn) vBtn.onclick = () => { spawnFireArrowVolley(24); renderModal(); };
      const cBtn = host.querySelector('[data-v77-close]');
      if (cBtn) cBtn.onclick = () => closeModal();
    }
  }

  function getTelemetry() {
    return {
      version: '77.0',
      microAllowed: MICRO_ALLOWED,
      spriteUnitTypes: Object.keys(UNIT_SPRITE_STATES).length,
      totalSpriteFrames: Object.keys(UNIT_SPRITE_STATES).length * 3,
      minorPortraitCount: Object.keys(MINOR_PORTRAITS_V77).length,
      vfxPresetCount: Object.keys(VFX_PRESETS).length,
      activeVfx: _activeVfx,
      activeParticleCount: _particles.length,
      activeFireArrows: _fireArrows.length,
      particleBudget: _getParticleBudget(),
      simTimeSec: _simTimeSec
    };
  }

  function mount() {
    if (_mounted) return;
    _mounted = true;
    _loadState();
    bindMinorPortraitsToRoster();
    _spawnWeatherParticles();
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
      try { mount(); } catch (_) {}
    });
  }

  return {
    reloadFromStorage() { try { _loadState(); return true; } catch (_) { return false; } },
    version: '77.0',
    MICRO_ALLOWED,
    UNIT_SPRITE_STATES,
    MINOR_PORTRAITS_V77,
    VFX_PRESETS,
    mount,
    resetAll,
    resolveUnitSprite,
    getSpriteStateForUnit,
    getMinorPortrait,
    bindMinorPortraitsToRoster,
    setActiveVfx,
    spawnFireArrowVolley,
    stepParticles,
    openModal,
    closeModal,
    renderModal,
    getTelemetry
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KSpritesPortraitsVfxV77 = TW3KSpritesPortraitsVfxV77;
}
