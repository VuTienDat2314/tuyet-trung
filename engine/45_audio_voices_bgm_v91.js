/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 91 (v91.0)
 * Audio Expansion Pack II:
 * - +6 Neural Vietnamese Hero Voices (total 16 Vietnamese hero voices):
 *   (Từ Kiêu, Đặng Thái A, Lão Hoàng, Cố Kiếm Đường, Thanh Điểu, Hồ Lạc Khôi)
 * - +2 Dynamic Orchestral BGM Tracks (total 7 BGM contexts):
 *   1. night_ambush_stealth (Dạ Chiến Phục Kích — Sáo Tiêu, Cổ Cầm & Trống Đêm)
 *   2. victory_triumph_march (Khải Hoàn Bắc Lương — Kèn Suona, Chuông Đồng & Trống Khải Hoàn)
 * Hard Rule: MICRO_ALLOWED = false
 * ============================================================================ */

const TW3KAudioVoicesBgmV91 = (() => {
  'use strict';

  const VERSION = '91.0';
  const MICRO_ALLOWED = false;

  const NEW_HERO_VOICES_V91 = {
    tu_kieu: {
      id: 'tu_kieu',
      name: 'Từ Kiêu',
      title: 'Bắc Lương Vương • Nhân Đồ',
      portrait: './assets/portraits/tu_kieu_bust.webp',
      url: './assets/audio/voices/voice_tu_kieu.mp3',
      line: '“Ta là Từ Kiêu, Nhân Đồ Bắc Lương. Ba mươi vạn thiết kỵ này là tường đồng vách sắt bảo vệ Trung Nguyên. Kẻ nào muốn động đến Bắc Lương, cứ bước qua xác ta trước!”'
    },
    dang_thai_a: {
      id: 'dang_thai_a',
      name: 'Đặng Thái A',
      title: 'Đào Hoa Kiếm Thần',
      portrait: './assets/portraits/dang_thai_a_bust.webp',
      url: './assets/audio/voices/voice_dang_thai_a.mp3',
      line: '“Thiên hạ kiếm đạo, ta chỉ mượn một cành đào hoa. Thử hỏi trên trời tiên nhân, có ai dám hạ phàm tiếp ta một kiếm này không?”'
    },
    lao_hoang: {
      id: 'lao_hoang',
      name: 'Lão Hoàng',
      title: 'Kiếm Cửu Hoàng',
      portrait: './assets/portraits/lao_hoang_bust.webp',
      url: './assets/audio/voices/voice_lao_hoang.mp3',
      line: '“Lại đây, rót rượu cho thiếu gia! Lão Hoàng ta tuy gãy mấy chiếc răng, nhưng hộp kiếm sau lưng này vẫn còn đủ chín kiếm để mở đường cho Bắc Lương!”'
    },
    co_kiem_duong: {
      id: 'co_kiem_duong',
      name: 'Cố Kiếm Đường',
      title: 'Ly Dương Binh Mã Đại Nguyên Soái',
      portrait: './assets/portraits/co_kiem_duong_bust.webp',
      url: './assets/audio/voices/voice_co_kiem_duong.mp3',
      line: '“Cố Kiếm Đường ta cầm ấn binh mã đại nguyên soái Ly Dương. Ba quân nghe lệnh, dựng đại kỳ, tiến quân bình định thiên hạ!”'
    },
    thanh_dieu: {
      id: 'thanh_dieu',
      name: 'Thanh Điểu',
      title: 'Bính Tự Tử Sĩ • Sát Na Thương',
      portrait: './assets/portraits/thanh_dieu_bust.webp',
      url: './assets/audio/voices/voice_thanh_dieu.mp3',
      line: '“Thanh Điểu bái kiến Thế Tử! Thương Sát Na đã nắm chặt trong tay, dù là thiên quân vạn mã, ta cũng nguyện hộ giá đến hơi thở cuối cùng!”'
    },
    ho_lac_khoi: {
      id: 'ho_lac_khoi',
      name: 'Hồ Lạc Khôi',
      title: 'Bắc Mãng Thiết Kỵ Đại Tướng Quân',
      portrait: './assets/portraits/ho_lac_khoi_bust.webp',
      url: './assets/audio/voices/voice_ho_lac_khoi.mp3',
      line: '“Thiết kỵ Bắc Mãng tung hoành thảo nguyên, vó ngựa đạp nát quan ải! Thổi kèn xuất trận, cho người phương Nam thấy uy lực Đại Bắc Mãng!”'
    }
  };

  const NEW_BGM_CONTEXTS_V91 = {
    night_ambush_stealth: {
      id: 'night_ambush_stealth',
      name: 'Dạ Chiến Phục Kích',
      title: 'Dạ Chiến Phục Kích (Sáo Tiêu, Cổ Cầm & Trống Đêm)',
      url: './assets/audio/bgm_night_ambush_stealth.mp3',
      baseGain: 0.68
    },
    victory_triumph_march: {
      id: 'victory_triumph_march',
      name: 'Khải Hoàn Bắc Lương',
      title: 'Khải Hoàn Bắc Lương (Kèn Suona, Chuông Đồng & Trống Khải Hoàn)',
      url: './assets/audio/bgm_victory_triumph_march.mp3',
      baseGain: 0.72
    }
  };

  let _registered = false;
  let _mounted = false;

  function registerIntoDynamicAudio() {
    if (typeof TW3KDynamicAudioV70 === 'undefined' || !TW3KDynamicAudioV70) {
      return { ok: false, reason: 'AUDIO_V70_UNAVAILABLE' };
    }
    if (typeof TW3KAudioVoicesBgmV84 !== 'undefined' && typeof TW3KAudioVoicesBgmV84.registerIntoDynamicAudio === 'function') {
      TW3KAudioVoicesBgmV84.registerIntoDynamicAudio();
    }
    if (TW3KDynamicAudioV70.HERO_VOICES) {
      Object.assign(TW3KDynamicAudioV70.HERO_VOICES, NEW_HERO_VOICES_V91);
    }
    if (TW3KDynamicAudioV70.MUSIC_CONTEXTS) {
      Object.assign(TW3KDynamicAudioV70.MUSIC_CONTEXTS, NEW_BGM_CONTEXTS_V91);
    }
    _registered = true;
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

  function selectSmartBgmV91(optsOrMode = 'battle', weather = 'sun', enemyFaction = '') {
    if (optsOrMode && typeof optsOrMode === 'object') {
      if (optsOrMode.isVictory || optsOrMode.isEmperor || optsOrMode.sceneMode === 'victory') {
        return 'victory_triumph_march';
      }
      if (optsOrMode.isNight || optsOrMode.isAmbush || optsOrMode.sceneMode === 'ambush') {
        return 'night_ambush_stealth';
      }
      if (optsOrMode.isSiege || String(optsOrMode.weather || '').toLowerCase() === 'snow') {
        return 'beimang_blizzard_siege';
      }
      if (optsOrMode.sceneMode === 'court' || optsOrMode.sceneMode === 'oathsworn') {
        return 'jianghu_moonlight_court';
      }
      if (optsOrMode.isBattle) return 'battle_war';
      return 'campaign_map';
    }
    const mode = String(optsOrMode || 'battle').toLowerCase();
    if (mode === 'victory' || mode === 'triumph' || mode === 'emperor') return 'victory_triumph_march';
    if (mode === 'night' || mode === 'ambush' || mode === 'stealth') return 'night_ambush_stealth';
    if (typeof TW3KAudioVoicesBgmV84 !== 'undefined' && typeof TW3KAudioVoicesBgmV84.selectSmartBgm === 'function') {
      return TW3KAudioVoicesBgmV84.selectSmartBgm(mode, weather, enemyFaction);
    }
    return mode === 'battle' ? 'battle_war' : 'campaign_map';
  }

  function playHeroVoiceSafe(heroId) {
    if (!_registered) registerIntoDynamicAudio();
    if (typeof TW3KDynamicAudioV70 !== 'undefined' && typeof TW3KDynamicAudioV70.playHeroVoice === 'function') {
      return TW3KDynamicAudioV70.playHeroVoice(heroId);
    }
    return null;
  }

  function getTelemetry() {
    const totalVoices = (typeof TW3KDynamicAudioV70 !== 'undefined' && TW3KDynamicAudioV70.HERO_VOICES)
      ? Object.keys(TW3KDynamicAudioV70.HERO_VOICES).length
      : Object.keys(NEW_HERO_VOICES_V91).length;
    const totalBgm = (typeof TW3KDynamicAudioV70 !== 'undefined' && TW3KDynamicAudioV70.MUSIC_CONTEXTS)
      ? Object.keys(TW3KDynamicAudioV70.MUSIC_CONTEXTS).length
      : Object.keys(NEW_BGM_CONTEXTS_V91).length;
    return {
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      registered: _registered,
      newVoicesCountV91: Object.keys(NEW_HERO_VOICES_V91).length,
      newBgmCountV91: Object.keys(NEW_BGM_CONTEXTS_V91).length,
      totalHeroVoices: totalVoices,
      totalBgmContexts: totalBgm
    };
  }

  function mount() {
    if (_mounted) return;
    _mounted = true;
    registerIntoDynamicAudio();
  }

  if (typeof window !== 'undefined') {
    if (document.readyState === 'loading') {
      window.addEventListener('DOMContentLoaded', () => { try { mount(); } catch (_) {} });
    } else {
      try { mount(); } catch (_) {}
    }
  }

  return {
    version: VERSION,
    MICRO_ALLOWED,
    NEW_HERO_VOICES_V91,
    NEW_BGM_CONTEXTS_V91,
    registerIntoDynamicAudio,
    selectSmartBgmV91,
    playHeroVoiceSafe,
    getTelemetry,
    mount
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KAudioVoicesBgmV91 = TW3KAudioVoicesBgmV91;
}
