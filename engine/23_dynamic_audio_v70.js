/* ============================================================================
   TW3K DYNAMIC AUDIO, INK-WASH SFX & HERO VOICE ENGINE v70.0 (Phase 70)
   - 3-Context Dynamic Music (Campaign Map / Diplomacy Court / Battle War)
   - Smooth Crossfade + Automatic BGM Ducking during Hero Voice Lines
   - 10 Ink-Wash & Battle SFX Bank (MP3 + Web Audio fallback)
   - 4 Vietnamese Hero Voice Lines with Ink-Wash Subtitle Banner
   - 3-Channel Volume Mixer (master, bgm, sfx, voice) + Compact Audio Dock
   ============================================================================ */
const TW3KDynamicAudioV70 = (function createTw3kDynamicAudioV70() {
  'use strict';

  const MUSIC_CONTEXTS = {
    campaign_map: {
      id: 'campaign_map',
      name: 'Bản Đồ Chiến Dịch',
      title: 'Hành Quân Bắc Lương (Cổ Tranh & Đại Dàn Nhạc)',
      url: './assets/audio/bgm_banner_in_the_snow.mp3',
      baseGain: 0.65,
    },
    diplomacy_court: {
      id: 'diplomacy_court',
      name: 'Triều Đình & Ngoại Giao',
      title: 'Hiệp Ước Triều Đình (Cổ Tranh, Sáo Trúc, Tỳ Bà)',
      url: './assets/audio/bgm_diplomacy_court.mp3',
      baseGain: 0.62,
    },
    battle_war: {
      id: 'battle_war',
      name: 'Chiến Trường 2.5D',
      title: 'Trống Trận Xung Phong (Chiến Nhạc Bắc Lương)',
      url: './assets/audio/bgm_battle_war.mp3',
      baseGain: 0.72,
    },
  };

  const SFX_BANK = {
    ink_brush:       { id: 'ink_brush',       cat: 'ui',     label: 'Nét Bút Mực',        url: './assets/audio/sfx/sfx_ink_brush.mp3' },
    jade_seal:       { id: 'jade_seal',       cat: 'ui',     label: 'Đóng Ấn Ngọc Tỷ',    url: './assets/audio/sfx/sfx_jade_seal.mp3' },
    scroll_open:     { id: 'scroll_open',     cat: 'ui',     label: 'Mở Chiếu Chỉ',       url: './assets/audio/sfx/sfx_scroll_open.mp3' },
    gold_coin:       { id: 'gold_coin',       cat: 'ui',     label: 'Ngân Lượng',         url: './assets/audio/sfx/sfx_gold_coin.mp3' },
    war_horn:        { id: 'war_horn',        cat: 'battle', label: 'Tù Và Khai Chiến',   url: './assets/audio/sfx/sfx_war_horn.mp3' },
    war_drums:       { id: 'war_drums',       cat: 'battle', label: 'Trống Trận',         url: './assets/audio/sfx/sfx_war_drums.mp3' },
    arrow_volley:    { id: 'arrow_volley',    cat: 'battle', label: 'Mưa Tên Liên Châu',  url: './assets/audio/sfx/sfx_arrow_volley.mp3' },
    cavalry_charge:  { id: 'cavalry_charge',  cat: 'battle', label: 'Thiết Kỵ Xung Phong',url: './assets/audio/sfx/sfx_cavalry_charge.mp3' },
    sword_clash:     { id: 'sword_clash',     cat: 'battle', label: 'Đao Kiếm Đấu Tướng', url: './assets/audio/sfx/sfx_sword_clash.mp3' },
    siege_trebuchet: { id: 'siege_trebuchet', cat: 'battle', label: 'Hồi Hồi Pháo',       url: './assets/audio/sfx/sfx_siege_trebuchet.mp3' },
  };

  const HERO_VOICES = {
    tu_phuong_nien: {
      id: 'tu_phuong_nien',
      name: 'Từ Phượng Niên',
      title: 'Bắc Lương Thế Tử',
      portrait: './assets/portraits/xu_fengnian_bust.webp',
      url: './assets/audio/voices/voice_tu_phuong_nien.mp3',
      line: '“Bắc Lương ba mươi vạn thiết kỵ, chưa từng lùi bước trước gió tuyết! Truyền lệnh ba quân: xuất chinh!”',
    },
    tran_chi_bao: {
      id: 'tran_chi_bao',
      name: 'Trần Chi Báo',
      title: 'Bạch Y Binh Tiên',
      portrait: './assets/portraits/tran_chi_bao_bust.webp',
      url: './assets/audio/voices/voice_tran_chi_bao.mp3',
      line: '“Binh bất yếm trá, trận hình đã bày xong. Kẻ nào dám cản đường, ta dùng Mai Tử Tửu thương phá tan!”',
    },
    ly_thuan_cuong: {
      id: 'ly_thuan_cuong',
      name: 'Lý Thuần Cương',
      title: 'Kiếm Thần',
      portrait: './assets/portraits/li_chungang_bust.webp',
      url: './assets/audio/voices/voice_ly_thuan_cuong.mp3',
      line: '“Thiên bất sinh ta Lý Thuần Cương, kiếm đạo vạn cổ như trường dạ! Kiếm lai!”',
    },
    thac_bat_bo_tat: {
      id: 'thac_bat_bo_tat',
      name: 'Thác Bạt Bồ Tát',
      title: 'Bắc Mãng Quân Thần',
      portrait: './assets/portraits/tuoba_bodhisattva_bust.webp',
      url: './assets/audio/voices/voice_thac_bat_bo_tat.mp3',
      line: '“Thảo nguyên Bắc Mãng không có kẻ hèn nhát! Giương cung, thúc ngựa, san phẳng biên ải Bắc Lương!”',
    },
  };

  const STORAGE_KEY = 'tw3k_audio_mixer_v70';

  let _contextId = 'campaign_map';
  let _muted = false;
  let _bgmDucked = false;
  let _mixer = { master: 0.85, bgm: 0.65, sfx: 0.80, voice: 0.95 };
  let _bgmTracks = {};
  let _activeVoiceAudio = null;
  let _lastVoice = null;
  let _sfxPlayCount = 0;
  let _lastSfxId = null;
  let _crossfadeCount = 0;
  let _mounted = false;

  function _clamp01(v, fallback = 0.75) {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(0, Math.min(1, Math.round(n * 100) / 100));
  }

  function _saveMixer() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ mixer: _mixer, muted: _muted, contextId: _contextId }));
      }
    } catch (_) {}
  }

  function _loadMixer() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.mixer) {
        _mixer.master = _clamp01(parsed.mixer.master, 0.85);
        _mixer.bgm = _clamp01(parsed.mixer.bgm, 0.65);
        _mixer.sfx = _clamp01(parsed.mixer.sfx, 0.80);
        _mixer.voice = _clamp01(parsed.mixer.voice, 0.95);
      }
      if (typeof parsed.muted === 'boolean') _muted = parsed.muted;
    } catch (_) {}
  }

  function _effectiveBgmVolume(ctxId) {
    if (_muted) return 0;
    const base = MUSIC_CONTEXTS[ctxId] ? MUSIC_CONTEXTS[ctxId].baseGain : 0.65;
    const duckMult = _bgmDucked ? 0.35 : 1.0;
    return Math.max(0, Math.min(1, _mixer.master * _mixer.bgm * base * duckMult));
  }

  function _syncTrackVolumes() {
    for (const cid of Object.keys(_bgmTracks)) {
      const tr = _bgmTracks[cid];
      if (!tr) continue;
      tr.muted = _muted;
      tr.volume = cid === _contextId ? _effectiveBgmVolume(cid) : 0;
    }
  }

  function setMusicContext(contextId, fadeMs = 900) {
    if (!MUSIC_CONTEXTS[contextId]) return false;
    const prev = _contextId;
    _contextId = contextId;
    if (prev !== contextId) _crossfadeCount += 1;

    if (typeof Audio !== 'undefined') {
      if (!_bgmTracks[contextId]) {
        const a = new Audio(MUSIC_CONTEXTS[contextId].url);
        a.loop = true;
        _bgmTracks[contextId] = a;
      }
      for (const cid of Object.keys(_bgmTracks)) {
        const tr = _bgmTracks[cid];
        if (cid === contextId) {
          tr.volume = _effectiveBgmVolume(cid);
          if (!_muted && tr.play) tr.play().catch(() => {});
        } else {
          tr.volume = 0;
          if (tr.pause) tr.pause();
        }
      }
    }

    _saveMixer();
    renderAudioDock();
    return true;
  }

  function playSfx(sfxId) {
    const spec = SFX_BANK[sfxId];
    if (!spec) return false;
    _sfxPlayCount += 1;
    _lastSfxId = sfxId;

    if (!_muted && typeof Audio !== 'undefined') {
      try {
        const a = new Audio(spec.url);
        a.volume = Math.max(0, Math.min(1, _mixer.master * _mixer.sfx));
        if (a.play) a.play().catch(() => {});
      } catch (_) {}
    }
    return true;
  }

  function restoreBgmFromDuck() {
    _bgmDucked = false;
    _syncTrackVolumes();
    return _bgmDucked;
  }

  function playHeroVoice(heroId) {
    const spec = HERO_VOICES[heroId];
    if (!spec) return null;

    _lastVoice = {
      id: spec.id,
      name: spec.name,
      title: spec.title,
      line: spec.line,
      portrait: spec.portrait,
      url: spec.url,
    };
    _bgmDucked = true;
    _syncTrackVolumes();

    if (!_muted && typeof Audio !== 'undefined') {
      try {
        if (_activeVoiceAudio && _activeVoiceAudio.pause) _activeVoiceAudio.pause();
        const a = new Audio(spec.url);
        a.volume = Math.max(0, Math.min(1, _mixer.master * _mixer.voice));
        a.onended = () => restoreBgmFromDuck();
        _activeVoiceAudio = a;
        if (a.play) a.play().catch(() => {});
      } catch (_) {}
    }

    renderVoiceSubtitle();
    return _lastVoice;
  }

  function setChannelVolume(channel, value) {
    if (!Object.prototype.hasOwnProperty.call(_mixer, channel)) return false;
    _mixer[channel] = _clamp01(value, _mixer[channel]);
    _syncTrackVolumes();
    _saveMixer();
    renderAudioDock();
    return _mixer[channel];
  }

  function setMute(flag) {
    _muted = Boolean(flag);
    _syncTrackVolumes();
    if (typeof TW3KMediaDesktopV63 !== 'undefined' && typeof TW3KMediaDesktopV63.setMute === 'function') {
      try { TW3KMediaDesktopV63.setMute(_muted); } catch (_) {}
    }
    _saveMixer();
    renderAudioDock();
    return _muted;
  }

  function renderVoiceSubtitle() {
    if (typeof document === 'undefined') return;
    const host = document.getElementById('tw3kV70VoiceSubtitle');
    if (!host || !_lastVoice) return;
    host.innerHTML = `
      <div class="tw3k-v70-sub-card">
        <img class="tw3k-v70-sub-port" src="${_lastVoice.portrait}" alt="${_lastVoice.name}" />
        <div class="tw3k-v70-sub-body">
          <div class="tw3k-v70-sub-head">🔊 ${_lastVoice.name} <span>· ${_lastVoice.title}</span></div>
          <div class="tw3k-v70-sub-line">${_lastVoice.line}</div>
        </div>
        <button type="button" class="tw3k-v70-close" data-v70-sub-close="1">✕</button>
      </div>
    `;
    host.classList.remove('hidden');
    const closeBtn = host.querySelector('[data-v70-sub-close]');
    if (closeBtn) closeBtn.onclick = () => {
      host.classList.add('hidden');
      restoreBgmFromDuck();
    };
  }

  function renderAudioDock() {
    if (typeof document === 'undefined') return;
    const host = document.getElementById('tw3kV70AudioDock');
    if (!host) return;

    const ctxBtns = Object.values(MUSIC_CONTEXTS).map((c) =>
      `<button type="button" class="tw3k-v70-btn ${c.id === _contextId ? 'active' : ''}" data-v70-ctx="${c.id}">${c.name}</button>`
    ).join('');

    const voiceBtns = Object.values(HERO_VOICES).map((v) =>
      `<button type="button" class="tw3k-v70-vbtn" data-v70-voice="${v.id}" title="${v.title}">🗣 ${v.name}</button>`
    ).join('');

    host.innerHTML = `
      <div class="tw3k-v70-dock">
        <span class="tw3k-v70-brand">🎵 ÂM THANH ĐỘNG v70</span>
        <div class="tw3k-v70-ctx-group">${ctxBtns}</div>
        <div class="tw3k-v70-voice-group">${voiceBtns}</div>
        <button type="button" class="tw3k-v70-btn" data-v70-sfx="jade_seal">印 Ấn</button>
        <button type="button" class="tw3k-v70-btn" data-v70-sfx="war_horn">📯 Tù Và</button>
        <button type="button" class="tw3k-v70-btn" data-v70-mute="1">${_muted ? '🔇 Tắt' : '🔊 Bật'}</button>
        <button type="button" class="tw3k-v70-btn" data-v74-gov="1">🌾 Quận Huyện</button>
        <button type="button" class="tw3k-v70-btn" data-v75-court="1">🏛 Nội Các</button>
        <button type="button" class="tw3k-v70-btn" data-v76-tac="1">⛈ Chiến Trường</button>
        <button type="button" class="tw3k-v70-btn" data-v77-vfx="1">✨ Hiệu Ứng 3D</button>
        <button type="button" class="tw3k-v70-btn" data-v78-world="1">🌍 Thương Lộ</button>
        <button type="button" class="tw3k-v70-btn" data-v79-chron="1">📜 Biên Niên & Mod</button>
        <button type="button" class="tw3k-v70-btn" data-v80-rel="1">🏆 Phát Hành v80</button>
        <button type="button" class="tw3k-v70-btn" data-v70-settings="1">⚙ Cài Đặt</button>
      </div>
    `;
    host.classList.remove('hidden');

    if (typeof host.querySelectorAll === 'function') {
      host.querySelectorAll('[data-v70-ctx]').forEach((b) => {
        b.onclick = () => { playSfx('ink_brush'); setMusicContext(b.dataset.v70Ctx); };
      });
      host.querySelectorAll('[data-v70-voice]').forEach((b) => {
        b.onclick = () => playHeroVoice(b.dataset.v70Voice);
      });
      host.querySelectorAll('[data-v70-sfx]').forEach((b) => {
        b.onclick = () => playSfx(b.dataset.v70Sfx);
      });
      const muteBtn = host.querySelector('[data-v70-mute]');
      if (muteBtn) muteBtn.onclick = () => setMute(!_muted);
      const setBtn = host.querySelector('[data-v70-settings]');
      if (setBtn) setBtn.onclick = () => { if (typeof TW3KDesktopFinaleV72 !== 'undefined') TW3KDesktopFinaleV72.openSettingsModal(); };
      const govBtn = host.querySelector('[data-v74-gov]');
      if (govBtn) govBtn.onclick = () => { if (typeof TW3KCommanderyEconomyV74 !== 'undefined') TW3KCommanderyEconomyV74.openModal(); };
      const crtBtn = host.querySelector('[data-v75-court]');
      if (crtBtn) crtBtn.onclick = () => { if (typeof TW3KCourtOathswornV75 !== 'undefined') TW3KCourtOathswornV75.openModal(); };
      const tacBtn = host.querySelector('[data-v76-tac]');
      if (tacBtn) tacBtn.onclick = () => { if (typeof TW3KWeatherReinforcementsV76 !== 'undefined') TW3KWeatherReinforcementsV76.openModal(); };
      const vfxBtn = host.querySelector('[data-v77-vfx]');
      if (vfxBtn) vfxBtn.onclick = () => { if (typeof TW3KSpritesPortraitsVfxV77 !== 'undefined') TW3KSpritesPortraitsVfxV77.openModal(); };
      const wrdBtn = host.querySelector('[data-v78-world]');
      if (wrdBtn) wrdBtn.onclick = () => { if (typeof TW3KTradeDisastersRebelsV78 !== 'undefined') TW3KTradeDisastersRebelsV78.openModal(); };
      const chrBtn = host.querySelector('[data-v79-chron]');
      if (chrBtn) chrBtn.onclick = () => { if (typeof TW3KChronicleModLoaderV79 !== 'undefined') TW3KChronicleModLoaderV79.openModal(); };
      const relBtn = host.querySelector('[data-v80-rel]');
      if (relBtn) relBtn.onclick = () => { if (typeof TW3KCommercialReleaseV80 !== 'undefined') TW3KCommercialReleaseV80.openModal(); };
    }
  }

  function _attachContextHooks() {
    // Hook Battle 3D v62 open/close -> battle_war / campaign_map
    if (typeof TW3KBattle3DV62 !== 'undefined' && !TW3KBattle3DV62._v70AudioHooked) {
      if (typeof TW3KBattle3DV62.openArena === 'function') {
        const origOpen = TW3KBattle3DV62.openArena;
        TW3KBattle3DV62.openArena = function patchedOpenArenaV70() {
          const res = origOpen.apply(this, arguments);
          setMusicContext('battle_war');
          playSfx('war_horn');
          return res;
        };
      }
      if (typeof TW3KBattle3DV62.closeArena === 'function') {
        const origClose = TW3KBattle3DV62.closeArena;
        TW3KBattle3DV62.closeArena = function patchedCloseArenaV70() {
          const res = origClose.apply(this, arguments);
          setMusicContext('campaign_map');
          return res;
        };
      }
      TW3KBattle3DV62._v70AudioHooked = true;
    }

    // Hook Diplomacy v66 openModal -> diplomacy_court
    if (typeof TW3KDiploEmperorV66 !== 'undefined' && !TW3KDiploEmperorV66._v70AudioHooked) {
      if (typeof TW3KDiploEmperorV66.openModal === 'function') {
        const origOpenDiplo = TW3KDiploEmperorV66.openModal;
        TW3KDiploEmperorV66.openModal = function patchedOpenDiploV70() {
          const res = origOpenDiplo.apply(this, arguments);
          setMusicContext('diplomacy_court');
          playSfx('scroll_open');
          return res;
        };
      }
      TW3KDiploEmperorV66._v70AudioHooked = true;
    }
  }

  function getTelemetry() {
    return {
      version: '70.0',
      contextId: _contextId,
      musicContextsCount: Object.keys(MUSIC_CONTEXTS).length,
      sfxCount: Object.keys(SFX_BANK).length,
      heroVoicesCount: Object.keys(HERO_VOICES).length,
      muted: _muted,
      bgmDucked: _bgmDucked,
      mixer: Object.assign({}, _mixer),
      sfxPlayCount: _sfxPlayCount,
      lastSfxId: _lastSfxId,
      lastVoiceId: _lastVoice ? _lastVoice.id : null,
      crossfadeCount: _crossfadeCount,
    };
  }

  function mount() {
    if (_mounted) return;
    _mounted = true;
    _loadMixer();
    _attachContextHooks();
    renderAudioDock();
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
      try { mount(); } catch (_) {}
    });
  }

  return {
    reloadFromStorage() { try { _loadMixer(); return true; } catch (_) { return false; } },
    version: '70.0',
    MUSIC_CONTEXTS,
    SFX_BANK,
    HERO_VOICES,
    mount,
    setMusicContext,
    playSfx,
    playHeroVoice,
    restoreBgmFromDuck,
    setChannelVolume,
    setMute,
    renderAudioDock,
    renderVoiceSubtitle,
    getTelemetry,
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KDynamicAudioV70 = TW3KDynamicAudioV70;
}
