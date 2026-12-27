// =========================================================================
// PHASE 63 (v63.0 DESKTOP FINALE): ORCHESTRAL BGM, VI VOICE-OVER,
// INK-WASH INTRO CINEMATIC & ELECTRON DESKTOP BRIDGE
// =========================================================================

const TW3KMediaDesktopV63 = (function createTw3kMediaDesktopV63() {
  const MEDIA_ASSETS = {
    bgm:   './assets/audio/bgm_banner_in_the_snow.mp3',
    voice: './assets/audio/voice_intro_vi.mp3',
    video: './assets/video/intro_cinematic_v63.mp4',
  };

  const DESKTOP_MANIFEST = {
    appName: 'Tuyết Trung Hãn Đao Hành — TW:3K Desktop Edition',
    version: '63.0.0',
    electronFiles: ['package.json', 'electron/main.js', 'electron/preload.js'],
  };

  const INTRO_SUBTITLE = '“Bắc Lương ba mươi vạn thiết kỵ, chắn gió tuyết biên ải suốt ba mươi năm. Thế tử Từ Phượng Niên, gươm đã tuốt vỏ — mệnh trời chia năm xẻ bảy, nay giao vào tay người định đoạt thiên hạ!”';

  let _bgmAudio = null;
  let _voiceAudio = null;
  let _bgmPlaying = false;
  let _voicePlaying = false;
  let _muted = false;
  let _volume = 0.65;
  let _introOpen = false;
  let _mounted = false;

  function ensureAudioObjects() {
    if (typeof Audio === 'undefined') return;
    if (!_bgmAudio) {
      _bgmAudio = new Audio(MEDIA_ASSETS.bgm);
      _bgmAudio.loop = true;
      _bgmAudio.volume = _volume;
    }
    if (!_voiceAudio) {
      _voiceAudio = new Audio(MEDIA_ASSETS.voice);
      _voiceAudio.volume = Math.min(1.0, _volume + 0.25);
    }
  }

  function toggleBgm() {
    ensureAudioObjects();
    _bgmPlaying = !_bgmPlaying;
    if (_bgmAudio) {
      if (_bgmPlaying && !_muted) {
        _bgmAudio.play && _bgmAudio.play().catch(() => {});
      } else {
        _bgmAudio.pause && _bgmAudio.pause();
      }
    }
    return _bgmPlaying;
  }

  function playVoiceIntro() {
    ensureAudioObjects();
    _voicePlaying = true;
    if (_voiceAudio && !_muted) {
      _voiceAudio.currentTime = 0;
      _voiceAudio.play && _voiceAudio.play().catch(() => {});
    }
    return _voicePlaying;
  }

  function setMute(flag) {
    _muted = !!flag;
    if (_bgmAudio) _bgmAudio.muted = _muted;
    if (_voiceAudio) _voiceAudio.muted = _muted;
    return _muted;
  }

  function setVolume(vol) {
    const v = Math.max(0, Math.min(1, Number(vol)));
    _volume = Number.isFinite(v) ? v : 0.65;
    if (_bgmAudio) _bgmAudio.volume = _volume;
    if (_voiceAudio) _voiceAudio.volume = Math.min(1.0, _volume + 0.25);
    return _volume;
  }

  function openIntroCinematic() {
    _introOpen = true;
    const ov = document.getElementById('tw3kV63IntroOverlay');
    if (ov) {
      ov.classList.remove('hidden');
      ov.innerHTML = `
        <video id="tw3kV63IntroVideo" src="${MEDIA_ASSETS.video}" autoplay loop muted playsinline></video>
        <div class="tw3k-v63-intro-vignette"></div>
        <div class="tw3k-v63-intro-content">
          <div class="tw3k-v63-intro-title">TUYẾT TRUNG HÃN ĐAO HÀNH</div>
          <div style="font-size:13px;letter-spacing:3px;color:#d6b672;font-weight:700">TOTAL WAR: THREE KINGDOMS DESKTOP EDITION • v63.0</div>
          <div class="tw3k-v63-intro-sub">${INTRO_SUBTITLE}</div>
          <div style="display:flex;justify-content:center;gap:12px">
            <button type="button" class="tw3k-v63-enter-btn" data-v63-play-voice="1" style="background:#261d16;border-color:#d4a84f">🔊 Phát Lời Dẫn & Nhạc Nền</button>
            <button type="button" class="tw3k-v63-enter-btn" data-v63-enter="1">⚔ VÀO CHIẾN DỊCH</button>
          </div>
        </div>
      `;
      if (!ov.__v63Bound) {
        ov.__v63Bound = true;
        ov.addEventListener('click', (e) => {
          if (e.target.closest && e.target.closest('[data-v63-play-voice]')) {
            if (!_bgmPlaying) toggleBgm();
            playVoiceIntro();
            return;
          }
          if (e.target.closest && e.target.closest('[data-v63-enter]')) {
            closeIntroCinematic();
          }
        });
      }
    }
    return true;
  }

  function closeIntroCinematic() {
    _introOpen = false;
    const ov = document.getElementById('tw3kV63IntroOverlay');
    if (ov && ov.classList) ov.classList.add('hidden');
    if (_voiceAudio && _voiceAudio.pause) _voiceAudio.pause();
    _voicePlaying = false;
    return true;
  }

  function mount() {
    if (typeof document === 'undefined' || !document.body) return false;
    if (!document.getElementById('tw3kV63IntroOverlay')) {
      const ov = document.createElement('div');
      ov.id = 'tw3kV63IntroOverlay';
      ov.className = 'hidden';
      document.body.appendChild(ov);
    }

    const utilRow = document.querySelector && document.querySelector('.tw3k-v58-util-row');
    if (utilRow && !document.getElementById('tw3kV63BgmBtn')) {
      const b1 = document.createElement('button');
      b1.id = 'tw3kV63BgmBtn';
      b1.type = 'button';
      b1.className = 'tw3k-v58-util-btn';
      b1.textContent = '🎵 Nhạc Nền';
      b1.addEventListener('click', () => toggleBgm());
      utilRow.appendChild(b1);

      const b2 = document.createElement('button');
      b2.id = 'tw3kV63IntroBtn';
      b2.type = 'button';
      b2.className = 'tw3k-v58-util-btn';
      b2.textContent = '🎬 Mở Màn';
      b2.addEventListener('click', () => openIntroCinematic());
      utilRow.appendChild(b2);
    }
    _mounted = true;
    return true;
  }

  function getState() {
    return {
      version: '63.0',
      mounted: _mounted,
      introOpen: _introOpen,
      bgmPlaying: _bgmPlaying,
      voicePlaying: _voicePlaying,
      muted: _muted,
      volume: _volume,
      isElectronDesktop: typeof window !== 'undefined' && !!window.TW3KDesktopAPI,
      mediaAssets: { ...MEDIA_ASSETS },
      desktopManifest: { ...DESKTOP_MANIFEST },
    };
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => setTimeout(mount, 180));
    } else {
      setTimeout(mount, 120);
    }
  }

  return {
    version: '63.0',
    MEDIA_ASSETS,
    DESKTOP_MANIFEST,
    mount,
    toggleBgm,
    playVoiceIntro,
    setMute,
    setVolume,
    openIntroCinematic,
    closeIntroCinematic,
    getState,
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KMediaDesktopV63 = TW3KMediaDesktopV63;
}
