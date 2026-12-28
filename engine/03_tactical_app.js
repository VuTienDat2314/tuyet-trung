    const App = {
      scenarioId: 'culocdo',
      weather: 'snow',
      nightBattle: false,
      deployableId: 'none',
      windDirection: 'calm',
      formationId: 'nhanhanh',
      seed: 2026,
      phase: 'deploy', // 'deploy' | 'running' | 'paused' | 'finished'
      campaignContext: null,
      activeTerrains: null,
      speed: 1,
      selectedUnitId: 'bl1',
      listTab: 'BL',
      draggingUnitId: null,
      dragOffset: { x: 0, y: 0 },
      configBL: [],
      configBM: [],
      battle: null,
      rafId: null,
      lastFrameTime: 0,
      snowParticles: [],

      init() {
        this.initSnow();
        this.loadScenario('culocdo');
        this.bindEvents();
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        this.startRenderLoop();
      },

      initSnow() {
        this.snowParticles = Array.from({ length: 55 }, () => ({
          x: Math.random() * FIELD_W,
          y: Math.random() * FIELD_H,
          r: 1 + Math.random() * 2,
          vx: -18 - Math.random() * 20,
          vy: 22 + Math.random() * 28
        }));
      },

      loadScenario(id) {
        this.campaignContext = null;
        this.scenarioId = id;
        const sc = SCENARIOS[id];
        this.activeTerrains = sc.terrains;
        this.configBL = sc.blSquads.map(u => ({ ...u, x: u.rx * FIELD_W, y: u.ry * FIELD_H }));
        this.configBM = sc.bmSquads.map(u => ({ ...u, x: u.rx * FIELD_W, y: u.ry * FIELD_H }));
        this.selectedUnitId = this.configBL[0].id;
        document.getElementById('campaignBattleBanner').classList.add('hidden');
        const efName = sc.enemyFactionName || 'BẮC MÃNG';
        document.getElementById('playerFactionHudName').textContent = 'BẮC LƯƠNG';
        document.getElementById('playerFactionModalName').textContent = 'Bắc Lương';
        document.getElementById('enemyFactionHudName').textContent = efName;
        document.getElementById('enemyFactionModalName').textContent = efName;
        const leg = document.getElementById('resultChartLegend');
        if (leg) leg.innerHTML = `<span class="text-[#9b1c1c]">■ Bắc Lương</span> &nbsp; <span class="text-[#1e3a5f]">■ ${efName}</span>`;
        this.resetBattle();
      },

      launchCampaignBattle(ctx) {
        this.campaignContext = ctx;
        this.weather = ctx.weather;
        this.nightBattle = Boolean(ctx.nightBattle);
        const nbBtn = document.getElementById('nightBattleToggleBtn');
        if (nbBtn) nbBtn.textContent = this.nightBattle ? '🌙 Dạ Chiến: BẬT' : '🌙 Dạ Chiến: Tắt';
        this.seed = 2026 + ctx.turn * 113;
        this.activeTerrains = ctx.terrains;
        this.configBL = ctx.blSquads.map((sq, idx) => ({
          ...sq,
          x: (sq.isReinforcement ? 0.06 : sq.type === 'siege' ? 0.10 : sq.type === 'archer' ? 0.14 : sq.type === 'heavy_cav' ? 0.18 : 0.27) * FIELD_W,
          y: (0.16 + (idx / Math.max(1, ctx.blSquads.length - 1 || 1)) * 0.68) * FIELD_H
        }));
        this.configBM = ctx.bmSquads.map((sq, idx) => ({
          ...sq,
          x: (sq.isReinforcement ? 0.94 : sq.type === 'siege' ? 0.90 : sq.type === 'archer' ? 0.86 : sq.type === 'heavy_cav' ? 0.81 : 0.73) * FIELD_W,
          y: (0.16 + (idx / Math.max(1, ctx.bmSquads.length - 1 || 1)) * 0.68) * FIELD_H
        }));
        this.selectedUnitId = this.configBL[0]?.id || null;
        document.getElementById('campaignBattleBanner').classList.remove('hidden');
        document.getElementById('campaignBattleTitle').textContent = `${ctx.title} (${ctx.weather === 'snow' ? 'Đại Tuyết' : 'Trời Quang'})`;
        const pfInfo = FACTIONS[ctx.playerFaction || Campaign.playerFaction || 'BL'] || FACTIONS.BL;
        const efInfo = FACTIONS[ctx.enemyFaction || 'BM'] || FACTIONS.BM;
        document.getElementById('playerFactionHudName').textContent = pfInfo.upper;
        document.getElementById('playerFactionModalName').textContent = pfInfo.shortName;
        document.getElementById('enemyFactionHudName').textContent = efInfo.upper;
        document.getElementById('enemyFactionModalName').textContent = efInfo.shortName;
        const leg = document.getElementById('resultChartLegend');
        if (leg) leg.innerHTML = `<span class="text-[#9b1c1c]">■ ${pfInfo.shortName}</span> &nbsp; <span class="text-[#1e3a5f]">■ ${efInfo.shortName}</span>`;
        Campaign.setMode('battle');
        this.resetBattle();
        this.resizeCanvas();
      },

      resetBattle() {
        this.phase = 'deploy';
        const mb = typeof Campaign !== 'undefined' && Campaign.getMartialBoardBonuses ? Campaign.getMartialBoardBonuses() : {};
        this.battle = createBattleState({
          seed: this.seed,
          weather: this.weather,
          nightBattle: Boolean(this.nightBattle),
          deployableId: this.deployableId || 'none',
          windDirection: this.windDirection || 'calm',
          gatePassBonus: this.campaignContext?.gatePassBonus || 0,
          battleMode: (typeof Campaign !== 'undefined' && Campaign.battleMode) ? Campaign.battleMode : 'romance',
          masterMoraleBonus: mb.moraleBonus || 0,
          masterDuelMult: 1 + (mb.duelBonus || 0),
          formationId: this.formationId,
          terrains: this.activeTerrains || SCENARIOS[this.scenarioId].terrains,
          blSquads: this.configBL,
          bmSquads: this.configBM
        });
        addLog(this.battle, `Đã bày trận kịch bản "${SCENARIOS[this.scenarioId].name}". Hãy kéo thả đội hình & chọn chỉ lệnh trước khi Khai Chiến.`, 'info');
        document.getElementById('resultModal').classList.add('hidden');
        this.updateAllUI();
      },

      syncConfigFromBattle() {
        if (!this.battle) return;
        for (const u of this.battle.units) {
          if (u.faction === 'BL') {
            const cfg = this.configBL.find(c => c.id === u.id);
            if (cfg) {
              cfg.x = u.x;
              cfg.y = u.y;
              cfg.general = u.general;
              cfg.gambit = u.gambit;
            }
          }
        }
      },

      bindEvents() {
        document.getElementById('scenarioSelect').addEventListener('change', (e) => {
          this.loadScenario(e.target.value);
        });

        document.getElementById('weatherToggleBtn').addEventListener('click', (e) => {
          this.weather = this.weather === 'snow' ? 'clear' : 'snow';
          e.target.textContent = this.weather === 'snow' ? 'Thời tiết: Đại Tuyết' : 'Thời tiết: Trời Quang';
          if (this.phase === 'deploy') this.resetBattle();
        });

        document.getElementById('nightBattleToggleBtn')?.addEventListener('click', (e) => {
          if (this.phase !== 'deploy') return;
          this.nightBattle = !this.nightBattle;
          e.target.textContent = this.nightBattle ? '🌙 Dạ Chiến: BẬT' : '🌙 Dạ Chiến: Tắt';
          this.resetBattle();
        });

        document.getElementById('deployableSelect')?.addEventListener('change', (e) => {
          if (this.phase !== 'deploy') return;
          this.deployableId = e.target.value || 'none';
          this.resetBattle();
        });

        document.getElementById('windSelect')?.addEventListener('change', (e) => {
          if (this.phase !== 'deploy') return;
          this.windDirection = e.target.value || 'calm';
          this.resetBattle();
        });

        document.getElementById('seedInput').addEventListener('change', (e) => {
          const val = parseInt(e.target.value, 10);
          this.seed = Number.isFinite(val) && val > 0 ? val : 2026;
          e.target.value = this.seed;
          if (this.phase === 'deploy') this.resetBattle();
        });

        document.getElementById('bgmBtn').addEventListener('click', (e) => {
          const on = SoundFX.toggleBgm();
          e.target.textContent = on ? 'Nhạc: Cổ Phong' : 'Nhạc: Tắt';
          e.target.className = on
            ? 'px-2.5 py-1.5 rounded bg-amber-700 hover:bg-amber-800 border border-amber-400 text-amber-50 font-semibold transition'
            : 'px-2.5 py-1.5 rounded bg-stone-800 hover:bg-stone-700 border border-amber-600/60 text-amber-200 transition';
        });
        document.getElementById('muteBtn').addEventListener('click', (e) => {
          SoundFX.muted = !SoundFX.muted;
          e.target.textContent = SoundFX.muted ? 'Âm: Tắt' : 'Âm: Bật';
        });

        document.getElementById('startPauseBtn').addEventListener('click', () => {
          if (this.phase === 'deploy') {
            this.syncConfigFromBattle();
            this.battle = createBattleState({
              seed: this.seed,
              weather: this.weather,
              nightBattle: Boolean(this.nightBattle),
              deployableId: this.deployableId || 'none',
          windDirection: this.windDirection || 'calm',
              gatePassBonus: this.campaignContext?.gatePassBonus || 0,
              battleMode: (typeof Campaign !== 'undefined' && Campaign.battleMode) ? Campaign.battleMode : 'romance',
              formationId: this.formationId,
              terrains: this.activeTerrains || SCENARIOS[this.scenarioId].terrains,
            spyDebuff: Boolean(this.campaignContext?.spyDebuff),
              campaignAmbush: Boolean(this.campaignContext?.campaignAmbush),
              fortifyBonus: Boolean(this.campaignContext?.fortifyBonus),
              reforms: this.campaignContext ? [...(Campaign.unlockedReforms || []), ...(Campaign.spyGateSabotage && Campaign.spyGateSabotage[this.campaignContext.defenderFaction] ? ['noi_gian'] : [])] : [],
              blSquads: this.configBL,
              bmSquads: this.configBM
            });
            addLog(this.battle, `KHAI CHIẾN! Trận pháp: ${FORMATIONS[this.formationId].name} | Thời tiết: ${this.weather === 'snow' ? 'Đại Tuyết' : 'Trời Quang'}.`, 'bl');
            this.phase = 'running';
            SoundFX.playDrum();
          } else if (this.phase === 'running') {
            this.phase = 'paused';
          } else if (this.phase === 'paused') {
            this.phase = 'running';
          } else if (this.phase === 'finished') {
            this.resetBattle();
          }
          this.updateAllUI();
        });

        document.getElementById('resetBtn').addEventListener('click', () => this.resetBattle());
        document.getElementById('modalResetBtn').addEventListener('click', () => this.resetBattle());
        document.getElementById('modalReturnCampBtn').addEventListener('click', () => {
          if (this.campaignContext) {
            Campaign.applyBattleOutcome(this.campaignContext, this.battle);
            this.campaignContext = null;
            document.getElementById('campaignBattleBanner').classList.add('hidden');
            Campaign.setMode('campaign');
          }
        });
        document.getElementById('modalCloseBtn').addEventListener('click', () => {
          document.getElementById('resultModal').classList.add('hidden');
        });

        document.querySelectorAll('.speed-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            this.speed = parseInt(btn.dataset.speed, 10);
            document.querySelectorAll('.speed-btn').forEach(b => {
              const active = parseInt(b.dataset.speed, 10) === this.speed;
              b.className = active
                ? 'speed-btn px-2.5 py-1 bg-stone-800 text-amber-300 font-semibold'
                : 'speed-btn px-2.5 py-1 bg-stone-100 text-stone-700 hover:bg-stone-200';
            });
          });
        });

        document.querySelectorAll('.form-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            if (this.phase !== 'deploy') return;
            this.formationId = btn.dataset.form;
            this.resetBattle();
          });
        });

        document.getElementById('tabBL').addEventListener('click', () => {
          this.listTab = 'BL';
          this.renderSquadList();
        });
        document.getElementById('tabBM').addEventListener('click', () => {
          this.listTab = 'BM';
          this.renderSquadList();
        });

        document.getElementById('batchSimBtn').addEventListener('click', () => this.runBatchSim(20));
        document.getElementById('closeBatchBtn').addEventListener('click', () => {
          document.getElementById('batchResultBox').classList.add('hidden');
        });

        // Canvas pointer interactions (drag-to-deploy + click-to-select)
        const canvas = document.getElementById('battleCanvas');
        const getFieldPos = (evt) => {
          const rect = canvas.getBoundingClientRect();
          const clientX = evt.touches ? evt.touches[0].clientX : evt.clientX;
          const clientY = evt.touches ? evt.touches[0].clientY : evt.clientY;
          return {
            x: ((clientX - rect.left) / rect.width) * FIELD_W,
            y: ((clientY - rect.top) / rect.height) * FIELD_H
          };
        };

        const onPointerDown = (evt) => {
          const pos = getFieldPos(evt);
          let hit = null;
          for (const u of this.battle.units) {
            if (Math.hypot(u.x - pos.x, u.y - pos.y) <= 28) {
              hit = u;
              break;
            }
          }
          if (hit) {
            this.selectedUnitId = hit.id;
            this.listTab = hit.faction;
            if (this.phase === 'deploy' && hit.faction === 'BL') {
              this.draggingUnitId = hit.id;
              this.dragOffset = { x: hit.x - pos.x, y: hit.y - pos.y };
            }
            this.updateAllUI();
          }
        };

        const onPointerMove = (evt) => {
          if (!this.draggingUnitId || this.phase !== 'deploy') return;
          evt.preventDefault();
          const pos = getFieldPos(evt);
          const u = this.battle.units.find(x => x.id === this.draggingUnitId);
          if (u) {
            u.x = Math.max(45, Math.min(DEPLOY_MAX_X - 24, pos.x + this.dragOffset.x));
            u.y = Math.max(46, Math.min(FIELD_H - 46, pos.y + this.dragOffset.y));
            const tNow = getTerrainAt(this.battle.terrains, u.x, u.y);
            u.terrainType = tNow ? tNow.type : 'plain';
            u.hidden = u.terrainType === 'forest';
            this.syncConfigFromBattle();
            this.renderInspector();
          }
        };

        const onPointerUp = () => {
          this.draggingUnitId = null;
        };

        canvas.addEventListener('mousedown', onPointerDown);
        window.addEventListener('mousemove', onPointerMove);
        window.addEventListener('mouseup', onPointerUp);
        canvas.addEventListener('touchstart', onPointerDown, { passive: true });
        window.addEventListener('touchmove', onPointerMove, { passive: false });
        window.addEventListener('touchend', onPointerUp);
      },

      runBatchSim(runs) {
        this.syncConfigFromBattle();
        let blWins = 0;
        let totalRemainBL = 0;
        let totalTime = 0;

        for (let i = 0; i < runs; i++) {
          const sim = createBattleState({
            seed: this.seed + i * 37,
            weather: this.weather,
            formationId: this.formationId,
            terrains: this.activeTerrains || SCENARIOS[this.scenarioId].terrains,
            blSquads: this.configBL,
            bmSquads: this.configBM
          });
          while (!sim.finished) {
            stepBattle(sim, 0.1, false);
          }
          if (sim.winner === 'BL') blWins++;
          totalRemainBL += sim.units.filter(u => u.faction === 'BL' && !u.routed).reduce((s, u) => s + u.hp, 0);
          totalTime += sim.time;
        }

        const winRate = Math.round((blWins / runs) * 100);
        const avgRemain = Math.round(totalRemainBL / runs);
        const avgSec = Math.round(totalTime / runs);
        const box = document.getElementById('batchResultBox');
        document.getElementById('batchResultText').textContent =
          `Bắc Lương thắng ${blWins}/${runs} trận (${winRate}%) • Quân còn lại TB: ${avgRemain} • Thời lượng TB: ${avgSec}s.`;
        box.classList.remove('hidden');
      },

      resizeCanvas() {
        const wrap = document.getElementById('canvasWrap');
        const canvas = document.getElementById('battleCanvas');
        if (!wrap || !canvas || !wrap.clientWidth) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(300, wrap.clientWidth * dpr);
        canvas.height = Math.max(240, (wrap.clientHeight || 420) * dpr);
        this.renderCanvas();
      },

      startRenderLoop() {
        if (this.rafId) cancelAnimationFrame(this.rafId);
        this.lastFrameTime = performance.now();
        let uiAccum = 0;

        const tick = (now) => {
          const screen = (typeof document !== 'undefined' && document.body && document.body.dataset)
            ? document.body.dataset.uiScreen
            : '';
          const bv = (typeof document !== 'undefined') ? document.getElementById('battleView') : null;
          if ((screen && screen !== 'CHIEN_TRUONG') || (bv && bv.classList.contains('hidden'))) {
            this.lastFrameTime = now;
            this.rafId = requestAnimationFrame(tick);
            return;
          }

          const rawDt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
          this.lastFrameTime = now;

          if (this.phase === 'running' && this.battle && !this.battle.finished) {
            const steps = this.speed;
            for (let s = 0; s < steps; s++) {
              stepBattle(this.battle, rawDt, true);
              if (this.battle.finished) break;
            }
            if (this.battle.finished) {
              this.phase = 'finished';
              this.showResultModal();
              this.updateAllUI();
            } else {
              uiAccum += rawDt;
              if (uiAccum >= 0.15) {
                uiAccum = 0;
                this.updateLiveHUD();
              }
            }
          }

          // Animate snow
          if (this.weather === 'snow') {
            for (const p of this.snowParticles) {
              p.x += p.vx * rawDt;
              p.y += p.vy * rawDt;
              if (p.x < 0) p.x = FIELD_W;
              if (p.y > FIELD_H) p.y = 0;
            }
          }

          this.renderCanvas();
          this.rafId = requestAnimationFrame(tick);
        };
        this.rafId = requestAnimationFrame(tick);
      },

      showResultModal() {
        const b = this.battle;
        const modal = document.getElementById('resultModal');
        const title = document.getElementById('resultTitle');
        const sub = document.getElementById('resultSubtitle');

        const blRemain = b.units.filter(u => u.faction === 'BL' && !u.routed).reduce((s, u) => s + u.hp, 0);
        const bmRemain = b.units.filter(u => u.faction === 'BM' && !u.routed).reduce((s, u) => s + u.hp, 0);

        const seal = document.getElementById('resultSeal');
        if (b.winner === 'BL') {
          title.textContent = 'BẮC LƯƠNG ĐẠI THẮNG';
          title.className = 'font-serif-vn text-2xl font-bold mb-1 text-[#9b1c1c]';
          sub.textContent = `Chiến trận kết thúc sau ${Math.round(b.time)} giây — Bắc Mãng tan tác.`;
          seal.textContent = '大勝';
          seal.className = 'absolute top-3 right-3 w-11 h-11 rounded border-2 border-[#9b1c1c] text-[#9b1c1c] font-serif-vn font-bold text-xs flex items-center justify-center rotate-12 opacity-80 select-none';
        } else {
          title.textContent = 'BẮC LƯƠNG THẤT THỦ';
          title.className = 'font-serif-vn text-2xl font-bold mb-1 text-[#1e3a5f]';
          sub.textContent = `Tuyến phòng ngự vỡ sau ${Math.round(b.time)} giây — hãy điều chỉnh trận hình.`;
          seal.textContent = '敗北';
          seal.className = 'absolute top-3 right-3 w-11 h-11 rounded border-2 border-[#1e3a5f] text-[#1e3a5f] font-serif-vn font-bold text-xs flex items-center justify-center -rotate-12 opacity-80 select-none';
        }
        this.renderResultChart(b);

        document.getElementById('resBLRemain').textContent = blRemain;
        document.getElementById('resBMRemain').textContent = bmRemain;
        document.getElementById('resBLFlanks').textContent = b.stats.blFlanks;
        document.getElementById('resBMFlanks').textContent = b.stats.bmFlanks;
        document.getElementById('resBLDuels').textContent = b.stats.blDuels;
        document.getElementById('resBMDuels').textContent = b.stats.bmDuels;
        document.getElementById('resBLAmbushes').textContent = b.stats.blAmbushes;
        document.getElementById('resBMAmbushes').textContent = b.stats.bmAmbushes;
        document.getElementById('resBLSkills').textContent = b.stats.blSkills;
        document.getElementById('resBMSkills').textContent = b.stats.bmSkills;

        // Top MVP unit
        const mvp = [...b.units].filter(u => u.faction === 'BL').sort((a, c) => c.damageDealt - a.damageDealt)[0];
        let diag = `Đạo quân lập công lớn nhất: ${mvp ? `${mvp.name} (${mvp.damageDealt} sát thương)` : '—'}. `;
        if (b.winner === 'BM') {
          diag += b.stats.bmFlanks > b.stats.blFlanks
            ? 'Nguyên nhân chính: Cánh quân bị Bắc Mãng bọc hậu quá nhiều. Thử đổi sang Phương Viên Trận hoặc dùng Trường Thương giữ cánh.'
            : 'Gợi ý: Đặt Thiết Kỵ đi chỉ lệnh Bọc Hậu hoặc Đột Kích Cung Thủ để phá vỡ sĩ khí địch nhanh hơn.';
        } else {
          diag += 'Trận pháp và phối hợp chỉ lệnh AI phát huy hiệu quả rõ rệt.';
        }
        document.getElementById('resultDiagnosis').textContent = diag;
        const retBtn = document.getElementById('modalReturnCampBtn');
        const rstBtn = document.getElementById('modalResetBtn');
        if (this.campaignContext) {
          retBtn.classList.remove('hidden');
          rstBtn.classList.add('hidden');
        } else {
          retBtn.classList.add('hidden');
          rstBtn.classList.remove('hidden');
        }
        modal.classList.remove('hidden');
      },

      renderResultChart(b) {
        const cvs = document.getElementById('resultChartCanvas');
        const ctx = cvs?.getContext('2d');
        if (!ctx) return;
        const w = cvs.width;
        const h = cvs.height;
        ctx.clearRect(0, 0, w, h);

        // Left half: Force timeline dual-line chart (0..240)
        const leftW = 225;
        const pad = 14;
        ctx.strokeStyle = '#d6cbb8';
        ctx.lineWidth = 1;
        ctx.strokeRect(pad, pad, leftW - pad, h - pad * 2);

        const hist = b.history.length >= 2 ? b.history : [{ t: 0, blHp: 5000, bmHp: 5000 }, { t: 1, blHp: 2500, bmHp: 1000 }];
        const maxHp = Math.max(100, ...hist.map(p => Math.max(p.blHp, p.bmHp)));

        const drawLine = (key, color) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          hist.forEach((pt, idx) => {
            const x = pad + (idx / Math.max(1, hist.length - 1)) * (leftW - pad);
            const y = (h - pad) - (pt[key] / maxHp) * (h - pad * 2 - 4);
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.stroke();
        };
        drawLine('blHp', '#9b1c1c');
        drawLine('bmHp', '#1e3a5f');

        // Right half: Damage Dealt horizontal bars for Bắc Lương squads (245..430)
        const blUnits = b.units.filter(u => u.faction === 'BL').sort((a, c) => c.damageDealt - a.damageDealt).slice(0, 5);
        const maxDmg = Math.max(100, ...blUnits.map(u => u.damageDealt));
        ctx.font = '600 9.5px Inter, sans-serif';
        blUnits.forEach((u, i) => {
          const y = 16 + i * 21;
          const barLen = Math.max(6, (u.damageDealt / maxDmg) * 165);
          ctx.fillStyle = '#57534e';
          ctx.textAlign = 'left';
          const shortName = u.name.length > 16 ? u.name.slice(0, 15) + '…' : u.name;
          ctx.fillText(`${shortName} (${u.damageDealt})`, 242, y + 6);
          ctx.fillStyle = '#e7decb';
          ctx.fillRect(242, y + 9, 175, 6);
          ctx.fillStyle = '#9b1c1c';
          ctx.fillRect(242, y + 9, barLen, 6);
        });
      },

      updateAllUI() {
        // Phase badge & Start button
        const badge = document.getElementById('phaseBadge');
        const startBtn = document.getElementById('startPauseBtn');
        const hint = document.getElementById('deployHint');

        if (this.phase === 'deploy') {
          badge.textContent = 'PHA DÀN QUÂN';
          badge.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300';
          startBtn.textContent = 'Khai Chiến';
          hint.classList.remove('hidden');
        } else if (this.phase === 'running') {
          badge.textContent = 'ĐANG MÔ PHỎNG';
          badge.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-900 border border-red-300';
          startBtn.textContent = 'Tạm Dừng';
          hint.classList.add('hidden');
        } else if (this.phase === 'paused') {
          badge.textContent = 'TẠM DỪNG';
          badge.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-stone-200 text-stone-800 border border-stone-400';
          startBtn.textContent = 'Tiếp Tục';
          hint.classList.add('hidden');
        } else {
          badge.textContent = 'KẾT THÚC';
          badge.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-stone-800 text-amber-300';
          startBtn.textContent = 'Đánh Trận Mới';
          hint.classList.add('hidden');
        }

        // Formation button states
        document.querySelectorAll('.form-btn').forEach(btn => {
          const active = btn.dataset.form === this.formationId;
          btn.disabled = this.phase !== 'deploy';
          btn.className = active
            ? 'form-btn p-2 rounded border text-left transition bg-[#9b1c1c] text-amber-50 border-[#7f1d1d]'
            : 'form-btn p-2 rounded border text-left transition bg-[#f3ede0] text-stone-800 border-[#d6cbb8] hover:bg-[#e8decb] disabled:opacity-60';
        });

        this.updateLiveHUD();
        this.renderInspector();
        this.renderSquadList();
      },

      updateLiveHUD() {
        const b = this.battle;
        if (b && this.renderUnitCardTray && Math.floor((b.time || 0) * 4) !== this._lastTrayTick) {
          this._lastTrayTick = Math.floor((b.time || 0) * 4);
          this.renderUnitCardTray();
        }
        if (!b) return;

        const blUnits = b.units.filter(u => u.faction === 'BL');
        const bmUnits = b.units.filter(u => u.faction === 'BM');
        const blHp = blUnits.filter(u => !u.routed).reduce((s, u) => s + u.hp, 0);
        const bmHp = bmUnits.filter(u => !u.routed).reduce((s, u) => s + u.hp, 0);
        const total = blHp + bmHp || 1;

        const blMorale = Math.round(blUnits.reduce((s, u) => s + u.morale, 0) / (blUnits.length || 1));
        const bmMorale = Math.round(bmUnits.reduce((s, u) => s + u.morale, 0) / (bmUnits.length || 1));

        document.getElementById('blTotalTroops').textContent = blHp;
        document.getElementById('bmTotalTroops').textContent = bmHp;
        document.getElementById('blAvgMorale').textContent = blMorale;
        document.getElementById('bmAvgMorale').textContent = bmMorale;
        document.getElementById('balanceBarBL').style.width = `${(blHp / total) * 100}%`;
        document.getElementById('balanceBarBM').style.width = `${(bmHp / total) * 100}%`;

        const mm = String(Math.floor(b.time / 60)).padStart(2, '0');
        const ss = String(Math.floor(b.time % 60)).padStart(2, '0');
        document.getElementById('battleTimer').textContent = `${mm}:${ss}`;

        // Update Battle Log
        const logEl = document.getElementById('battleLog');
        logEl.innerHTML = [...b.logs].reverse().map(l => {
          const color = l.type === 'bl' ? 'text-[#9b1c1c]' : l.type === 'bm' ? 'text-[#1e3a5f]' : l.type === 'duel' ? 'text-amber-800 font-semibold' : 'text-stone-600';
          return `<div class="${color}"><span class="font-mono text-[10px] text-stone-400 mr-1">[${l.time}]</span>${l.text}</div>`;
        }).join('');

        // Also keep selected unit live stats fresh
        if (this.phase === 'running') {
          this.renderInspector();
          this.renderSquadList();
        }
      },

      renderInspector() {
        const container = document.getElementById('inspectorBody');
        const tag = document.getElementById('selectedFactionTag');
        const u = this.battle?.units.find(x => x.id === this.selectedUnitId);

        if (!u) {
          tag.textContent = 'Chưa chọn';
          container.innerHTML = '<p class="text-stone-500">Nhấp vào một đạo quân trên sa bàn để xem chỉ số.</p>';
          return;
        }

        const base = UNIT_TYPES[u.type];
        const gen = GENERALS[u.general] || GENERALS.none;
        const canEdit = this.phase === 'deploy' && u.faction === 'BL';

        tag.textContent = u.faction === 'BL' ? 'Bắc Lương' : 'Bắc Mãng';
        tag.className = u.faction === 'BL'
          ? 'text-[10px] font-bold px-2 py-0.5 rounded bg-red-100 text-[#9b1c1c]'
          : 'text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-[#1e3a5f]';

        // Available generals for BL
        const blGenOptions = Object.values(GENERALS)
          .filter(g => g.faction === 'any' || g.faction === 'BL')
          .map(g => `<option value="${g.id}" ${g.id === u.general ? 'selected' : ''}>${g.name} (Thống ${g.cmd} / Võ ${g.martial})</option>`)
          .join('');

        const gambitOptions = Object.values(GAMBITS)
          .map(gb => `<option value="${gb.id}" ${gb.id === u.gambit ? 'selected' : ''}>${gb.name}</option>`)
          .join('');

        container.innerHTML = `
          <div class="flex items-center gap-2.5">
            ${getGeneralPortraitSVG(u.general, 52)}
            <div class="flex-1 min-w-0">
              <div class="font-bold text-sm text-stone-900 truncate">${u.name}</div>
              <div class="text-[11px] text-stone-500">${base.name} &bull; <span class="font-semibold text-stone-700">${u.statusLabel}</span></div>
              ${u.guanxiLabel ? `<div class="text-[10px] font-bold text-emerald-700">✦ Hợp kích: ${u.guanxiLabel}</div>` : ''}
            </div>
            <div class="text-right font-mono text-[11px] shrink-0">
              <div>Quân: <strong>${u.hp}/${u.maxHp}</strong></div>
              <div>Sĩ khí: <strong>${Math.round(u.morale)}</strong></div>
            </div>
          </div>

          <div class="grid grid-cols-3 gap-1.5 text-[11px] bg-[#f3ede0] p-2 rounded border border-[#d6cbb8]">
            <div>Công: <strong>${base.atk}</strong></div>
            <div>Giáp: <strong>${base.def}</strong></div>
            <div>Tốc: <strong>${base.speed}</strong></div>
            <div>Địa hình: <strong class="${u.terrainType === 'wall' ? 'text-stone-800' : u.terrainType === 'gate' ? 'text-[#9b1c1c]' : u.terrainType === 'hill' ? 'text-amber-800' : u.terrainType === 'forest' ? 'text-emerald-800' : ''}">${u.terrainType === 'wall' ? 'Tường Thành (+Thủ/Tầm)' : u.terrainType === 'gate' ? 'Cửa Ải (Yết Hầu)' : u.terrainType === 'hill' ? 'Đồi Cao' : u.terrainType === 'forest' ? (u.hidden ? 'Rừng (Ẩn)' : 'Rừng Rậm') : 'Đồng Bằng'}</strong></div>
            <div>Hồi chiêu: <strong>${gen.activeSkill ? (u.skillCd <= 0 ? 'Sẵn sàng' : `${Math.ceil(u.skillCd)}s`) : '—'}</strong></div>
            <div>Quân Sát: <strong class="${u.quansatLevel > 0.3 ? 'text-red-700' : ''}">${Math.round(u.quansatLevel * 100)}%</strong></div>
            <div>Thể lực: <strong class="${getFatigueTier(u.fatigue).color}">${getFatigueTier(u.fatigue).name}</strong></div>
          </div>

          <div>
            <label class="block text-[11px] font-semibold text-stone-700 mb-1">Tướng Chỉ Huy (${gen.realm} &bull; ${gen.trait})</label>
            ${canEdit
              ? `<select id="genSelect" class="w-full bg-white border border-[#d6cbb8] rounded px-2 py-1.5 text-xs focus:outline-none focus:border-amber-600">${blGenOptions}</select>`
              : `<div class="px-2 py-1.5 bg-stone-100 rounded border border-stone-200 font-semibold">${gen.name} — ${gen.title}</div>`
            }
            <p class="text-[11px] text-stone-600 mt-1">${gen.skillDesc}</p>
          </div>

          <div>
            <label class="block text-[11px] font-semibold text-stone-700 mb-1">Chỉ Lệnh AI (Gambit)</label>
            ${canEdit
              ? `<select id="gambitSelect" class="w-full bg-white border border-[#d6cbb8] rounded px-2 py-1.5 text-xs focus:outline-none focus:border-amber-600">${gambitOptions}</select>`
              : `<div class="px-2 py-1.5 bg-stone-100 rounded border border-stone-200 font-semibold">${GAMBITS[u.gambit].name}</div>`
            }
            <p class="text-[11px] text-stone-600 mt-1">${GAMBITS[u.gambit].desc}</p>
          </div>
        `;

        if (canEdit) {
          document.getElementById('genSelect').addEventListener('change', (e) => {
            const newGen = e.target.value;
            // Swap if another BL squad already uses this general
            if (newGen !== 'none') {
              for (const other of this.battle.units) {
                if (other.faction === 'BL' && other.id !== u.id && other.general === newGen) {
                  other.general = 'none';
                }
              }
            }
            u.general = newGen;
            this.syncConfigFromBattle();
            this.renderInspector();
            this.renderSquadList();
          });

          document.getElementById('gambitSelect').addEventListener('change', (e) => {
            u.gambit = e.target.value;
            this.syncConfigFromBattle();
            this.renderInspector();
          });
        }
      },

      // Phase 45: TW:3K Horizontal Unit Card Tray under Battle Canvas
      renderUnitCardTray() {
        const tray = document.getElementById('tw3kUnitCardTray');
        if (!tray || !this.battle) return;
        const blUnits = (this.battle.units || []).filter(u => u.faction === 'BL');
        tray.innerHTML = blUnits.map(u => {
          const meta = this.getUnitBannerMeta ? this.getUnitBannerMeta(u) : { glyph: '兵', wxColor: '#b47b09' };
          const gen = GENERALS[u.general] || { id: 'none', name: '' };
          const hpPct = Math.max(0, Math.min(100, Math.round((u.hp / Math.max(1, u.maxHp)) * 100)));
          const morPct = Math.max(0, Math.min(100, Math.round(u.morale || 0)));
          const fatPct = Math.max(0, Math.min(100, Math.round(u.fatigue ?? 0)));
          const isSel = u.id === this.selectedUnitId;
          const stCls = !u.alive ? 'dead' : (u.routed ? 'routed' : '');
          const badge = !u.alive ? '☠' : (u.routed ? '🏳' : (u.hidden ? '🌿' : (gen.id !== 'none' && u.skillCd <= 0 ? '⚡' : '')));
          const iconHtml = gen.id !== 'none'
            ? getGeneralPortraitSVG(gen.id, 30)
            : `<div class="w-[30px] h-[30px] rounded flex items-center justify-center font-serif-vn font-bold text-sm text-amber-100 shrink-0" style="background:${meta.wxColor};border:1px solid rgba(253,224,71,0.5);">${meta.glyph}</div>`;
          return `<div class="tw3k-unit-card ${isSel ? 'selected' : ''} ${stCls}" data-tray-unit="${u.id}">
            <div style="height:3px;background:${meta.wxColor};border-radius:2px;margin-bottom:4px;"></div>
            <div class="flex items-center justify-between gap-1">
              ${iconHtml}
              <div class="text-right leading-tight">
                <div class="font-mono font-bold text-[11px] text-amber-200">${Math.max(0, Math.round(u.hp))}</div>
                <div class="text-[10px] text-stone-300">${badge || meta.glyph}</div>
              </div>
            </div>
            <div class="truncate text-[10px] font-semibold text-amber-100/95 mt-1">${gen.id !== 'none' ? gen.name : (UNIT_TYPES[u.type]?.short || u.name)}</div>
            <div class="space-y-0.5 mt-1">
              <div class="w-full h-1 rounded bg-stone-800 overflow-hidden"><div class="h-full bg-red-500" style="width:${hpPct}%"></div></div>
              <div class="w-full h-1 rounded bg-stone-800 overflow-hidden"><div class="h-full bg-amber-400" style="width:${morPct}%"></div></div>
              <div class="w-full h-0.5 rounded bg-stone-800 overflow-hidden"><div class="h-full bg-sky-400" style="width:${Math.max(0, 100 - fatPct)}%"></div></div>
            </div>
          </div>`;
        }).join('');
        tray.querySelectorAll('[data-tray-unit]').forEach(el => {
          el.addEventListener('click', () => {
            this.selectedUnitId = el.dataset.trayUnit;
            this.renderInspector();
            this.renderSquadList();
            this.renderCanvas();
          });
        });
        return blUnits.length;
      },

      renderSquadList() {
        if (this.renderUnitCardTray) this.renderUnitCardTray();
        const listEl = document.getElementById('squadList');
        const tabBL = document.getElementById('tabBL');
        const tabBM = document.getElementById('tabBM');

        tabBL.className = this.listTab === 'BL'
          ? 'px-2 py-0.5 rounded bg-[#9b1c1c] text-white font-semibold'
          : 'px-2 py-0.5 rounded bg-stone-200 text-stone-700 font-semibold';
        tabBM.className = this.listTab === 'BM'
          ? 'px-2 py-0.5 rounded bg-[#1e3a5f] text-white font-semibold'
          : 'px-2 py-0.5 rounded bg-stone-200 text-stone-700 font-semibold';

        const filtered = this.battle.units.filter(u => u.faction === this.listTab);
        listEl.innerHTML = filtered.map(u => {
          const selected = u.id === this.selectedUnitId;
          const gen = GENERALS[u.general];
          const hpPct = Math.round((u.hp / u.maxHp) * 100);
          return `
            <button data-uid="${u.id}" type="button" class="squad-item w-full text-left p-2 rounded border text-xs transition ${
              selected ? 'bg-amber-50 border-amber-500 ring-1 ring-amber-400' : 'bg-[#f3ede0] border-[#d6cbb8] hover:bg-[#ebe3d3]'
            } ${u.routed ? 'opacity-55' : ''}">
              <div class="flex items-center justify-between font-semibold">
                <span class="truncate">${u.name}</span>
                <span class="text-[10px] font-mono ${u.routed ? 'text-red-700' : 'text-stone-600'}">${u.routed ? 'VỠ TRẬN' : `${hpPct}%`}</span>
              </div>
              <div class="flex items-center justify-between text-[10px] text-stone-500 mt-0.5">
                <span>${gen.id === 'none' ? UNIT_TYPES[u.type].name : gen.name}</span>
                <span>${GAMBITS[u.gambit].name}</span>
              </div>
            </button>
          `;
        }).join('');

        listEl.querySelectorAll('.squad-item').forEach(btn => {
          btn.addEventListener('click', () => {
            this.selectedUnitId = btn.dataset.uid;
            this.renderInspector();
            this.renderSquadList();
          });
        });
      },

      // =======================================================================
      // 5. INK-WASH 2D TACTICAL SA BÀN RENDERER
      // =======================================================================

      renderCanvas() {
        const canvas = document.getElementById('battleCanvas');
        const ctx = canvas.getContext('2d');
        if (!ctx || !this.battle) return;

        const w = canvas.width;
        const h = canvas.height;
        const sx = w / FIELD_W;
        const sy = h / FIELD_H;

        ctx.save();
        ctx.scale(sx, sy);

        // Background parchment gradient
        const grad = ctx.createLinearGradient(0, 0, FIELD_W, FIELD_H);
        grad.addColorStop(0, '#f3ecdc');
        grad.addColorStop(0.5, '#ede4d0');
        grad.addColorStop(1, '#e5dac3');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, FIELD_W, FIELD_H);
        if (this.battle.nightBattle) {
          ctx.fillStyle = 'rgba(12, 18, 34, 0.42)';
          ctx.fillRect(0, 0, FIELD_W, FIELD_H);
          // Phase 44: Warm Amber Torchlight Pools around living units & fires
          ctx.save();
          for (const u of (this.battle.units || [])) {
            if (!u.alive) continue;
            const tg = ctx.createRadialGradient(u.x, u.y, 4, u.x, u.y, 56);
            tg.addColorStop(0, 'rgba(251, 191, 36, 0.24)');
            tg.addColorStop(0.55, 'rgba(217, 119, 6, 0.09)');
            tg.addColorStop(1, 'rgba(217, 119, 6, 0)');
            ctx.fillStyle = tg;
            ctx.beginPath();
            ctx.arc(u.x, u.y, 56, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        // Phase 44: Directional Wind Ink-Streaks (East / West)
        if (this.battle.windDirection && this.battle.windDirection !== 'calm') {
          const wDir = this.battle.windDirection === 'east' ? 1 : -1;
          const wt = (this.battle.time || 0) * 140 * wDir;
          ctx.save();
          ctx.strokeStyle = this.battle.nightBattle ? 'rgba(253, 224, 71, 0.14)' : 'rgba(120, 92, 58, 0.16)';
          ctx.lineWidth = 1.4;
          for (let wi = 0; wi < 12; wi++) {
            const wx = (((wi * 97 + wt) % FIELD_W) + FIELD_W) % FIELD_W;
            const wy = 40 + (wi * 51) % (FIELD_H - 80);
            ctx.beginPath();
            ctx.moveTo(wx, wy);
            ctx.quadraticCurveTo(wx + 24 * wDir, wy - 4, wx + 54 * wDir, wy + 2);
            ctx.stroke();
          }
          ctx.restore();
        }
        if (this.battle.deployableId && this.battle.deployableId !== 'none') {
          const dep = PRE_BATTLE_DEPLOYABLES[this.battle.deployableId];
          if (dep) {
            ctx.save();
            ctx.strokeStyle = dep.id === 'oil_slick' ? 'rgba(180, 83, 9, 0.7)' : 'rgba(120, 53, 15, 0.65)';
            ctx.fillStyle = dep.id === 'oil_slick' ? 'rgba(41, 37, 36, 0.28)' : 'rgba(146, 64, 14, 0.14)';
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.arc(dep.x, dep.y, dep.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = this.battle.nightBattle ? '#fde68a' : '#78350f';
            ctx.font = 'bold 11px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`⚠ ${dep.name}`, dep.x, dep.y - dep.r - 6);
            ctx.restore();
          }
        }

        // Subtle tactical grid
        ctx.strokeStyle = 'rgba(120, 100, 75, 0.13)';
        ctx.lineWidth = 1;
        for (let gx = 100; gx < FIELD_W; gx += 100) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, FIELD_H);
          ctx.stroke();
        }
        for (let gy = 100; gy < FIELD_H; gy += 100) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(FIELD_W, gy);
          ctx.stroke();
        }

        // Real Tactical Terrains (Hills & Ambush Forests)
        for (const t of this.battle.terrains) {
          ctx.save();
          if (t.type === 'hill') {
            ctx.fillStyle = 'rgba(180, 140, 72, 0.18)';
            ctx.beginPath();
            ctx.ellipse(t.x, t.y, t.rx, t.ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(140, 107, 50, 0.42)';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            ctx.fillStyle = 'rgba(180, 140, 72, 0.16)';
            ctx.beginPath();
            ctx.ellipse(t.x, t.y, t.rx * 0.65, t.ry * 0.65, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(140, 107, 50, 0.32)';
            ctx.stroke();

            ctx.fillStyle = 'rgba(120, 86, 36, 0.78)';
            ctx.font = 'bold 11px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`▲ ${t.name} (+Tầm Cung)`, t.x, t.y - t.ry + 14);
          } else if (t.type === 'forest') {
            ctx.fillStyle = 'rgba(54, 92, 62, 0.19)';
            ctx.beginPath();
            ctx.ellipse(t.x, t.y, t.rx, t.ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(45, 78, 52, 0.42)';
            ctx.setLineDash([5, 4]);
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.setLineDash([]);

            // Ink-wash pine tree silhouettes
            ctx.fillStyle = 'rgba(42, 74, 48, 0.42)';
            const offsets = [[-0.45,-0.25],[0.4,-0.3],[-0.2,0.3],[0.35,0.22],[0,-0.05]];
            for (const [ox, oy] of offsets) {
              const tx = t.x + ox * t.rx;
              const ty = t.y + oy * t.ry;
              ctx.beginPath();
              ctx.moveTo(tx, ty - 11);
              ctx.lineTo(tx - 7, ty + 4);
              ctx.lineTo(tx + 7, ty + 4);
              ctx.closePath();
              ctx.fill();
            }

            ctx.fillStyle = 'rgba(34, 68, 42, 0.82)';
            ctx.font = 'bold 11px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`♣ ${t.name} (Ẩn Phục Kích)`, t.x, t.y - t.ry + 14);
          } else if (t.type === 'wall') {
            const hw = (t.w || 46) / 2;
            const hh = (t.h || 140) / 2;
            if (t.breached) {
              ctx.fillStyle = 'rgba(120, 113, 108, 0.22)';
              ctx.fillRect(t.x - hw, t.y - hh, t.w, t.h);
              ctx.strokeStyle = 'rgba(155, 28, 28, 0.45)';
              ctx.setLineDash([4, 4]);
              ctx.lineWidth = 1.5;
              ctx.strokeRect(t.x - hw, t.y - hh, t.w, t.h);
              ctx.setLineDash([]);
              ctx.fillStyle = '#7f1d1d';
              ctx.font = 'bold 10px Inter, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(`💥 Đã Phá Vỡ`, t.x, t.y);
            } else {
              ctx.fillStyle = 'rgba(28, 25, 23, 0.22)';
              ctx.fillRect(t.x - hw + 5, t.y - hh + 5, t.w, t.h);
              ctx.fillStyle = '#57534e';
              ctx.fillRect(t.x - hw, t.y - hh, t.w, t.h);
              ctx.strokeStyle = '#292524';
              ctx.lineWidth = 2;
              ctx.strokeRect(t.x - hw, t.y - hh, t.w, t.h);
              ctx.strokeStyle = 'rgba(231, 229, 228, 0.28)';
              ctx.lineWidth = 1;
              for (let by = t.y - hh + 16; by < t.y + hh - 6; by += 18) {
                ctx.beginPath();
                ctx.moveTo(t.x - hw + 3, by);
                ctx.lineTo(t.x + hw - 3, by);
                ctx.stroke();
              }
              ctx.fillStyle = '#292524';
              for (let cy = t.y - hh + 6; cy < t.y + hh - 10; cy += 20) {
                ctx.fillRect(t.x - hw - 4, cy, 6, 10);
              }
              ctx.fillStyle = '#292524';
              ctx.font = 'bold 10px Inter, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(`♜ ${t.name}`, t.x, t.y - hh - 6);
              if (typeof t.hp === 'number' && t.maxHp) {
                const ratio = Math.max(0, t.hp / t.maxHp);
                ctx.fillStyle = 'rgba(28,25,23,0.75)';
                ctx.fillRect(t.x - 22, t.y - 4, 44, 7);
                ctx.fillStyle = ratio > 0.5 ? '#d97706' : '#dc2626';
                ctx.fillRect(t.x - 21, t.y - 3, Math.round(42 * ratio), 5);
              }
            }
          } else if (t.type === 'gate') {
            const hw = (t.w || 72) / 2;
            const hh = (t.h || 136) / 2;
            ctx.fillStyle = 'rgba(161, 98, 7, 0.16)';
            ctx.fillRect(t.x - hw, t.y - hh, t.w, t.h);
            ctx.strokeStyle = 'rgba(155, 28, 28, 0.55)';
            ctx.setLineDash([6, 4]);
            ctx.lineWidth = 2;
            ctx.strokeRect(t.x - hw, t.y - hh, t.w, t.h);
            ctx.setLineDash([]);
            ctx.fillStyle = '#7f1d1d';
            ctx.fillRect(t.x - 16, t.y - hh - 4, 32, 14);
            ctx.fillRect(t.x - 16, t.y + hh - 10, 32, 14);
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(t.x - 16, t.y - hh - 4, 32, 14);
            ctx.strokeRect(t.x - 16, t.y + hh - 10, 32, 14);
            ctx.fillStyle = '#7f1d1d';
            ctx.font = 'bold 11px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`⛩ ${t.name}`, t.x, t.y - 6);
            ctx.font = '600 9px Inter, sans-serif';
            ctx.fillText('(Yết Hầu +Thủ)', t.x, t.y + 8);
          }
          ctx.restore();
        }

        // Draw Ranged (Archer / Siege) Range Preview Ring when selected
        const selU = this.battle.units.find(x => x.id === this.selectedUnitId);
        if (selU && (selU.type === 'archer' || selU.type === 'siege') && !selU.routed && selU.hp > 0) {
          let previewRange = UNIT_TYPES[selU.type].range;
          if (selU.type === 'archer') {
            if (selU.terrainType === 'wall') previewRange *= 1.40;
            else if (selU.terrainType === 'hill') previewRange *= 1.30;
          } else if (selU.type === 'siege' && selU.terrainType === 'hill') {
            previewRange *= 1.20;
          }
          if (this.weather === 'snow') previewRange *= 0.82;
          ctx.save();
          ctx.strokeStyle = selU.terrainType === 'hill' ? 'rgba(180, 110, 12, 0.55)' : 'rgba(155, 28, 28, 0.35)';
          ctx.fillStyle = selU.terrainType === 'hill' ? 'rgba(217, 119, 6, 0.06)' : 'rgba(155, 28, 28, 0.03)';
          ctx.setLineDash([6, 4]);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(selU.x, selU.y, previewRange, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Deployment zone highlight in deploy phase
        if (this.phase === 'deploy') {
          ctx.fillStyle = 'rgba(155, 28, 28, 0.06)';
          ctx.fillRect(14, 14, DEPLOY_MAX_X - 14, FIELD_H - 28);
          ctx.setLineDash([7, 5]);
          ctx.strokeStyle = 'rgba(155, 28, 28, 0.45)';
          ctx.lineWidth = 2;
          ctx.strokeRect(14, 14, DEPLOY_MAX_X - 14, FIELD_H - 28);
          ctx.setLineDash([]);

          ctx.fillStyle = 'rgba(155, 28, 28, 0.55)';
          ctx.font = 'bold 12px Inter, sans-serif';
          ctx.fillText('VÙNG DÀN QUÂN BẮC LƯƠNG', 26, 34);
        }

        // Draw AI Intent Vectors (transparency so player sees what AI commanders are doing)
        for (const u of this.battle.units) {
          if (u.hp <= 0 || u.routed || u.intentX === null) continue;
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = u.faction === 'BL' ? 'rgba(155, 28, 28, 0.28)' : 'rgba(30, 58, 95, 0.24)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(u.x, u.y);
          ctx.lineTo(u.intentX, u.intentY);
          ctx.stroke();
          ctx.restore();
        }

        // Draw Hỏa Công (Fire Spread Zones)
        if (this.battle.fires && this.battle.fires.length > 0) {
          for (const f of this.battle.fires) {
            const flicker = 0.88 + Math.sin(this.battle.time * 12 + f.x) * 0.12;
            ctx.save();
            ctx.globalAlpha = Math.min(0.85, (f.life / f.maxLife) + 0.25);
            const grad = ctx.createRadialGradient(f.x, f.y, 4, f.x, f.y, f.r * flicker);
            grad.addColorStop(0, 'rgba(251, 146, 60, 0.58)');
            grad.addColorStop(0.55, 'rgba(220, 38, 38, 0.34)');
            grad.addColorStop(1, 'rgba(153, 27, 27, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r * flicker, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#9a3412';
            ctx.font = 'bold 10px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🔥 Hỏa Công', f.x, f.y - f.r * 0.55);
            ctx.restore();
          }
        }

        // Draw Projectiles (Arrows & Siege Flaming Boulders)
        for (const p of this.battle.projectiles) {
          const arcH = p.isSiege ? 58 : 26;
          const cx = p.x1 + (p.x2 - p.x1) * p.progress;
          const cy = p.y1 + (p.y2 - p.y1) * p.progress - Math.sin(p.progress * Math.PI) * arcH;
          if (p.isSiege) {
            ctx.save();
            ctx.fillStyle = 'rgba(234, 88, 12, 0.35)';
            ctx.beginPath();
            ctx.arc(cx, cy, 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#44403c';
            ctx.beginPath();
            ctx.arc(cx, cy, 5.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fb923c';
            ctx.beginPath();
            ctx.arc(cx - 1.5, cy - 1.5, 2.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Draw Units
        for (const u of this.battle.units) {
          if (u.hp <= 0) continue;
          this.drawUnit(ctx, u);
        }

        // Draw Melee Ink & Steel Sparks
        for (const sp of this.battle.sparks) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Draw Duel Clash & Calligraphic Shockwave Effects (Phase 44)
        for (const ef of this.battle.effects) {
          if (ef.type === 'duel') {
            const pulse = 1 + Math.sin(ef.life * 14) * 0.22;
            ctx.save();
            // Outer golden qi shockwave + inner crimson ring
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.arc(ef.x, ef.y, 28 * pulse, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(197, 48, 36, 0.72)';
            ctx.lineWidth = 1.8;
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.arc(ef.x, ef.y, 38 * pulse, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.font = 'bold 12.5px "Spectral", "Noto Serif", serif';
            ctx.textAlign = 'center';
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'rgba(15, 12, 10, 0.85)';
            ctx.strokeText('⚔ ĐẤU ĐƠN', ef.x, ef.y - 38);
            ctx.fillStyle = '#fde047';
            ctx.fillText('⚔ ĐẤU ĐƠN', ef.x, ef.y - 38);
            ctx.restore();
          } else if (ef.type === 'skill' || ef.type === 'ambush' || ef.type === 'aoe') {
            const pct = 1 - ef.life / ef.maxLife;
            ctx.save();
            ctx.globalAlpha = Math.max(0, ef.life / ef.maxLife);
            ctx.strokeStyle = ef.color;
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(ef.x, ef.y, 18 + pct * 74, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(ef.x, ef.y, 12 + pct * 48, 0, Math.PI * 2);
            ctx.stroke();
            ctx.font = 'bold 13px "Spectral", "Noto Serif", serif';
            ctx.textAlign = 'center';
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'rgba(15, 12, 10, 0.85)';
            ctx.strokeText(`✦ ${ef.text}`, ef.x, ef.y - 36 - pct * 20);
            ctx.fillStyle = ef.color;
            ctx.fillText(`✦ ${ef.text}`, ef.x, ef.y - 36 - pct * 20);
            ctx.restore();
          }
        }

        // Snow Weather Overlay
        if (this.weather === 'snow') {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
          for (const p of this.snowParticles) {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();
      },

      // Phase 44: Unit Banner & Multi-Soldier Formation Metadata
      getUnitBannerMeta(u) {
        const typeGlyphs = {
          cavalry: '騎', heavy_cav: '騎', light_cav: '騎', horse_archer: '弓',
          spear: '槍', infantry: '刀', heavy_inf: '盾', sword: '刀',
          archer: '弓', crossbow: '弩', siege: '車'
        };
        const typeSlots = {
          cavalry: 12, heavy_cav: 12, light_cav: 12, horse_archer: 12,
          siege: 6, archer: 18, crossbow: 18, spear: 20, infantry: 20, heavy_inf: 20, sword: 20
        };
        const wxMap = {
          cavalry: '#c53024', heavy_cav: '#c53024', light_cav: '#c53024',
          spear: '#23704b', archer: '#1d4ed8', crossbow: '#1d4ed8', horse_archer: '#1d4ed8',
          infantry: '#6b21a8', heavy_inf: '#6b21a8', sword: '#6b21a8', siege: '#b47b09'
        };
        const gen = (typeof GENERALS !== 'undefined' && GENERALS[u.general]) || { id: 'none' };
        const slots = typeSlots[u.type] || 18;
        const hpRatio = Math.max(0, Math.min(1, (u.hp || 0) / Math.max(1, u.maxHp || 1)));
        const aliveSoldiers = u.alive === false || hpRatio <= 0 ? 0 : Math.max(1, Math.ceil(slots * hpRatio));
        const glyph = gen.id !== 'none' ? '帥' : (typeGlyphs[u.type] || '兵');
        const wxColor = wxMap[u.type] || '#b47b09';
        return {
          glyph,
          soldierSlots: slots,
          aliveSoldiers,
          wxColor,
          isRouting: Boolean(u.routed),
          isLowMorale: (u.morale ?? 100) < 35
        };
      },

      drawUnit(ctx, u) {
        const isBL = u.faction === 'BL';
        const isSelected = u.id === this.selectedUnitId;
        const base = UNIT_TYPES[u.type];
        const gen = GENERALS[u.general] || { id: 'none', name: '' };
        const meta = this.getUnitBannerMeta(u);
        const tNow = (this.battle && this.battle.time) || 0;
        const windDir = (this.battle && this.battle.windDirection) || 'calm';
        const isNight = Boolean(this.battle && this.battle.nightBattle);

        ctx.save();
        ctx.translate(u.x, u.y);
        if (u.routed) ctx.globalAlpha = 0.56;
        if (u.hidden) ctx.globalAlpha = 0.62;

        // Active buff aura
        if (u.buffTimer > 0) {
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2.2;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.arc(0, 0, 31, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Selection halo
        if (isSelected) {
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(0, 0, 29, 0, Math.PI * 2);
          ctx.stroke();
        }

        // === PHASE 44: ROTATED MULTI-SOLDIER FORMATION FOOTPRINT ===
        ctx.save();
        ctx.rotate(u.facing || 0);

        // Facing directional wedge
        ctx.fillStyle = isBL ? 'rgba(185, 28, 28, 0.85)' : 'rgba(30, 58, 95, 0.85)';
        ctx.beginPath();
        ctx.moveTo(29, 0);
        ctx.lineTo(21, -6.5);
        ctx.lineTo(21, 6.5);
        ctx.closePath();
        ctx.fill();

        // Translucent tactical formation footprint
        ctx.fillStyle = isBL ? 'rgba(155, 28, 28, 0.22)' : 'rgba(30, 58, 95, 0.24)';
        ctx.strokeStyle = u.hidden ? '#86efac' : (gen.id !== 'none' ? '#f59e0b' : (isBL ? 'rgba(185,28,28,0.68)' : 'rgba(30,58,95,0.68)'));
        ctx.lineWidth = gen.id !== 'none' ? 2 : 1.3;
        if (u.hidden) ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.roundRect(-22, -14, 44, 28, 4);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);

        // Individual Soldier Rank Dots (scaled to aliveSoldiers / soldierSlots)
        const cols = meta.soldierSlots <= 6 ? 3 : meta.soldierSlots <= 12 ? 4 : 5;
        const rows = Math.ceil(meta.soldierSlots / cols);
        const dx = 34 / Math.max(1, cols - 1);
        const dy = 20 / Math.max(1, rows - 1);
        let drawnCnt = 0;
        for (let r = 0; r < rows && drawnCnt < meta.aliveSoldiers; r++) {
          for (let c = 0; c < cols && drawnCnt < meta.aliveSoldiers; c++) {
            const sx = -17 + c * dx;
            const sy = -10 + r * dy;
            ctx.fillStyle = isBL ? '#9b1c1c' : '#1e3a5f';
            ctx.beginPath();
            ctx.arc(sx, sy, meta.soldierSlots <= 12 ? 2.7 : 2.1, 0, Math.PI * 2);
            ctx.fill();
            // Metallic helmet/spear glint
            ctx.fillStyle = isBL ? '#fde68a' : '#cbd5e1';
            ctx.beginPath();
            ctx.arc(sx + 0.7, sy - 0.6, 0.9, 0, Math.PI * 2);
            ctx.fill();
            drawnCnt++;
          }
        }

        // Hero Vanguard Gold Star Dot in Formation Center
        if (gen.id !== 'none') {
          ctx.fillStyle = u.skillCd <= 0 ? '#fde047' : '#d97706';
          ctx.strokeStyle = '#1c1917';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();

        // === PHASE 44: FLOATING WAVING SILK CALLIGRAPHIC BANNER (TW:3K) ===
        const wave = Math.sin(tNow * 6 + u.x * 0.05) * 2.5;
        const windBias = windDir === 'east' ? 4 : (windDir === 'west' ? -4 : 0);
        const poleX = -2;
        const poleTop = -31;

        ctx.save();
        // Pole
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(poleX, -10);
        ctx.lineTo(poleX, poleTop);
        ctx.stroke();

        // Waving Silk Cloth Pennant
        const lowMoralePulse = meta.isLowMorale && Math.sin(tNow * 14) > 0;
        const flagFill = meta.isRouting ? '#f8fafc' : (lowMoralePulse ? '#dc2626' : (isBL ? '#9b1c1c' : '#1e3a5f'));
        const flagBorder = meta.isRouting ? '#94a3b8' : (gen.id !== 'none' ? '#fbbf24' : meta.wxColor);
        const dir = windBias < 0 ? -1 : 1;
        ctx.fillStyle = flagFill;
        ctx.strokeStyle = flagBorder;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(poleX, poleTop);
        ctx.quadraticCurveTo(poleX + 11 * dir, poleTop - 2 + wave * 0.5, poleX + 22 * dir + windBias * 0.5, poleTop + 1 + wave);
        ctx.lineTo(poleX + 20 * dir + windBias * 0.5, poleTop + 15 + wave);
        ctx.quadraticCurveTo(poleX + 10 * dir, poleTop + 13 + wave * 0.5, poleX, poleTop + 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Wu Xing Calligraphy Glyph on Banner
        ctx.fillStyle = meta.isRouting ? '#475569' : '#fef3c7';
        ctx.font = 'bold 10px "Spectral", "Noto Serif", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(meta.isRouting ? '降' : meta.glyph, poleX + 10 * dir, poleTop + 7.5 + wave * 0.35);
        ctx.restore();

        // HP & Morale mini bars below block
        const barW = 46;
        const hpRatio = Math.max(0, u.hp / u.maxHp);
        const morRatio = Math.max(0, u.morale / 100);

        ctx.fillStyle = 'rgba(28, 25, 23, 0.80)';
        ctx.fillRect(-barW / 2, 17, barW, 4);
        ctx.fillStyle = isBL ? '#ef4444' : '#3b82f6';
        ctx.fillRect(-barW / 2, 17, barW * hpRatio, 4);

        ctx.fillStyle = 'rgba(28, 25, 23, 0.72)';
        ctx.fillRect(-barW / 2, 22, barW, 3);
        ctx.fillStyle = morRatio > 0.4 ? '#f59e0b' : '#dc2626';
        ctx.fillRect(-barW / 2, 22, barW * morRatio, 3);

        // Name / Status label above banner
        ctx.font = '600 10px "Plus Jakarta Sans", Inter, sans-serif';
        ctx.textAlign = 'center';
        let topLabel = gen.id !== 'none' ? gen.name : (base ? base.short : u.name);
        let lblColor = isNight ? '#f8fafc' : '#1c1917';
        if (u.routed) { topLabel = '🏳 VỠ TRẬN'; lblColor = '#dc2626'; }
        else if (u.skillBannerTimer > 0) { topLabel = `✦ ${u.skillBannerText}`; lblColor = '#d97706'; }
        else if (u.ambushFlashTimer > 0) { topLabel = '🌿 PHỤC KÍCH!'; lblColor = '#16a34a'; }
        else if (u.flankTimer > 0) { topLabel = '⚠ BỊ BỌC HẬU!'; lblColor = '#dc2626'; }
        else if (u.hidden) { topLabel = `${topLabel} (Ẩn)`; lblColor = '#16a34a'; }
        ctx.fillStyle = lblColor;
        ctx.fillText(topLabel, 0, isSelected ? -41 : -37);

        ctx.restore();
      }
    };


    // =========================================================================
    // 6. GRAND STRATEGY CAMPAIGN ENGINE (GIAI ĐOẠN 3: BẮC LƯƠNG – BẮC MÃNG)
    // =========================================================================

    const SEASONS = [
      { id: 'spring', name: 'Mùa Xuân', badge: 'bg-emerald-100 text-emerald-900 border-emerald-300', foodProdMult: 1.0, goldProdMult: 1.0, foodUpkeepMult: 1.0, weather: 'clear', rule: 'Mùa Xuân: Thời tiết quang đãng, thành nhà tự hồi +12% quân số.' },
      { id: 'summer', name: 'Mùa Hạ', badge: 'bg-amber-100 text-amber-900 border-amber-300', foodProdMult: 1.0, goldProdMult: 1.2, foodUpkeepMult: 1.0, weather: 'clear', rule: 'Mùa Hạ: Giao thương thuận lợi (+20% Bạc thu nhập).' },
      { id: 'autumn', name: 'Mùa Thu', badge: 'bg-orange-100 text-orange-900 border-orange-300', foodProdMult: 1.4, goldProdMult: 1.0, foodUpkeepMult: 1.0, weather: 'clear', rule: 'Mùa Thu: Thu hoạch lớn (+40% Quân Lương) — tích trữ cho mùa Đông!' },
      { id: 'winter', name: 'Mùa Đông', badge: 'bg-sky-100 text-sky-900 border-sky-300', foodProdMult: 0.65, goldProdMult: 0.9, foodUpkeepMult: 1.6, weather: 'snow', rule: 'Mùa Đông: Tiêu hao lương x1.6, sản lượng lương -35%, Sa Bàn có Đại Tuyết!' }
    ];

    const RECRUIT_COSTS = {
      heavy_cav: { gold: 240, food: 120, name: 'Đại Tuyết Thiết Kỵ' },
      spear: { gold: 150, food: 80, name: 'Trường Thương Bắc Lương' },
      infantry: { gold: 160, food: 85, name: 'Đao Thuẫn Trọng Bộ' },
      archer: { gold: 170, food: 75, name: 'U Yên Cung Nỏ' },
      siege: { gold: 260, food: 90, name: 'Thần Cơ Xe Bắn Đá' }
    };

    const CITY_TERRAINS = {
      hill_fort: [
        { type: 'hill', name: 'Gò Cao Thủ Thành', x: 200, y: 300, rx: 90, ry: 80 },
        { type: 'forest', name: 'Rừng Rậm Cánh Bắc', x: 310, y: 120, rx: 88, ry: 60 },
        { type: 'hill', name: 'Đồi Tuyết Đông', x: 700, y: 310, rx: 82, ry: 68 }
      ],
      ambush_pass: [
        { type: 'forest', name: 'Mật Lâm Phục Kích Bắc', x: 280, y: 130, rx: 102, ry: 68 },
        { type: 'forest', name: 'Mật Lâm Phục Kích Nam', x: 280, y: 470, rx: 102, ry: 68 },
        { type: 'hill', name: 'Cao Điểm Giữa', x: 185, y: 300, rx: 80, ry: 70 }
      ],
      steppe_plains: [
        { type: 'hill', name: 'Gò Thảo Nguyên Tây', x: 200, y: 260, rx: 78, ry: 65 },
        { type: 'forest', name: 'Rừng Thông Nhỏ', x: 520, y: 470, rx: 86, ry: 60 },
        { type: 'hill', name: 'Gò Vương Đình', x: 750, y: 310, rx: 86, ry: 72 }
      ],
      capital_siege: [
        { type: 'wall', name: 'Tường Thành Bắc', x: 565, y: 118, w: 46, h: 205 },
        { type: 'gate', name: 'Cửa Ải Thủ Đô', x: 565, y: 300, w: 72, h: 136 },
        { type: 'wall', name: 'Tường Thành Nam', x: 565, y: 482, w: 46, h: 205 },
        { type: 'hill', name: 'Đồi Công Thành', x: 195, y: 300, rx: 78, ry: 72 },
        { type: 'hill', name: 'Vọng Lâu Nội Thành', x: 760, y: 300, rx: 74, ry: 68 }
      ]
    };

    const REFORMS = [
      // Nhánh 1: Nông Thương
      { id: 'thuy_loi', branch: 'Nông Thương', branchColor: '#15803d', tier: 1, req: null, name: 'Thủy Lợi Đồn Điền', desc: '+20% sản lượng Lương toàn quốc & giảm -15% tiêu hao lương Mùa Đông.' },
      { id: 'thuong_dao', branch: 'Nông Thương', branchColor: '#15803d', tier: 2, req: 'thuy_loi', name: 'Thương Đạo Trung Nguyên', desc: '+22% thu nhập Bạc toàn quốc & +4 Trị An mỗi thành hàng lượt.' },
      // Nhánh 2: Binh Pháp
      { id: 'luyen_quan', branch: 'Binh Pháp', branchColor: '#9b1c1c', tier: 1, req: null, name: 'Nghiêm Minh Quân Kỷ', desc: '+10% sát thương & +8 sĩ khí khởi đầu cho toàn quân phe bạn trên sa bàn.' },
      { id: 'tinh_nhue', branch: 'Binh Pháp', branchColor: '#9b1c1c', tier: 2, req: 'luyen_quan', name: 'Bách Chiến Tinh Binh', desc: 'Giảm -25% phí duy trì Bạc quân đoàn & +12% phòng thủ trên sa bàn.' },
      // Nhánh 3: Giang Hồ
      { id: 'chieu_hien', branch: 'Giang Hồ', branchColor: '#92400e', tier: 1, req: null, name: 'Chiêu Hiền Đãi Sĩ', desc: 'Giảm -25% phí chiêu mộ Khách Khanh & +12 Độ Hài Lòng cho mọi tướng.' },
      { id: 'kiem_dao', branch: 'Giang Hồ', branchColor: '#92400e', tier: 2, req: 'chieu_hien', name: 'Võ Học Thông Thần', desc: '+50% XP tướng sau trận & tăng sức mạnh tuyệt kỹ trên sa bàn.' },
      // Nhánh 4: Tình Báo
      { id: 'mat_tham', branch: 'Tình Báo', branchColor: '#1e3a5f', tier: 1, req: null, name: 'Mạng Lưới Mật Thám', desc: 'Giảm phí Phái Mật Thám còn 70 Bạc & lập tức +10 Uy Tín Triều Chính.' },
      { id: 'noi_gian', branch: 'Tình Báo', branchColor: '#1e3a5f', tier: 2, req: 'mat_tham', name: 'Nội Gián Mở Cửa Ải', desc: 'Khi công thành thủ đô, tự động phá sập sẵn Tường Thành Bắc ngay đầu trận!' }
    ];

    const ANCILLARIES = {
      tu_dong: { id: 'tu_dong', slot: 'weapon', name: 'Tú Đông Đao', cost: 220, martial: 10, cmd: 0, chargeMult: 1.12, desc: '+10 Vũ Lực, +12% sát thương xung kích' },
      xuan_loi: { id: 'xuan_loi', slot: 'weapon', name: 'Xuân Lôi Đao', cost: 210, martial: 8, cmd: 2, cdMult: 0.85, desc: '+8 Vũ Lực, -15% hồi chiêu tuyệt kỹ' },
      dai_luong_long_tuoc: { id: 'dai_luong_long_tuoc', slot: 'weapon', name: 'Đại Lương Long Tước', cost: 280, martial: 12, cmd: 10, desc: '+12 Vũ Lực, +10 Thống Soái' },
      moc_ma_nguu: { id: 'moc_ma_nguu', slot: 'weapon', name: 'Kiếm Mộc Mã Ngưu', cost: 300, martial: 14, cmd: 4, atkMult: 1.08, desc: '+14 Vũ Lực, +8% sát thương xuyên giáp' },
      mai_tu_tuu: { id: 'mai_tu_tuu', slot: 'weapon', name: 'Thương Mai Tử Tửu', cost: 240, martial: 11, cmd: 4, vsCavMult: 1.15, desc: '+11 Vũ Lực, +15% sát thương chống Kỵ' },
      sat_sinh_dao: { id: 'sat_sinh_dao', slot: 'weapon', name: 'Sát Sinh Đao', cost: 230, martial: 9, cmd: 2, moraleShock: 3.5, desc: '+9 Vũ Lực, gây thêm -3.5 sĩ khí mỗi đòn' },
      tuyet_long_ma: { id: 'tuyet_long_ma', slot: 'mount', name: 'Đại Tuyết Long Mã', cost: 200, martial: 2, cmd: 6, speedMult: 1.14, desc: '+14% tốc độ hành quân, +6 Thống Soái' },
      bach_ho_ky: { id: 'bach_ho_ky', slot: 'mount', name: 'Hàn Băng Chiến Mã', cost: 190, martial: 2, cmd: 4, speedMult: 1.10, snowImmune: true, desc: '+10% tốc độ, miễn giảm tốc do Đại Tuyết' }
    };

    const ARMY_STANCES = {
      march: { id: 'march', name: 'Hành Quân', icon: '⚔', desc: 'Tự do hành quân và công thành bình thường.' },
      ambush: { id: 'ambush', name: 'Phục Kích', icon: '🌿', desc: 'Ẩn binh phục kích: nếu địch kéo tới đánh, địch giảm -18 sĩ khí & -12% tốc độ.' },
      fortify: { id: 'fortify', name: 'Cố Thủ', icon: '🛡', desc: 'Lập trại cố thủ: hồi +14% quân số cuối lượt và tăng +15% phòng thủ khi bị đánh.' }
    };

    const FACTIONS = {
      BL: {
        id: 'BL', name: 'Bắc Lương Vương Phủ', shortName: 'Bắc Lương', upper: 'BẮC LƯƠNG',
        leaderId: 'tu_phuong_nien', leaderTitle: 'Thế Tử Từ Phượng Niên',
        capitalId: 'langchau', capitalName: 'Lăng Châu',
        startCityId: 'culoc', startArmyId: 'army_bl_1',
        targetCityId: 'vuongdinh', targetCityName: 'Bắc Mãng Vương Đình',
        startGold: 1150, startFood: 1350,
        color: '#9b1c1c', badgeCls: 'bg-red-100 text-[#9b1c1c] border-red-300', btnCls: 'bg-[#9b1c1c] hover:bg-[#7f1d1d]',
        perk: '4 thành trì Tây Bắc, 2 quân đoàn tinh nhuệ (Trần Chi Báo, Viên Tả Tông, Từ Phượng Niên).',
        objectiveHtml: 'Mục tiêu: Giữ vững Lăng Châu và đánh chiếm <strong>Bắc Mãng Vương Đình</strong> ở góc Đông Bắc.'
      },
      BM: {
        id: 'BM', name: 'Bắc Mãng Vương Đình', shortName: 'Bắc Mãng', upper: 'BẮC MÃNG',
        leaderId: 'thac_bat_bo_tat', leaderTitle: 'Quân Thần Thác Bạt Bồ Tát',
        capitalId: 'vuongdinh', capitalName: 'Bắc Mãng Vương Đình',
        startCityId: 'holokhau', startArmyId: 'army_bm_1',
        targetCityId: 'langchau', targetCityName: 'Lăng Châu',
        startGold: 1300, startFood: 1500,
        color: '#1e3a5f', badgeCls: 'bg-blue-100 text-[#1e3a5f] border-blue-300', btnCls: 'bg-[#1e3a5f] hover:bg-[#172554]',
        perk: '5 thành trì Thảo Nguyên, 3 quân đoàn thiết kỵ áp đảo (Thác Bạt Bồ Tát, Đổng Trác, Hồ Lạc Khôi).',
        objectiveHtml: 'Mục tiêu: Giữ vững Vương Đình và Nam hạ đánh chiếm <strong>Lăng Châu</strong> của Bắc Lương.'
      },
      LD: {
        id: 'LD', name: 'Ly Dương Vương Triều', shortName: 'Ly Dương', upper: 'LY DƯƠNG',
        leaderId: 'co_kiem_duong', leaderTitle: 'Binh Thánh Cố Kiếm Đường',
        capitalId: 'thaian', capitalName: 'Thái An Thành',
        startCityId: 'thaian', startArmyId: 'army_ld_1',
        targetCityId: 'langchau', targetCityName: 'Lăng Châu',
        startGold: 1450, startFood: 1300,
        color: '#92400e', badgeCls: 'bg-amber-100 text-amber-900 border-amber-300', btnCls: 'bg-[#92400e] hover:bg-[#78350f]',
        perk: 'Quốc khố Thái An giàu có (+1450 Bạc), Cấm Vệ Binh Thánh Cố Kiếm Đường & Nhân Miêu Hàn Điêu Tự.',
        objectiveHtml: 'Mục tiêu: Giữ vững Thái An Thành và thu phục <strong>Lăng Châu</strong> thống nhất Trung Nguyên.'
      },
      TS: {
        id: 'TS', name: 'Tây Sở Phục Quốc', shortName: 'Tây Sở', upper: 'TÂY SỞ',
        leaderId: 'tao_truong_khanh', leaderTitle: 'Thanh Y Nho Thánh Tào Trường Khanh',
        capitalId: 'taysocodo', capitalName: 'Tây Sở Cố Đô',
        startCityId: 'taysocodo', startArmyId: 'army_ts_1',
        targetCityId: 'thaian', targetCityName: 'Thái An Thành',
        startGold: 1250, startFood: 1400,
        color: '#6b21a8', badgeCls: 'bg-purple-100 text-purple-900 border-purple-300', btnCls: 'bg-[#6b21a8] hover:bg-[#581c87]',
        perk: 'Nhất Khí Bát Đẩu: Tào Trường Khanh & Công chúa Khương Nê dẫn Thanh Y Nho Quân phục quốc.',
        objectiveHtml: 'Mục tiêu: Giữ vững Tây Sở Cố Đô và Bắc phạt công hạ <strong>Thái An Thành</strong> của Ly Dương.'
      },
      DV: {
        id: 'DV', name: 'Đông Việt Vương Quốc', shortName: 'Đông Việt', upper: 'ĐÔNG VIỆT',
        leaderId: 'dong_viet_tuong', leaderTitle: 'Đông Việt Kiếm Trì Chủ Ngô Vĩ',
        capitalId: 'dongvietdo', capitalName: 'Đông Việt Đô',
        startCityId: 'dongvietdo', startArmyId: 'army_dv_1',
        targetCityId: 'thaian', targetCityName: 'Thái An Thành',
        startGold: 1350, startFood: 1350,
        color: '#0f766e', badgeCls: 'bg-teal-100 text-teal-900 border-teal-300', btnCls: 'bg-[#0f766e] hover:bg-[#115e59]',
        perk: 'Cường quốc phương Đông (Ngô Vĩ Đông Việt Kiếm Trì), đối đầu trực diện cánh quân Cố Kiếm Đường.',
        objectiveHtml: 'Mục tiêu: Giữ vững Đông Việt Đô, liên kết Nam Đường & Tây Sở công hạ <strong>Thái An Thành</strong>.'
      },
      BH: {
        id: 'BH', name: 'Bắc Hán Vương Quốc', shortName: 'Bắc Hán', upper: 'BẮC HÁN',
        leaderId: 'bac_han_vuong', leaderTitle: 'Bắc Hán Thống Lĩnh Lưu Sùng Uy',
        capitalId: 'bachando', capitalName: 'Bắc Hán Đô',
        startCityId: 'bachando', startArmyId: 'army_bh_1',
        targetCityId: 'thaian', targetCityName: 'Thái An Thành',
        startGold: 1200, startFood: 1350,
        color: '#b45309', badgeCls: 'bg-orange-100 text-orange-900 border-orange-300', btnCls: 'bg-[#b45309] hover:bg-[#92400e]',
        perk: 'Án ngữ vùng Tây Bắc giữa Từ Kiêu và thảo nguyên Bắc Mãng, nổi danh kỵ binh thiện chiến vùng biên.',
        objectiveHtml: 'Mục tiêu: Giữ vững Bắc Hán Đô, liên kết Đại Ngụy đánh chiếm <strong>Thái An Thành</strong>.'
      },
      DN: {
        id: 'DN', name: 'Đại Ngụy Vương Quốc', shortName: 'Đại Ngụy', upper: 'ĐẠI NGỤY',
        leaderId: 'dai_nguy_tuong', leaderTitle: 'Nguyên Soái Hứa Chử Kiên',
        capitalId: 'nguydo', capitalName: 'Đại Ngụy Đô',
        startCityId: 'nguydo', startArmyId: 'army_dn_1',
        targetCityId: 'thaian', targetCityName: 'Thái An Thành',
        startGold: 1300, startFood: 1400,
        color: '#475569', badgeCls: 'bg-slate-200 text-slate-900 border-slate-400', btnCls: 'bg-[#475569] hover:bg-[#334155]',
        perk: 'Ngụy Vũ Trọng Giáp danh chấn Trung Nguyên, án ngữ Cự Lộc Thành và chặn trực diện Bắc Mãng – Ly Dương.',
        objectiveHtml: 'Mục tiêu: Giữ vững Đại Ngụy Đô, Hợp Tung cùng Bắc Hán & Tây Sở công hạ <strong>Thái An Thành</strong>.'
      },
      HS: {
        id: 'HS', name: 'Hậu Tống – Hậu Tùy', shortName: 'Hậu Tống', upper: 'HẬU TỐNG',
        leaderId: 'hau_tong_tuong', leaderTitle: 'Khâm Sai Triệu Văn Khanh',
        capitalId: 'bienkinh', capitalName: 'Biện Kinh',
        startCityId: 'bienkinh', startArmyId: 'army_hs_1',
        targetCityId: 'thaian', targetCityName: 'Thái An Thành',
        startGold: 1550, startFood: 1300,
        color: '#be185d', badgeCls: 'bg-pink-100 text-pink-900 border-pink-300', btnCls: 'bg-[#be185d] hover:bg-[#9d174d]',
        perk: 'Tả hữu phùng nguyên ngoại giao bậc thầy (+1550 Bạc), dễ chiêu mộ Khách Khanh Giang Hồ & phát động Hợp Tung.',
        objectiveHtml: 'Mục tiêu: Sinh tồn bằng ngoại giao Hợp Tung, mượn sức chư quốc công hạ <strong>Thái An Thành</strong>.'
      },
      ND: {
        id: 'ND', name: 'Nam Đường Vương Quốc', shortName: 'Nam Đường', upper: 'NAM ĐƯỜNG',
        leaderId: 'co_dai_to', leaderTitle: 'Nam Đường Danh Tướng Cố Đại Tổ',
        capitalId: 'namduongdo', capitalName: 'Nam Đường Đô',
        startCityId: 'namduongdo', startArmyId: 'army_nd_1',
        targetCityId: 'thaian', targetCityName: 'Thái An Thành',
        startGold: 1500, startFood: 1450,
        color: '#0369a1', badgeCls: 'bg-sky-100 text-sky-900 border-sky-300', btnCls: 'bg-[#0369a1] hover:bg-[#075985]',
        perk: 'Cố Đại Tổ từng đại phá quân Ly Dương ngay ngoài quốc môn; quốc khố Giang Nam giàu có (+1500 Bạc).',
        objectiveHtml: 'Mục tiêu: Giữ vững Nam Đường Đô, liên kết Tây Sở & Đông Việt Bắc phạt <strong>Thái An Thành</strong>.'
      },
      TT: {
        id: 'TT', name: 'Tây Thục Vương Quốc', shortName: 'Tây Thục', upper: 'TÂY THỤC',
        leaderId: 'tay_thuc_kiem_hoang', leaderTitle: 'Tây Thục Kiếm Hoàng Tô Mậu',
        capitalId: 'thanhdo', capitalName: 'Thành Đô',
        startCityId: 'thanhdo', startArmyId: 'army_tt_1',
        targetCityId: 'langchau', targetCityName: 'Lăng Châu',
        startGold: 1200, startFood: 1450,
        color: '#15803d', badgeCls: 'bg-green-100 text-green-900 border-green-300', btnCls: 'bg-[#15803d] hover:bg-[#166534]',
        perk: 'Tây Thục Kiếm Hoàng nhất kiếm tử thủ quốc đô; địa thế Kiếm Các – Tam Hiệp hiểm trở bậc nhất Xuân Thu.',
        objectiveHtml: 'Mục tiêu: Giữ vững Kiếm Các & Thành Đô, tiến chiếm <strong>Lăng Châu</strong> phá thế gọng kìm Từ Kiêu.'
      }
    };

    // =========================================================================
    // PHASE 20: 8 STRATEGIC RESOURCES & 4 ASYMMETRIC FACTION MECHANICS
    // =========================================================================
    const STRATEGIC_RESOURCES = {
      warhorses: {
        id: 'warhorses', name: 'Chiến Mã', short: 'Mã', icon: '🐎',
        color: '#b45309', badgeCls: 'bg-amber-100 text-amber-950 border-amber-300',
        desc: '-12% phí duy trì quân mỗi bãi ngựa (tối đa -24%) & +6% công Thiết Kỵ.'
      },
      salt_iron: {
        id: 'salt_iron', name: 'Diêm Thiết', short: 'Thiết', icon: '⚒',
        color: '#475569', badgeCls: 'bg-slate-100 text-slate-900 border-slate-300',
        desc: '+110 Bạc/lượt độc quyền muối sắt & +6% giáp quân đội.'
      },
      silk: {
        id: 'silk', name: 'Tơ Lụa', short: 'Lụa', icon: '🧵',
        color: '#7e22ce', badgeCls: 'bg-purple-100 text-purple-900 border-purple-300',
        desc: '+35% doanh thu Hiệp Ước Thông Thương mỗi thành Tơ Lụa.'
      },
      grain: {
        id: 'grain', name: 'Lương Thảo', short: 'Lương', icon: '🌾',
        color: '#15803d', badgeCls: 'bg-emerald-100 text-emerald-900 border-emerald-300',
        desc: '+120 Lương/lượt & tăng tốc hồi phục Quân Lương cho quân đoàn.'
      },
      trade_port: {
        id: 'trade_port', name: 'Thương Cảng', short: 'Cảng', icon: '⚓',
        color: '#0369a1', badgeCls: 'bg-sky-100 text-sky-900 border-sky-300',
        desc: '+125 Bạc/lượt & +45 Bạc cho mỗi nước đang giao thương.'
      },
      sword_tomb: {
        id: 'sword_tomb', name: 'Kiếm Trủng', short: 'Kiếm', icon: '⚔',
        color: '#9b1c1c', badgeCls: 'bg-red-100 text-red-900 border-red-300',
        desc: '+18% tỉ lệ rơi Thần Binh sau thắng trận & +5% uy lực Đấu Tướng.'
      },
      academy: {
        id: 'academy', name: 'Học Cung', short: 'Học', icon: '📜',
        color: '#4338ca', badgeCls: 'bg-indigo-100 text-indigo-900 border-indigo-300',
        desc: '+15 Uy Danh toàn quốc mỗi thành & thúc đẩy sĩ khí Nho tướng.'
      },
      copper_mine: {
        id: 'copper_mine', name: 'Đồng Khoáng', short: 'Đồng', icon: '⛏',
        color: '#c2410c', badgeCls: 'bg-orange-100 text-orange-950 border-orange-300',
        desc: '-4% Tham Nhũng toàn quốc mỗi mỏ & +70 Bạc đúc tiền/lượt.'
      }
    };

    const CITY_RESOURCE_MAP = {
      langchau: 'copper_mine',
      uchau: 'warhorses',
      luuchau: 'grain',
      culoc: 'salt_iron',
      holokhau: 'warhorses',
      modung: 'warhorses',
      donhoang: 'salt_iron',
      longyeu: 'sword_tomb',
      vuongdinh: 'copper_mine',
      taythuc: 'sword_tomb',
      taysocodo: 'silk',
      dongviet: 'trade_port',
      thaian: 'academy',
      // Xuân Thu Cửu Quốc extra cities
      bachando: 'warhorses',
      nguydo: 'salt_iron',
      bienkinh: 'academy',
      hautuy: 'salt_iron',
      dongvietdo: 'trade_port',
      quanglang: 'trade_port',
      kimlang: 'silk',
      coike: 'trade_port',
      namduongdo: 'silk',
      honam: 'grain',
      kiemcac: 'sword_tomb',
      thanhdo: 'grain'
    };

    const FACTION_MECHANICS = {
      BL: {
        name: 'Quân Uy Bắc Lương',
        start: 60,
        barColor: '#9b1c1c',
        tiers: [
          { min: 75, label: 'Thiết Kỵ Vô Địch (-15% Phí Quân, -2 Triều Đình/lượt)', upkeepMult: 0.85, taxMult: 1.05, corrDelta: 0, poDelta: 2, trustDelta: -2 },
          { min: 40, label: 'Bình Hoành Tây Bắc (+8% Thuế, +3 Trị An)', upkeepMult: 1.0, taxMult: 1.08, corrDelta: 0, poDelta: 3, trustDelta: 0 },
          { min: 0,  label: 'Binh Quyền Lung Lay (+12% Phí Quân, -4 Trị An)', upkeepMult: 1.12, taxMult: 0.95, corrDelta: 3, poDelta: -4, trustDelta: 1 }
        ],
        edicts: [
          { id: 'bl_muster', label: 'Đốc Chiến Thiết Kỵ (-25)', cost: 25, tip: 'Toàn quân đoàn hồi +20 Quân Lương & +10% quân số.' },
          { id: 'bl_memorial', label: 'Dâng Biểu Trấn An (-15)', cost: 15, tip: '+12 Triều Đình & +8 Độ Hài Lòng toàn tướng.' }
        ]
      },
      LD: {
        name: 'Long Trì Khí Vận',
        start: 65,
        barColor: '#92400e',
        tiers: [
          { min: 75, label: 'Thiên Mệnh Quy Tâm (+18% Thuế, -6% Tham Nhũng)', upkeepMult: 1.0, taxMult: 1.18, corrDelta: -6, poDelta: 4, trustDelta: 1 },
          { min: 40, label: 'Chính Thống Trung Nguyên (+8% Thuế)', upkeepMult: 1.0, taxMult: 1.08, corrDelta: 0, poDelta: 1, trustDelta: 0 },
          { min: 0,  label: 'Long Khí Suy Vi (+8% Tham Nhũng, -5 Trị An)', upkeepMult: 1.05, taxMult: 0.92, corrDelta: 8, poDelta: -5, trustDelta: -1 }
        ],
        edicts: [
          { id: 'ld_decree', label: 'Ban Sắc Thiên Tử (-30)', cost: 30, tip: '+250 Bạc quốc khố & +10 Trị An mọi thành.' },
          { id: 'ld_censure', label: 'Truyền Chiếu Suy Địch (-25)', cost: 25, tip: '+15 Uy Tín ngoại giao & +1 điểm đóng Khí Cụ nếu đang vây thành.' }
        ]
      },
      BM: {
        name: 'Huyết Khí Thảo Nguyên',
        start: 70,
        barColor: '#1e3a5f',
        tiers: [
          { min: 75, label: 'Nam Hạ Cuồng Triều (-20% Phí Quân, +15% Chiến Lợi)', upkeepMult: 0.80, taxMult: 1.05, corrDelta: 0, poDelta: 2, trustDelta: 0 },
          { min: 40, label: 'Du Mục Kháng Chiến (-8% Phí Quân)', upkeepMult: 0.92, taxMult: 1.0, corrDelta: 0, poDelta: 0, trustDelta: 0 },
          { min: 0,  label: 'Thảo Nguyên Đói Khát (-15% Thuế, Hao Quân Lương)', upkeepMult: 1.08, taxMult: 0.85, corrDelta: 4, poDelta: -4, trustDelta: 0 }
        ],
        edicts: [
          { id: 'bm_sacrifice', label: 'Huyết Tế Vương Đình (-30)', cost: 30, tip: 'Hồi +15% quân số toàn quân & cho đạo quân đang chọn đi thêm 1 lượt.' },
          { id: 'bm_raid', label: 'Cướp Bóc Biên Ải (-20)', cost: 20, tip: 'Thu ngay +220 Bạc & +200 Lương thảo.' }
        ]
      },
      TS: {
        name: 'Cựu Quốc Nhân Tâm',
        start: 55,
        barColor: '#6b21a8',
        tiers: [
          { min: 75, label: 'Nhất Khí Bát Đẩu (+15% Thuế/Lương, +6 Trị An)', upkeepMult: 0.95, taxMult: 1.15, corrDelta: -3, poDelta: 6, trustDelta: 1 },
          { min: 40, label: 'Phục Quốc Chi Tâm (+8% Thuế, +3 Trị An)', upkeepMult: 1.0, taxMult: 1.08, corrDelta: 0, poDelta: 3, trustDelta: 0 },
          { min: 0,  label: 'Cựu Thần Ly Tán (-10% Thuế, -3 Trị An)', upkeepMult: 1.05, taxMult: 0.90, corrDelta: 4, poDelta: -3, trustDelta: 0 }
        ],
        edicts: [
          { id: 'ts_manifesto', label: 'Hịch Văn Phục Quốc (-30)', cost: 30, tip: '+15 Trị An toàn quốc, +280 Lương & +12 Hài Lòng toàn tướng.' },
          { id: 'ts_persuade', label: 'Khuyên Hàng Cựu Thành (-45)', cost: 45, tip: 'Làm suy yếu -25% quân số 1 đạo địch gần nhất hoặc đẩy nhanh 1 lượt vây thành.' }
        ]
      },
      DEFAULT: {
        name: 'Hợp Tung Khí Vận',
        start: 55,
        barColor: '#0f766e',
        tiers: [
          { min: 75, label: 'Chư Hầu Quy Phục (+12% Thuế, -10% Phí Quân)', upkeepMult: 0.90, taxMult: 1.12, corrDelta: -3, poDelta: 3, trustDelta: 1 },
          { min: 40, label: 'Thế Đứng Vững Vàng (+5% Thuế)', upkeepMult: 1.0, taxMult: 1.05, corrDelta: 0, poDelta: 1, trustDelta: 0 },
          { min: 0,  label: 'Nội Bộ Dao Động (-8% Thuế)', upkeepMult: 1.06, taxMult: 0.92, corrDelta: 4, poDelta: -3, trustDelta: 0 }
        ],
        edicts: [
          { id: 'def_summit', label: 'Hội Minh Chư Quốc (-25)', cost: 25, tip: '+200 Bạc & +10 Triều Đình.' },
          { id: 'def_rally', label: 'Cổ Vũ Tam Quân (-25)', cost: 25, tip: 'Toàn quân đoàn hồi +15% quân số & +15 Quân Lương.' }
        ]
      }
    };

    // =========================================================================
    // PHASE 21: WUXING ASSIGNMENTS (ĐIỀU PHÁI QUAN VIÊN) & SPRING FACTION COUNCIL
    // =========================================================================
    const WUXING_ASSIGNMENTS = {
      metal: {
        id: 'metal', name: 'Giám Sát Công Trình', estate: 'Thợ Thủ Công', turns: 5,
        badgeCls: 'bg-amber-100 text-amber-950 border-amber-400',
        desc: '-6% Tham Nhũng toàn quốc & giảm -20% chi phí nâng cấp tại thành này.'
      },
      wood: {
        id: 'wood', name: 'Khuyến Nông Khai Khẩn', estate: 'Nông Dân', turns: 5,
        badgeCls: 'bg-emerald-100 text-emerald-950 border-emerald-400',
        desc: '+50% sản lượng Lương tại thành này & +3% tăng trưởng nhân khẩu.'
      },
      water: {
        id: 'water', name: 'Chấn Hưng Thương Mại', estate: 'Thương Nhân', turns: 5,
        badgeCls: 'bg-sky-100 text-sky-950 border-sky-400',
        desc: '+60% sản lượng Bạc tại thành này & +45 Bạc giao thương mỗi lượt.'
      },
      fire: {
        id: 'fire', name: 'Đốc Thúc Chiêu Binh', estate: 'Binh Sĩ', turns: 5,
        badgeCls: 'bg-red-100 text-red-950 border-red-400',
        desc: '+15% hồi quân/lượt & +15 Quân Lương cho đạo quân đóng tại thành này.'
      },
      earth: {
        id: 'earth', name: 'Phủ Dụ Dân Tâm', estate: 'Quan Lại', turns: 5,
        badgeCls: 'bg-yellow-100 text-yellow-950 border-yellow-500',
        desc: '+10 Trị An/lượt cho thành này & +25% sản lượng Bạc thuế.'
      }
    };

    const SPRING_COUNCIL_TEMPLATES = [
      {
        id: 'council_water_trade', element: 'water', estate: 'Thương Nhân (Thủy)',
        title: 'Khai Thông Thương Lộ',
        desc: 'Mở cửa thị tứ, giảm thuế quan cho thương hộ để kích thích ngân khố ngay đầu xuân.',
        effectLabel: '+280 Bạc quốc khố, +10 Thanh Thế Lực & +8 Hài Lòng tướng hệ Thủy.',
        costGold: 0, costFood: 0
      },
      {
        id: 'council_wood_harvest', element: 'wood', estate: 'Nông Dân (Mộc)',
        title: 'Tích Cốc Phòng Cơ',
        desc: 'Phát giống vụ xuân, đào mương dẫn thủy và tích trữ quân lương cho chiến dịch dài ngày.',
        effectLabel: '+340 Lương thảo, +10 Trị An toàn quốc & +8 Hài Lòng tướng hệ Mộc.',
        costGold: 60, costFood: 0
      },
      {
        id: 'council_fire_drill', element: 'fire', estate: 'Binh Sĩ (Hỏa)',
        title: 'Chỉnh Đốn Tam Quân',
        desc: 'Tổ chức thao luyện mùa xuân, bổ sung quân lương và trang bị cho mọi quân đoàn tiền tuyến.',
        effectLabel: 'Toàn quân đoàn hồi +18% quân số, +25 Quân Lương & +12 Thanh Thế Lực.',
        costGold: 90, costFood: 0
      },
      {
        id: 'council_earth_reform', element: 'earth', estate: 'Quan Lại (Thổ)',
        title: 'Chỉnh Đốn Lại Trị',
        desc: 'Khảo hạch quan lại các châu quận, chấn chỉnh kỷ cương và củng cố lòng tin Triều Đình.',
        effectLabel: '+15 Triều Đình, -6% Tham Nhũng trong 4 lượt & +12 Uy Tín ngoại giao.',
        costGold: 70, costFood: 0
      },
      {
        id: 'council_metal_fortify', element: 'metal', estate: 'Thợ Thủ Công (Kim)',
        title: 'Tu Sửa Thành Quách',
        desc: 'Huy động công tượng tu bổ tường thành, rèn khí giới và củng cố hậu phương.',
        effectLabel: '+180 Bạc, +12 Trị An mọi thành & +1 điểm Quốc Sách (nếu kho lương ≥ 400).',
        costGold: 0, costFood: 120
      }
    ];

    // =========================================================================
    // PHASE 22: THREE TEACHINGS (TAM GIÁO GIANG HỒ), IMPERIAL FAVOR & CỰ BẮC THÀNH
    // =========================================================================
    const THREE_TEACHINGS_SECTS = {
      long_ho: {
        id: 'long_ho', name: 'Long Hổ Sơn', tradition: 'Đạo Giáo Thân Hoàng',
        rivalId: 'vo_dang',
        badgeCls: 'bg-amber-100 text-amber-950 border-amber-400',
        passiveDesc: '≥60: +4 Thiên Tử Uy Nghi/lượt & +4 Trị An toàn quốc.',
        boonName: 'Thiên Sư Hộ Quốc Trận (-35)',
        boonDesc: '+15 Trị An toàn thành, +15 Thiên Tử Uy Nghi & +120 Bạc.'
      },
      vo_dang: {
        id: 'vo_dang', name: 'Võ Đang Sơn', tradition: 'Đạo Giáo Giang Hồ',
        rivalId: 'long_ho',
        badgeCls: 'bg-emerald-100 text-emerald-950 border-emerald-400',
        passiveDesc: '≥60: +10% uy lực Đấu Tướng & gọi Tông Sư tại Cự Bắc Thành.',
        boonName: 'Đại Hoàng Đình Chi Viện (-35)',
        boonDesc: 'Toàn quân đoàn hồi +18% quân số & +12 Thanh Thế Lực Dị Biệt.'
      },
      thuong_am: {
        id: 'thuong_am', name: 'Thượng Âm Học Cung', tradition: 'Nho Gia Tắc Hạ',
        rivalId: null,
        badgeCls: 'bg-indigo-100 text-indigo-950 border-indigo-400',
        passiveDesc: '≥60: -6% Tham Nhũng toàn quốc & +12 Uy Danh.',
        boonName: 'Tuyển Tắc Hạ Học Tử (-35)',
        boonDesc: '+1 Điểm Quốc Sách & +200 Bạc thuế cải cách.'
      },
      lan_da: {
        id: 'lan_da', name: 'Lạn Đà Sơn / Đề Binh', tradition: 'Phật – Ma Tây Bắc',
        rivalId: null,
        badgeCls: 'bg-rose-100 text-rose-950 border-rose-400',
        passiveDesc: '≥60: -10% phí duy trì quân & +10 Quân Lương hồi phục.',
        boonName: 'Kim Cương Bất Hoại Ấn (-35)',
        boonDesc: 'Toàn quân đoàn hồi +25 Quân Lương & +10 Hài Lòng toàn tướng.'
      }
    };

    // =========================================================================
    // PHASE 23: ROMANCE VS RECORDS MODE & VÕ BÌNH BẢNG (GREATEST WARRIORS)
    // =========================================================================
    const CAMPAIGN_MODES = {
      romance: {
        id: 'romance',
        name: 'Giang Hồ Thần Tiên (Romance)',
        short: 'Giang Hồ (Romance)',
        desc: 'Đề cao võ tướng siêu phàm, giữ nguyên Tuyệt Kỹ chủ động và Đấu Tướng uy lực (+10% sức mạnh Đấu Đơn).'
      },
      records: {
        id: 'records',
        name: 'Thiết Kỵ Sa Trường (Records)',
        short: 'Sa Trường (Records)',
        desc: 'Tắt Tuyệt Kỹ chủ động; tướng dẫn vệ đội trọng giáp (+18% HP), Quân Sát áp chế x2 và Bọc Hậu +25% sát thương.'
      }
    };

    const MARTIAL_RANKING_BOARD = [
      { id: 'vuong_tien_chi', rank: 1, title: 'Thiên Hạ Đệ Nhị', buffDesc: '+12% Thuế toàn quốc & +20 Uy Danh', taxBonus: 0.12, prestige: 20 },
      { id: 'ly_thuan_cuong', rank: 2, title: 'Kiếm Thần Thanh Y', buffDesc: '+12% uy lực Đấu Tướng toàn quân', duelBonus: 0.12 },
      { id: 'tao_truong_khanh', rank: 3, title: 'Thanh Y Nho Thánh', buffDesc: '-6% Tham Nhũng toàn quốc & +15 Uy Danh', corrRed: 6, prestige: 15 },
      { id: 'thac_bat_bo_tat', rank: 4, title: 'Bắc Mãng Quân Thần', buffDesc: '-10% phí duy trì quân đoàn', upkeepRed: 0.10 },
      { id: 'tran_chi_bao', rank: 5, title: 'Bạch Y Binh Tiên', buffDesc: '+10 Sĩ Khí mở trận cho toàn quân', moraleBonus: 10 },
      { id: 'co_kiem_duong', rank: 6, title: 'Ly Dương Binh Thánh', buffDesc: '+10% sản lượng Bạc & Lương toàn quốc', taxBonus: 0.10, foodBonus: 0.10 },
      { id: 'vien_ta_tong', rank: 7, title: 'Đại Tuyết Long Kỵ Chủ', buffDesc: '+12 hồi phục Quân Lương mỗi lượt', supplyBonus: 12 },
      { id: 'ho_lac_khoi', rank: 8, title: 'Bắc Mãng Lang Vương', buffDesc: '+150 Bạc chiến lợi phẩm mỗi trận thắng', lootGold: 150 }
    ];

    // =========================================================================
    // PHASE 24: CHARACTER TRAITS (TÍNH CÁCH TƯỚNG) & ADVANCED ESPIONAGE
    // =========================================================================
    const CHARACTER_TRAITS = {
      loyal:      { id: 'loyal',      name: 'Trung Nghĩa', badgeCls: 'bg-emerald-100 text-emerald-900 border-emerald-300', desc: '+8 Độ Hài Lòng cơ bản; đồng hợp với tướng Trung Nghĩa/Nhân Từ.' },
      ruthless:   { id: 'ruthless',   name: 'Tàn Nhẫn',    badgeCls: 'bg-red-100 text-red-900 border-red-300',             desc: '+8% uy lực tấn công; xung khắc tính cách khi chung đạo với tướng Nhân Từ.' },
      benevolent: { id: 'benevolent', name: 'Nhân Từ',     badgeCls: 'bg-sky-100 text-sky-900 border-sky-300',             desc: '+6 Trị An khi làm quan; xung khắc khi chung đạo với tướng Tàn Nhẫn.' },
      cunning:    { id: 'cunning',    name: 'Cơ Trí',      badgeCls: 'bg-indigo-100 text-indigo-900 border-indigo-300',    desc: '+10 Mạng Lưới Gián Điệp/lượt & tăng hiệu quả nội trị.' },
      ambitious:  { id: 'ambitious',  name: 'Háo Danh',    badgeCls: 'bg-purple-100 text-purple-900 border-purple-300',    desc: '+6% uy lực Đấu Tướng; thích được phong chức hoặc ra trận.' },
      greedy:     { id: 'greedy',     name: 'Tham Tài',    badgeCls: 'bg-amber-100 text-amber-950 border-amber-300',       desc: '+60 Bạc chiến lợi phẩm sau thắng trận, nhưng +2% Tham Nhũng nếu làm Thái Thú.' },
      brave:      { id: 'brave',      name: 'Kiêu Dũng',   badgeCls: 'bg-orange-100 text-orange-950 border-orange-300',    desc: '+8 Sĩ Khí mở trận; tạo cộng hưởng Đồng Tâm với tướng Kiêu Dũng khác.' },
      calm:       { id: 'calm',       name: 'Trầm Ổn',     badgeCls: 'bg-slate-100 text-slate-900 border-slate-300',       desc: 'Giảm hao hụt Quân Lương khi viễn chinh & giữ vững trận hình.' }
    };

    const GENERAL_BASE_TRAITS = {
      tu_phuong_nien: ['cunning', 'brave'],
      tran_chi_bao: ['ambitious', 'calm'],
      vien_ta_tong: ['brave', 'loyal'],
      tru_loc_son: ['ruthless', 'cunning'],
      te_duong_quoc: ['loyal', 'calm'],
      thac_bat_bo_tat: ['brave', 'ruthless'],
      dong_trac: ['ruthless', 'greedy'],
      ho_lac_khoi: ['brave', 'ambitious'],
      co_kiem_duong: ['calm', 'ambitious'],
      han_dieu_tu: ['cunning', 'ruthless'],
      tao_truong_khanh: ['loyal', 'brave'],
      khuong_ne: ['benevolent', 'calm'],
      ly_thuan_cuong: ['brave', 'calm'],
      nam_cung_pho_xa: ['calm', 'ambitious'],
      vuong_tien_chi: ['brave', 'calm'],
      tu_kieu_tre: ['cunning', 'ruthless'],
      diep_bach_quy: ['loyal', 'brave'],
      co_dai_to: ['loyal', 'benevolent'],
      tay_thuc_kiem_hoang: ['loyal', 'calm'],
      dong_viet_tuong: ['brave', 'ambitious'],
      bac_han_vuong: ['brave', 'greedy'],
      dai_nguy_tuong: ['calm', 'loyal'],
      hau_tong_tuong: ['cunning', 'benevolent']
    };

    const START_DATES = {
      xuanthu: {
        id: 'xuanthu',
        yearLabel: 'Xuân Thu Năm -30',
        shortBadge: 'Xuân Thu (-30)',
        name: 'Xuân Thu Cửu Quốc — Trước Khi Ly Dương Nhất Thống',
        subtitle: 'Nguyên tác Tuyết Trung • 20 Thành Trì • 9 Thế Lực Chơi Được (Đủ Cửu Quốc Trung Nguyên + Bắc Mãng)',
        desc: 'Toàn bộ Xuân Thu Cửu Quốc trước khi Từ Kiêu diệt lục quốc và Cố Kiếm Đường diệt Đông Việt – Nam Đường: Ly Dương, Tây Sở (Diệp Bạch Quỳ), Tây Thục (Kiếm Hoàng Tô Mậu), Đông Việt (Ngô Vĩ), Nam Đường (Cố Đại Tổ), Bắc Hán, Đại Ngụy, Hậu Tống – Hậu Tùy cùng Bắc Mãng ngoài ải!',
        factions: ['LD', 'TS', 'TT', 'DV', 'ND', 'BH', 'DN', 'HS', 'BM'],
        factionOverrides: {
          LD: {
            leaderId: 'tu_kieu_tre',
            leaderTitle: 'Nhân Đồ Từ Kiêu & Binh Thánh Cố Kiếm Đường',
            startCityId: 'langchau',
            startArmyId: 'army_ld_1',
            targetCityId: 'taysocodo',
            targetCityName: 'Tây Sở Cố Đô',
            startGold: 1650, startFood: 1600,
            perk: 'Từ Kiêu chưa lập Bắc Lương! Nắm 3 thành trọng yếu cùng 2 đại quân: Nhân Đồ Từ Kiêu (tây chinh) & Cố Kiếm Đường (đông phạt).',
            objectiveHtml: 'Mục tiêu Xuân Thu: Diệt Tây Sở (Diệp Bạch Quỳ), công hạ <strong>Tây Sở Cố Đô</strong> và đàn áp Hợp Tung.'
          },
          TS: {
            leaderId: 'diep_bach_quy',
            leaderTitle: 'Binh Giáp Diệp Bạch Quỳ & Tào Trường Khanh',
            startCityId: 'taysocodo',
            startArmyId: 'army_ts_1',
            targetCityId: 'thaian',
            targetCityName: 'Thái An Thành',
            startGold: 1500, startFood: 1500,
            perk: 'Chính thống văn hóa Trung Nguyên: 3 thành Giang Hoài, Binh Giáp Diệp Bạch Quỳ chỉ huy Đại Kích Quân cùng Tào Trường Khanh.',
            objectiveHtml: 'Mục tiêu Xuân Thu: Liên kết Tây Thục – Nam Đường – Đông Việt lập Hợp Tung, công hạ <strong>Thái An Thành</strong>.'
          }
        },
        cities: [
          // Ly Dương (3 thành)
          { id: 'thaian', name: 'Thái An Thành', owner: 'LD', x: 595, y: 290, foodYield: 275, goldYield: 355, farmLvl: 2, barrackLvl: 2, terrainKey: 'capital_siege', isCapital: 'LD', links: ['luuchau', 'nguydo', 'bienkinh', 'hautuy', 'kimlang'] },
          { id: 'luuchau', name: 'Lưu Châu', owner: 'LD', x: 335, y: 275, foodYield: 220, goldYield: 215, farmLvl: 1, barrackLvl: 1, terrainKey: 'hill_fort', links: ['langchau', 'culoc', 'nguydo', 'thaian', 'taysocodo', 'kiemcac'] },
          { id: 'langchau', name: 'Lăng Châu', owner: 'LD', x: 130, y: 290, foodYield: 280, goldYield: 245, farmLvl: 2, barrackLvl: 2, terrainKey: 'capital_siege', links: ['uchau', 'bachando', 'luuchau', 'kiemcac'] },
          // Bắc Hán (2 thành)
          { id: 'bachando', name: 'Bắc Hán Đô', owner: 'BH', x: 255, y: 170, foodYield: 230, goldYield: 240, farmLvl: 2, barrackLvl: 2, terrainKey: 'capital_siege', isCapital: 'BH', links: ['uchau', 'langchau', 'culoc', 'holokhau'] },
          { id: 'uchau', name: 'U Châu', owner: 'BH', x: 130, y: 155, foodYield: 180, goldYield: 185, farmLvl: 1, barrackLvl: 1, terrainKey: 'ambush_pass', links: ['langchau', 'bachando'] },
          // Đại Ngụy (2 thành)
          { id: 'nguydo', name: 'Đại Ngụy Đô', owner: 'DN', x: 480, y: 195, foodYield: 245, goldYield: 255, farmLvl: 2, barrackLvl: 2, terrainKey: 'capital_siege', isCapital: 'DN', links: ['culoc', 'luuchau', 'thaian', 'bienkinh', 'holokhau'] },
          { id: 'culoc', name: 'Cự Lộc Thành', owner: 'DN', x: 370, y: 155, foodYield: 190, goldYield: 195, farmLvl: 1, barrackLvl: 2, terrainKey: 'hill_fort', links: ['bachando', 'luuchau', 'nguydo', 'holokhau'] },
          // Hậu Tống – Hậu Tùy (2 thành)
          { id: 'bienkinh', name: 'Biện Kinh', owner: 'HS', x: 650, y: 180, foodYield: 235, goldYield: 295, farmLvl: 2, barrackLvl: 1, terrainKey: 'capital_siege', isCapital: 'HS', links: ['nguydo', 'thaian', 'hautuy', 'holokhau', 'vuongdinh'] },
          { id: 'hautuy', name: 'Hậu Tùy Quan', owner: 'HS', x: 755, y: 215, foodYield: 195, goldYield: 235, farmLvl: 1, barrackLvl: 1, terrainKey: 'hill_fort', links: ['bienkinh', 'thaian', 'dongvietdo', 'vuongdinh'] },
          // Đông Việt (2 thành)
          { id: 'dongvietdo', name: 'Đông Việt Đô', owner: 'DV', x: 875, y: 285, foodYield: 250, goldYield: 290, farmLvl: 2, barrackLvl: 2, terrainKey: 'capital_siege', isCapital: 'DV', links: ['hautuy', 'quanglang', 'kimlang'] },
          { id: 'quanglang', name: 'Quảng Lăng', owner: 'DV', x: 905, y: 405, foodYield: 230, goldYield: 270, farmLvl: 1, barrackLvl: 2, terrainKey: 'hill_fort', links: ['dongvietdo', 'kimlang', 'coike'] },
          // Tây Sở (3 thành)
          { id: 'taysocodo', name: 'Tây Sở Cố Đô', owner: 'TS', x: 495, y: 405, foodYield: 280, goldYield: 290, farmLvl: 2, barrackLvl: 2, terrainKey: 'capital_siege', isCapital: 'TS', links: ['luuchau', 'kimlang', 'namduongdo', 'honam', 'kiemcac'] },
          { id: 'kimlang', name: 'Kim Lăng', owner: 'TS', x: 725, y: 395, foodYield: 250, goldYield: 290, farmLvl: 2, barrackLvl: 1, terrainKey: 'hill_fort', links: ['thaian', 'dongvietdo', 'quanglang', 'taysocodo', 'coike'] },
          { id: 'coike', name: 'Cối Kê', owner: 'TS', x: 845, y: 505, foodYield: 220, goldYield: 260, farmLvl: 1, barrackLvl: 1, terrainKey: 'ambush_pass', links: ['kimlang', 'quanglang', 'namduongdo'] },
          // Nam Đường (2 thành)
          { id: 'namduongdo', name: 'Nam Đường Đô', owner: 'ND', x: 625, y: 525, foodYield: 280, goldYield: 320, farmLvl: 2, barrackLvl: 2, terrainKey: 'capital_siege', isCapital: 'ND', links: ['taysocodo', 'coike', 'honam'] },
          { id: 'honam', name: 'Hồ Nam Quan', owner: 'ND', x: 400, y: 520, foodYield: 230, goldYield: 240, farmLvl: 1, barrackLvl: 1, terrainKey: 'ambush_pass', links: ['namduongdo', 'taysocodo', 'thanhdo'] },
          // Tây Thục (2 thành)
          { id: 'kiemcac', name: 'Kiếm Các', owner: 'TT', x: 250, y: 395, foodYield: 185, goldYield: 175, farmLvl: 1, barrackLvl: 2, terrainKey: 'ambush_pass', links: ['langchau', 'luuchau', 'taysocodo', 'thanhdo'] },
          { id: 'thanhdo', name: 'Thành Đô', owner: 'TT', x: 140, y: 500, foodYield: 260, goldYield: 250, farmLvl: 2, barrackLvl: 2, terrainKey: 'capital_siege', isCapital: 'TT', links: ['kiemcac', 'honam'] },
          // Bắc Mãng (2 thành ngoài ải)
          { id: 'holokhau', name: 'Hồ Lô Khẩu', owner: 'BM', x: 475, y: 80, foodYield: 210, goldYield: 205, farmLvl: 1, barrackLvl: 2, terrainKey: 'ambush_pass', links: ['bachando', 'culoc', 'nguydo', 'bienkinh', 'vuongdinh'] },
          { id: 'vuongdinh', name: 'Bắc Mãng Vương Đình', owner: 'BM', x: 835, y: 80, foodYield: 340, goldYield: 330, farmLvl: 2, barrackLvl: 2, terrainKey: 'capital_siege', isCapital: 'BM', links: ['holokhau', 'bienkinh', 'hautuy'] }
        ],
        armies: [
          { id: 'army_ld_1', name: 'Nhân Đồ Thiết Kỵ (Từ Kiêu)', faction: 'LD', cityId: 'langchau', moved: false, squads: [
            { id: 'xt_ld1', name: 'Đại Tuyết Long Kỵ (Sơ Khai)', type: 'heavy_cav', general: 'tu_kieu_tre', gambit: 'flank', currentHp: 1450, countScale: 1.15 },
            { id: 'xt_ld2', name: 'Ly Dương Trường Thương', type: 'spear', general: 'none', gambit: 'hold', currentHp: 1400, countScale: 1.05 },
            { id: 'xt_ld3', name: 'Thiết Giáp Đao Thuẫn', type: 'infantry', general: 'none', gambit: 'hold', currentHp: 1450, countScale: 1.05 },
            { id: 'xt_ld4', name: 'Thần Cơ Nỏ Thủ', type: 'archer', general: 'none', gambit: 'hold', currentHp: 900, countScale: 1.0 }
          ]},
          { id: 'army_ld_2', name: 'Thái An Đông Phạt Quân (Cố Kiếm Đường)', faction: 'LD', cityId: 'thaian', moved: false, squads: [
            { id: 'xt_ld5', name: 'Cấm Vệ Binh Thánh', type: 'infantry', general: 'co_kiem_duong', gambit: 'hold', currentHp: 1500, countScale: 1.1 },
            { id: 'xt_ld6', name: 'Huyền Giáp Kỵ Binh', type: 'heavy_cav', general: 'han_dieu_tu', gambit: 'flank', currentHp: 1250, countScale: 1.05 },
            { id: 'xt_ld7', name: 'Thái An Cung Nỏ', type: 'archer', general: 'none', gambit: 'hold', currentHp: 850, countScale: 1.0 }
          ]},
          { id: 'army_ts_1', name: 'Tây Sở Đại Kích Quân (Diệp Bạch Quỳ)', faction: 'TS', cityId: 'taysocodo', moved: false, squads: [
            { id: 'xt_ts1', name: 'Đại Kích Thân Vệ', type: 'spear', general: 'diep_bach_quy', gambit: 'duel_seek', currentHp: 1500, countScale: 1.2 },
            { id: 'xt_ts2', name: 'Thanh Y Nho Vệ', type: 'infantry', general: 'tao_truong_khanh', gambit: 'hold', currentHp: 1450, countScale: 1.1 },
            { id: 'xt_ts3', name: 'Sở Quốc Thiết Kỵ', type: 'heavy_cav', general: 'none', gambit: 'flank', currentHp: 1300, countScale: 1.05 },
            { id: 'xt_ts4', name: 'Giang Hoài Nỏ Thủ', type: 'archer', general: 'none', gambit: 'hold', currentHp: 850, countScale: 1.0 }
          ]},
          { id: 'army_dv_1', name: 'Đông Việt Kiếm Trì Quân (Ngô Vĩ)', faction: 'DV', cityId: 'dongvietdo', moved: false, squads: [
            { id: 'xt_dv1', name: 'Đông Việt Kiếm Giáp', type: 'infantry', general: 'dong_viet_tuong', gambit: 'charge', currentHp: 1450, countScale: 1.1 },
            { id: 'xt_dv2', name: 'Quảng Lăng Kỵ Binh', type: 'heavy_cav', general: 'none', gambit: 'flank', currentHp: 1250, countScale: 1.05 },
            { id: 'xt_dv3', name: 'Đông Việt Trường Mâu', type: 'spear', general: 'none', gambit: 'hold', currentHp: 1350, countScale: 1.05 },
            { id: 'xt_dv4', name: 'Duyên Hải Cung Thủ', type: 'archer', general: 'none', gambit: 'hold', currentHp: 900, countScale: 1.0 }
          ]},
          { id: 'army_bh_1', name: 'Bắc Hán Thiết Kỵ Quân (Lưu Sùng Uy)', faction: 'BH', cityId: 'bachando', moved: false, squads: [
            { id: 'xt_bh1', name: 'Bắc Hán Thiết Kỵ', type: 'heavy_cav', general: 'bac_han_vuong', gambit: 'flank', currentHp: 1350, countScale: 1.1 },
            { id: 'xt_bh2', name: 'Bắc Địa Trường Thương', type: 'spear', general: 'none', gambit: 'hold', currentHp: 1400, countScale: 1.05 },
            { id: 'xt_bh3', name: 'U Châu Trọng Bộ', type: 'infantry', general: 'none', gambit: 'hold', currentHp: 1350, countScale: 1.0 },
            { id: 'xt_bh4', name: 'Bắc Hán Cung Nỏ', type: 'archer', general: 'none', gambit: 'hold', currentHp: 850, countScale: 1.0 }
          ]},
          { id: 'army_dn_1', name: 'Đại Ngụy Trọng Giáp Quân (Hứa Chử Kiên)', faction: 'DN', cityId: 'nguydo', moved: false, squads: [
            { id: 'xt_dn1', name: 'Ngụy Vũ Trọng Giáp', type: 'infantry', general: 'dai_nguy_tuong', gambit: 'hold', currentHp: 1550, countScale: 1.15 },
            { id: 'xt_dn2', name: 'Đại Ngụy Trường Thương', type: 'spear', general: 'none', gambit: 'hold', currentHp: 1400, countScale: 1.05 },
            { id: 'xt_dn3', name: 'Cự Lộc Thiết Kỵ', type: 'heavy_cav', general: 'none', gambit: 'flank', currentHp: 1250, countScale: 1.05 },
            { id: 'xt_dn4', name: 'Trung Nguyên Nỏ Thủ', type: 'archer', general: 'none', gambit: 'hold', currentHp: 850, countScale: 1.0 }
          ]},
          { id: 'army_hs_1', name: 'Hậu Tống – Hậu Tùy Cấm Quân (Triệu Văn Khanh)', faction: 'HS', cityId: 'bienkinh', moved: false, squads: [
            { id: 'xt_hs1', name: 'Biện Kinh Thần Tý Nỏ', type: 'archer', general: 'hau_tong_tuong', gambit: 'hold', currentHp: 1000, countScale: 1.15 },
            { id: 'xt_hs2', name: 'Hậu Tùy Trọng Thuẫn', type: 'infantry', general: 'none', gambit: 'hold', currentHp: 1400, countScale: 1.0 },
            { id: 'xt_hs3', name: 'Biện Kinh Trường Thương', type: 'spear', general: 'none', gambit: 'hold', currentHp: 1350, countScale: 1.0 },
            { id: 'xt_hs4', name: 'Khâm Sai Hộ Vệ Kỵ', type: 'heavy_cav', general: 'none', gambit: 'flank', currentHp: 1150, countScale: 1.0 }
          ]},
          { id: 'army_nd_1', name: 'Nam Đường Quốc Môn Quân (Cố Đại Tổ)', faction: 'ND', cityId: 'namduongdo', moved: false, squads: [
            { id: 'xt_nd1', name: 'Nam Đường Trọng Thuẫn', type: 'infantry', general: 'co_dai_to', gambit: 'hold', currentHp: 1550, countScale: 1.15 },
            { id: 'xt_nd2', name: 'Giang Nam Nỏ Liên Châu', type: 'archer', general: 'none', gambit: 'hold', currentHp: 950, countScale: 1.1 },
            { id: 'xt_nd3', name: 'Nam Đường Trường Mâu', type: 'spear', general: 'none', gambit: 'hold', currentHp: 1350, countScale: 1.0 },
            { id: 'xt_nd4', name: 'Giang Nam Kỵ Binh', type: 'heavy_cav', general: 'none', gambit: 'flank', currentHp: 1200, countScale: 1.0 }
          ]},
          { id: 'army_tt_1', name: 'Tây Thục Kiếm Các Quân (Tô Mậu)', faction: 'TT', cityId: 'thanhdo', moved: false, squads: [
            { id: 'xt_tt1', name: 'Kiếm Hoàng Thân Vệ', type: 'infantry', general: 'tay_thuc_kiem_hoang', gambit: 'duel_seek', currentHp: 1500, countScale: 1.15 },
            { id: 'xt_tt2', name: 'Thục Sơn Trường Thương', type: 'spear', general: 'none', gambit: 'hold', currentHp: 1400, countScale: 1.05 },
            { id: 'xt_tt3', name: 'Ba Thục Cung Nỏ', type: 'archer', general: 'none', gambit: 'hold', currentHp: 900, countScale: 1.05 },
            { id: 'xt_tt4', name: 'Sơn Địa Kỵ Binh', type: 'heavy_cav', general: 'none', gambit: 'flank', currentHp: 1200, countScale: 1.0 }
          ]},
          { id: 'army_bm_1', name: 'Thảo Nguyên Lang Kỵ', faction: 'BM', cityId: 'holokhau', moved: false, squads: [
            { id: 'xt_bm1', name: 'Lang Kỵ Tiên Phong', type: 'heavy_cav', general: 'ho_lac_khoi', gambit: 'flank', currentHp: 1300, countScale: 1.05 },
            { id: 'xt_bm2', name: 'Long Tượng Vệ', type: 'heavy_cav', general: 'thac_bat_bo_tat', gambit: 'duel_seek', currentHp: 1450, countScale: 1.15 },
            { id: 'xt_bm3', name: 'Thảo Nguyên Trọng Bộ', type: 'infantry', general: 'none', gambit: 'charge', currentHp: 1450, countScale: 1.05 },
            { id: 'xt_bm4', name: 'Kỵ Cung Bắc Mãng', type: 'archer', general: 'none', gambit: 'hold', currentHp: 850, countScale: 1.0 }
          ]}
        ]
      },
      culocdo: {
        id: 'culocdo',
        yearLabel: 'Tân Lịch Năm 1',
        shortBadge: 'Cự Lộc Độ (Năm 1)',
        name: 'Cự Lộc Độ Tiền Chiến — Tứ Phương Tranh Bá',
        subtitle: 'Sau khi Ly Dương diệt Bát Quốc • 13 Thành Trì • 4 Đại Thế Lực kinh điển',
        desc: 'Từ Kiêu đã lập Bắc Lương Vương Phủ giữ Tây Bắc, Từ Phượng Niên chuẩn bị thế tập; Bắc Mãng 40 vạn đại quân áp sát Cự Lộc Độ; Tây Sở di dân khởi binh phục quốc ở Tây Nam.',
        factions: ['BL', 'BM', 'LD', 'TS'],
        factionOverrides: {}
      },
      luongmang: {
        id: 'luongmang',
        yearLabel: 'Tân Lịch Năm +12',
        shortBadge: 'Lương Mãng (+12)',
        name: 'Lương Mãng Huyết Chiến — Thiên Hạ Tam Phân',
        subtitle: 'Hậu kỳ Tổng Lực Chiến • 13 Thành Trì • Tướng Lv.3 & 2 Quốc Sách mở sẵn',
        desc: 'Từ Kiêu qua đời, Từ Phượng Niên chính thức chấp chưởng Bắc Lương đối mặt tổng lực Bắc Mãng vây Lăng Châu; Tây Sở đã phục quốc lớn mạnh chiếm 4 thành Tây Nam; Ly Dương suy yếu nhưng nắm quốc khố giàu có.',
        factions: ['BL', 'BM', 'TS', 'LD'],
        factionOverrides: {
          BL: {
            startGold: 1400, startFood: 1450,
            perk: 'Hậu kỳ Lương Mãng: Bắc Lương giữ 3 thành tử thủ Tây Bắc, tướng khởi đầu Lv.3, sẵn 2 Quốc Sách & 2 Thần Binh!',
            objectiveHtml: 'Mục tiêu Hậu Kỳ: Phá vây Lăng Châu, đánh bại Bắc Mãng tổng lực và chiếm <strong>Bắc Mãng Vương Đình</strong>.'
          },
          TS: {
            startGold: 1650, startFood: 1600,
            perk: 'Tây Sở đã phục quốc hùng mạnh với 4 thành Tây Nam, Tào Trường Khanh áp sát Thái An Thành!',
            objectiveHtml: 'Mục tiêu Hậu Kỳ: Nuốt gọn Ly Dương tại <strong>Thái An Thành</strong> và tranh thiên hạ cùng Bắc Lương – Bắc Mãng.'
          },
          LD: {
            startGold: 2000, startFood: 1300,
            perk: 'Ly Dương chỉ còn 2 thành Đông Nam nhưng quốc khố cực giàu (+2000 Bạc) và Cấm Vệ tinh nhuệ.',
            objectiveHtml: 'Mục tiêu Hậu Kỳ: Dùng quốc khố chiêu binh phục hưng triều đình, thu phục lại <strong>Lăng Châu</strong>.'
          }
        }
      }
    };

