/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 94 (v94.0)
 * Audio Expansion Pack III & 4-Channel Pro Audio Mixer:
 * - +6 Neural Vietnamese Hero Voices (total 22 Vietnamese hero voices + 1 intro):
 *   (Từ Vị Hùng, Từ Yển Binh, Mộ Dung Nữ Đế, Trương Cự Lộc, Ôn Hoa, Viên Tả Tông)
 * - 4-Channel Mixer Bus (Master / BGM / Voice / SFX) with mute toggles & persistence
 * - 4 Curated Audio Presets (cinematic, war_room, night_quiet, voice_focus)
 * - Smart Auto-Ducking BGM during hero voice-overs + smooth restore
 * - Voice Cooldown & Priority Queue (high / normal / low) to eliminate voice spam
 * Hard Rule: MICRO_ALLOWED = false
 * ============================================================================ */

const TW3KAudioMixerV94 = (() => {
  'use strict';

  const VERSION = '94.0.0';
  const MICRO_ALLOWED = false;
  const STORAGE_KEY = 'tw3k_audio_mixer_v94';

  const NEW_HERO_VOICES_V94 = {
    tu_vi_hung: {
      id: 'tu_vi_hung',
      name: 'Từ Vị Hùng',
      title: 'Nhị Quận Chúa Bắc Lương',
      portrait: './assets/portraits/tu_vi_hung_bust.webp',
      url: './assets/audio/voices/voice_tu_vi_hung.mp3',
      line: '“Ta là Từ Vị Hùng, Nhị Quận Chúa Bắc Lương. Bàn cờ thiên hạ đã bày sẵn, một nước đi sai lầm cũng đủ trả giá bằng máu. Toàn quân theo kế sách của ta mà tiến!”'
    },
    tu_yen_binh: {
      id: 'tu_yen_binh',
      name: 'Từ Yển Binh',
      title: 'Bắc Lương Thương Tiên',
      portrait: './assets/portraits/tu_yen_binh_full.webp',
      url: './assets/audio/voices/voice_tu_yen_binh.mp3',
      line: '“Thương trong tay, tâm tĩnh như nước. Kẻ nào dám xâm phạm đất Bắc Lương, chỉ cần một thương này của Từ Yển Binh cũng đủ định đoạt sinh tử.”'
    },
    mo_dung_nu_de: {
      id: 'mo_dung_nu_de',
      name: 'Mộ Dung Nữ Đế',
      title: 'Bắc Mãng Nữ Đế',
      portrait: './assets/portraits/mo_dung_nu_de_bust.webp',
      url: './assets/audio/voices/voice_mo_dung_nu_de.mp3',
      line: '“Trẫm là Nữ Đế Bắc Mãng. Thảo nguyên bát ngát và giang sơn phương Nam cuối cùng đều phải quy phục dưới vó ngựa Đại Bắc Mãng. Truyền lệnh xuất chinh!”'
    },
    truong_cu_loc: {
      id: 'truong_cu_loc',
      name: 'Trương Cự Lộc',
      title: 'Ly Dương Thủ Phụ',
      portrait: './assets/portraits/truong_cu_loc_bust.webp',
      url: './assets/audio/voices/voice_truong_cu_loc.mp3',
      line: '“Trương Cự Lộc ta gánh vác giang sơn Ly Dương trên vai, dù mang tiếng ác với thiên hạ cũng quyết không để triều đình sụp đổ. Mọi quân cơ đều phải theo lệnh nội các!”'
    },
    on_hoa: {
      id: 'on_hoa',
      name: 'Ôn Hoa',
      title: 'Mộc Kiếm Du Hiệp',
      portrait: './assets/portraits/on_hoa_bust.webp',
      url: './assets/audio/voices/voice_on_hoa.mp3',
      line: '“Ha ha, Ôn Hoa ta tuy chỉ cầm một thanh kiếm gỗ, nhưng giang hồ rộng lớn này có mấy ai đỡ nổi một kiếm của ta? Huynh đệ Bắc Lương, đi thôi!”'
    },
    vien_ta_tong: {
      id: 'vien_ta_tong',
      name: 'Viên Tả Tông',
      title: 'Thiết Kỵ Đệ Nhất',
      portrait: './assets/portraits/vien_ta_tong_bust.webp',
      url: './assets/audio/voices/voice_vien_ta_tong.mp3',
      line: '“Viên Tả Tông dẫn đầu Đại Tuyết Long Kỵ xung phong! Thiết kỵ Bắc Lương đã vung đao thì không bao giờ lui bước, nghiền nát đội hình địch cho ta!”'
    }
  };

  const PRESETS = {
    cinematic: {
      id: 'cinematic',
      label: 'Điện Ảnh (Mặc định)',
      master: 0.85,
      bgm: 0.65,
      voice: 0.95,
      sfx: 0.78,
      duckRatio: 0.38
    },
    war_room: {
      id: 'war_room',
      label: 'Chiến Trường Hào Hùng',
      master: 0.92,
      bgm: 0.58,
      voice: 1.0,
      sfx: 0.92,
      duckRatio: 0.34
    },
    night_quiet: {
      id: 'night_quiet',
      label: 'Đêm Tĩnh Lặng',
      master: 0.55,
      bgm: 0.52,
      voice: 0.82,
      sfx: 0.58,
      duckRatio: 0.45
    },
    voice_focus: {
      id: 'voice_focus',
      label: 'Ưu Tiên Lồng Tiếng',
      master: 0.88,
      bgm: 0.40,
      voice: 1.0,
      sfx: 0.65,
      duckRatio: 0.25
    }
  };

  const PRIORITY_RANK = { low: 1, normal: 2, high: 3 };

  const _state = {
    preset: 'cinematic',
    gains: { master: 0.85, bgm: 0.65, voice: 0.95, sfx: 0.78 },
    muted: { master: false, bgm: false, voice: false, sfx: false },
    duckingActive: false,
    duckRatio: 0.38,
    voiceCooldownMs: 2500,
    activeVoice: null,
    queue: [],
    lastPlayedByHero: {},
    duckTimer: null
  };

  let _registered = false;
  let _mounted = false;
  const _lastCueAt = {};

  const EVENT_CUE_MAP = {
    season_change: { sfx: 'scroll_open', fallback: 'playClick' },
    city_capture:  { sfx: 'jade_seal',   fallback: 'playHorn' },
    rebellion:     { sfx: 'war_drum',    fallback: 'playHorn' },
    oathsworn:     { sfx: 'jade_seal',   fallback: 'playDrum' },
    peace_offer:   { sfx: 'scroll_open', fallback: 'playClick' }
  };

  function playEventCue(cueType) {
    const spec = EVENT_CUE_MAP[cueType];
    if (!spec) return { ok: false, reason: 'UNKNOWN_CUE' };
    const gain = getEffectiveGain('sfx');
    if (gain <= 0) return { ok: true, cue: cueType, muted: true };
    const now = Date.now();
    if (_lastCueAt[cueType] && now - _lastCueAt[cueType] < 600) {
      return { ok: true, cue: cueType, throttled: true };
    }
    _lastCueAt[cueType] = now;
    try {
      if (typeof TW3KDynamicAudioV70 !== 'undefined' && typeof TW3KDynamicAudioV70.playSfx === 'function') {
        TW3KDynamicAudioV70.playSfx(spec.sfx);
      } else if (typeof SoundFX !== 'undefined' && SoundFX && typeof SoundFX[spec.fallback] === 'function') {
        SoundFX[spec.fallback]();
      }
    } catch (_) {}
    return { ok: true, cue: cueType, muted: false, gain };
  }

  function clamp01(val) {
    const n = Number(val);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.min(1, n));
  }

  function persistState() {
    try {
      if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.setItem === 'function') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          preset: _state.preset,
          gains: _state.gains,
          muted: _state.muted,
          duckRatio: _state.duckRatio,
          voiceCooldownMs: _state.voiceCooldownMs
        }));
      }
    } catch (_) {}
  }

  function hydrateState() {
    try {
      if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.getItem === 'function') {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && parsed.gains) {
          for (const ch of ['master', 'bgm', 'voice', 'sfx']) {
            if (typeof parsed.gains[ch] === 'number') _state.gains[ch] = clamp01(parsed.gains[ch]);
          }
        }
        if (parsed && parsed.muted) {
          for (const ch of ['master', 'bgm', 'voice', 'sfx']) {
            if (typeof parsed.muted[ch] === 'boolean') _state.muted[ch] = parsed.muted[ch];
          }
        }
        if (parsed && typeof parsed.duckRatio === 'number') _state.duckRatio = Math.max(0.15, Math.min(0.85, parsed.duckRatio));
        if (parsed && typeof parsed.preset === 'string' && PRESETS[parsed.preset]) _state.preset = parsed.preset;
      }
    } catch (_) {}
  }

  function getEffectiveGain(channel) {
    if (_state.muted.master || _state.muted[channel]) return 0;
    const master = _state.gains.master;
    if (channel === 'master') return Number(master.toFixed(4));
    const base = master * (_state.gains[channel] ?? 1);
    const ducked = (channel === 'bgm' && _state.duckingActive) ? base * _state.duckRatio : base;
    return Number(clamp01(ducked).toFixed(4));
  }

  function syncAudioNodes() {
    try {
      if (typeof TW3KDynamicAudioV70 !== 'undefined' && TW3KDynamicAudioV70) {
        const effBgm = getEffectiveGain('bgm');
        const effVoice = getEffectiveGain('voice');
        if (typeof TW3KDynamicAudioV70.setBgmVolume === 'function') TW3KDynamicAudioV70.setBgmVolume(effBgm);
        if (typeof TW3KDynamicAudioV70.setVoiceVolume === 'function') TW3KDynamicAudioV70.setVoiceVolume(effVoice);
      }
      if (typeof SoundFX !== 'undefined' && SoundFX && typeof SoundFX.setVolume === 'function') {
        SoundFX.setVolume(getEffectiveGain('sfx'));
      }
    } catch (_) {}
  }

  function setChannelGain(channel, value) {
    if (!Object.prototype.hasOwnProperty.call(_state.gains, channel)) return null;
    _state.gains[channel] = clamp01(value);
    _state.preset = 'custom';
    syncAudioNodes();
    persistState();
    return getEffectiveGain(channel);
  }

  function setChannelMute(channel, muted) {
    if (!Object.prototype.hasOwnProperty.call(_state.muted, channel)) return null;
    _state.muted[channel] = Boolean(muted);
    syncAudioNodes();
    persistState();
    return _state.muted[channel];
  }

  function toggleMute(channel) {
    return setChannelMute(channel, !_state.muted[channel]);
  }

  function applyPreset(presetId) {
    const p = PRESETS[presetId];
    if (!p) return { ok: false, reason: 'UNKNOWN_PRESET' };
    _state.preset = p.id;
    _state.gains.master = p.master;
    _state.gains.bgm = p.bgm;
    _state.gains.voice = p.voice;
    _state.gains.sfx = p.sfx;
    _state.duckRatio = p.duckRatio;
    syncAudioNodes();
    persistState();
    return { ok: true, preset: p.id, effectiveBgm: getEffectiveGain('bgm'), effectiveVoice: getEffectiveGain('voice') };
  }

  function beginDucking(durationMs = 4500) {
    _state.duckingActive = true;
    syncAudioNodes();
    if (_state.duckTimer) {
      clearTimeout(_state.duckTimer);
      _state.duckTimer = null;
    }
    if (typeof setTimeout === 'function' && durationMs > 0) {
      _state.duckTimer = setTimeout(() => {
        endDucking();
      }, durationMs);
    }
    return { duckingActive: _state.duckingActive, effectiveBgm: getEffectiveGain('bgm') };
  }

  function endDucking() {
    if (_state.duckTimer) {
      clearTimeout(_state.duckTimer);
      _state.duckTimer = null;
    }
    _state.duckingActive = false;
    _state.activeVoice = null;
    syncAudioNodes();
    if (_state.queue.length > 0) {
      const next = _state.queue.shift();
      playHeroVoiceManaged(next.heroId, { ...next.opts, bypassQueue: true });
    }
    return { duckingActive: _state.duckingActive, effectiveBgm: getEffectiveGain('bgm') };
  }

  function registerIntoDynamicAudio() {
    if (typeof TW3KDynamicAudioV70 === 'undefined' || !TW3KDynamicAudioV70) {
      return { ok: false, reason: 'AUDIO_V70_UNAVAILABLE' };
    }
    if (typeof TW3KAudioVoicesBgmV91 !== 'undefined' && typeof TW3KAudioVoicesBgmV91.registerIntoDynamicAudio === 'function') {
      TW3KAudioVoicesBgmV91.registerIntoDynamicAudio();
    } else if (typeof TW3KAudioVoicesBgmV84 !== 'undefined' && typeof TW3KAudioVoicesBgmV84.registerIntoDynamicAudio === 'function') {
      TW3KAudioVoicesBgmV84.registerIntoDynamicAudio();
    }
    if (TW3KDynamicAudioV70.HERO_VOICES) {
      Object.assign(TW3KDynamicAudioV70.HERO_VOICES, NEW_HERO_VOICES_V94);
    }
    _registered = true;
    syncAudioNodes();
    try {
      if (typeof TW3KDynamicAudioV70.renderAudioDock === 'function') {
        TW3KDynamicAudioV70.renderAudioDock();
      }
    } catch (_) {}
    return {
      ok: true,
      totalHeroVoices: TW3KDynamicAudioV70.HERO_VOICES ? Object.keys(TW3KDynamicAudioV70.HERO_VOICES).length : 0,
      totalBgmContexts: TW3KDynamicAudioV70.MUSIC_CONTEXTS ? Object.keys(TW3KDynamicAudioV70.MUSIC_CONTEXTS).length : 0
    };
  }

  function playHeroVoiceManaged(heroId, opts = {}) {
    if (!_registered) registerIntoDynamicAudio();
    if (!heroId) return { ok: false, reason: 'MISSING_HERO_ID' };
    if (_state.muted.master || _state.muted.voice) {
      return { ok: false, reason: 'VOICE_MUTED', heroId };
    }

    const now = opts.nowMs ?? Date.now();
    const priority = opts.priority || 'normal';
    const rank = PRIORITY_RANK[priority] || PRIORITY_RANK.normal;
    const lastTs = _state.lastPlayedByHero[heroId] || 0;

    if (!opts.force && !opts.bypassQueue && (now - lastTs) < _state.voiceCooldownMs) {
      return { ok: false, reason: 'COOLDOWN_ACTIVE', heroId, remainingMs: _state.voiceCooldownMs - (now - lastTs) };
    }

    if (_state.activeVoice && !opts.bypassQueue) {
      const activeRank = PRIORITY_RANK[_state.activeVoice.priority] || PRIORITY_RANK.normal;
      if (rank <= activeRank) {
        if (_state.queue.length < 3 && !_state.queue.some(q => q.heroId === heroId)) {
          _state.queue.push({ heroId, opts: { ...opts, priority } });
        }
        return { ok: true, status: 'QUEUED', heroId, queueLength: _state.queue.length };
      }
    }

    _state.lastPlayedByHero[heroId] = now;
    _state.activeVoice = { heroId, priority, startedAt: now };
    beginDucking(opts.duckDurationMs || 5200);

    let playback = null;
    if (typeof TW3KDynamicAudioV70 !== 'undefined' && typeof TW3KDynamicAudioV70.playHeroVoice === 'function') {
      playback = TW3KDynamicAudioV70.playHeroVoice(heroId);
    }

    return {
      ok: true,
      status: 'PLAYING',
      heroId,
      priority,
      duckingActive: _state.duckingActive,
      effectiveBgm: getEffectiveGain('bgm'),
      effectiveVoice: getEffectiveGain('voice'),
      playback
    };
  }

  function getMixerState() {
    return {
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      preset: _state.preset,
      gains: { ..._state.gains },
      muted: { ..._state.muted },
      effectiveGains: {
        master: getEffectiveGain('master'),
        bgm: getEffectiveGain('bgm'),
        voice: getEffectiveGain('voice'),
        sfx: getEffectiveGain('sfx')
      },
      duckingActive: _state.duckingActive,
      duckRatio: _state.duckRatio,
      voiceCooldownMs: _state.voiceCooldownMs,
      activeVoice: _state.activeVoice ? { ..._state.activeVoice } : null,
      queueLength: _state.queue.length
    };
  }

  function renderMixerPanelHTML() {
    const st = getMixerState();
    const channels = [
      { id: 'master', label: 'Âm Lượng Tổng' },
      { id: 'bgm', label: 'Nhạc Nền' },
      { id: 'voice', label: 'Lồng Tiếng' },
      { id: 'sfx', label: 'Hiệu Ứng Âm Thanh' }
    ];
    const rows = channels.map(ch => {
      const pct = Math.round(st.gains[ch.id] * 100);
      const muted = st.muted[ch.id] ? '🔇' : '🔊';
      return `<div class="tw3k-mixer-row" data-channel="${ch.id}"><span>${ch.label}</span><input type="range" min="0" max="100" value="${pct}" onchange="TW3KAudioMixerV94.setChannelGain('${ch.id}', this.value/100)" /><button onclick="TW3KAudioMixerV94.toggleMute('${ch.id}')">${muted}</button></div>`;
    }).join('');
    const presetBtns = Object.values(PRESETS).map(p =>
      `<button class="tw3k-preset-btn${st.preset === p.id ? ' active' : ''}" onclick="TW3KAudioMixerV94.applyPreset('${p.id}')">${p.label}</button>`
    ).join('');
    return `<div id="tw3k-audio-mixer-v94" class="tw3k-mixer-panel"><div class="tw3k-mixer-head">Bộ Trộn Âm Thanh • ${st.duckingActive ? 'Đang giảm nền cho thoại' : 'Ổn định'}</div><div class="tw3k-mixer-presets">${presetBtns}</div>${rows}</div>`;
  }

  function getTelemetry() {
    const totalVoices = (typeof TW3KDynamicAudioV70 !== 'undefined' && TW3KDynamicAudioV70.HERO_VOICES)
      ? Object.keys(TW3KDynamicAudioV70.HERO_VOICES).length
      : Object.keys(NEW_HERO_VOICES_V94).length;
    const totalBgm = (typeof TW3KDynamicAudioV70 !== 'undefined' && TW3KDynamicAudioV70.MUSIC_CONTEXTS)
      ? Object.keys(TW3KDynamicAudioV70.MUSIC_CONTEXTS).length
      : 7;
    return {
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      registered: _registered,
      mounted: _mounted,
      newVoicesCountV94: Object.keys(NEW_HERO_VOICES_V94).length,
      totalHeroVoices: totalVoices,
      totalBgmContexts: totalBgm,
      preset: _state.preset,
      duckingActive: _state.duckingActive,
      presetsCount: Object.keys(PRESETS).length
    };
  }

  function mount() {
    if (_mounted) return;
    _mounted = true;
    hydrateState();
    registerIntoDynamicAudio();
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => { try { mount(); } catch (_) {} });
    } else {
      try { mount(); } catch (_) {}
    }
  }

  return {
    version: VERSION,
    MICRO_ALLOWED,
    NEW_HERO_VOICES_V94,
    PRESETS,
    registerIntoDynamicAudio,
    setChannelGain,
    setChannelMute,
    toggleMute,
    getEffectiveGain,
    applyPreset,
    beginDucking,
    endDucking,
    playHeroVoiceManaged,
    playEventCue,
    getMixerState,
    renderMixerPanelHTML,
    getTelemetry,
    mount
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KAudioMixerV94 = TW3KAudioMixerV94;
}
