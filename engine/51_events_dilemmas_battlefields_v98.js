/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 98 (v98.0)
 * 12 Historical Wuxia Event Dilemma Illustrations (16:9) + Event Popup Engine
 * + 4 New 2K Battlefield Vistas (Total 7 Dynamic Battlefields)
 * Hard Rule: MICRO_ALLOWED = false
 * ============================================================================ */

const TW3KEventsBattlefieldsV98 = (() => {
  'use strict';

  const VERSION = '98.0.0';
  const MICRO_ALLOWED = false;

  const BATTLEFIELDS_7_V98 = {
    central_plains: {
      id: 'central_plains',
      name: 'Trung Nguyên Bình Nguyên',
      path: './assets/battlefields/bg_central_plains.webp',
      terrain: 'plains',
      bonus: 'Kỵ binh +10% tốc độ xung phong'
    },
    mountain_ambush: {
      id: 'mountain_ambush',
      name: 'Sơn Cốc Phục Kích',
      path: './assets/battlefields/bg_mountain_ambush.webp',
      terrain: 'mountain',
      bonus: 'Cung thủ trên cao +12% tầm bắn'
    },
    siege_fortress: {
      id: 'siege_fortress',
      name: 'Công Thành Hùng Quan',
      path: './assets/battlefields/bg_siege_fortress.webp',
      terrain: 'siege',
      bonus: 'Quân thủ thành +15% giáp & sĩ khí'
    },
    beimang_snowfield: {
      id: 'beimang_snowfield',
      name: 'Tuyết Nguyên Bắc Mãng',
      path: './assets/battlefields/bg_beimang_snowfield.webp',
      terrain: 'snow',
      bonus: 'Bắc Mãng & Đại Tuyết Long Kỵ miễn giảm tốc tuyết'
    },
    guangling_river: {
      id: 'guangling_river',
      name: 'Bờ Sông Quảng Lăng',
      path: './assets/battlefields/bg_guangling_river.webp',
      terrain: 'river',
      bonus: 'Thủy quân & nỏ thủ +12% sát thương hỏa tiễn'
    },
    night_forest_ambush: {
      id: 'night_forest_ambush',
      name: 'Dạ Chiến Rừng Sâu',
      path: './assets/battlefields/bg_night_forest_ambush.webp',
      terrain: 'night_forest',
      bonus: 'Đội phục kích +18% sát thương đòn đầu'
    },
    wudicheng_coast: {
      id: 'wudicheng_coast',
      name: 'Hải Ngạn Võ Đế Thành',
      path: './assets/battlefields/bg_wudicheng_coast.webp',
      terrain: 'coast',
      bonus: 'Đơn đấu võ tướng +15% tốc độ tích nộ khí'
    }
  };

  const EVENT_DILEMMAS_12_V98 = {
    evt_beiliang_march: {
      id: 'evt_beiliang_march',
      title: 'Bắc Lương Thiết Kỵ Xuất Chinh',
      category: 'campaign',
      art: './assets/events/evt_beiliang_march.webp',
      narrative: 'Ba mươi vạn thiết kỵ Bắc Lương đã tập kết nơi ải tuyết. Cờ đỏ rợp trời, tướng sĩ chờ lệnh tiến quân hay củng cố hậu cần trước khi vượt biên.',
      choices: [
        { label: 'Thúc quân tiến gấp đánh úp biên ải', effects: { morale: 12, food: -150, prestige: 10 } },
        { label: 'Chỉnh đốn lương thảo, tiến quân vững chắc', effects: { food: 200, order: 6, gold: -120 } }
      ]
    },
    evt_jianghu_journey: {
      id: 'evt_jianghu_journey',
      title: 'Du Lịch Giang Hồ Chiêu Hiền',
      category: 'martial',
      art: './assets/events/evt_jianghu_journey.webp',
      narrative: 'Trên con đường trúc ven sông, một vị cao nhân ẩn thế đang thử thách khí độ của Thế Tử trước khi quyết định có xuất sơn phò tá hay không.',
      choices: [
        { label: 'Khiêm cung thỉnh giáo, mời vào Vương Phủ', effects: { prestige: 12, gold: -200, guanxi: 15 } },
        { label: 'Tặng rượu ngon kết giao giang hồ', effects: { morale: 8, guanxi: 10 } }
      ]
    },
    evt_juludu_battle: {
      id: 'evt_juludu_battle',
      title: 'Huyết Chiến Bến Cự Lộc Độ',
      category: 'campaign',
      art: './assets/events/evt_juludu_battle.webp',
      narrative: 'Mặt sông đóng băng đang rạn nứt dưới vó ngựa hai quân. Phải lập tức quyết định chiến lược tổng lực trước khi viện binh địch kéo tới.',
      choices: [
        { label: 'Tung Thiết Kỵ quyết chiến giữa sông băng', effects: { morale: 15, prestige: 18, food: -180 } },
        { label: 'Dùng hỏa tiễn phá băng cắt đứt đường tiến', effects: { order: 8, morale: 8, gold: -150 } }
      ]
    },
    evt_wudicheng_duel: {
      id: 'evt_wudicheng_duel',
      title: 'Thách Đấu Đầu Thành Võ Đế',
      category: 'martial',
      art: './assets/events/evt_wudicheng_duel.webp',
      narrative: 'Sóng Đông Hải vỗ ầm ầm dưới chân tường thành cổ. Một kiếm khách áo trắng bước lên đầu thành, gửi chiến thư đơn đấu chấn động thiên hạ.',
      choices: [
        { label: 'Nghênh chiến đường hoàng nâng cao uy danh', effects: { prestige: 22, morale: 12 } },
        { label: 'Quan sát kiếm ý, thu nạp tâm đắc võ học', effects: { prestige: 8, order: 5, guanxi: 10 } }
      ]
    },
    evt_oathsworn_brotherhood: {
      id: 'evt_oathsworn_brotherhood',
      title: 'Kết Nghĩa Dưới Rừng Hoa Mai',
      category: 'guanxi',
      art: './assets/events/evt_oathsworn_brotherhood.webp',
      narrative: 'Ba vị danh tướng cùng nâng chén rượu đồng dưới tán mai đỏ, thề sống chết có nhau trên chiến trường vạn dặm.',
      choices: [
        { label: 'Chứng giám lời thề, ban thưởng trọng hậu', effects: { guanxi: 25, morale: 14, gold: -250 } },
        { label: 'Chúc phúc giản dị, giữ ngân khố quân nhu', effects: { guanxi: 15, morale: 8 } }
      ]
    },
    evt_political_marriage: {
      id: 'evt_political_marriage',
      title: 'Hôn Nhân Chính Trị Liên Minh',
      category: 'diplomacy',
      art: './assets/events/evt_political_marriage.webp',
      narrative: 'Đoàn kiệu hoa rực rỡ tiến vào cổng thành, mang theo cơ hội thắt chặt liên minh lâu dài giữa hai đại thế lực.',
      choices: [
        { label: 'Tổ chức đại lễ tăng uy tín hoàng tộc', effects: { prestige: 15, guanxi: 20, gold: -350 } },
        { label: 'Nghi lễ trang trọng vừa phải, giữ thực lực', effects: { guanxi: 12, order: 6, gold: -120 } }
      ]
    },
    evt_emperor_coronation: {
      id: 'evt_emperor_coronation',
      title: 'Đăng Cơ Xưng Đế Định Thiên Hạ',
      category: 'campaign',
      art: './assets/events/evt_emperor_coronation.webp',
      narrative: 'Bách quan văn võ quỳ rạp trước điện Kim Loan, dâng ấn ngọc thỉnh cầu lập tân triều, mở ra kỷ nguyên nhất thống.',
      choices: [
        { label: 'Đại xá thiên hạ, giảm thuế an dân', effects: { order: 18, prestige: 25, gold: -300 } },
        { label: 'Tăng cường quân bị, chuẩn bị Bắc phạt', effects: { morale: 18, prestige: 20, food: -200 } }
      ]
    },
    evt_beimang_blizzard: {
      id: 'evt_beimang_blizzard',
      title: 'Bão Tuyết Trắng Trời Bắc Mãng',
      category: 'disaster',
      art: './assets/events/evt_beimang_blizzard.webp',
      narrative: 'Trận đại tuyết hiếm thấy phủ kín thảo nguyên và biên ải, đường tiếp vận bị cắt đứt, bách tính và quân sĩ đều cần cứu trợ khẩn cấp.',
      choices: [
        { label: 'Mở kho phát chẩn, sưởi ấm toàn quân', effects: { order: 12, morale: 10, food: -260, gold: -180 } },
        { label: 'Ưu tiên giữ lương cho quân chủ lực biên ải', effects: { food: -80, order: -8, morale: 5 } }
      ]
    },
    evt_night_ambush: {
      id: 'evt_night_ambush',
      title: 'Hỏa Tiễn Dạ Chiến Phục Kích',
      category: 'campaign',
      art: './assets/events/evt_night_ambush.webp',
      narrative: 'Trinh sát báo tin đoàn vận lương địch đang đi qua hẻm rừng thông trong đêm tối. Một trận hỏa công bất ngờ có thể xoay chuyển cục diện.',
      choices: [
        { label: 'Phóng hỏa tiễn thiêu rụi toàn bộ lương thảo địch', effects: { morale: 14, prestige: 12 } },
        { label: 'Đánh úp đoạt lấy xe lương bổ sung cho quân ta', effects: { food: 320, gold: 180, morale: 8 } }
      ]
    },
    evt_river_warfare: {
      id: 'evt_river_warfare',
      title: 'Lâu Thuyền Thủy Chiến Đại Giang',
      category: 'campaign',
      art: './assets/events/evt_river_warfare.webp',
      narrative: 'Hạm đội lâu thuyền hàng trăm chiếc giương buồm trong sương sớm Quảng Lăng Giang, tranh đoạt quyền kiểm soát tuyến thủy vận huyết mạch.',
      choices: [
        { label: 'Thuận gió phóng hỏa công phá thủy trại địch', effects: { prestige: 14, morale: 12, gold: -120 } },
        { label: 'Thiết lập phong tỏa thương lộ thu thuế sông', effects: { gold: 420, order: 5 } }
      ]
    },
    evt_court_conspiracy: {
      id: 'evt_court_conspiracy',
      title: 'Mật Mưu Nơi Nội Các Đêm Khuya',
      category: 'diplomacy',
      art: './assets/events/evt_court_conspiracy.webp',
      narrative: 'Mật thám phát hiện hai trọng thần đang lén lút bàn mưu câu kết với thế lực ngoại bang ngay trong phủ đệ lúc nửa đêm.',
      choices: [
        { label: 'Bắt giữ ngay lập tức, chấn chỉnh kỷ cương', effects: { order: 14, prestige: 10, guanxi: -8 } },
        { label: 'Tương kế tựu kế, tung tin giả gài bẫy địch', effects: { prestige: 15, gold: 150, morale: 6 } }
      ]
    },
    evt_grand_triumph: {
      id: 'evt_grand_triumph',
      title: 'Khải Hoàn Ca Vang Khắp Kinh Thành',
      category: 'triumph',
      art: './assets/events/evt_grand_triumph.webp',
      narrative: 'Đại quân chiến thắng trở về trong ánh hoàng hôn rực rỡ, bá tánh hai bên đường reo hò đón chào những người giữ yên bờ cõi.',
      choices: [
        { label: 'Khao thưởng ba quân, nâng cao sĩ khí cực đại', effects: { morale: 20, prestige: 18, gold: -220 } },
        { label: 'Trích chiến lợi phẩm tái thiết nông thương', effects: { gold: 350, food: 220, order: 12 } }
      ]
    }
  };

  const _history = [];
  let _activeEventId = null;
  let _mounted = false;

  function selectBattlefieldV98(opts = {}) {
    const terrain = String(opts.terrain || '').toLowerCase();
    const weather = String(opts.weather || '').toLowerCase();
    const region = String(opts.region || '').toLowerCase();
    const faction = String(opts.faction || '').toLowerCase();

    if (opts.isNight || opts.isAmbush || terrain === 'night_forest' || terrain === 'ambush') {
      return BATTLEFIELDS_7_V98.night_forest_ambush;
    }
    if (terrain === 'coast' || region.includes('vo_de') || region.includes('dong_hai') || faction === 'vd') {
      return BATTLEFIELDS_7_V98.wudicheng_coast;
    }
    if (terrain === 'river' || region.includes('quang_lang') || region.includes('giang') || opts.isNaval) {
      return BATTLEFIELDS_7_V98.guangling_river;
    }
    if (weather === 'snow' || terrain === 'snow' || region.includes('bac_mang') || faction === 'bm') {
      return BATTLEFIELDS_7_V98.beimang_snowfield;
    }
    if (opts.isSiege || terrain === 'siege') {
      return BATTLEFIELDS_7_V98.siege_fortress;
    }
    if (terrain === 'mountain' || terrain === 'hill') {
      return BATTLEFIELDS_7_V98.mountain_ambush;
    }
    return BATTLEFIELDS_7_V98.central_plains;
  }

  function triggerEventDilemma(eventId, context = {}) {
    const ev = EVENT_DILEMMAS_12_V98[eventId];
    if (!ev) return { ok: false, reason: 'UNKNOWN_EVENT' };
    _activeEventId = ev.id;
    return {
      ok: true,
      event: ev,
      context,
      html: renderEventPopupHTML(ev.id)
    };
  }

  function resolveEventChoice(eventId, choiceIndex = 0, stateObj = null) {
    const ev = EVENT_DILEMMAS_12_V98[eventId];
    if (!ev) return { ok: false, reason: 'UNKNOWN_EVENT' };
    const choice = ev.choices[choiceIndex] || ev.choices[0];
    const applied = {};
    for (const [k, delta] of Object.entries(choice.effects || {})) {
      const val = Number(delta) || 0;
      applied[k] = val;
      if (stateObj && typeof stateObj[k] === 'number' && Number.isFinite(stateObj[k])) {
        stateObj[k] += val;
      }
    }
    const record = {
      eventId: ev.id,
      title: ev.title,
      choiceLabel: choice.label,
      applied,
      resolvedAt: Date.now()
    };
    _history.push(record);
    if (_activeEventId === ev.id) _activeEventId = null;
    return { ok: true, record };
  }

  function renderEventPopupHTML(eventId) {
    const ev = EVENT_DILEMMAS_12_V98[eventId];
    if (!ev) return '';
    const btns = ev.choices.map((c, idx) => {
      const fx = Object.entries(c.effects).map(([k, v]) => `${k}: ${v > 0 ? '+' : ''}${v}`).join(' • ');
      return `<button class="tw3k-event-choice" onclick="TW3KEventsBattlefieldsV98.resolveEventChoice('${ev.id}', ${idx})"><span class="choice-title">${c.label}</span><span class="choice-fx">${fx}</span></button>`;
    }).join('');
    return `<div id="tw3k-event-dilemma-v98" class="tw3k-event-modal" data-event-id="${ev.id}"><div class="tw3k-event-art"><img src="${ev.art}" alt="${ev.title}" /></div><div class="tw3k-event-body"><h3>${ev.title}</h3><p>${ev.narrative}</p><div class="tw3k-event-choices">${btns}</div></div></div>`;
  }

  function getTelemetry() {
    return {
      version: VERSION,
      microAllowed: MICRO_ALLOWED,
      mounted: _mounted,
      totalEvents: Object.keys(EVENT_DILEMMAS_12_V98).length,
      totalBattlefields: Object.keys(BATTLEFIELDS_7_V98).length,
      resolvedCount: _history.length,
      activeEventId: _activeEventId
    };
  }

  function mount() {
    _mounted = true;
    return getTelemetry();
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
    EVENT_DILEMMAS_12_V98,
    BATTLEFIELDS_7_V98,
    selectBattlefieldV98,
    triggerEventDilemma,
    resolveEventChoice,
    renderEventPopupHTML,
    getHistory: () => _history.slice(),
    getTelemetry,
    mount
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KEventsBattlefieldsV98 = TW3KEventsBattlefieldsV98;
}
