/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 104 (v104.0)
 * Interactive 8-Step Onboarding Tutorial (Narrated by Quân Sư Lý Nghĩa Sơn)
 * + 12 Strategic Keyboard Shortcuts (Zero Battle Unit Micro) + UX Accessibility
 * Hard Rule: MICRO_ALLOWED = false
 * ============================================================================ */

const TW3KTutorialUxHotkeysV104 = (() => {
  'use strict';

  const VERSION = '104.0.0';
  const MICRO_ALLOWED = false;
  const STORAGE_KEY = 'tw3k_v104_tutorial_ux';

  const ADVISOR_META_V104 = {
    id: 'ly_nghia_son',
    name: 'Lý Nghĩa Sơn',
    title: 'Độc Sĩ Thính Triều Đình • Quân Sư Hướng Dẫn',
    portrait: './assets/portraits/ly_nghia_son_bust.webp',
    voice: './assets/audio/voices/voice_ly_nghia_son.mp3'
  };

  const TUTORIAL_STEPS_8_V104 = [
    {
      id: 'map_overview',
      stepNumber: 1,
      title: 'Bản Đồ Chiến Lược 3D & 6 Thế Lực',
      highlightTarget: '#tw3kHudV58Host',
      advisorLine: 'Chào Thế tử! Trên bản đồ thiên hạ có 6 thế lực lớn. Hãy luôn theo dõi Ngân khố, Lương thảo và Uy danh trước khi kết thúc lượt (phím Enter).',
      actionHint: 'Quan sát thanh tài nguyên phía trên và bản đồ chiến lược.'
    },
    {
      id: 'court_guanxi',
      stepNumber: 2,
      title: 'Triều Đình, Danh Bộ 201 Tướng & Bảo Vật',
      highlightTarget: '#tw3kV75CourtModal',
      advisorLine: 'Mỗi danh tướng có ngũ hành Kim-Mộc-Thủy-Hỏa-Thổ và 5 ô trang bị bảo vật. Bổ nhiệm đúng người vào Triều đình sẽ giữ vững Độ hài lòng và tăng mạnh quốc lực.',
      actionHint: 'Nhấn phím C để mở Triều đình và xem Danh bộ 201 danh tướng.'
    },
    {
      id: 'commandery_economy',
      stepNumber: 3,
      title: 'Quận Kinh Tế & 40 Quốc Sách Cải Cách',
      highlightTarget: '#tw3kV74CommanderyModal',
      advisorLine: 'Quân đi không lương khó thắng. Hãy xây dựng nông điền, chợ thương mại và nâng cấp cây Quốc sách Hoa Mai 40 nhánh để kìm hãm tham nhũng khi mở rộng lãnh thổ.',
      actionHint: 'Kiểm tra thu chi mỗi quận để duy trì lương thảo dương.'
    },
    {
      id: 'diplomacy_mtw',
      stepNumber: 4,
      title: 'Ngoại Giao "Make This Work" & Uy Tín',
      highlightTarget: '#tw3kV101MakeThisWorkModal',
      advisorLine: 'Trong bàn đàm phán ngoại giao (phím D), hãy dùng nút Tự Cân Bằng (Make This Work) để tìm phương án hòa ước hoặc liên minh tiết kiệm nhất mà không đánh mất Uy tín.',
      actionHint: 'Nhấn phím D để mở bàn đàm phán ngoại giao TW:3K.'
    },
    {
      id: 'prebattle_formations',
      stepNumber: 5,
      title: 'Bày Trận Tiền Chiến & Mệnh Lệnh Đứng Sẵn (0-Micro)',
      highlightTarget: '#tw3kV99FormationsModal',
      advisorLine: 'Đây là tinh hoa 0-Micro: toàn bộ 8 Trận Pháp (Quy Giáp, Phong Thỉ, Trường Thương...) và 6 Mệnh Lệnh Đứng Sẵn phải được định đoạt trước khi Khai Chiến. Khi trận đấu bắt đầu, tướng sĩ tự động chấp hành.',
      actionHint: 'Nhấn phím F trước trận để chọn Trận Pháp & Mệnh Lệnh cộng hưởng.'
    },
    {
      id: 'cinematic_duel',
      stepNumber: 6,
      title: 'Đấu Tướng Điện Ảnh & Huyết Thệ Báo Thù',
      highlightTarget: '#tw3kV100CinematicDuelOverlay',
      advisorLine: 'Hãy chọn chính sách đơn đấu phù hợp trước trận. Khi huynh đệ kết nghĩa chiến đấu cùng nhau sẽ nhận hào quang Đồng Sinh Cộng Tử, và nếu một người ngã xuống, người kia lập tức kích hoạt Huyết Thệ Báo Thù!',
      actionHint: 'Xếp các cặp kết nghĩa đi chung một quân đoàn để tối ưu sức mạnh.'
    },
    {
      id: 'event_dilemmas',
      stepNumber: 7,
      title: 'Sự Kiện Cốt Truyện Đa Nhánh (Event Dilemmas)',
      highlightTarget: '#tw3kV71EventModal',
      advisorLine: 'Xuyên suốt chiến dịch, 12 sự kiện lớn của Tuyết Trung Hãn Đao Hành sẽ xuất hiện với các lựa chọn đa nhánh ảnh hưởng trực tiếp đến Ngân khố, Sĩ khí và Quan hệ phe phái.',
      actionHint: 'Đọc kỹ tác động trước khi ấn định quyết sách.'
    },
    {
      id: 'custom_encyclopedia',
      stepNumber: 8,
      title: 'Custom Battle & Bách Khoa Toàn Thư',
      highlightTarget: '#tw3kV103CustomEncyclopediaModal',
      advisorLine: 'Bất cứ lúc nào, Thế tử có thể nhấn phím E để tra cứu 201 danh tướng, 120 bảo vật, 24 tinh binh hoặc thử nghiệm chiến thuật trong chế độ Custom Battle tự do. Chúc Bắc Lương bách chiến bách thắng!',
      actionHint: 'Nhấn phím E để mở Bách khoa toàn thư hoặc phím H để xem lại hướng dẫn.'
    }
  ];

  const STRATEGIC_HOTKEYS_12_V104 = {
    Enter:  { key: 'Enter',  action: 'end_turn',           scope: 'campaign',  label: 'Kết thúc lượt chiến dịch' },
    ' ':    { key: 'Space',  action: 'toggle_pause_watch', scope: 'battle',    label: 'Tạm dừng / Tiếp tục quan sát Auto-Battle (0-Micro)' },
    '1':    { key: '1',      action: 'battle_speed_1x',    scope: 'battle',    label: 'Tốc độ quan sát trận 1×' },
    '2':    { key: '2',      action: 'battle_speed_2x',    scope: 'battle',    label: 'Tốc độ quan sát trận 2×' },
    '3':    { key: '3',      action: 'battle_speed_4x',    scope: 'battle',    label: 'Tốc độ quan sát trận 4×' },
    f:      { key: 'F',      action: 'open_formations',    scope: 'prebattle', label: 'Mở bảng 8 Trận Pháp & 6 Mệnh Lệnh (v99)' },
    d:      { key: 'D',      action: 'open_diplomacy',     scope: 'campaign',  label: 'Mở Ngoại giao Make This Work (v101)' },
    e:      { key: 'E',      action: 'open_encyclopedia',  scope: 'global',    label: 'Mở Bách khoa toàn thư & Custom Battle (v103)' },
    c:      { key: 'C',      action: 'open_court',         scope: 'campaign',  label: 'Mở Triều đình & Danh bộ 201 tướng' },
    m:      { key: 'M',      action: 'toggle_audio_mute',  scope: 'global',    label: 'Bật / Tắt tiếng nhanh Master Audio (v102)' },
    h:      { key: 'H',      action: 'toggle_tutorial',    scope: 'global',    label: 'Mở / Đóng Hướng dẫn tương tác & Phím tắt (v104)' },
    Escape: { key: 'Escape', action: 'close_active_modal', scope: 'global',    label: 'Đóng hộp thoại hiện tại' }
  };

  const CONTEXT_TOOLTIPS_V104 = {
    zero_micro: 'Luật 0-Micro: Bạn chỉ bày trận, chọn Trận Pháp, Mệnh Lệnh Đứng Sẵn và Chính Sách Đơn Đấu TRƯỚC khi khai chiến. Trong trận, AI toàn quyền thực thi.',
    wuxing_counter: 'Tương khắc Ngũ Hành: Kim khắc Mộc -> Mộc khắc Thổ -> Thổ khắc Thủy -> Thủy khắc Hỏa -> Hỏa khắc Kim (+18% uy lực đơn đấu).',
    quansat: 'Quân Sát: Khi bị bao vây hoặc bọc hậu lâu, sĩ khí và phòng thủ của đơn vị giảm mạnh.',
    trustworthiness: 'Uy Tín Ngoại Giao (-100..+100): Phá hiệp ước hoặc phát Tối Hậu Thư sẽ làm giảm Uy tín, khiến các phe khác khó đàm phán hơn.',
    corruption: 'Tham Nhũng: Tăng dần khi sở hữu nhiều quận; dùng Quốc Sách Hoa Mai hoặc bổ nhiệm quan văn thanh liêm để kiềm chế.'
  };

  const FONT_SCALES = { normal: 1.0, large: 1.12, xlarge: 1.24 };

  const state = {
    mounted: false,
    tutorialActive: false,
    currentStepIndex: 0,
    completedSteps: [],
    tutorialCompleted: false,
    hotkeysEnabled: true,
    uxPrefs: {
      fontScale: 'normal',
      highContrastTooltips: false,
      autoPauseOnDilemma: true
    },
    lastHotkeyTriggered: null
  };

  function loadPersisted() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (typeof d.currentStepIndex === 'number') state.currentStepIndex = Math.max(0, Math.min(TUTORIAL_STEPS_8_V104.length - 1, d.currentStepIndex));
      if (Array.isArray(d.completedSteps)) state.completedSteps = [...new Set(d.completedSteps)];
      if (typeof d.tutorialCompleted === 'boolean') state.tutorialCompleted = d.tutorialCompleted;
      if (d.uxPrefs && typeof d.uxPrefs === 'object') {
        if (FONT_SCALES[d.uxPrefs.fontScale]) state.uxPrefs.fontScale = d.uxPrefs.fontScale;
        state.uxPrefs.highContrastTooltips = Boolean(d.uxPrefs.highContrastTooltips);
        state.uxPrefs.autoPauseOnDilemma = d.uxPrefs.autoPauseOnDilemma !== false;
      }
    } catch (_) {
      // ignore storage errors
    }
  }

  function savePersisted() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        currentStepIndex: state.currentStepIndex,
        completedSteps: state.completedSteps,
        tutorialCompleted: state.tutorialCompleted,
        uxPrefs: state.uxPrefs
      }));
    } catch (_) {
      // ignore storage errors
    }
  }

  function hasDom() {
    return typeof document !== 'undefined' && document.body && typeof document.createElement === 'function' && typeof document.body.appendChild === 'function';
  }

  function ensureTutorialModal() {
    if (!hasDom()) return null;
    let modal = document.getElementById('tw3kV104TutorialModal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'tw3kV104TutorialModal';
    modal.style.cssText = 'display:none;position:fixed;inset:0;z-index:9970;background:rgba(8,6,5,0.82);backdrop-filter:blur(4px);align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,sans-serif;color:#f2e4c7;';
    document.body.appendChild(modal);

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeTutorial();
        return;
      }
      if (e.target.closest && e.target.closest('[data-v104-prev]')) { prevStep(); return; }
      if (e.target.closest && e.target.closest('[data-v104-next]')) { nextStep(); return; }
      if (e.target.closest && e.target.closest('[data-v104-skip]')) { skipTutorial(); return; }
      if (e.target.closest && e.target.closest('[data-v104-close]')) { closeTutorial(); return; }
    });
    return modal;
  }

  function syncTutorialOverlayDom() {
    if (!hasDom()) return;
    if (!state.tutorialActive) {
      const existing = document.getElementById('tw3kV104TutorialModal');
      if (existing) existing.style.display = 'none';
      return;
    }
    const modal = ensureTutorialModal();
    if (!modal) return;
    const isFirst = state.currentStepIndex <= 0;
    const isLast = state.currentStepIndex >= TUTORIAL_STEPS_8_V104.length - 1;

    modal.style.display = 'flex';
    modal.innerHTML = `
      <div role="dialog" aria-label="Hướng Dẫn Tương Tác" style="position:relative;max-width:860px;width:95vw;max-height:88vh;overflow-y:auto;background:linear-gradient(180deg,#1a130e,#0f0b08);border:1.5px solid rgba(212,175,100,0.62);border-radius:10px;padding:18px 20px;box-shadow:0 20px 60px rgba(0,0,0,0.85);">
        <button type="button" data-v104-close="1" style="position:absolute;top:12px;right:14px;padding:4px 10px;border-radius:5px;border:1px solid rgba(196,155,82,0.45);background:rgba(54,28,22,0.92);color:#f5e5c4;font-size:12px;font-weight:700;cursor:pointer;">✕ Đóng</button>
        ${renderTutorialOverlayHtml()}
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px;padding-top:12px;border-top:1px solid rgba(196,155,82,0.28);">
          <button type="button" data-v104-skip="1" style="padding:7px 14px;border-radius:5px;border:1px solid rgba(180,145,84,0.34);background:rgba(32,24,18,0.9);color:#c8b698;font-size:12px;font-weight:700;cursor:pointer;">Bỏ qua</button>
          <div style="display:flex;align-items:center;gap:8px;">
            <button type="button" data-v104-prev="1" ${isFirst ? 'disabled' : ''} style="padding:7px 14px;border-radius:5px;border:1px solid rgba(196,155,82,0.42);background:rgba(36,27,20,0.92);color:#f0dec0;font-size:12px;font-weight:700;cursor:${isFirst ? 'not-allowed' : 'pointer'};opacity:${isFirst ? '0.45' : '1'};">← Quay lại</button>
            <button type="button" data-v104-next="1" style="padding:7px 16px;border-radius:5px;border:1px solid #e6be6c;background:linear-gradient(180deg,#8b1c1c,#5c1010);color:#fff6e0;font-size:12px;font-weight:800;cursor:pointer;">${isLast ? 'Hoàn tất ✓' : 'Tiếp theo →'}</button>
          </div>
        </div>
      </div>
    `;
  }

  function startTutorial(stepIndex = 0) {
    state.tutorialActive = true;
    state.currentStepIndex = Math.max(0, Math.min(TUTORIAL_STEPS_8_V104.length - 1, stepIndex));
    savePersisted();
    syncTutorialOverlayDom();
    return { ok: true, step: TUTORIAL_STEPS_8_V104[state.currentStepIndex], progressPct: getProgressPct() };
  }

  function closeTutorial() {
    state.tutorialActive = false;
    syncTutorialOverlayDom();
    return { ok: true, tutorialActive: false };
  }

  function nextStep() {
    const cur = TUTORIAL_STEPS_8_V104[state.currentStepIndex];
    if (cur && !state.completedSteps.includes(cur.id)) {
      state.completedSteps.push(cur.id);
    }
    if (state.currentStepIndex < TUTORIAL_STEPS_8_V104.length - 1) {
      state.currentStepIndex++;
      savePersisted();
      syncTutorialOverlayDom();
      return { ok: true, finished: false, step: TUTORIAL_STEPS_8_V104[state.currentStepIndex], progressPct: getProgressPct() };
    }
    state.tutorialCompleted = true;
    state.tutorialActive = false;
    savePersisted();
    syncTutorialOverlayDom();
    return { ok: true, finished: true, step: null, progressPct: 100 };
  }

  function prevStep() {
    if (state.currentStepIndex > 0) state.currentStepIndex--;
    savePersisted();
    syncTutorialOverlayDom();
    return { ok: true, step: TUTORIAL_STEPS_8_V104[state.currentStepIndex], progressPct: getProgressPct() };
  }

  function skipTutorial() {
    state.tutorialActive = false;
    state.tutorialCompleted = true;
    savePersisted();
    syncTutorialOverlayDom();
    return { ok: true, skipped: true };
  }

  function resetTutorial() {
    state.tutorialActive = true;
    state.currentStepIndex = 0;
    state.completedSteps = [];
    state.tutorialCompleted = false;
    savePersisted();
    syncTutorialOverlayDom();
    return { ok: true, step: TUTORIAL_STEPS_8_V104[0] };
  }

  function getProgressPct() {
    return Math.round((state.completedSteps.length / TUTORIAL_STEPS_8_V104.length) * 100);
  }

  function setUxPref(key, value) {
    if (key === 'fontScale') {
      if (!FONT_SCALES[value]) return { ok: false, reason: 'INVALID_FONT_SCALE' };
      state.uxPrefs.fontScale = value;
    } else if (key === 'highContrastTooltips' || key === 'autoPauseOnDilemma') {
      state.uxPrefs[key] = Boolean(value);
    } else {
      return { ok: false, reason: 'INVALID_UX_KEY' };
    }
    savePersisted();
    return { ok: true, uxPrefs: { ...state.uxPrefs }, scaleFactor: FONT_SCALES[state.uxPrefs.fontScale] };
  }

  function getTooltip(topicId) {
    return CONTEXT_TOOLTIPS_V104[topicId] || null;
  }

  function handleKeyEvent(evt) {
    if (!state.hotkeysEnabled || !evt) return { handled: false, reason: 'DISABLED' };
    const tag = (evt.target && evt.target.tagName) ? String(evt.target.tagName).toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      return { handled: false, reason: 'TYPING_IN_INPUT' };
    }
    const rawKey = String(evt.key || '');
    const lookupKey = rawKey.length === 1 ? rawKey.toLowerCase() : rawKey;
    const binding = STRATEGIC_HOTKEYS_12_V104[lookupKey];
    if (!binding) return { handled: false, reason: 'UNBOUND_KEY' };

    state.lastHotkeyTriggered = binding.action;

    if (binding.action === 'toggle_tutorial') {
      state.tutorialActive = !state.tutorialActive;
      syncTutorialOverlayDom();
    } else if (binding.action === 'close_active_modal') {
      if (state.tutorialActive) closeTutorial();
      if (typeof window !== 'undefined' && window.TW3KCustomBattleEncyclopediaV103?.closePanel) {
        window.TW3KCustomBattleEncyclopediaV103.closePanel();
      }
    } else if (binding.action === 'open_encyclopedia') {
      if (typeof window !== 'undefined' && window.TW3KCustomBattleEncyclopediaV103?.openPanel) {
        window.TW3KCustomBattleEncyclopediaV103.openPanel('encyclopedia');
      }
    } else if (binding.action === 'toggle_audio_mute' && typeof window !== 'undefined' && window.TW3KAudioExpansionV102?.toggleChannelMute) {
      window.TW3KAudioExpansionV102.toggleChannelMute('master');
    } else if (binding.action === 'battle_speed_1x' && typeof App !== 'undefined' && App) {
      App.speed = 1;
    } else if (binding.action === 'battle_speed_2x' && typeof App !== 'undefined' && App) {
      App.speed = 2;
    } else if (binding.action === 'battle_speed_4x' && typeof App !== 'undefined' && App) {
      App.speed = 4;
    }

    return { handled: true, action: binding.action, scope: binding.scope, label: binding.label, microAllowed: MICRO_ALLOWED };
  }

  function renderTutorialOverlayHtml() {
    const step = TUTORIAL_STEPS_8_V104[state.currentStepIndex] || TUTORIAL_STEPS_8_V104[0];
    const hotkeysHtml = Object.values(STRATEGIC_HOTKEYS_12_V104).map((h) => `
      <div class="flex items-center justify-between text-xs py-1 border-b border-[#3a261d]">
        <span class="px-1.5 py-0.5 rounded bg-[#2a1812] border border-[#b58b47] text-[#f3d285] font-mono">${h.key}</span>
        <span class="text-[#e6d5b8] ml-2 flex-1">${h.label}</span>
      </div>`).join('');

    return `<div class="max-w-4xl w-full bg-[#120b09] border-2 border-[#d4af37] rounded-lg p-5 text-[#f2e6d0] shadow-2xl">
      <div class="flex items-start gap-4 border-b border-[#5a3b2c] pb-4 mb-4">
        <img src="${ADVISOR_META_V104.portrait}" alt="${ADVISOR_META_V104.name}" class="w-20 h-20 rounded border border-[#d4af37] object-cover" />
        <div class="flex-1">
          <div class="text-xs uppercase tracking-wider text-[#d4af37]">HƯỚNG DẪN TƯƠNG TÁC • BƯỚC ${step.stepNumber}/${TUTORIAL_STEPS_8_V104.length}</div>
          <h3 class="text-lg font-bold text-[#f8de97] mt-0.5">${step.title}</h3>
          <p class="text-sm text-[#e6d5b8] mt-1">“${step.advisorLine}”</p>
          <div class="text-xs text-emerald-300 mt-1.5">👉 ${step.actionHint}</div>
        </div>
      </div>
      <div>
        <div class="text-xs uppercase tracking-wider text-[#d4af37] font-bold mb-2">12 Phím Tắt Chiến Lược (0-Micro)</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-4">${hotkeysHtml}</div>
      </div>
    </div>`;
  }

  function mount() {
    if (state.mounted) return { ok: true, alreadyMounted: true };
    loadPersisted();
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('keydown', (e) => handleKeyEvent(e));
    }
    state.mounted = true;
    return {
      ok: true,
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      totalSteps: TUTORIAL_STEPS_8_V104.length,
      totalHotkeys: Object.keys(STRATEGIC_HOTKEYS_12_V104).length
    };
  }

  function getTelemetry() {
    return {
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      mounted: state.mounted,
      totalSteps: TUTORIAL_STEPS_8_V104.length,
      totalHotkeys: Object.keys(STRATEGIC_HOTKEYS_12_V104).length,
      totalTooltips: Object.keys(CONTEXT_TOOLTIPS_V104).length,
      tutorialActive: state.tutorialActive,
      currentStepIndex: state.currentStepIndex,
      completedCount: state.completedSteps.length,
      progressPct: getProgressPct(),
      uxPrefs: { ...state.uxPrefs },
      lastHotkeyTriggered: state.lastHotkeyTriggered
    };
  }

  const api = {
    VERSION,
    MICRO_ALLOWED,
    ADVISOR_META_V104,
    TUTORIAL_STEPS_8_V104,
    STRATEGIC_HOTKEYS_12_V104,
    CONTEXT_TOOLTIPS_V104,
    mount,
    startTutorial,
    closeTutorial,
    nextStep,
    prevStep,
    skipTutorial,
    resetTutorial,
    setUxPref,
    getTooltip,
    handleKeyEvent,
    renderTutorialOverlayHtml,
    getTelemetry
  };

  if (typeof window !== 'undefined') {
    window.TW3KTutorialUxHotkeysV104 = api;
  }

  if (typeof document !== 'undefined' && document.body && typeof window !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => mount());
    } else {
      setTimeout(() => mount(), 60);
    }
  }

  return api;
})();
