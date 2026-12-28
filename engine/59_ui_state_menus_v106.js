/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 106 (v106.0)
 * Strict TW:3K UI State Machine, Full-Screen Main Menu & 3-Column Faction Select
 * Hard Rule: MICRO_ALLOWED = false (0-Micro Grand Strategy + Auto-Battler)
 * ============================================================================ */

(function initTW3KUiStateMenusV106(global) {
  'use strict';

  const MICRO_ALLOWED = false;
  const VERSION = '106.0';
  const VALID_SCREENS = ['MENU_CHINH', 'CHON_PHE', 'CHIEN_DICH', 'CHIEN_TRUONG'];

  const FACTION_SEALS = {
    BL: '涼', BM: '莽', LD: '離', LY: '離', TS: '楚', DC: '楚',
    WD: '道', VD: '武', TT: '蜀', DV: '越', ND: '唐', BH: '漢',
    DN: '魏', HS: '隋'
  };

  const MODE_LABELS_VN = {
    romance: {
      name: 'Diễn Nghĩa',
      short: 'Diễn Nghĩa',
      desc: 'Đề cao võ tướng siêu phàm, giữ tuyệt kỹ chủ động và Đấu Tướng điện ảnh.'
    },
    records: {
      name: 'Chính Sử',
      short: 'Chính Sử',
      desc: 'Tướng dẫn đội cận vệ trọng giáp, đề cao trận hình và khắc chế binh chủng.'
    }
  };

  const DIFFICULTY_PROFILES = {
    normal:    { id: 'normal',    name: 'Thường',      aiIncomeMult: 1.0,  aiUpkeepMult: 1.0,  aiBattleMorale: 0,  diploPenalty: 0,   playerPoDelta: 0,  autoSaveEachTurn: false, desc: 'Cân bằng mặc định.' },
    hard:      { id: 'hard',      name: 'Khó',         aiIncomeMult: 1.15, aiUpkeepMult: 1.0,  aiBattleMorale: 6,  diploPenalty: -5,  playerPoDelta: 0,  autoSaveEachTurn: false, desc: 'AI +15% thu nhập, +6 sĩ khí trận 3D, ngoại giao -5.' },
    very_hard: { id: 'very_hard', name: 'Cực Khó',     aiIncomeMult: 1.30, aiUpkeepMult: 0.85, aiBattleMorale: 12, diploPenalty: -10, playerPoDelta: 0,  autoSaveEachTurn: false, desc: 'AI +30% thu nhập, -15% duy trì, +12 sĩ khí, ngoại giao -10.' },
    legendary: { id: 'legendary', name: 'Huyền Thoại', aiIncomeMult: 1.45, aiUpkeepMult: 0.85, aiBattleMorale: 16, diploPenalty: -12, playerPoDelta: -3, autoSaveEachTurn: true,  desc: 'AI +45% thu nhập, +16 sĩ khí, Dân Tâm ta -3/lượt, tự lưu đầu lượt.' }
  };

  let _screen = 'MENU_CHINH';
  let _selectedEraId = 'culocdo';
  let _selectedFactionId = 'BL';
  let _selectedModeId = 'romance';
  let _selectedDifficulty = 'normal';
  let _booted = false;

  function hasDom() {
    return typeof document !== 'undefined' && document.body && typeof document.getElementById === 'function';
  }

  let _syncingHud = false;

  function hasSavedCampaign() {
    try {
      if (typeof localStorage === 'undefined') return false;
      if (
        localStorage.getItem('tw3k_unified_v85_slot_autosave') ||
        localStorage.getItem('tw3k_save_slot_autosave') ||
        localStorage.getItem('tw3k_unified_save_v85') ||
        localStorage.getItem('tuyet_trung_campaign_save') ||
        localStorage.getItem('tuyet_trung_save_slot_1')
      ) {
        return true;
      }
      for (let i = 0; i < (localStorage.length || 0); i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('tw3k_unified_v85_slot_')) return true;
      }
      return false;
    } catch (_) {
      return false;
    }
  }

  function getEras() {
    if (typeof START_DATES !== 'undefined' && START_DATES) {
      return Object.values(START_DATES);
    }
    return [
      { id: 'xuanthu', yearLabel: 'Xuân Thu Năm -30', name: 'Xuân Thu Cửu Quốc', desc: 'Cửu quốc phân tranh trước khi Ly Dương nhất thống.', factions: ['LD', 'TS', 'BM'] },
      { id: 'culocdo', yearLabel: 'Tân Lịch Năm 1', name: 'Cự Lộc Độ Tiền Chiến', desc: 'Sáu đại thế lực tranh hùng khắp thập nhị châu.', factions: ['BL', 'LD', 'BM', 'TS', 'WD', 'VD'] },
      { id: 'luongmang', yearLabel: 'Tân Lịch Năm +12', name: 'Lương Mãng Huyết Chiến', desc: 'Đại chiến sinh tử giữa Bắc Lương và Bắc Mãng.', factions: ['BL', 'BM', 'LD'] }
    ];
  }

  function getFactionDetails(fid, eraId) {
    if (typeof Campaign !== 'undefined' && typeof Campaign.getFactionInfo === 'function') {
      const info = Campaign.getFactionInfo(fid, eraId);
      if (info) return info;
    }
    return {
      id: fid,
      name: fid === 'BL' ? 'Bắc Lương Vương Phủ' : fid === 'LD' ? 'Ly Dương Vương Triều' : fid === 'TS' ? 'Tây Sở Phục Quốc' : fid,
      shortName: fid,
      leaderId: fid === 'BL' ? 'xu_fengnian' : 'tu_kieu',
      leaderTitle: 'Thủ Lĩnh Thế Lực',
      perk: 'Thế lực tranh hùng thiên hạ.',
      startGold: 1200,
      startFood: 1200,
      targetCityName: 'Thái An Thành',
      color: '#c9a050'
    };
  }

  function resolveLeaderFullPortrait(leaderId) {
    if (typeof TW3KArtPackV57 !== 'undefined' && typeof TW3KArtPackV57.getPortraitPath === 'function') {
      const p = TW3KArtPackV57.getPortraitPath(leaderId, 'full');
      if (p) return p;
    }
    return './assets/portraits/xu_fengnian_full.webp';
  }

  function syncCampaignMap3D() {
    if (_screen !== 'CHIEN_DICH') return;
    if (typeof TW3KMap3DV59 !== 'undefined') {
      if (typeof TW3KMap3DV59.getState === 'function' && !TW3KMap3DV59.getState().mounted && typeof TW3KMap3DV59.mount === 'function') {
        TW3KMap3DV59.mount();
      }
      if (typeof TW3KMap3DV59.syncEntities3D === 'function') {
        TW3KMap3DV59.syncEntities3D();
      }
    }
    if (typeof TW3KLivingMap3DV68 !== 'undefined' && typeof TW3KLivingMap3DV68.refreshAll === 'function') {
      TW3KLivingMap3DV68.refreshAll();
    }
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof Event === 'function') {
      window.dispatchEvent(new Event('resize'));
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => {
          window.dispatchEvent(new Event('resize'));
          if (typeof TW3KMap3DV59 !== 'undefined' && typeof TW3KMap3DV59.updateProjectedLabels === 'function') {
            TW3KMap3DV59.updateProjectedLabels();
          }
        });
      }
    }
  }

  function setScreen(nextScreen) {
    const valid = VALID_SCREENS.includes(nextScreen) ? nextScreen : 'MENU_CHINH';
    _screen = valid;
    if (hasDom()) {
      document.body.dataset.uiScreen = valid;
      const legacyModal = document.getElementById('factionSelectModal');
      if (legacyModal) legacyModal.classList.add('hidden');
      if (valid === 'MENU_CHINH') {
        renderMainMenu();
      } else if (valid === 'CHON_PHE') {
        renderFactionSelect();
      } else if (valid === 'CHIEN_DICH') {
        syncActiveFactionHud();
        syncCampaignMap3D();
      }
    }
    return { ok: true, screen: _screen, microAllowed: MICRO_ALLOWED };
  }

  function getScreen() {
    return _screen;
  }

  function ensureHosts() {
    if (!hasDom()) return;
    if (!document.getElementById('tw3kMainMenuV106')) {
      const mm = document.createElement('div');
      mm.id = 'tw3kMainMenuV106';
      document.body.appendChild(mm);
    }
    if (!document.getElementById('tw3kFactionSelectV106')) {
      const fs = document.createElement('div');
      fs.id = 'tw3kFactionSelectV106';
      document.body.appendChild(fs);
    }
  }

  function renderMainMenu() {
    if (!hasDom()) return;
    ensureHosts();
    const el = document.getElementById('tw3kMainMenuV106');
    if (!el) return;
    const canContinue = hasSavedCampaign();

    el.innerHTML = `
      <div class="v106-menu-bg"></div>
      <div class="v106-menu-vignette"></div>
      <div class="v106-menu-rail">
        <div class="v106-brand-block">
          <div class="v106-seal-row">
            <div class="v106-vermilion-seal">雪</div>
            <div>
              <div class="v106-brand-kicker">Đại Chiến Lược Cổ Trang</div>
              <h1 class="v106-brand-title">TUYẾT TRUNG<br/>HÃN ĐAO HÀNH</h1>
            </div>
          </div>
          <div class="v106-brand-sub">Bố trận tiền chiến, mưu lược triều chính và đại chiến tự động trên thập nhị châu.</div>
        </div>

        <nav class="v106-menu-nav" aria-label="Menu Chính">
          <button type="button" class="v106-menu-btn" id="v106ContinueBtn" ${canContinue ? '' : 'disabled'}>
            <span>Tiếp Tục Chiến Dịch</span>
            <span class="v106-menu-btn-sub">${canContinue ? 'Bản lưu gần nhất' : 'Chưa có bản lưu'}</span>
          </button>
          <button type="button" class="v106-menu-btn primary" id="v106NewCampaignBtn">
            <span>Chiến Dịch Mới</span>
            <span class="v106-menu-btn-sub">Chọn thời kỳ &amp; thế lực</span>
          </button>
          <button type="button" class="v106-menu-btn" id="v106CustomBattleBtn">
            <span>Giao Chiến Tự Do</span>
            <span class="v106-menu-btn-sub">Dàn trận tự chọn</span>
          </button>
          <button type="button" class="v106-menu-btn" id="v106EncyclopediaBtn">
            <span>Bách Khoa Toàn Thư</span>
            <span class="v106-menu-btn-sub">201 danh tướng · 120 bảo vật</span>
          </button>
          <button type="button" class="v106-menu-btn" id="v106SettingsBtn">
            <span>Cài Đặt</span>
            <span class="v106-menu-btn-sub">Âm thanh &amp; hiển thị</span>
          </button>
        </nav>

        <div class="v106-menu-footer">
          <span>Chiến Thuật Tiền Chiến · Tự Động Giao Chiến</span>
          <span>Phiên bản Thương mại</span>
        </div>
      </div>
    `;

    const bind = (id, fn) => {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', fn);
    };

    bind('v106ContinueBtn', () => {
      if (!canContinue) return;
      if (typeof Campaign !== 'undefined' && typeof Campaign.loadGame === 'function') {
        try { Campaign.loadGame(); } catch (_) {}
      }
      if (typeof TW3KUnifiedSaveFinaleV85 !== 'undefined' && typeof TW3KUnifiedSaveFinaleV85.loadUnifiedSlot === 'function') {
        try { TW3KUnifiedSaveFinaleV85.loadUnifiedSlot('autosave'); } catch (_) {}
      } else if (typeof TW3KDesktopFinaleV72 !== 'undefined' && typeof TW3KDesktopFinaleV72.loadSlot === 'function') {
        try { TW3KDesktopFinaleV72.loadSlot('autosave'); } catch (_) {}
      }
      setScreen('CHIEN_DICH');
      if (typeof TW3KHudV58 !== 'undefined' && typeof TW3KHudV58.sync === 'function') {
        try { TW3KHudV58.sync(); } catch (_) {}
      }
    });

    bind('v106NewCampaignBtn', () => {
      openFactionSelect(_selectedEraId, _selectedFactionId);
    });

    bind('v106CustomBattleBtn', () => {
      if (typeof TW3KCustomBattleEncyclopediaV103 !== 'undefined' && typeof TW3KCustomBattleEncyclopediaV103.launchCustomBattle === 'function') {
        TW3KCustomBattleEncyclopediaV103.launchCustomBattle('culocdo_clash');
      }
      if (typeof TW3KBattle3DV62 !== 'undefined') {
        const openFn = TW3KBattle3DV62.openArena || TW3KBattle3DV62.open;
        if (typeof openFn === 'function') {
          openFn();
          return;
        }
      }
      setScreen('CHIEN_DICH');
    });

    bind('v106EncyclopediaBtn', () => {
      if (typeof TW3KCustomBattleEncyclopediaV103 !== 'undefined' && typeof TW3KCustomBattleEncyclopediaV103.openPanel === 'function') {
        TW3KCustomBattleEncyclopediaV103.openPanel('encyclopedia');
      }
    });

    bind('v106SettingsBtn', () => {
      if (typeof TW3KCleanHudVnV107 !== 'undefined' && typeof TW3KCleanHudVnV107.openSettings === 'function') {
        TW3KCleanHudVnV107.openSettings();
      }
    });
  }

  function renderFactionSelect() {
    if (!hasDom()) return;
    ensureHosts();
    const el = document.getElementById('tw3kFactionSelectV106');
    if (!el) return;

    const eras = getEras();
    const activeEra = eras.find((e) => e.id === _selectedEraId) || eras[0];
    _selectedEraId = activeEra.id;
    const fids = Array.isArray(activeEra.factions) && activeEra.factions.length ? activeEra.factions : ['BL'];
    if (!fids.includes(_selectedFactionId)) {
      _selectedFactionId = fids[0];
    }

    const activeFaction = getFactionDetails(_selectedFactionId, activeEra.id);
    const portraitSrc = resolveLeaderFullPortrait(activeFaction.leaderId);
    const modeObj = MODE_LABELS_VN[_selectedModeId] || MODE_LABELS_VN.romance;

    const eraTabsHtml = eras.map((e) => {
      const shortTitle = (e.name || '').split('—')[0].trim();
      return `<button type="button" class="v106-era-tab ${e.id === activeEra.id ? 'active' : ''}" data-v106-era="${e.id}">${shortTitle}</button>`;
    }).join('');

    const modeTabsHtml = Object.keys(MODE_LABELS_VN).map((mid) => {
      const m = MODE_LABELS_VN[mid];
      return `<button type="button" class="v106-mode-pill ${mid === _selectedModeId ? 'active' : ''}" data-v106-mode="${mid}" title="${m.desc}">${m.name}</button>`;
    }).join('');

    const factionRowsHtml = fids.map((fid) => {
      const f = getFactionDetails(fid, activeEra.id);
      const seal = FACTION_SEALS[fid] || (f.shortName ? f.shortName.charAt(0).toUpperCase() : '印');
      return `
        <button type="button" class="v106-faction-row ${fid === _selectedFactionId ? 'active' : ''}" data-v106-faction="${fid}">
          <span class="v106-row-seal" style="color:${f.color || '#e2be72'};border-color:${f.color || '#c9a050'}">${seal}</span>
          <span class="v106-row-meta">
            <div class="v106-row-name">${f.name}</div>
            <div class="v106-row-leader">${f.leaderTitle || f.shortName}</div>
          </span>
        </button>
      `;
    }).join('');

    el.innerHTML = `
      <header class="v106-fs-topbar">
        <button type="button" class="v106-fs-back" id="v106BackToMenuBtn">← Menu Chính</button>
        <div class="v106-fs-eras">${eraTabsHtml}</div>
        <div class="v106-fs-modes">${modeTabsHtml}</div>
      </header>

      <main class="v106-fs-body">
        <section class="v106-fs-list-panel">
          <div class="v106-panel-head">
            <span>Chọn Thế Lực</span>
            <span>${fids.length} Phe</span>
          </div>
          <div class="v106-fs-list">${factionRowsHtml}</div>
        </section>

        <section class="v106-fs-stage">
          <div class="v106-stage-veil"></div>
          <img class="v106-leader-portrait" src="${portraitSrc}" alt="${activeFaction.name}" />
          <div class="v106-stage-caption">
            <div class="v106-stage-faction" style="color:${activeFaction.color || '#f8e9cb'}">${activeFaction.name}</div>
            <div class="v106-stage-title">${activeFaction.leaderTitle || ''}</div>
          </div>
        </section>

        <aside class="v106-fs-dossier">
          <div class="v106-dossier-scroll">
            <div class="v106-info-box">
              <div class="v106-info-label">Thời Kỳ · ${activeEra.yearLabel || ''}</div>
              <div class="v106-info-text">${(activeEra.name || '').split('—')[0].trim()} — ${modeObj.name}: ${modeObj.desc}</div>
            </div>

            <div class="v106-stats-grid">
              <div class="v106-stat-cell">
                <div class="v106-stat-k">Ngân Khố Khởi Đầu</div>
                <div class="v106-stat-v">${activeFaction.startGold || 1200}</div>
              </div>
              <div class="v106-stat-cell">
                <div class="v106-stat-k">Lương Thảo Khởi Đầu</div>
                <div class="v106-stat-v">${activeFaction.startFood || 1200}</div>
              </div>
            </div>

            <div class="v106-info-box">
              <div class="v106-info-label">Mục Tiêu Chiến Lược</div>
              <div class="v106-info-text">Chiếm giữ <strong>${activeFaction.targetCityName || 'Trung Nguyên'}</strong> và mở rộng bản đồ thế lực.</div>
            </div>

            <div class="v106-info-box">
              <div class="v106-info-label">Độ Khó Chiến Dịch</div>
              <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin:4px 0">
                ${Object.values(DIFFICULTY_PROFILES).map((d) => `<button type="button" data-v106-diff="${d.id}" style="padding:4px 2px;border-radius:4px;font-size:10.5px;font-weight:700;cursor:pointer;border:1px solid ${d.id === _selectedDifficulty ? '#d4af37' : '#5e4938'};background:${d.id === _selectedDifficulty ? '#7c1d1d' : 'rgba(20,14,10,0.75)'};color:${d.id === _selectedDifficulty ? '#fef3c7' : '#d6c5a3'}">${d.name}</button>`).join('')}
              </div>
              <div class="v106-info-text" style="font-size:10.5px">${(DIFFICULTY_PROFILES[_selectedDifficulty] || DIFFICULTY_PROFILES.normal).desc}</div>
            </div>

            <div class="v106-info-box">
              <div class="v106-info-label">Đặc Sắc Thế Lực</div>
              <div class="v106-info-text">${activeFaction.perk || 'Tinh binh thiện chiến, mưu lược sâu xa.'}</div>
            </div>
          </div>

          <button type="button" class="v106-launch-btn" id="v106LaunchCampaignBtn">
            ⚔ XUẤT CHINH — ${activeFaction.shortName || activeFaction.name}
          </button>
        </aside>
      </main>
    `;

    const backBtn = document.getElementById('v106BackToMenuBtn');
    if (backBtn) backBtn.addEventListener('click', () => setScreen('MENU_CHINH'));

    el.querySelectorAll('[data-v106-era]').forEach((btn) => {
      btn.addEventListener('click', () => {
        _selectedEraId = btn.dataset.v106Era;
        renderFactionSelect();
      });
    });

    el.querySelectorAll('[data-v106-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        _selectedModeId = btn.dataset.v106Mode;
        if (typeof Campaign !== 'undefined') Campaign.battleMode = _selectedModeId;
        renderFactionSelect();
      });
    });

    el.querySelectorAll('[data-v106-faction]').forEach((btn) => {
      btn.addEventListener('click', () => {
        _selectedFactionId = btn.dataset.v106Faction;
        renderFactionSelect();
      });
    });

    el.querySelectorAll('[data-v106-diff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const did = btn.dataset.v106Diff;
        if (DIFFICULTY_PROFILES[did]) {
          _selectedDifficulty = did;
          if (typeof Campaign !== 'undefined') Campaign.difficulty = did;
          renderFactionSelect();
        }
      });
    });

    const launchBtn = document.getElementById('v106LaunchCampaignBtn');
    if (launchBtn) {
      launchBtn.addEventListener('click', () => launchSelectedCampaign());
    }
  }

  function openFactionSelect(eraId, factionId) {
    if (eraId) _selectedEraId = eraId;
    if (factionId) _selectedFactionId = factionId;
    return setScreen('CHON_PHE');
  }

  function syncActiveFactionHud() {
    if (!hasDom() || typeof Campaign === 'undefined') return { ok: false };
    const fid = Campaign.playerFaction || _selectedFactionId || 'BL';
    const eraId = Campaign.eraId || _selectedEraId || 'culocdo';
    const f = getFactionDetails(fid, eraId);
    const era = getEras().find((e) => e.id === eraId) || getEras()[0];
    const modeObj = MODE_LABELS_VN[Campaign.battleMode || _selectedModeId] || MODE_LABELS_VN.romance;

    const setText = (id, txt) => {
      const node = document.getElementById(id);
      if (node && txt !== undefined && txt !== null) node.textContent = String(txt);
    };

    const seal = FACTION_SEALS[fid] || (f.shortName ? f.shortName.charAt(0).toUpperCase() : '印');
    setText('tw3kV58SealOrb', seal);
    setText('tw3kV58FactionName', f.name);
    setText('tw3kV58FactionSub', `${(era && era.yearLabel) ? era.yearLabel.split(' ')[0] : 'Chiến Dịch'} • ${modeObj.short}`);
    setText('tw3kV58LeaderName', f.leaderTitle ? f.leaderTitle.split('•')[0].trim() : f.shortName);
    setText('tw3kV58LeaderTitle', `${f.shortName} • ${modeObj.short}`);
    const capCity = (typeof Campaign !== 'undefined' && Array.isArray(Campaign.cities))
      ? (Campaign.cities.find(c => c.owner === fid)?.name || f.targetCityName || 'Trung Nguyên')
      : (f.targetCityName || 'Trung Nguyên');
    const stEl = document.getElementById('tw3kV58LeaderStatus');
    if (stEl) stEl.innerHTML = `${capCity} • Dân Tâm 85%<br/>Quân Đoàn ${f.shortName}`;

    const cutout = document.getElementById('tw3kV58LeaderCutout');
    if (cutout) {
      cutout.src = resolveLeaderFullPortrait(f.leaderId);
      cutout.alt = f.name;
    }

    if (typeof Campaign.gold === 'number') setText('tw3kV58Gold', Math.round(Campaign.gold));
    if (typeof Campaign.food === 'number') setText('tw3kV58Food', Math.round(Campaign.food));
    if (Array.isArray(Campaign.cities) && Campaign.cities.length > 0) {
      const owned = Campaign.cities.filter((c) => c.owner === fid).length;
      setText('tw3kV58Cities', `${owned}/${Campaign.cities.length}`);
    }
    return { ok: true, factionId: fid, factionName: f.name, eraId };
  }

  function launchSelectedCampaign(eraIdOverride, factionIdOverride, modeOverride, diffOverride) {
    if (eraIdOverride) _selectedEraId = eraIdOverride;
    if (factionIdOverride) _selectedFactionId = factionIdOverride;
    if (modeOverride) _selectedModeId = modeOverride;
    if (diffOverride && DIFFICULTY_PROFILES[diffOverride]) _selectedDifficulty = diffOverride;

    if (typeof Campaign !== 'undefined') {
      Campaign.battleMode = _selectedModeId;
      Campaign.difficulty = _selectedDifficulty;
      if (typeof Campaign.startNewCampaign === 'function') {
        Campaign.startNewCampaign(_selectedFactionId, false, _selectedEraId);
      } else {
        Campaign.playerFaction = _selectedFactionId;
        Campaign.eraId = _selectedEraId;
      }
      Campaign.difficulty = _selectedDifficulty;
    }
    if (typeof SoundFX !== 'undefined' && typeof SoundFX.playDrum === 'function') {
      try { SoundFX.playDrum(); } catch (_) {}
    }
    setScreen('CHIEN_DICH');
    const synced = syncActiveFactionHud();
    syncCampaignMap3D();
    return {
      ok: true,
      screen: _screen,
      eraId: _selectedEraId,
      factionId: _selectedFactionId,
      mode: _selectedModeId,
      synced
    };
  }

  function installHooks() {
    if (typeof Campaign !== 'undefined' && !Campaign._v106Hooked) {
      Campaign._v106Hooked = true;
      const origOpen = typeof Campaign.openFactionSelectModal === 'function' ? Campaign.openFactionSelectModal.bind(Campaign) : null;
      Campaign.openFactionSelectModal = function patchedOpenFactionSelectV106(isInitial = false) {
        if (isInitial) {
          return setScreen('MENU_CHINH');
        }
        return openFactionSelect(Campaign.selectedPickerEra || _selectedEraId, Campaign.playerFaction || _selectedFactionId);
      };
      Campaign._origOpenFactionSelectModal = origOpen;

      const origRenderAll = typeof Campaign.renderAll === 'function' ? Campaign.renderAll.bind(Campaign) : null;
      if (origRenderAll) {
        Campaign.renderAll = function patchedRenderAllV106(...args) {
          const r = origRenderAll(...args);
          if (_screen === 'CHIEN_DICH') syncActiveFactionHud();
          return r;
        };
      }
    }

    if (typeof TW3KHudV58 !== 'undefined' && !TW3KHudV58._v106Hooked && typeof TW3KHudV58.sync === 'function') {
      TW3KHudV58._v106Hooked = true;
      const origSync = TW3KHudV58.sync.bind(TW3KHudV58);
      TW3KHudV58.sync = function patchedSyncV106(...args) {
        if (_syncingHud) return origSync(...args);
        _syncingHud = true;
        try {
          const r = origSync(...args);
          if (_screen === 'CHIEN_DICH') syncActiveFactionHud();
          return r;
        } finally {
          _syncingHud = false;
        }
      };
    }

    if (typeof TW3KBattle3DV62 !== 'undefined' && !TW3KBattle3DV62._v106Hooked) {
      TW3KBattle3DV62._v106Hooked = true;
      if (typeof TW3KBattle3DV62.openArena === 'function') {
        const origOpenArena = TW3KBattle3DV62.openArena.bind(TW3KBattle3DV62);
        TW3KBattle3DV62.openArena = function patchedOpenArenaV106(...args) {
          const r = origOpenArena(...args);
          if (_screen !== 'CHIEN_TRUONG') setScreen('CHIEN_TRUONG');
          return r;
        };
      }
      if (typeof TW3KBattle3DV62.closeArena === 'function') {
        const origCloseArena = TW3KBattle3DV62.closeArena.bind(TW3KBattle3DV62);
        TW3KBattle3DV62.closeArena = function patchedCloseArenaV106(...args) {
          return origCloseArena(...args);
        };
      }
    }
  }

  function boot() {
    installHooks();
    if (hasDom()) {
      ensureHosts();
      setScreen('MENU_CHINH');
      _booted = true;
      // Re-assert MENU_CHINH after late-booting HUD modules mount
      setTimeout(() => {
        installHooks();
        if (_screen === 'MENU_CHINH') setScreen('MENU_CHINH');
      }, 300);
    }
  }

  if (hasDom()) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }
  }

  const api = {
    VERSION,
    MICRO_ALLOWED,
    VALID_SCREENS,
    DIFFICULTY_PROFILES,
    getDifficulty: () => _selectedDifficulty,
    setDifficulty: (d) => {
      if (!DIFFICULTY_PROFILES[d]) return false;
      _selectedDifficulty = d;
      if (typeof Campaign !== 'undefined') Campaign.difficulty = d;
      return true;
    },
    getScreen,
    setScreen,
    openMainMenu: () => setScreen('MENU_CHINH'),
    openFactionSelect,
    launchSelectedCampaign,
    syncActiveFactionHud,
    installHooks,
    getTelemetry() {
      return {
        version: VERSION,
        microAllowed: MICRO_ALLOWED,
        screen: _screen,
        selectedEraId: _selectedEraId,
        selectedFactionId: _selectedFactionId,
        selectedModeId: _selectedModeId,
        validScreensCount: VALID_SCREENS.length
      };
    }
  };

  global.TW3KUiStateMenusV106 = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
