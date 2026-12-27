    const SoundFX = {
      ctx: null,
      muted: false,
      init() {
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (AudioCtx) this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      },
      playDrum() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(115, now);
        osc.frequency.exponentialRampToValueAtTime(38, now + 0.28);
        gain.gain.setValueAtTime(0.32, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.34);
      },
      playClash() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(620, now);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.14);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.18);
      },
      playHorn() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(196, now);
        osc.frequency.linearRampToValueAtTime(146.8, now + 0.45);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.52);
      },
      playSkill() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(330, now);
        osc.frequency.exponentialRampToValueAtTime(660, now + 0.18);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.3);
      },
      playSiegeDrum() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const beats = [
          { t: 0.00, f0: 112, f1: 38, vol: 0.34 },
          { t: 0.22, f0: 98,  f1: 34, vol: 0.30 },
          { t: 0.44, f0: 128, f1: 32, vol: 0.40 }
        ];
        beats.forEach(b => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(b.f0, now + b.t);
          osc.frequency.exponentialRampToValueAtTime(b.f1, now + b.t + 0.30);
          gain.gain.setValueAtTime(b.vol, now + b.t);
          gain.gain.exponentialRampToValueAtTime(0.001, now + b.t + 0.34);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now + b.t);
          osc.stop(now + b.t + 0.36);
        });
      },
      playReinforcementHorn() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(680, now);
        filter.connect(this.ctx.destination);
        [[196, 293.66, 392, 0.14], [293.66, 440, 587.33, 0.07]].forEach(([f1, f2, f3, peak]) => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f1, now);
          osc.frequency.linearRampToValueAtTime(f2, now + 0.35);
          osc.frequency.linearRampToValueAtTime(f3, now + 0.95);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(peak, now + 0.12);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
          osc.connect(gain);
          gain.connect(filter);
          osc.start(now);
          osc.stop(now + 1.18);
        });
      },
      playSwordClash() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        [0.0, 0.15, 0.31].forEach((offset, idx) => {
          const t = now + offset;
          [2420 + idx * 140, 3780 - idx * 110, 5140].forEach((freq, fi) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = fi === 0 ? 'square' : 'triangle';
            osc.frequency.setValueAtTime(freq, t);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t + 0.16);
            gain.gain.setValueAtTime(fi === 0 ? 0.09 : 0.05, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + 0.19);
          });
        });
      },
      SEASON_SCALES: {
        spring: { tempo: 740, cutoff: 1850, notes: [293.66, 329.63, 369.99, 440.00, 493.88, 587.33, 493.88, 440.00, 369.99, 329.63, 293.66, 440.00] },
        summer: { tempo: 620, cutoff: 2100, notes: [392.00, 440.00, 493.88, 587.33, 659.25, 587.33, 493.88, 440.00, 392.00, 493.88, 587.33, 440.00] },
        autumn: { tempo: 860, cutoff: 1350, notes: [220.00, 261.63, 293.66, 329.63, 392.00, 329.63, 293.66, 261.63, 220.00, 196.00, 220.00, 293.66] },
        winter: { tempo: 960, cutoff: 980,  notes: [164.81, 196.00, 220.00, 246.94, 293.66, 246.94, 220.00, 196.00, 164.81, 146.83, 164.81, 220.00] }
      },
      currentSeason: 'spring',
      bgmPlaying: false,
      bgmTimer: null,
      bgmStep: 0,
      setSeasonTheme(seasonId) {
        const next = this.SEASON_SCALES[seasonId] ? seasonId : 'spring';
        if (this.currentSeason === next) return;
        this.currentSeason = next;
        if (this.bgmPlaying) {
          if (this.bgmTimer) clearInterval(this.bgmTimer);
          this.startBgmLoop();
        }
      },
      startBgmLoop() {
        const cfg = this.SEASON_SCALES[this.currentSeason] || this.SEASON_SCALES.spring;
        const playNote = () => {
          if (!this.bgmPlaying || this.muted || !this.ctx) return;
          const curCfg = this.SEASON_SCALES[this.currentSeason] || this.SEASON_SCALES.spring;
          const now = this.ctx.currentTime;
          const freq = curCfg.notes[this.bgmStep % curCfg.notes.length];
          this.bgmStep++;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          const filter = this.ctx.createBiquadFilter();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(curCfg.cutoff, now);
          filter.frequency.exponentialRampToValueAtTime(320, now + 0.85);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.065, now + 0.025);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.96);
        };
        playNote();
        this.bgmTimer = setInterval(playNote, cfg.tempo);
      },
      toggleBgm() {
        if (this.bgmPlaying) {
          this.bgmPlaying = false;
          if (this.bgmTimer) clearInterval(this.bgmTimer);
          this.bgmTimer = null;
          return false;
        }
        this.init();
        this.bgmPlaying = true;
        this.startBgmLoop();
        return true;
      }
    };

    // Procedural Ink-Wash SVG Portraits for all Tuyết Trung Generals
    // Phase 45: Multi-Layer Hero SVG Portraits (Wu Xing Frame, Signature Weapons & Nhất Phẩm Tứ Cảnh Aura)
    function getGeneralPortraitSVG(genId, size = 56) {
      const g = GENERALS[genId] || GENERALS.none;
      const isBM = g.faction === 'BM';
      const isLD = g.faction === 'LD';
      const isTS = g.faction === 'TS';
      const bg = isBM ? '#dde5ee' : isLD ? '#f6ebd4' : isTS ? '#efe5f8' : '#f3e9d2';
      const ink = isBM ? '#172554' : isLD ? '#451a03' : isTS ? '#3b0764' : '#1c1917';
      const elem = (typeof getGeneralElement === 'function' && genId && genId !== 'none') ? getGeneralElement(genId) : { id: 'earth', color: '#b47b09' };
      const wxColors = { fire: '#c53024', wood: '#23704b', water: '#1d4ed8', earth: '#b47b09', metal: '#6b21a8' };
      const wxColor = wxColors[elem.id] || (g.activeSkill ? g.activeSkill.color : '#b47b09');
      const accent = g.activeSkill ? g.activeSkill.color : wxColor;
      const realmLvl = (typeof Campaign !== 'undefined' && Campaign.generalRealms && Campaign.generalRealms[genId]) ? Campaign.generalRealms[genId] : 0;

      const sealChar = {
        tran_chi_bao: '白', vien_ta_tong: '騎', tru_loc_son: '虎', tu_phuong_nien: '北',
        te_duong_quoc: '壁', thac_bat_bo_tat: '神', dong_trac: '帥', ho_lac_khoi: '狼',
        ly_thuan_cuong: '劍', dang_thai_a: '桃', tu_yen_binh: '槍',
        co_kiem_duong: '聖', han_dieu_tu: '貓', tao_truong_khanh: '儒', khuong_ne: '楚', none: '兵'
      }[genId] || '兵';

      // Nhất Phẩm Tứ Cảnh Aura Ring
      let realmAura = '';
      if (realmLvl >= 4) {
        realmAura = `<circle cx="32" cy="30" r="27" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="4 2"/><circle cx="32" cy="30" r="23" fill="none" stroke="#dc2626" stroke-width="1.2" opacity="0.7"/>`;
      } else if (realmLvl === 3) {
        realmAura = `<circle cx="32" cy="30" r="26" fill="none" stroke="#eab308" stroke-width="1.6" stroke-dasharray="5 3"/>`;
      } else if (realmLvl === 2) {
        realmAura = `<circle cx="32" cy="30" r="25" fill="none" stroke="#0ea5e9" stroke-width="1.4" opacity="0.75"/>`;
      } else if (realmLvl === 1) {
        realmAura = `<circle cx="32" cy="30" r="25" fill="none" stroke="#b45309" stroke-width="1.2" opacity="0.55"/>`;
      }

      // Signature Weapons & Costumes (15+ Tuyết Trung Heroes)
      let motif = '';
      if (genId === 'ly_thuan_cuong') {
        motif = `<path d="M48 8 Q58 30 46 56" fill="none" stroke="#0284c7" stroke-width="2.6" stroke-linecap="round"/><path d="M52 10 L56 54" stroke="#38bdf8" stroke-width="1.5" opacity="0.8"/><path d="M12 46 Q32 34 52 46" fill="#475569" opacity="0.9"/><path d="M23 34 Q32 43 41 34" stroke="#e2e8f0" stroke-width="2.6" fill="none"/>`;
      } else if (genId === 'dang_thai_a') {
        motif = `<path d="M10 22 Q20 12 28 18" stroke="#9d174d" stroke-width="2" fill="none"/><circle cx="14" cy="18" r="3" fill="#ec4899"/><circle cx="21" cy="13" r="2.5" fill="#f472b6"/><circle cx="26" cy="18" r="2" fill="#fbcfe8"/><path d="M47 12 L51 44 M52 14 L56 46" stroke="#be185d" stroke-width="1.8" stroke-linecap="round"/>`;
      } else if (genId === 'tu_phuong_nien') {
        motif = `<path d="M11 12 L19 54 M53 12 L45 54" stroke="#d97706" stroke-width="2.4" stroke-linecap="round"/><path d="M20 14 Q32 6 44 14" stroke="#9b1c1c" stroke-width="3.2" fill="none"/><circle cx="32" cy="11" r="2.2" fill="#f59e0b"/>`;
      } else if (genId === 'tran_chi_bao') {
        motif = `<path d="M12 54 L52 10" stroke="#0284c7" stroke-width="2.6" stroke-linecap="round"/><polygon points="52,10 46,12 50,16" fill="#e0f2fe"/><path d="M15 44 Q32 36 49 44 L51 64 L13 64 Z" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.2"/>`;
      } else if (genId === 'thac_bat_bo_tat') {
        motif = `<path d="M19 17 L32 6 L45 17 Z" fill="#d97706" stroke="#78350f" stroke-width="1"/><circle cx="32" cy="30" r="23" stroke="#1d4ed8" stroke-width="1.8" stroke-dasharray="3 3" fill="none"/><path d="M10 52 L22 36 M54 52 L42 36" stroke="#b45309" stroke-width="2"/>`;
      } else if (genId === 'te_duong_quoc') {
        motif = `<rect x="44" y="24" width="14" height="30" rx="3" fill="#475569" stroke="#d97706" stroke-width="1.8"/><line x1="51" y1="27" x2="51" y2="51" stroke="#fbbf24" stroke-width="1.3"/>`;
      } else if (genId === 'vien_ta_tong') {
        motif = `<path d="M46 10 Q56 26 48 52" fill="none" stroke="#9b1c1c" stroke-width="3" stroke-linecap="round"/><path d="M18 18 L32 10 L46 18" stroke="#44403c" stroke-width="2.4" fill="none"/>`;
      } else if (genId === 'tu_yen_binh') {
        motif = `<line x1="50" y1="8" x2="50" y2="58" stroke="#475569" stroke-width="2.2"/><polygon points="50,6 46,16 54,16" fill="#e2e8f0" stroke="#334155" stroke-width="0.8"/>`;
      } else if (genId === 'tao_truong_khanh') {
        motif = `<rect x="20" y="10" width="24" height="7" rx="2" fill="#581c87"/><path d="M12 52 Q32 42 52 52" stroke="#9333ea" stroke-width="2.5" fill="none"/>`;
      } else if (genId === 'han_dieu_tu') {
        motif = `<path d="M10 18 Q24 30 14 48 M54 18 Q40 30 50 48" stroke="#dc2626" stroke-width="1.6" fill="none" opacity="0.85"/>`;
      } else if (genId === 'co_kiem_duong') {
        motif = `<path d="M12 52 L28 14 M52 52 L36 14" stroke="#b45309" stroke-width="2.2" stroke-linecap="round"/>`;
      } else if (genId === 'khuong_ne') {
        motif = `<circle cx="42" cy="18" r="3" fill="#10b981"/><path d="M44 16 L54 10" stroke="#fbbf24" stroke-width="1.6"/><path d="M12 52 L48 16" stroke="#7e22ce" stroke-width="1.8" opacity="0.7"/>`;
      } else {
        motif = `<path d="M14 52 L48 16" stroke="${accent}" stroke-width="2" opacity="0.6"/>`;
      }

      return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" data-wx="${elem.id}" class="rounded-lg shrink-0 shadow-sm" style="border:1.5px solid ${wxColor};" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="pg_${genId}_${size}" cx="50%" cy="40%" r="65%">
            <stop offset="0%" stop-color="${bg}"/>
            <stop offset="100%" stop-color="${wxColor}" stop-opacity="0.22"/>
          </radialGradient>
        </defs>
        <rect width="64" height="64" fill="url(#pg_${genId}_${size})"/>
        <circle cx="32" cy="30" r="24" fill="${wxColor}" opacity="0.11"/>
        ${realmAura}
        ${motif}
        <path d="M14 64 C16 47 22 42 32 42 C42 42 48 47 50 64 Z" fill="${ink}"/>
        <path d="M24 43 L32 52 L40 43" fill="none" stroke="${wxColor}" stroke-width="2.4"/>
        <circle cx="32" cy="27" r="10.5" fill="#f5e6d3" stroke="${ink}" stroke-width="1.5"/>
        <path d="M21 25 C22 15 42 15 43 25 C39 20 25 20 21 25 Z" fill="${ink}"/>
        <path d="M27 27 L30 27 M34 27 L37 27" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M29 32 Q32 34 35 32" stroke="${ink}" stroke-width="1.3" fill="none"/>
        <rect x="4" y="4" width="14" height="14" rx="2" fill="#9b1c1c" stroke="#fde68a" stroke-width="0.7"/>
        <text x="11" y="14" text-anchor="middle" fill="#fef3c7" font-size="9" font-family="serif" font-weight="bold">${sealChar}</text>
        <circle cx="57" cy="7" r="3.5" fill="${wxColor}" stroke="#faf6ed" stroke-width="1"/>
        <rect x="0" y="61" width="64" height="3" fill="${wxColor}"/>
      </svg>`;
    }

    // =========================================================================
    // 3. HEADLESS-CAPABLE BATTLE ENGINE (CORE LOGIC)
    // =========================================================================

    const FIELD_W = 1000;
    const FIELD_H = 600;
    const DEPLOY_MAX_X = 360;

    function getTerrainAt(terrains, x, y) {
      if (!terrains) return null;
      for (const t of terrains) {
        if (t.type === 'wall' || t.type === 'gate') {
          if (t.type === 'wall' && t.breached) continue;
          const hw = (t.w || 46) / 2;
          const hh = (t.h || 140) / 2;
          if (Math.abs(x - t.x) <= hw && Math.abs(y - t.y) <= hh) return t;
        } else {
          const nx = (x - t.x) / t.rx;
          const ny = (y - t.y) / t.ry;
          if (nx * nx + ny * ny <= 1) return t;
        }
      }
      return null;
    }

    function isPointInWall(terrains, x, y, pad = 10) {
      if (!terrains) return false;
      for (const t of terrains) {
        if (t.type !== 'wall' || t.breached) continue;
        const hw = (t.w || 46) / 2 + pad;
        const hh = (t.h || 140) / 2 + pad;
        if (Math.abs(x - t.x) <= hw && Math.abs(y - t.y) <= hh) return true;
      }
      return false;
    }

    // =========================================================================
    // PHASE 26: 6-TIER FATIGUE, PRE-BATTLE DEPLOYABLES & 3 GATE PASSES
    // =========================================================================
    const FATIGUE_TIERS = [
      { tier: 0, max: 0.15, name: 'Sung Mãn', color: 'text-emerald-700', speedMult: 1.00, atkMult: 1.00, chargeMult: 1.00 },
      { tier: 1, max: 0.32, name: 'Hoạt Động', color: 'text-teal-700', speedMult: 0.96, atkMult: 0.98, chargeMult: 0.95 },
      { tier: 2, max: 0.50, name: 'Hơi Mệt', color: 'text-amber-700', speedMult: 0.91, atkMult: 0.94, chargeMult: 0.88 },
      { tier: 3, max: 0.68, name: 'Mệt Mỏi', color: 'text-orange-700', speedMult: 0.85, atkMult: 0.90, chargeMult: 0.82 },
      { tier: 4, max: 0.85, name: 'Rất Mệt', color: 'text-red-700', speedMult: 0.78, atkMult: 0.86, chargeMult: 0.78 },
      { tier: 5, max: 9.99, name: 'Kiệt Sức', color: 'text-red-900 font-bold', speedMult: 0.72, atkMult: 0.82, chargeMult: 0.75 }
    ];

    function getFatigueTier(fatigueVal) {
      const f = Math.max(0, Math.min(1, fatigueVal || 0));
      for (const t of FATIGUE_TIERS) {
        if (f < t.max) return t;
      }
      return FATIGUE_TIERS[5];
    }

    const PRE_BATTLE_DEPLOYABLES = {
      none: { id: 'none', name: 'Không đặt bẫy', desc: 'Không triển khai bẫy tiền chiến.' },
      caltrops: { id: 'caltrops', name: 'Chông Sắt', x: FIELD_W * 0.48, y: FIELD_H * 0.50, r: 95, desc: 'Rải dọc trung tuyến: giảm 35% tốc độ & 30% lực xung kích của kỵ binh địch.' },
      stakes: { id: 'stakes', name: 'Cọc Gỗ Cự Mã', x: FIELD_W * 0.38, y: FIELD_H * 0.50, r: 90, desc: 'Dựng trước chiến tuyến: phản 140 sát thương tức thì cho địch xung kích & +25% chống kỵ.' },
      oil_slick: { id: 'oil_slick', name: 'Vũng Dầu Hỏa Công', x: FIELD_W * 0.50, y: FIELD_H * 0.50, r: 85, desc: 'Tự kích hỏa khi địch tiến vào trung tuyến: tạo 2 đám cháy lan đốt máu, sĩ khí & thể lực.' }
    };

    const GATE_PASSES = {
      holokhau: {
        id: 'holokhau',
        name: 'Hồ Lô Khẩu',
        badge: 'Ải Khẩu U Châu',
        wallLvl: 3,
        defBonus: 0.35,
        siegeMaxTurns: 5,
        ambushBonus: 20,
        lore: 'Tuyến phòng ngự U Châu 3 thành 6 quan — yết hầu chôn vùi 30 vạn quân Bắc Mãng.'
      },
      hodauthanh: {
        id: 'hodauthanh',
        name: 'Hổ Đầu Thành',
        badge: 'Ải Khẩu Tây Bắc',
        wallLvl: 3,
        defBonus: 0.40,
        siegeMaxTurns: 6,
        ambushBonus: 10,
        lore: 'Tây Bắc đệ nhất hùng trấn của Lưu Ký Nô — kho lương tích trữ chịu vây tới 6 lượt.'
      },
      hoaiduongquan: {
        id: 'hoaiduongquan',
        name: 'Hoài Dương Quan',
        badge: 'Ải Khẩu Sườn Cự Bắc',
        wallLvl: 3,
        defBonus: 0.30,
        siegeMaxTurns: 5,
        ambushBonus: 15,
        lore: 'Cửa ải hộ vệ sườn Cự Bắc Thành do Chử Lộc Sơn tử thủ, chặn đường tiếp viện trung tuyến.'
      }
    };

    const CITY_GATE_PASS_MAP = {
      holokhau: 'holokhau',
      culoc: 'hodauthanh',
      bachando: 'hodauthanh',
      donhoang: 'hoaiduongquan',
      hautuy: 'hoaiduongquan'
    };

    // =========================================================================
    // PHASE 27: 5-TIER TAXATION, NOBLE TITLES & GENERAL SALARIES, CAPTIVES
    // =========================================================================
    const TAX_TIERS = [
      { level: 0, name: 'Miễn Thuế (0%)', taxMult: 0.00, foodMult: 1.15, poDelta: 10, desc: '0% Thuế, +10 Dân Tâm/lượt, +15% Quân Lương' },
      { level: 1, name: 'Thuế Nhẹ (75%)', taxMult: 0.75, foodMult: 1.05, poDelta: 5, desc: '-25% Thuế, +5 Dân Tâm/lượt, +5% Quân Lương' },
      { level: 2, name: 'Thuế Chuẩn (100%)', taxMult: 1.00, foodMult: 1.00, poDelta: 0, desc: 'Thuế chuẩn, Dân Tâm ổn định' },
      { level: 3, name: 'Thuế Nặng (130%)', taxMult: 1.30, foodMult: 0.95, poDelta: -6, desc: '+30% Thuế, -6 Dân Tâm/lượt, -5% Quân Lương' },
      { level: 4, name: 'Sưu Cao (165%)', taxMult: 1.65, foodMult: 0.88, poDelta: -14, desc: '+65% Thuế, -14 Dân Tâm/lượt (nguy cơ Dân Biến)' }
    ];

    const NOBLE_TITLES = {
      none: { id: 'none', name: 'Vô Tước', salary: 0, satBonus: 0, cost: 0, cmdBonus: 0, badgeCls: 'bg-stone-200 text-stone-700 border-stone-300' },
      huyen_nam: { id: 'huyen_nam', name: 'Huyện Nam', salary: 20, satBonus: 8, cost: 80, cmdBonus: 2, badgeCls: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
      quan_hau: { id: 'quan_hau', name: 'Quận Hầu', salary: 45, satBonus: 16, cost: 160, cmdBonus: 4, badgeCls: 'bg-sky-100 text-sky-800 border-sky-300' },
      quoc_cong: { id: 'quoc_cong', name: 'Quốc Công', salary: 80, satBonus: 25, cost: 280, cmdBonus: 6, badgeCls: 'bg-purple-100 text-purple-900 border-purple-300' },
      di_tinh_vuong: { id: 'di_tinh_vuong', name: 'Dị Tính Vương', salary: 120, satBonus: 35, cost: 420, cmdBonus: 9, badgeCls: 'bg-amber-100 text-amber-900 border-amber-400' }
    };

    // =========================================================================
    // PHASE 28: FULL TW:3K DIPLOMACY — 3-TIER ALLIANCE, PER-TURN DEALS, ULTIMATUM
    // =========================================================================
    // Phase 34: Mưu Kế Triều Chính (Cao Cao Schemes — Kinh Thành Bạch Y Án: Nguyên Bản Khê, Hàn Điêu Tự, Liễu Hao Sư)
    const COURT_SCHEMES = [
      { id: 'khai_kho_chan_tai', name: 'Mở Kho Chẩn Tai', type: 'self', cost: 0, gainPts: 20, desc: 'Tự thân: -180 Bạc & -10% tăng dân 3L → +20 Mưu Lược & +12 Trị An toàn thành.' },
      { id: 'giam_bong_quan_lai', name: 'Cắt Bổng Quan Lại', type: 'self', cost: 0, gainPts: 25, desc: 'Tự thân: -10 Hài Lòng toàn tướng → +25 Mưu Lược & +160 Bạc quốc khố.' },
      { id: 'lieu_hao_su_chan_cua', name: 'Liễu Hao Sư Trấn Cửa', type: 'self', cost: 20, gainPts: 0, desc: 'Thủ thành 3L: +25% phòng thủ tường thành & +15 Sĩ Khí bảo vệ kinh đô.' },
      { id: 'nguyen_ban_khe_am_sat', name: 'Nguyên Bản Khê Mật Lệnh', type: 'enemy', cost: 25, gainPts: 0, desc: 'Địch: -20 Trị An thành địch & phá rối thu thuế trong 3 lượt.' },
      { id: 'han_dieu_tu_phong_toa', name: 'Hàn Điêu Tự Phong Tỏa', type: 'enemy', cost: 30, gainPts: 0, desc: 'Địch: cắt -35 Quân Lương & hao -15% quân số toàn quân đoàn địch.' },
      { id: 'pha_kho_luong_dich', name: 'Hỏa Thiêu Kho Lương', type: 'enemy', cost: 30, gainPts: 0, desc: 'Địch: đốt kho lương quân địch mạnh nhất (-45 Quân Lương & -18% HP).' },
      { id: 'ly_gian_dong_minh', name: 'Ly Gián Chư Hầu', type: 'enemy', cost: 35, gainPts: 0, desc: 'Địch: tuyên chiến/phá liên kết, +10 Thiên Tử Uy Nghi & +8 Uy Tín.' },
      { id: 'tuong_ke_tuu_ke', name: 'Bạch Y Án: Tương Kế Tựu Kế', type: 'enemy', cost: 45, gainPts: 0, desc: 'Đỉnh cao: đoạt +180 Bạc, +18 Mạng Lưới mọi Nội Gián & gây hoảng loạn địch trận tới.' }
    ];

    // Phase 36: Quận–Huyện Chia Cắt (Cự Bắc Thành Tứ Môn & Hậu Cần Tây Bắc) & Đồn Binh Đội Trưởng (Captain Retinues)
    const COUNTY_PRESETS = {
      culoc: [
        { id: 'culoc_bacmon', name: 'Bắc Môn Quân Khố', type: 'armory', yieldVal: 60, jubeiGate: true },
        { id: 'culoc_taymon', name: 'Tây Môn Lương Trạm', type: 'grain', yieldVal: 75, jubeiGate: true }
      ],
      luuchau: [
        { id: 'luuchau_chulocson', name: 'Huyện Chử Lộc Sơn Tiếp Vận', type: 'grain', yieldVal: 80, jubeiGate: true },
        { id: 'luuchau_luukyno', name: 'Huyện Lưu Ký Nô Quân Nhu', type: 'gold', yieldVal: 65, jubeiGate: true }
      ],
      langchau: [
        { id: 'langchau_thanhchau', name: 'Huyện Thanh Châu Nông Điền', type: 'grain', yieldVal: 70 },
        { id: 'langchau_matruong', name: 'Huyện Độc Cô Mã Trường', type: 'horse', yieldVal: 60 }
      ],
      holokhau: [
        { id: 'holo_hodau', name: 'Huyện Hổ Đầu Thạch Khoáng', type: 'gold', yieldVal: 65 }
      ],
      thaian: [
        { id: 'thaian_hoaiduong', name: 'Huyện Hoài Dương Quan Thuế Trạm', type: 'gold', yieldVal: 75 },
        { id: 'thaian_nammon', name: 'Huyện Nam Môn Lương Kho', type: 'grain', yieldVal: 70 }
      ]
    };

    const CAPTAIN_RETINUES = [
      { id: 'don_binh_bo', unitType: 'infantry', name: 'Đồn Binh Bộ Giáp (Đội Trưởng)', cost: 110, food: 50, upkeep: 18 },
      { id: 'don_binh_cung', unitType: 'archer', name: 'Đồn Binh Cung Thủ (Đội Trưởng)', cost: 115, food: 50, upkeep: 18 },
      { id: 'don_binh_ky', unitType: 'heavy_cav', name: 'Đồn Binh Khinh Kỵ (Đội Trưởng)', cost: 130, food: 60, upkeep: 22 }
    ];

    // Phase 37: Thủy Lộ Quảng Lăng Giang (Navigable Rivers & Embark/Disembark Crossings)
    const RIVER_ROUTES = [
      // 13-city maps (Cự Lộc Độ / Lương Mãng)
      ['langchau', 'taythuc'],
      ['taythuc', 'taysocodo'],
      ['luuchau', 'taysocodo'],
      ['taysocodo', 'dongviet'],
      ['dongviet', 'thaian'],
      // 20-city map (Xuân Thu Cửu Quốc — Quảng Lăng Giang & Kiếm Các – Tây Thục)
      ['thanhdo', 'kiemcac'],
      ['kiemcac', 'taysocodo'],
      ['taysocodo', 'kimlang'],
      ['kimlang', 'quanglang'],
      ['quanglang', 'dongvietdo'],
      ['namduongdo', 'coike'],
      ['coike', 'quanglang'],
      ['thaian', 'kimlang']
    ];

    // Phase 38: Mạng Lưới Du Hiệp — Tam Tiến Tam Xuất Du Lịch Giang Hồ (Ôn Hoa, Lư Bạch Hiệt, Từ Yển Binh, Hiên Viên Huy Sơn, Hồng Tẩy Tượng)
    const BANDIT_NETWORK_NODES = [
      { id: 'on_hoa_moc_kiem', name: 'Ôn Hoa — Mộc Kiếm Du Hiệp', cost: 130, desc: '+15% chiến lợi phẩm cướp bóc & +10 Điểm Mưu Lược.' },
      { id: 'lu_bach_hiet_thuong', name: 'Lư Bạch Hiệt — Bạch Y Thương Tiên', cost: 160, desc: '+12% sát thương chống Kỵ & +15 Danh Vọng Đánh Thuê.' },
      { id: 'tu_yen_binh_hong_giap', name: 'Từ Yển Binh — Hồng Giáp Vô Địch', cost: 190, desc: '+18% hồi phục quân số sau trận & +10% phòng thủ.' },
      { id: 'hien_vien_huy_son', name: 'Hiên Viên Huy Sơn — Đại Tuyết Bình', cost: 220, desc: '+15 Long Khí, +12% Công toàn quân & mở mạng lưới cướp kho.' },
      { id: 'hong_tay_tuong_vo_dang', name: 'Hồng Tẩy Tượng — Võ Đang 500 Năm', cost: 250, desc: '+20 ảnh hưởng Võ Đang, +15 Sĩ Khí & giảm hao lương mùa đông.' }
    ];

    // Phase 39: Quy Phục Bộ Tộc Tây Vực (Lạn Đà Sơn & Đề Binh Sơn), Chiến Ý (0-10) & Đồng Hồ Vận Mệnh
    const WESTERN_TRIBES = [
      { id: 'lan_da_tang_binh', name: 'Tăng Binh Lạn Đà Sơn', cost: 150, goldPerTurn: 45, foodPerTurn: 0, desc: '+45 Bạc/lượt, +10 Lạn Đà (Đánh đổi: -5 Uy Nghi Ly Dương).' },
      { id: 'luc_chau_bo_tat', name: 'Lục Châu Bồ Tát — Tượng Kỵ', cost: 180, goldPerTurn: 80, foodPerTurn: 0, desc: '+80 Bạc/lượt & +15% Xung Kích (Đánh đổi: -5 Uy Nghi Ly Dương).' },
      { id: 'thien_son_thiet_ky', name: 'Thiên Sơn Du Mục Bộ', cost: 160, goldPerTurn: 0, foodPerTurn: 90, desc: '+90 Lương/lượt & +10% hành quân (Đánh đổi: -5 Uy Nghi Ly Dương).' },
      { id: 'de_binh_son_kiem', name: 'Đề Binh Sơn (Đệ Ngũ Lạc)', cost: 210, goldPerTurn: 70, foodPerTurn: 40, desc: '+70 Bạc/+40 Lương/lượt & +15 Uy Danh (Đánh đổi: -5 Uy Nghi).' }
    ];

    const RECKLESS_MISSIONS = [
      { id: 'quy_phuc_bo_toc', name: 'Hàng Phục Bộ Tộc Tây Vực', luckGain: 20, desc: 'Quy phục tối thiểu 1 Bộ Tộc Tây Vực/Đề Binh Sơn → +20 Vận Mệnh & +120 Bạc.' },
      { id: 'chien_y_thang_hoa', name: 'Thác Bạt Chiến Ý Đỉnh Cao', luckGain: 22, desc: 'Đạt Chiến Ý ≥ 6/10 → +22 Vận Mệnh & +120 Bạc.' },
      { id: 'du_hiep_nhi_moc', name: 'Du Lịch Giang Hồ Tụ Nghĩa', luckGain: 18, desc: 'Mở tối thiểu 2 mốc Mạng Lưới Du Hiệp → +18 Vận Mệnh & +120 Bạc.' },
      { id: 'kinh_te_vung_manh', name: 'Quốc Khố Sung Túc', luckGain: 18, desc: 'Nắm giữ tối thiểu 5 thành trì hoặc 1500 Bạc → +18 Vận Mệnh & +120 Bạc.' }
    ];

    // Phase 40: Tứ Đại Khuynh Hướng chữ U (Eight Princes: Spirit/Mind/Might/Wealth 0-250) & 3 Kết Cục Đại Tần / Khai Thiên Môn
    const FOUR_ALIGNMENTS = [
      { id: 'spirit', name: 'Đạo Tâm (Spirit)', opposite: 'wealth', color: 'text-emerald-800', bar: 'bg-emerald-600', desc: 'Tăng Dân Tâm, Sản Lượng Lương & Khí Vận (Đối cực: Tài Phú).' },
      { id: 'mind', name: 'Mưu Lược (Mind)', opposite: 'might', color: 'text-indigo-800', bar: 'bg-indigo-600', desc: 'Giảm Tham Nhũng, tăng hiệu lực Mưu Kế & Quốc Sách (Đối cực: Võ Đạo).' },
      { id: 'might', name: 'Võ Đạo (Might)', opposite: 'mind', color: 'text-red-800', bar: 'bg-red-700', desc: 'Tăng Sức Công Quân Đoàn & giảm Phí Duy Trì (Đối cực: Mưu Lược).' },
      { id: 'wealth', name: 'Tài Phú (Wealth)', opposite: 'spirit', color: 'text-amber-800', bar: 'bg-amber-600', desc: 'Tăng Thuế Thành Trì & Thu Nhập Thông Thương (Đối cực: Đạo Tâm).' }
    ];

    const ENDGAME_FINALES = [
      {
        id: 'khai_thien_mon',
        name: 'Khai Thiên Môn — Đặng Thái A Vấn Kiếm',
        title: 'Kiếm Đạo Khai Thiên',
        hero: 'Đặng Thái A',
        reqText: 'Võ Đạo ≥ 120 hoặc Đạo Tâm ≥ 120 hoặc nắm ≥ 6 thành',
        rewardText: '+150 Uy Danh, +25 Long Khí & Danh hiệu Kiếm Đạo Khai Thiên',
        desc: 'Đặng Thái A cưỡi lừa gãy cành đào, nhất kiếm chém nát Thiên Môn tại Cự Bắc, chặn tiên nhân hạ giới để nhân gian tự định giang sơn.'
      },
      {
        id: 'dai_tan_kiep_truoc',
        name: 'Đại Tần Kiếp Trước — Tạ Quan Ứng Nhập Thế',
        title: 'Đại Tần Tái Thế',
        hero: 'Tạ Quan Ứng',
        reqText: 'Mưu Lược ≥ 120 hoặc Tài Phú ≥ 120 hoặc giữ Ngọc Tỷ Đại Tần',
        rewardText: '+180 Uy Danh, +400 Bạc & Danh hiệu Đại Tần Tái Thế',
        desc: 'Tạ Quan Ứng nối lại mệnh mạch Đại Tần tám trăm năm, hợp nhất Cửu Châu, chấn hưng lễ pháp và định lại trật tự thiên hạ.'
      },
      {
        id: 'trieu_hoang_sao_pha_mach',
        name: 'Nhân Gian Vô Địch — Triệu Hoàng Sào Phá Long Mạch',
        title: 'Phá Mạch Nhân Hoàng',
        hero: 'Triệu Hoàng Sào',
        reqText: 'Đạo Tâm ≥ 110 hoặc Đồng Hồ Vận Mệnh ≥ 70',
        rewardText: '+160 Uy Danh, +300 Quân Lương & Danh hiệu Phá Mạch Nhân Hoàng',
        desc: 'Triệu Hoàng Sào cưỡi sen vàng dạo chơi nhân gian, bẻ gãy xiềng xích Long Mạch cũ, mở ra kỷ nguyên bình yên không còn chiến họa.'
      }
    ];

    const ALLIANCE_TIERS = [
      { tier: 1, name: 'Cấp 1: Hợp Tung', goldPerAlly: 60, foodPerAlly: 100, cost: 0, minTrust: 0, prestigeBonus: 0, desc: '+60 Bạc & +100 Lương / đồng minh' },
      { tier: 2, name: 'Cấp 2: Đồng Minh Quân Sự', goldPerAlly: 90, foodPerAlly: 140, cost: 250, minTrust: 65, prestigeBonus: 15, desc: '+90 Bạc, +140 Lương / đồng minh & +15 Uy Danh' },
      { tier: 3, name: 'Cấp 3: Đế Quốc Liên Bang', goldPerAlly: 130, foodPerAlly: 180, cost: 450, minTrust: 80, prestigeBonus: 35, desc: '+130 Bạc, +180 Lương / đồng minh & +35 Uy Danh' }
    ];

    // =========================================================================
    // PHASE 29: NHẤT PHẨM TỨ CẢNH, KHÍ VẬN CHUYỂN DỊCH & VŨ ĐẾ THÀNH
    // =========================================================================
    const MARTIAL_REALMS = [
      { id: 'kim_cang', rank: 0, name: 'Kim Cang Cảnh', minLv: 1, cost: 0, martialBonus: 0, atkMult: 1.00, moraleBonus: 0, badgeCls: 'bg-stone-200 text-stone-700 border-stone-300' },
      { id: 'chi_huyen', rank: 1, name: 'Chỉ Huyền Cảnh', minLv: 3, cost: 120, martialBonus: 4, atkMult: 1.04, moraleBonus: 4, badgeCls: 'bg-teal-100 text-teal-900 border-teal-300' },
      { id: 'thien_tuong', rank: 2, name: 'Thiên Tượng Cảnh', minLv: 5, cost: 240, martialBonus: 8, atkMult: 1.08, moraleBonus: 7, badgeCls: 'bg-indigo-100 text-indigo-900 border-indigo-300' },
      { id: 'luc_dia_than_tien', rank: 3, name: 'Lục Địa Thần Tiên', minLv: 8, cost: 420, martialBonus: 14, atkMult: 1.12, moraleBonus: 10, badgeCls: 'bg-amber-100 text-amber-900 border-amber-400' }
    ];

    const DRAGON_QI_TIERS = [
      { min: 0, max: 29, name: 'Khí Vận Suy Kiệt', taxMult: 0.95, foodMult: 1.00, moraleBonus: -3, color: 'text-red-700' },
      { min: 30, max: 59, name: 'Tiềm Ẩn', taxMult: 1.00, foodMult: 1.00, moraleBonus: 0, color: 'text-stone-700' },
      { min: 60, max: 84, name: 'Hưng Thịnh', taxMult: 1.08, foodMult: 1.04, moraleBonus: 4, color: 'text-emerald-700' },
      { min: 85, max: 100, name: 'Chân Long Quy Vị', taxMult: 1.15, foodMult: 1.10, moraleBonus: 8, color: 'text-amber-700 font-bold' }
    ];

    const WUDICHENG_TRIALS = [
      { stage: 0, name: 'Ải 1: Vu Tân Lang (Đệ Tử Vũ Đế Thành)', reqPower: 95, rewardQi: 8, rewardXp: 120, targetRealm: 'chi_huyen', desc: 'Thử kiếm ngoài tường thành Đông Hải — thắng đột phá Chỉ Huyền Cảnh & +8 Long Khí.' },
      { stage: 1, name: 'Ải 2: Hải Lãng Kiếm Trận', reqPower: 112, rewardQi: 12, rewardXp: 200, targetRealm: 'thien_tuong', desc: 'Phá trận kiếm ý trăm năm — thắng đột phá Thiên Tượng Cảnh & +12 Long Khí.' },
      { stage: 2, name: 'Ải 3: Vương Tiên Chi (Thiên Hạ Đệ Nhị)', reqPower: 128, rewardQi: 20, rewardXp: 320, targetRealm: 'luc_dia_than_tien', desc: 'Vấn kiếm Võ Đế Thành Chủ — thắng chứng đạo Lục Địa Thần Tiên, +20 Long Khí & đoạt Thần Binh!' }
    ];

    // =========================================================================
    // PHASE 30: TINH BINH NGUYÊN TÁC, THÍNH TRIỀU VÕ KHỐ & BINH PHÙ BỊ CƯỚP
    // =========================================================================
    const ELITE_REGIMENTS = {
      dai_tuyet_long_ky: {
        id: 'dai_tuyet_long_ky', faction: 'BL', baseType: 'heavy_cav', name: 'Đại Tuyết Long Kỵ',
        gold: 340, food: 150, countScale: 1.18, gambit: 'flank',
        desc: 'Bắc Lương đệ nhất thiết kỵ: 1.18x quân số, xung kích nghiền nát trung tuyến.'
      },
      co_kiem_tu_si: {
        id: 'co_kiem_tu_si', faction: 'LD', baseType: 'infantry', name: 'Cố Kiếm Đường Tử Sĩ',
        gold: 300, food: 130, countScale: 1.18, gambit: 'hold',
        desc: 'Cấm vệ tử sĩ Ly Dương: 1.18x quân số, giữ trận không lùi.'
      },
      dong_man_thiet_ky: {
        id: 'dong_man_thiet_ky', faction: 'BM', baseType: 'heavy_cav', name: 'Đổng Trác Hắc Giáp Kỵ',
        gold: 320, food: 140, countScale: 1.18, gambit: 'charge',
        desc: 'Trọng kỵ Bắc Mãng bọc thép đen: 1.18x quân số, phá giáp hạng nặng.'
      },
      dai_kich_quan: {
        id: 'dai_kich_quan', faction: 'TS', baseType: 'spear', name: 'Tây Sở Đại Kích Quân',
        gold: 290, food: 125, countScale: 1.18, gambit: 'hold',
        desc: 'Tinh binh Tây Sở của Diệp Bạch Quỳ: 1.18x quân số, khắc chế thiết kỵ.'
      }
    };

    const TINGCHAO_PAVILION = {
      dai_hoang_dinh_ky: {
        id: 'dai_hoang_dinh_ky', floor: 1, name: 'Tầng 1: Đại Hoàng Đình', cost: 220, reqCount: 0,
        desc: '+8 Hài Lòng toàn tướng & +10% phục hồi quân số.'
      },
      luong_tu_kiem_quyet: {
        id: 'luong_tu_kiem_quyet', floor: 2, name: 'Tầng 2: Lưỡng Tụ Thanh Xà', cost: 300, reqCount: 0,
        desc: '+10% sức mạnh tinh binh & +80 XP cho toàn bộ danh tướng.'
      },
      binh_thu_xuan_thu: {
        id: 'binh_thu_xuan_thu', floor: 3, name: 'Tầng 3: Xuân Thu Binh Thư', cost: 360, reqCount: 0,
        desc: '-15% quân phí duy trì & mở khóa tuyển Tinh Binh của cả 4 đại thế lực.'
      },
      bach_gia_vo_hoc: {
        id: 'bach_gia_vo_hoc', floor: 4, name: 'Đỉnh Lầu: Bách Gia Võ Học', cost: 480, reqCount: 2,
        desc: '+15 Long Khí, +10% Thuế toàn quốc & +200 XP toàn tướng (yêu cầu mở 2 tầng trước).'
      }
    };

    // =========================================================================
    // PHASE 31: NAM-BẮC VIỆN, 5 TÔNG MÔN, LAN TRUYỀN PHỤC QUỐC & NIÊN SỬ
    // =========================================================================
    const BEIMANG_COURTS = {
      north: { id: 'north', name: 'Bắc Viện (Du Mục Thảo Nguyên)', threshold: -20, upkeepMult: 0.85, taxMult: 1.00, foodMult: 1.00, desc: '-15% quân phí duy trì & mở Cướp Bóc Du Mục (+220 Bạc, +120 Lương).' },
      balanced: { id: 'balanced', name: 'Nam–Bắc Cân Bằng', threshold: 0, upkeepMult: 1.00, taxMult: 1.00, foodMult: 1.00, desc: 'Thế cân bằng giữa Hán hóa và Du mục.' },
      south: { id: 'south', name: 'Nam Viện (Hán Hóa Nông Thương)', threshold: 20, upkeepMult: 1.00, taxMult: 1.12, foodMult: 1.12, desc: '+12% Thuế & +12% Quân Lương toàn quốc.' }
    };

    const FIFTH_SECT = {
      id: 'kiem_tri',
      name: 'Đông Hải Kiếm Trì (Tông Môn Thứ 5)',
      cost: 170,
      desc: 'Ảnh hưởng >= 60: +8% Thuế thương hải & +6 Long Khí; tặng +120 XP cho tướng chủ lực.'
    };

    // Phase 35: Hướng Gió Tiền Trận & Bộ Trang Bị Đặc Trưng (Ancillary Set Bonuses)
    const WIND_DIRECTIONS = {
      calm: { id: 'calm', name: 'Lặng Gió', dx: 0, fireDpsMult: 1.0, spreadAge: 3.2 },
      east: { id: 'east', name: 'Gió Tây → Đông', dx: 1, fireDpsMult: 1.25, spreadAge: 2.2 },
      west: { id: 'west', name: 'Gió Đông → Tây', dx: -1, fireDpsMult: 1.25, spreadAge: 2.2 }
    };

    const ANCILLARY_SETS = [
      { id: 'bac_luong_song_dao', name: 'Bộ Bắc Lương Thiết Kỵ', weapon: 'tu_dong', mount: 'tuyet_long_ma', atkMult: 1.12, chargeMult: 1.15, defMult: 1.0, moraleShock: 0, desc: 'Tú Đông Đao + Đại Tuyết Long Mã: +12% Công & +15% Xung Kích' },
      { id: 'han_bang_sat_sinh', name: 'Bộ Sát Sinh Hàn Băng', weapon: 'sat_sinh_dao', mount: 'bach_ho_ky', atkMult: 1.12, chargeMult: 1.0, defMult: 1.0, moraleShock: 4.0, desc: 'Sát Sinh Đao + Hàn Băng Chiến Mã: +12% Công & -4 Sĩ Khí địch mỗi đòn' },
      { id: 'luong_tuoc_long_ma', name: 'Bộ Long Tước Chiến Thần', weapon: 'dai_luong_long_tuoc', mount: 'tuyet_long_ma', atkMult: 1.14, chargeMult: 1.0, defMult: 1.12, moraleShock: 0, desc: 'Đại Lương Long Tước + Đại Tuyết Long Mã: +14% Công & +12% Thủ' },
      { id: 'kiem_trung_tuyet_the', name: 'Bộ Kiếm Trủng Tuyệt Thế', weapon: 'moc_ma_nguu', mount: 'bach_ho_ky', atkMult: 1.18, chargeMult: 1.0, defMult: 1.06, moraleShock: 0, desc: 'Kiếm Mộc Mã Ngưu + Hàn Băng Chiến Mã: +18% Xuyên Giáp & +6% Thủ' }
    ];

    function getAncillarySetBonus(weaponId, mountId) {
      if (!weaponId || !mountId) return null;
      return ANCILLARY_SETS.find(st => st.weapon === weaponId && st.mount === mountId) || null;
    }

