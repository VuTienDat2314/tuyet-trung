/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 107 (v107.0)
 * Clean 4-Corner TW:3K HUD, 100% Vietnamese Text Sanitizer, Contextual Stances
 * & Unified Settings Modal (5-Channel Audio + 3D Map Layers)
 * Hard Rule: MICRO_ALLOWED = false
 * ============================================================================ */

(function initTW3KCleanHudVnV107(global) {
  'use strict';

  const MICRO_ALLOWED = false;
  const VERSION = '107.0';

  const VN_REPLACEMENTS = [
    [/Giang Hồ Thần Tiên\s*\(Romance\)/gi, 'Diễn Nghĩa'],
    [/Thiết Kỵ Sa Trường\s*\(Records\)/gi, 'Chính Sử'],
    [/\(Romance\)/gi, 'Diễn Nghĩa'],
    [/\(Records\)/gi, 'Chính Sử'],
    [/\bRomance\b/g, 'Diễn Nghĩa'],
    [/\bRecords\b/g, 'Chính Sử'],
    [/\bCustom Battle\b/gi, 'Giao Chiến Tự Do'],
    [/\bMake This Work\b/gi, 'Tự Cân Bằng Điều Khoản'],
    [/\bStanding Orders\b/gi, 'Mệnh Lệnh Đứng Sẵn'],
    [/\(Start Date\)/gi, ''],
    [/\bSeed:/g, 'Mã Thế Giới:'],
    [/\s+VS\s+/g, ' đấu '],
    [/\bTổng cộng V51:/g, 'Tổng chỉ số:'],
    [/\s*\([vV](?:5[0-9]|6[0-9]|7[0-9]|8[0-9]|9[0-9]|10[0-7])\)/g, ''],
    [/\s+[vV](?:5[0-9]|6[0-9]|7[0-9]|8[0-9]|9[0-9]|10[0-7])\b/g, '']
  ];

  const CLEAN_ADVISOR_OBJECTIVES = [
    '1. Chọn thế Hành Quân & theo dõi Quân Lương',
    '2. Phái gián điệp thám thính thế lực lân cận',
    '3. Đàm phán thương mại và liên minh ngoại giao',
    '4. Sắp xếp đội hình tiền chiến trước khi khai chiến',
    '5. Cử mãnh tướng xuất trận Đấu Tướng tự động',
    '6. Quyết đoán các sự kiện cốt truyện trọng đại'
  ];

  let _advisorOpen = false;
  let _armySelected = false;
  let _settingsOpen = false;
  let _lastReminderKey = '';

  function collectEndTurnReminders() {
    const items = [];
    if (typeof Campaign === 'undefined' || !Campaign) return items;
    const pf = Campaign.playerFaction || 'BL';
    const armies = Array.isArray(Campaign.armies) ? Campaign.armies : [];
    const cities = Array.isArray(Campaign.cities) ? Campaign.cities : [];

    // 1. Armies with remaining movement
    const idleArmies = armies.filter((a) => {
      if (!a || a.faction !== pf) return false;
      const ml = (typeof a.movesLeft === 'number') ? a.movesLeft : (a.moved ? 0 : 1);
      return ml > 0;
    });
    if (idleArmies.length > 0) {
      items.push({
        type: 'army',
        id: idleArmies[0].id,
        cityId: idleArmies[0].cityId,
        count: idleArmies.length,
        label: `⚔ Quân còn lượt đi (${idleArmies.length})`
      });
    }

    // 2. Player cities that can afford a building upgrade
    const gold = Number.isFinite(Campaign.gold) ? Campaign.gold : 0;
    const v61Tiers = (typeof TW3KDiploCivicV61 !== 'undefined' && typeof TW3KDiploCivicV61.getCityTiers === 'function')
      ? (TW3KDiploCivicV61.getCityTiers() || {})
      : {};
    const upgradableCities = cities.filter((c) => {
      if (!c || c.owner !== pf) return false;
      const tiers = v61Tiers[c.id];
      const minTier = tiers ? Math.min(tiers.agriculture || 1, tiers.military || 1, tiers.commerce || 1, tiers.civic || 1, tiers.industry || 1, tiers.fortress || 1) : 1;
      return minTier < 6 && gold >= (200 + minTier * 120);
    });
    if (upgradableCities.length > 0) {
      items.push({
        type: 'city',
        id: upgradableCities[0].id,
        count: upgradableCities.length,
        label: `🏯 Thành đủ Bạc nâng cấp (${upgradableCities.length})`
      });
    }

    // 3. Discontented generals (satisfaction < 35)
    let lowSatGens = [];
    if (typeof TW3KCourtOathswornV75 !== 'undefined' && typeof TW3KCourtOathswornV75.getGenerals === 'function') {
      lowSatGens = Object.values(TW3KCourtOathswornV75.getGenerals() || {}).filter((g) => {
        if (!g || g.status !== 'active' || g.isLeader) return false;
        const gFac = (typeof GENERALS !== 'undefined' && GENERALS[g.id]?.faction) || null;
        return (!gFac || gFac === pf) && (g.satisfaction ?? 78) < 35;
      });
    }
    if (lowSatGens.length > 0) {
      items.push({
        type: 'general',
        id: lowSatGens[0].id,
        count: lowSatGens.length,
        label: `⚠ Tướng sắp bất mãn (${lowSatGens.length})`
      });
    }

    // 4. Unspent Plum-Blossom reform points
    const refPts = Number.isFinite(Campaign.reformPointsV53) ? Campaign.reformPointsV53 : 0;
    if (refPts > 0) {
      items.push({
        type: 'reforms',
        id: 'reforms',
        count: refPts,
        label: `🌸 Điểm Cải Cách chưa dùng (${refPts})`
      });
    }
    return items;
  }

  function renderEndTurnReminders() {
    if (!hasDom()) return [];
    const items = collectEndTurnReminders();
    let box = document.getElementById('v107EndTurnReminders');
    if (!box) {
      box = document.createElement('div');
      box.id = 'v107EndTurnReminders';
      box.className = 'v107-reminders-stack';
      document.body.appendChild(box);
      box.addEventListener('click', (e) => {
        const btn = e.target.closest && e.target.closest('[data-rem-idx]');
        if (!btn) return;
        const cur = collectEndTurnReminders();
        const item = cur[Number(btn.getAttribute('data-rem-idx'))];
        if (!item) return;
        if (item.type === 'army') {
          if (typeof TW3KMap3DV59 !== 'undefined' && typeof TW3KMap3DV59.selectArmyById === 'function') TW3KMap3DV59.selectArmyById(item.id);
        } else if (item.type === 'city') {
          if (typeof TW3KMap3DV59 !== 'undefined' && typeof TW3KMap3DV59.selectCityById === 'function') TW3KMap3DV59.selectCityById(item.id);
          else if (typeof TW3KDiploCivicV61 !== 'undefined' && typeof TW3KDiploCivicV61.selectCity === 'function') TW3KDiploCivicV61.selectCity(item.id, true);
        } else if (item.type === 'general') {
          if (typeof Campaign !== 'undefined' && typeof Campaign.openGrandChamberV55 === 'function') Campaign.openGrandChamberV55('character', { genId: item.id });
        } else if (item.type === 'reforms') {
          if (typeof Campaign !== 'undefined' && typeof Campaign.openGrandChamberV55 === 'function') Campaign.openGrandChamberV55('reforms');
        }
      });
    }
    const key = items.map((x) => `${x.type}:${x.id}:${x.count}`).join('|');
    if (key === _lastReminderKey) return items;
    _lastReminderKey = key;
    if (items.length === 0) {
      box.style.display = 'none';
      box.innerHTML = '';
    } else {
      box.style.display = '';
      box.innerHTML = items.map((it, idx) => `<button type="button" class="v107-rem-pill" data-rem-idx="${idx}">${it.label}</button>`).join('');
    }
    return items;
  }

  function hasDom() {
    return typeof document !== 'undefined' && document.body && typeof document.getElementById === 'function';
  }

  function sanitizeTextString(str) {
    if (typeof str !== 'string') return str;
    let out = str;
    for (const [re, rep] of VN_REPLACEMENTS) {
      out = out.replace(re, rep);
    }
    return out.replace(/\s{2,}/g, ' ').trim();
  }

  function sanitizeDomTree(rootEl) {
    if (!hasDom() || !rootEl || typeof document.createTreeWalker !== 'function' || typeof NodeFilter === 'undefined') return 0;
    let count = 0;
    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const parentTag = node.parentElement ? node.parentElement.tagName : '';
      if (parentTag === 'SCRIPT' || parentTag === 'STYLE') continue;
      const orig = node.nodeValue;
      if (!orig || !orig.trim()) continue;
      const next = sanitizeTextString(orig);
      if (next !== orig.trim()) {
        node.nodeValue = orig.replace(orig.trim(), next);
        count++;
      }
    }
    return count;
  }

  function syncAdvisorToActiveFaction() {
    if (!hasDom()) return;
    const panel = document.getElementById('tw3kV71AdvisorPanel');
    if (!panel) return;
    const fid = (typeof Campaign !== 'undefined' && Campaign.playerFaction) ? Campaign.playerFaction : 'BL';
    const factionNames = {
      BL: { advisor: 'Quân Sư Lý Nghĩa Sơn', role: 'Bắc Lương Đệ Nhất Mưu Sĩ' },
      LD: { advisor: 'Thủ Phụ Trương Cự Lộc', role: 'Ly Dương Nội Các Thủ Phụ' },
      TS: { advisor: 'Tào Trường Khanh', role: 'Tây Sở Thanh Y Nho Thánh' },
      BM: { advisor: 'Bắc Mãng Quốc Sư', role: 'Bắc Mãng Nam Triều Mưu Chủ' },
      WD: { advisor: 'Chưởng Giáo Hồng Tẩy Tượng', role: 'Võ Đang Sơn Đạo Tông' },
      VD: { advisor: 'Võ Đế Thành Mưu Sĩ', role: 'Đông Hải Thành Chủ Thân Tín' }
    };
    const meta = factionNames[fid] || { advisor: 'Quân Sư Nội Các', role: 'Mưu Sĩ Thân Tín' };
    if (typeof TW3KAINarrativeAdvisorV71 !== 'undefined' && typeof TW3KAINarrativeAdvisorV71.renderAdvisorPanel === 'function') {
      try { TW3KAINarrativeAdvisorV71.renderAdvisorPanel(); } catch (_) {}
    }
    const titleEl = panel.querySelector('.tw3k-v71-adv-name, .v71-adv-name, h4, strong');
    if (titleEl && fid !== 'BL' && titleEl.textContent.includes('Lý Nghĩa Sơn')) {
      titleEl.textContent = meta.advisor;
    }
    const subEl = panel.querySelector('.tw3k-v71-adv-sub');
    if (subEl && fid !== 'BL' && subEl.textContent.includes('Bắc Lương Đệ Nhất Mưu Sĩ')) {
      subEl.textContent = subEl.textContent.replace('Bắc Lương Đệ Nhất Mưu Sĩ', meta.role);
    }
    sanitizeDomTree(panel);
  }

  function setAdvisorOpen(open) {
    _advisorOpen = Boolean(open);
    if (hasDom()) {
      document.body.dataset.advisorOpen = _advisorOpen ? '1' : '0';
      const btn = document.getElementById('v107ToggleAdvisorBtn');
      if (btn) btn.classList.toggle('active', _advisorOpen);
      if (_advisorOpen) syncAdvisorToActiveFaction();
    }
    return { ok: true, advisorOpen: _advisorOpen };
  }

  function setArmySelected(selected) {
    _armySelected = Boolean(selected);
    if (hasDom()) {
      if (_armySelected && typeof window !== 'undefined') {
        window.TW3KDiploCivicV61?.toggleSettlementBar?.(false);
      }
      document.body.dataset.armySelected = _armySelected ? '1' : '0';
      const btn = document.getElementById('v107ToggleStanceBtn');
      if (btn) btn.classList.toggle('active', _armySelected);
    }
    return { ok: true, armySelected: _armySelected };
  }

  function ensureSettingsModal() {
    if (!hasDom()) return null;
    let modal = document.getElementById('tw3kSettingsModalV107');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'tw3kSettingsModalV107';
    modal.innerHTML = `
      <div class="v107-settings-card" role="dialog" aria-label="Cài Đặt Trò Chơi">
        <div class="v107-settings-head">
          <div class="v107-settings-title">Cài Đặt Âm Thanh &amp; Hiển Thị</div>
          <button type="button" class="v107-settings-close" id="v107SettingsCloseBtn">Đóng</button>
        </div>

        <div class="v107-settings-section">
          <div class="v107-settings-sec-title">Bộ Trộn Âm Thanh 5 Kênh</div>
          <div class="v107-slider-row"><span>Âm lượng tổng</span><input type="range" min="0" max="100" value="80" data-v107-vol="master" /><span>80%</span></div>
          <div class="v107-slider-row"><span>Nhạc nền cổ trang</span><input type="range" min="0" max="100" value="65" data-v107-vol="bgm" /><span>65%</span></div>
          <div class="v107-slider-row"><span>Giọng lồng tiếng</span><input type="range" min="0" max="100" value="90" data-v107-vol="voice" /><span>90%</span></div>
          <div class="v107-slider-row"><span>Hiệu ứng chiến trường</span><input type="range" min="0" max="100" value="75" data-v107-vol="sfx" /><span>75%</span></div>
          <div class="v107-slider-row"><span>Âm thanh môi trường</span><input type="range" min="0" max="100" value="55" data-v107-vol="ambient" /><span>55%</span></div>
        </div>

        <div class="v107-settings-section">
          <div class="v107-settings-sec-title">Lưu / Tải Chiến Dịch</div>
          <div class="v107-toggle-row">
            <span>Thao tác nhanh &amp; quản lý 3 ô lưu</span>
            <span style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;">
              <button type="button" class="v107-util-btn" id="v107QuickSaveBtn">Lưu Nhanh</button>
              <button type="button" class="v107-util-btn" id="v107QuickLoadBtn">Tải Bản Lưu</button>
              <button type="button" class="v107-util-btn" id="v107OpenSaveSlotsBtn">Quản Lý Lưu</button>
            </span>
          </div>
          <div id="v107SaveStatus" style="font-size:11px;color:#d9b468;min-height:14px;"></div>
        </div>

        <div class="v107-settings-section">
          <div class="v107-settings-sec-title">Hiển Thị Bản Đồ &amp; Trợ Năng</div>
          <div class="v107-toggle-row">
            <span>Bách khoa toàn thư (Phím E)</span>
            <button type="button" class="v107-util-btn" id="v107SetEncBtn">Mở Bách Khoa</button>
          </div>
          <div class="v107-toggle-row">
            <span>Hiển thị bảng Quân Sư</span>
            <button type="button" class="v107-util-btn" id="v107SetAdvBtn">Bật / Tắt</button>
          </div>
          <div class="v107-toggle-row">
            <span>Hướng dẫn tương tác 8 bước (Phím H)</span>
            <button type="button" class="v107-util-btn" id="v107SetTutBtn">Mở Hướng Dẫn</button>
          </div>
          <div class="v107-toggle-row">
            <span>Trở về Menu Chính / Đổi Thế Lực</span>
            <button type="button" class="v107-util-btn" id="v107SetMenuBtn">Về Menu Chính</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const closeBtn = document.getElementById('v107SettingsCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', () => closeSettings());
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeSettings();
    });

    modal.querySelectorAll('[data-v107-vol]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const ch = inp.dataset.v107Vol;
        const val = Number(inp.value);
        if (inp.nextElementSibling) inp.nextElementSibling.textContent = `${val}%`;
        if (typeof TW3KAudioExpansionV102 !== 'undefined' && typeof TW3KAudioExpansionV102.setChannelVolume === 'function') {
          try { TW3KAudioExpansionV102.setChannelVolume(ch, val / 100); } catch (_) {}
        }
      });
    });

    const statusEl = document.getElementById('v107SaveStatus');
    const qSave = document.getElementById('v107QuickSaveBtn');
    if (qSave) qSave.addEventListener('click', () => {
      let ok = false;
      if (typeof TW3KUnifiedSaveFinaleV85 !== 'undefined' && typeof TW3KUnifiedSaveFinaleV85.saveUnifiedSlot === 'function') {
        ok = Boolean(TW3KUnifiedSaveFinaleV85.saveUnifiedSlot('autosave', 'Lưu nhanh')?.ok);
      } else if (typeof TW3KDesktopFinaleV72 !== 'undefined' && typeof TW3KDesktopFinaleV72.saveSlot === 'function') {
        ok = Boolean(TW3KDesktopFinaleV72.saveSlot('autosave', 'Lưu nhanh')?.ok);
      } else if (typeof Campaign !== 'undefined' && typeof Campaign.saveGame === 'function') {
        Campaign.saveGame(); ok = true;
      }
      if (statusEl) statusEl.textContent = ok ? 'Đã lưu nhanh chiến dịch.' : 'Không thể lưu lúc này.';
    });
    const qLoad = document.getElementById('v107QuickLoadBtn');
    if (qLoad) qLoad.addEventListener('click', () => {
      let ok = false;
      if (typeof TW3KUnifiedSaveFinaleV85 !== 'undefined' && typeof TW3KUnifiedSaveFinaleV85.loadUnifiedSlot === 'function') {
        ok = Boolean(TW3KUnifiedSaveFinaleV85.loadUnifiedSlot('autosave')?.ok);
      } else if (typeof TW3KDesktopFinaleV72 !== 'undefined' && typeof TW3KDesktopFinaleV72.loadSlot === 'function') {
        ok = Boolean(TW3KDesktopFinaleV72.loadSlot('autosave')?.ok);
      } else if (typeof Campaign !== 'undefined' && typeof Campaign.loadGame === 'function') {
        Campaign.loadGame(); ok = true;
      }
      if (ok) {
        if (typeof TW3KHudV58 !== 'undefined' && typeof TW3KHudV58.sync === 'function') TW3KHudV58.sync();
        syncAdvisorToActiveFaction();
        if (statusEl) statusEl.textContent = 'Đã tải bản lưu gần nhất.';
      } else if (statusEl) {
        statusEl.textContent = 'Chưa có bản lưu nhanh.';
      }
    });
    const slotsBtn = document.getElementById('v107OpenSaveSlotsBtn');
    if (slotsBtn) slotsBtn.addEventListener('click', () => {
      closeSettings();
      if (typeof TW3KDesktopFinaleV72 !== 'undefined' && typeof TW3KDesktopFinaleV72.openSettingsModal === 'function') {
        TW3KDesktopFinaleV72.openSettingsModal();
      }
    });
    const encBtn = document.getElementById('v107SetEncBtn');
    if (encBtn) encBtn.addEventListener('click', () => {
      closeSettings();
      if (typeof TW3KCustomBattleEncyclopediaV103 !== 'undefined' && typeof TW3KCustomBattleEncyclopediaV103.openPanel === 'function') {
        TW3KCustomBattleEncyclopediaV103.openPanel('encyclopedia');
      }
    });

    const advBtn = document.getElementById('v107SetAdvBtn');
    if (advBtn) advBtn.addEventListener('click', () => setAdvisorOpen(!_advisorOpen));

    const tutBtn = document.getElementById('v107SetTutBtn');
    if (tutBtn) tutBtn.addEventListener('click', () => {
      closeSettings();
      if (typeof TW3KTutorialUxHotkeysV104 !== 'undefined' && typeof TW3KTutorialUxHotkeysV104.startTutorial === 'function') {
        TW3KTutorialUxHotkeysV104.startTutorial();
      }
    });

    const menuBtn = document.getElementById('v107SetMenuBtn');
    if (menuBtn) menuBtn.addEventListener('click', () => {
      closeSettings();
      if (typeof TW3KUiStateMenusV106 !== 'undefined') TW3KUiStateMenusV106.openMainMenu();
    });

    return modal;
  }

  function openSettings() {
    _settingsOpen = true;
    const modal = ensureSettingsModal();
    if (modal) modal.classList.add('open');
    return { ok: true, settingsOpen: true };
  }

  function closeSettings() {
    _settingsOpen = false;
    const modal = document.getElementById('tw3kSettingsModalV107');
    if (modal) modal.classList.remove('open');
    return { ok: true, settingsOpen: false };
  }

  function mountTopRightUtilities() {
    if (!hasDom()) return;
    const topRight = document.querySelector('.tw3k-v58-top-right');
    if (!topRight || document.getElementById('v107UtilStrip')) return;

    const strip = document.createElement('div');
    strip.id = 'v107UtilStrip';
    strip.className = 'v107-util-strip';
    strip.innerHTML = `
      <button type="button" class="v107-util-btn" id="v107ToggleStanceBtn" title="Thế Hành Quân & Quân Lương">Hành Quân</button>
      <button type="button" class="v107-util-btn" id="v107ToggleAdvisorBtn" title="Mở/Đóng Quân Sư">Quân Sư</button>
      <button type="button" class="v107-util-btn" id="v107OpenSettingsBtn" title="Âm thanh & Hiển thị">Cài Đặt</button>
      <button type="button" class="v107-util-btn" id="v107BackMenuBtn" title="Về Menu Chính / Đổi Phe">Menu</button>
    `;
    topRight.appendChild(strip);

    document.getElementById('v107ToggleStanceBtn')?.addEventListener('click', () => setArmySelected(!_armySelected));
    document.getElementById('v107ToggleAdvisorBtn')?.addEventListener('click', () => setAdvisorOpen(!_advisorOpen));
    document.getElementById('v107OpenSettingsBtn')?.addEventListener('click', () => openSettings());
    document.getElementById('v107BackMenuBtn')?.addEventListener('click', () => {
      if (typeof TW3KUiStateMenusV106 !== 'undefined') TW3KUiStateMenusV106.openMainMenu();
    });
  }

  function applyCleanHud() {
    if (!hasDom()) return { ok: true, sanitized: 0 };
    document.body.dataset.advisorOpen = _advisorOpen ? '1' : '0';
    document.body.dataset.armySelected = _armySelected ? '1' : '0';
    mountTopRightUtilities();
    syncAdvisorToActiveFaction();
    renderEndTurnReminders();
    const hud = document.getElementById('tw3kHudV58Host');
    const sanitized = sanitizeDomTree(hud || document.body);
    return { ok: true, sanitized };
  }

  function boot() {
    applyCleanHud();
    if (typeof Campaign !== 'undefined' && typeof Campaign.renderAll === 'function' && !Campaign.__v107RemHooked) {
      Campaign.__v107RemHooked = true;
      const origR = Campaign.renderAll.bind(Campaign);
      Campaign.renderAll = function patchedRenderAllV107(...args) {
        const res = origR(...args);
        try { renderEndTurnReminders(); } catch (_) {}
        return res;
      };
    }
    if (hasDom()) {
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && _settingsOpen) closeSettings();
      });
      setTimeout(applyCleanHud, 450);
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
    CLEAN_ADVISOR_OBJECTIVES,
    sanitizeTextString,
    sanitizeDomTree,
    setAdvisorOpen,
    setArmySelected,
    collectEndTurnReminders,
    renderEndTurnReminders,
    openSettings,
    closeSettings,
    applyCleanHud,
    getTelemetry() {
      return {
        version: VERSION,
        microAllowed: MICRO_ALLOWED,
        advisorOpen: _advisorOpen,
        armySelected: _armySelected,
        settingsOpen: _settingsOpen,
        replacementRules: VN_REPLACEMENTS.length
      };
    }
  };

  global.TW3KCleanHudVnV107 = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
