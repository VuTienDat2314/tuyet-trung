/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 84 (v84.0)
 * Audio Expansion Pack:
 * - +6 Neural Vietnamese Hero Voices (total 10 Vietnamese hero voices)
 *   (Khương Nê, Tào Trường Khanh, Vương Tiên Chi, Hồng Tẩy Tượng,
 *    Nam Cung Phó Xạ, Lý Nghĩa Sơn)
 * - +2 Dynamic BGM Tracks (total 5 BGM contexts):
 *   1. beimang_blizzard_siege (Bão Tuyết Bắc Mãng — Công thành mùa đông)
 *   2. jianghu_moonlight_court (Thính Triều Đêm Trăng — Triều đình & Kết nghĩa)
 * Hard Rule: MICRO_ALLOWED = false
 * ============================================================================ */

const TW3KAudioVoicesBgmV84 = (() => {
  'use strict';

  const VERSION = '84.0';
  const MICRO_ALLOWED = false;

  const NEW_HERO_VOICES_V84 = {
    khuong_ne: {
      id: 'khuong_ne',
      name: 'Khương Nê',
      title: 'Tây Sở Công Chúa',
      portrait: './assets/portraits/jiang_ni_bust.webp',
      url: './assets/audio/voices/voice_khuong_ne.mp3',
      line: '“Ta là Khương Nê, công chúa Tây Sở. Thanh Đại Lương Long Tước trong tay ta, quyết không chịu khuất phục trước thiên mệnh!”'
    },
    tao_truong_khanh: {
      id: 'tao_truong_khanh',
      name: 'Tào Trường Khanh',
      title: 'Thanh Y Nho Thánh',
      portrait: './assets/portraits/cao_changqing_bust.webp',
      url: './assets/audio/voices/voice_tao_truong_khanh.mp3',
      line: '“Một mình ta áo xanh nhập Nho Thánh, nguyện gánh trọn tám trăm năm khí vận Đại Sở! Chư quân, tiến bước!”'
    },
    vuong_tien_chi: {
      id: 'vuong_tien_chi',
      name: 'Vương Tiên Chi',
      title: 'Võ Đế Thành Chủ',
      portrait: './assets/portraits/wang_xianzhi_bust.webp',
      url: './assets/audio/voices/voice_vuong_tien_chi.mp3',
      line: '“Sáu mươi năm tự xưng thiên hạ đệ nhị, trấn giữ Võ Đế Thành. Hôm nay, kẻ nào dám bước lên đầu tường tiếp một quyền của ta?”'
    },
    hong_tay_tuong: {
      id: 'hong_tay_tuong',
      name: 'Hồng Tẩy Tượng',
      title: 'Võ Đang Chưởng Giáo',
      portrait: './assets/portraits/hong_xixiang_bust.webp',
      url: './assets/audio/voices/voice_hong_tay_tuong.mp3',
      line: '“Bần đạo Hồng Tẩy Tượng, chưởng giáo Võ Đang. Nguyện dùng ba trăm năm tu vi, đổi lấy một đời bình an cho thiên hạ.”'
    },
    nam_cung_pho_xa: {
      id: 'nam_cung_pho_xa',
      name: 'Nam Cung Phó Xạ',
      title: 'Đệ Nhất Thiên Hạ • Bạch Hồ Kiểm',
      portrait: './assets/portraits/nam_cung_pho_xa_bust.webp',
      url: './assets/audio/voices/voice_nam_cung_pho_xa.mp3',
      line: '“Tú Đông, Xuân Lôi đã xuất vỏ. Giữa cơn bão tuyết này, chỉ có một người bước ra còn sống!”'
    },
    ly_nghia_son: {
      id: 'ly_nghia_son',
      name: 'Lý Nghĩa Sơn',
      title: 'Độc Sĩ Thính Triều Đình',
      portrait: './assets/portraits/ly_nghia_son_bust.webp',
      url: './assets/audio/voices/voice_ly_nghia_son.mp3',
      line: '“Bàn cờ thiên hạ đã bày xong từ lâu. Bắc Lương Thiết Kỵ, chỉ có tiến, tuyệt không lùi!”'
    }
  };

  const NEW_BGM_CONTEXTS_V84 = {
    beimang_blizzard_siege: {
      id: 'beimang_blizzard_siege',
      name: 'Công Thành Bão Tuyết',
      title: 'Bão Tuyết Bắc Mãng (Trống Trận, Nhị Hồ & Kèn Đồng)',
      url: './assets/audio/bgm_beimang_blizzard_siege.mp3',
      baseGain: 0.72
    },
    jianghu_moonlight_court: {
      id: 'jianghu_moonlight_court',
      name: 'Thính Triều Đêm Trăng',
      title: 'Thính Triều Đêm Trăng (Cổ Tranh & Sáo Trúc Giang Hồ)',
      url: './assets/audio/bgm_jianghu_moonlight_court.mp3',
      baseGain: 0.60
    }
  };

  let _registered = false;
  let _mounted = false;

  function registerIntoDynamicAudio() {
    if (typeof TW3KDynamicAudioV70 === 'undefined' || !TW3KDynamicAudioV70) {
      return { ok: false, reason: 'AUDIO_V70_UNAVAILABLE' };
    }
    if (TW3KDynamicAudioV70.HERO_VOICES) {
      Object.assign(TW3KDynamicAudioV70.HERO_VOICES, NEW_HERO_VOICES_V84);
    }
    if (TW3KDynamicAudioV70.MUSIC_CONTEXTS) {
      Object.assign(TW3KDynamicAudioV70.MUSIC_CONTEXTS, NEW_BGM_CONTEXTS_V84);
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

  function selectSmartBgm(sceneMode = 'battle', weather = 'sun', enemyFaction = '') {
    if (sceneMode === 'court' || sceneMode === 'oathsworn' || sceneMode === 'jianghu') {
      return 'jianghu_moonlight_court';
    }
    if (sceneMode === 'battle' && (String(weather).toLowerCase() === 'snow' || String(enemyFaction).toUpperCase() === 'BM')) {
      return 'beimang_blizzard_siege';
    }
    if (sceneMode === 'battle') return 'battle_war';
    if (sceneMode === 'diplomacy') return 'diplomacy_court';
    return 'campaign_map';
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
      : Object.keys(NEW_HERO_VOICES_V84).length;
    const totalBgm = (typeof TW3KDynamicAudioV70 !== 'undefined' && TW3KDynamicAudioV70.MUSIC_CONTEXTS)
      ? Object.keys(TW3KDynamicAudioV70.MUSIC_CONTEXTS).length
      : Object.keys(NEW_BGM_CONTEXTS_V84).length;
    return {
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      registered: _registered,
      newVoicesCount: Object.keys(NEW_HERO_VOICES_V84).length,
      newBgmCount: Object.keys(NEW_BGM_CONTEXTS_V84).length,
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
    window.addEventListener('DOMContentLoaded', () => {
      try { mount(); } catch (_) {}
    });
  }

  return {
    version: VERSION,
    MICRO_ALLOWED,
    NEW_HERO_VOICES_V84,
    NEW_BGM_CONTEXTS_V84,
    registerIntoDynamicAudio,
    selectSmartBgm,
    playHeroVoiceSafe,
    getTelemetry,
    mount
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KAudioVoicesBgmV84 = TW3KAudioVoicesBgmV84;
}
