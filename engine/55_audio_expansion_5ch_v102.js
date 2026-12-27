/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 102 (v102.0)
 * Audio Expansion Pack IV & 5-Channel Pro Audio Mixer:
 * - +8 Neural Vietnamese Hero Voices (Total 30 Vietnamese Hero Voices + 1 Intro)
 * - +10 Tactical & Diplomatic SFX (Total 20 SFX)
 * - +4 Battlefield Ambient Soundscapes (Snowstorm, River, Night Forest, Coast)
 * - 5-Channel Bus (Master / BGM / Voice / SFX / Ambient) + Auto-Ducking
 * Hard Rule: MICRO_ALLOWED = false
 * ============================================================================ */

const TW3KAudioExpansionV102 = (() => {
  'use strict';

  const VERSION = '102.0.0';
  const MICRO_ALLOWED = false;
  const STORAGE_KEY = 'tw3k_audio_mixer_v102';

  const NEW_HERO_VOICES_8_V102 = {
    tru_loc_son: {
      id: 'tru_loc_son',
      name: 'Trữ Lộc Sơn',
      title: 'Bắc Lương Trọng Giáp Đô Đốc',
      portrait: './assets/portraits/tru_loc_son_bust.webp',
      url: './assets/audio/voices/voice_tru_loc_son.mp3',
      line: 'Ta là Trữ Lộc Sơn, Trọng Giáp Đô Đốc Bắc Lương. Kẻ nào dám đụng đến Thế tử hay ba mươi vạn thiết kỵ Bắc Lương, hãy bước qua thân xác này trước!'
    },
    tu_chi_ho: {
      id: 'tu_chi_ho',
      name: 'Từ Chi Hổ',
      title: 'Đại Quận Chúa Bắc Lương',
      portrait: './assets/portraits/tu_chi_ho_bust.webp',
      url: './assets/audio/voices/voice_tu_chi_ho.mp3',
      line: 'Ta là Từ Chi Hổ, Đại Quận Chúa Bắc Lương. Dẫu ở chốn Giang Nam xa xôi, lòng ta vẫn hướng về tuyết lạnh Bắc Lương.'
    },
    tu_long_tuong: {
      id: 'tu_long_tuong',
      name: 'Từ Long Tượng',
      title: 'Bắc Lương Hoàng Man Nhi',
      portrait: './assets/portraits/tu_long_tuong_bust.webp',
      url: './assets/audio/voices/voice_tu_long_tuong.mp3',
      line: 'Ta là Từ Long Tượng! Đại ca bảo ta giữ vững biên ải, kẻ nào dám làm hại người nhà Bắc Lương, ta sẽ đánh tan cả đại quân chúng!'
    },
    han_dieu_tu: {
      id: 'han_dieu_tu',
      name: 'Hàn Điêu Tự',
      title: 'Nhân Miêu • Nội Đình Cao Thủ',
      portrait: './assets/portraits/han_dieu_tu_bust.webp',
      url: './assets/audio/voices/voice_han_dieu_tu.mp3',
      line: 'Hàn Điêu Tự ta phụng chỉ xuất cung. Chỉ giáo ba nghìn dặm giang hồ, kẻ nào dám trái ý triều đình, mạng sống khó toàn.'
    },
    te_duong_quoc: {
      id: 'te_duong_quoc',
      name: 'Tề Đương Quốc',
      title: 'Bắc Lương Đệ Nhất Mãnh Tướng',
      portrait: './assets/portraits/te_duong_quoc_bust.webp',
      url: './assets/audio/voices/voice_te_duong_quoc.mp3',
      line: 'Ta là Tề Đương Quốc, Bắc Lương đệ nhất mãnh tướng! Hôm nay dẫu tử chiến đến giọt máu cuối cùng, cũng quyết không lùi nửa bước!'
    },
    hien_vien_dai_ban: {
      id: 'hien_vien_dai_ban',
      name: 'Hiên Viên Đại Bàn',
      title: 'Huy Sơn Lão Tổ • Thiên Lôi Nhập Kiếp',
      portrait: './assets/portraits/hien_vien_dai_ban_bust.webp',
      url: './assets/audio/voices/voice_hien_vien_dai_ban.mp3',
      line: 'Lão phu Hiên Viên Đại Bàn, cả đời ẩn cư Huy Sơn. Hôm nay mượn thiên lôi tẩy trần, chứng đạo lục địa thần tiên!'
    },
    luu_tung_dao: {
      id: 'luu_tung_dao',
      name: 'Lưu Tùng Đào',
      title: 'Tây Sở Kiếm Đạo Tông Sư',
      portrait: './assets/portraits/luu_tung_dao_bust.webp',
      url: './assets/audio/voices/voice_luu_tung_dao.mp3',
      line: 'Lưu Tùng Đào ta hành tẩu giang hồ chỉ cầu một trận kiếm đạo đỉnh phong. Rút kiếm ra đi!'
    },
    bac_mang_quoc_su: {
      id: 'bac_mang_quoc_su',
      name: 'Bắc Mãng Quốc Sư',
      title: 'Quân Sư Bắc Mãng Vương Đình',
      portrait: './assets/portraits/bac_mang_quoc_su_bust.webp',
      url: './assets/audio/voices/voice_bac_mang_quoc_su.mp3',
      line: 'Bắc Mãng Quốc Sư đã tính toán mọi đường đi nước bước. Trung Nguyên chia rẽ, thời cơ Nam hạ đã chín muồi.'
    }
  };

  const NEW_SFX_10_V102 = {
    duel_gong:        { id: 'duel_gong',        name: 'Chiêng Đồng Khai Mạc Đấu Tướng', url: './assets/audio/sfx/sfx_duel_gong.mp3' },
    shield_wall_lock: { id: 'shield_wall_lock', name: 'Khóa Khiên Quy Giáp Trận',       url: './assets/audio/sfx/sfx_shield_wall_lock.mp3' },
    spear_brace:      { id: 'spear_brace',      name: 'Cắm Thương Cự Mã Chống Kỵ',      url: './assets/audio/sfx/sfx_spear_brace.mp3' },
    oathsworn_rage:   { id: 'oathsworn_rage',   name: 'Huyết Thệ Báo Thù Cuồng Nộ',     url: './assets/audio/sfx/sfx_oathsworn_rage.mp3' },
    fire_arrow_burn:  { id: 'fire_arrow_burn',  name: 'Hỏa Tiễn Cháy Rực',              url: './assets/audio/sfx/sfx_fire_arrow_burn.mp3' },
    ambush_horn:      { id: 'ambush_horn',      name: 'Tù Và Phục Kích Đêm',            url: './assets/audio/sfx/sfx_ambush_horn.mp3' },
    diplomacy_seal:   { id: 'diplomacy_seal',   name: 'Đóng Ấn Ngọc Hiệp Ước',          url: './assets/audio/sfx/sfx_diplomacy_seal.mp3' },
    ultimatum_thunder:{ id: 'ultimatum_thunder',name: 'Sấm Rền Tối Hậu Thư',            url: './assets/audio/sfx/sfx_ultimatum_thunder.mp3' },
    formation_shift:  { id: 'formation_shift',  name: 'Lệnh Kỳ Chuyển Trận Pháp',       url: './assets/audio/sfx/sfx_formation_shift.mp3' },
    victory_fanfare:  { id: 'victory_fanfare',  name: 'Kèn Khải Hoàn Chiến Thắng',      url: './assets/audio/sfx/sfx_victory_fanfare.mp3' }
  };

  const BATTLEFIELD_AMBIENTS_4_V102 = {
    beimang_blizzard: {
      id: 'beimang_blizzard',
      name: 'Gió Tuyết Tuyết Nguyên Bắc Mãng',
      terrain: 'snow',
      url: './assets/audio/ambient/amb_beimang_blizzard.mp3'
    },
    guangling_river: {
      id: 'guangling_river',
      name: 'Sóng Nước Sông Quảng Lăng',
      terrain: 'river',
      url: './assets/audio/ambient/amb_guangling_river.mp3'
    },
    night_forest_wind: {
      id: 'night_forest_wind',
      name: 'Gió Rừng Đêm Dạ Chiến',
      terrain: 'night_forest',
      url: './assets/audio/ambient/amb_night_forest_wind.mp3'
    },
    wudicheng_coast: {
      id: 'wudicheng_coast',
      name: 'Sóng Biển Võ Đế Thành',
      terrain: 'coast',
      url: './assets/audio/ambient/amb_wudicheng_coast.mp3'
    }
  };

  const PRESETS_5CH_V102 = {
    cinematic:   { master: 0.90, bgm: 0.60, voice: 1.00, sfx: 0.85, ambient: 0.55 },
    war_room:    { master: 0.85, bgm: 0.45, voice: 0.95, sfx: 0.95, ambient: 0.65 },
    night_quiet: { master: 0.55, bgm: 0.35, voice: 0.80, sfx: 0.50, ambient: 0.35 },
    voice_focus: { master: 0.90, bgm: 0.25, voice: 1.00, sfx: 0.60, ambient: 0.25 }
  };

  const state = {
    mounted: false,
    channels: {
      master:  { volume: 0.90, muted: false },
      bgm:     { volume: 0.60, muted: false },
      voice:   { volume: 1.00, muted: false },
      sfx:     { volume: 0.85, muted: false },
      ambient: { volume: 0.55, muted: false }
    },
    activePreset: 'cinematic',
    activeAmbientId: null,
    duckingActive: false,
    lastSfxPlayed: null,
    lastVoicePlayed: null
  };

  function clamp01(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return 0.5;
    return Math.max(0, Math.min(1, Number(n.toFixed(2))));
  }

  function loadPersisted() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d.channels) {
        Object.keys(state.channels).forEach((ch) => {
          if (d.channels[ch]) {
            state.channels[ch].volume = clamp01(d.channels[ch].volume);
            state.channels[ch].muted = Boolean(d.channels[ch].muted);
          }
        });
      }
      if (d.activePreset && PRESETS_5CH_V102[d.activePreset]) state.activePreset = d.activePreset;
    } catch (_) {
      // ignore storage errors
    }
  }

  function savePersisted() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        channels: state.channels,
        activePreset: state.activePreset
      }));
    } catch (_) {
      // ignore storage errors
    }
  }

  function setChannelVolume(channel, vol) {
    if (!state.channels[channel]) return { ok: false, reason: 'INVALID_CHANNEL' };
    state.channels[channel].volume = clamp01(vol);
    savePersisted();
    return { ok: true, channel, volume: state.channels[channel].volume };
  }

  function toggleChannelMute(channel) {
    if (!state.channels[channel]) return { ok: false, reason: 'INVALID_CHANNEL' };
    state.channels[channel].muted = !state.channels[channel].muted;
    savePersisted();
    return { ok: true, channel, muted: state.channels[channel].muted };
  }

  function applyPreset(presetId) {
    const p = PRESETS_5CH_V102[presetId];
    if (!p) return { ok: false, reason: 'INVALID_PRESET' };
    Object.keys(p).forEach((ch) => {
      state.channels[ch].volume = p[ch];
      state.channels[ch].muted = false;
    });
    state.activePreset = presetId;
    savePersisted();
    return { ok: true, presetId, channels: state.channels };
  }

  function getEffectiveVolume(channel) {
    if (!state.channels[channel]) return 0;
    if (state.channels.master.muted || state.channels[channel].muted) return 0;
    const duckMult = (state.duckingActive && (channel === 'bgm' || channel === 'ambient')) ? 0.35 : 1.0;
    return Number((state.channels.master.volume * state.channels[channel].volume * duckMult).toFixed(3));
  }

  function selectAmbientForBattlefield(ctx = {}) {
    if (ctx.isNight || ctx.terrain === 'night_forest') return BATTLEFIELD_AMBIENTS_4_V102.night_forest_wind;
    if (ctx.terrain === 'river' || ctx.region === 'quang_lang') return BATTLEFIELD_AMBIENTS_4_V102.guangling_river;
    if (ctx.terrain === 'coast' || ctx.region === 'vo_de_thanh') return BATTLEFIELD_AMBIENTS_4_V102.wudicheng_coast;
    return BATTLEFIELD_AMBIENTS_4_V102.beimang_blizzard;
  }

  function playAmbient(ambientIdOrCtx) {
    const amb = typeof ambientIdOrCtx === 'string'
      ? BATTLEFIELD_AMBIENTS_4_V102[ambientIdOrCtx]
      : selectAmbientForBattlefield(ambientIdOrCtx || {});
    if (!amb) return { ok: false, reason: 'INVALID_AMBIENT' };
    state.activeAmbientId = amb.id;
    return { ok: true, ambient: amb, effectiveVolume: getEffectiveVolume('ambient') };
  }

  function playSfxV102(sfxId) {
    const sfx = NEW_SFX_10_V102[sfxId];
    if (!sfx) return { ok: false, reason: 'INVALID_SFX' };
    state.lastSfxPlayed = sfx.id;
    return { ok: true, sfx, effectiveVolume: getEffectiveVolume('sfx') };
  }

  function playHeroVoiceV102(heroId) {
    const v = NEW_HERO_VOICES_8_V102[heroId];
    if (!v) return { ok: false, reason: 'VOICE_NOT_IN_V102' };
    state.lastVoicePlayed = v.id;
    state.duckingActive = true;
    const res = {
      ok: true,
      voice: v,
      effectiveVolume: getEffectiveVolume('voice'),
      bgmDuckedVolume: getEffectiveVolume('bgm'),
      ambientDuckedVolume: getEffectiveVolume('ambient')
    };
    state.duckingActive = false;
    return res;
  }

  function mount() {
    if (state.mounted) return { ok: true, alreadyMounted: true };
    loadPersisted();
    state.mounted = true;
    return {
      ok: true,
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      newVoicesCount: Object.keys(NEW_HERO_VOICES_8_V102).length,
      totalHeroVoices: 30,
      newSfxCount: Object.keys(NEW_SFX_10_V102).length,
      totalSfx: 20,
      ambientCount: Object.keys(BATTLEFIELD_AMBIENTS_4_V102).length
    };
  }

  function getTelemetry() {
    return {
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      mounted: state.mounted,
      channelsCount: Object.keys(state.channels).length,
      activePreset: state.activePreset,
      newVoicesV102: Object.keys(NEW_HERO_VOICES_8_V102).length,
      totalHeroVoices: 30,
      newSfxV102: Object.keys(NEW_SFX_10_V102).length,
      totalSfx: 20,
      totalAmbients: Object.keys(BATTLEFIELD_AMBIENTS_4_V102).length,
      activeAmbientId: state.activeAmbientId
    };
  }

  const api = {
    VERSION,
    MICRO_ALLOWED,
    NEW_HERO_VOICES_8_V102,
    NEW_SFX_10_V102,
    BATTLEFIELD_AMBIENTS_4_V102,
    PRESETS_5CH_V102,
    mount,
    setChannelVolume,
    toggleChannelMute,
    applyPreset,
    getEffectiveVolume,
    selectAmbientForBattlefield,
    playAmbient,
    playSfxV102,
    playHeroVoiceV102,
    getTelemetry
  };

  if (typeof window !== 'undefined') {
    window.TW3KAudioExpansionV102 = api;
  }

  return api;
})();
