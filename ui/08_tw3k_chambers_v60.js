// =========================================================================
// PHASE 60 (v60.0): 1:1 TW:3K CHARACTER CHAMBER & 40-NODE PLUM-BLOSSOM TREE
// - Full-screen Ink-Cloud Character Chamber with 2K Full-Body Cutout,
//   5 Circular Bronze Ancillary Medallions, 5 Wu Xing Bars & 3x5 Skill Grid
// - Full-screen Calligraphic Plum-Blossom Tree with 40 Organic Branch Nodes
//   and live animated falling petals canvas
// =========================================================================

const TW3KChambersV60 = (function createTw3kChambersV60() {
  const CHAR_BG = './assets/ui/character_chamber_bg_2k.webp';
  const PLUM_BG = './assets/ui/plum_tree_bg_2k.webp';

  const WX_META = [
    { key: 'earth', name: 'Uy Quyền (Thổ)', color: '#eab308', glyph: '土' },
    { key: 'metal', name: 'Kiên Nghị (Kim)', color: '#a855f7', glyph: '金' },
    { key: 'wood',  name: 'Quyền Bính (Mộc)', color: '#22c55e', glyph: '木' },
    { key: 'fire',  name: 'Dũng Lực (Hỏa)',  color: '#ef4444', glyph: '火' },
    { key: 'water', name: 'Trí Mưu (Thủy)',  color: '#3b82f6', glyph: '水' },
  ];

  const SLOTS = [
    { key: 'weapon',    label: 'Thần Binh',  glyph: '兵', fallbackImg: './assets/ancillaries/relic_wep_bac_luong_dao.webp' },
    { key: 'armour',    label: 'Chiến Giáp', glyph: '甲', fallbackImg: './assets/ancillaries/relic_arm_bac_luong_bao.webp' },
    { key: 'mount',     label: 'Tuấn Mã',    glyph: '馬', fallbackImg: './assets/ancillaries/relic_mnt_han_huyet_cau.webp' },
    { key: 'follower',  label: 'Tùy Tùng',   glyph: '衛', fallbackImg: './assets/ancillaries/relic_fol_ngo_gia_kiem_ty.webp' },
    { key: 'accessory', label: 'Tín Vật',    glyph: '印', fallbackImg: './assets/ancillaries/relic_acc_bac_luong_ho_phu.webp' },
  ];

  function resolveSafePortraitPath(genId, variant = 'bust') {
    const fallback = variant === 'full'
      ? './assets/portraits/xu_fengnian_full.webp'
      : './assets/portraits/xu_fengnian_bust.webp';
    let src = (typeof TW3KArtPackV57 !== 'undefined' && typeof TW3KArtPackV57.getPortraitPath === 'function')
      ? TW3KArtPackV57.getPortraitPath(genId, variant)
      : fallback;
    if (!src) return fallback;
    if (variant !== 'full' && (genId === 'tu_kieu_tre' || /tu_kieu_tre_bust\.webp$/i.test(src))) {
      return './assets/portraits/tu_kieu_bust.webp';
    }
    if (variant !== 'full' && /tu_yen_binh_bust\.webp$/i.test(src)) {
      return './assets/portraits/tu_yen_binh_full.webp';
    }
    return src;
  }

  // Organic 40-Node coordinates (x%, y%) hugging the 5 calligraphic branches of plum_tree_bg_2k.webp
  const BRANCH_COORDS = {
    wood:  [[34,69],[27,68],[21,67],[16,74],[11,72],[16,60],[11,55],[7,52]],
    fire:  [[39,58],[34,49],[30,40],[25,33],[20,25],[15,19],[28,26],[23,16]],
    earth: [[49,54],[54,46],[58,38],[59,28],[55,19],[48,14],[42,10],[62,14]],
    metal: [[61,51],[67,44],[71,36],[75,28],[70,22],[79,21],[64,30],[74,15]],
    water: [[63,60],[71,61],[79,60],[85,54],[89,45],[92,38],[85,67],[91,63]],
  };

  let _selectedGenId = 'tu_phuong_nien';
  let _selectedReformId = null;
  let _petalsAnimId = 0;
  let _petals = [];
  let _activeMode = null;

  function initPetals(count = 44) {
    _petals = [];
    for (let i = 0; i < count; i++) {
      _petals.push({
        x: Math.random() * 1920,
        y: Math.random() * 1080,
        vx: -0.45 - Math.random() * 0.75,
        vy: 0.55 + Math.random() * 0.85,
        size: 4 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.05,
        color: i % 5 === 0 ? 'rgba(242, 196, 100, 0.78)' : 'rgba(218, 56, 68, 0.76)',
      });
    }
    return _petals;
  }

  function stepPetals(w = 1920, h = 1080) {
    if (_petals.length === 0) initPetals();
    for (const p of _petals) {
      p.x += p.vx + Math.sin(p.y * 0.015) * 0.35;
      p.y += p.vy;
      p.rot += p.vrot;
      if (p.y > h + 20) { p.y = -16; p.x = Math.random() * w; }
      if (p.x < -20) { p.x = w + 16; }
    }
    return _petals;
  }

  function startPetalsCanvas() {
    stopPetalsCanvas();
    initPetals(44);
    const canvas = document.getElementById('tw3kV60PetalsCanvas');
    if (!canvas || !canvas.getContext || typeof requestAnimationFrame === 'undefined') return;
    const ctx = canvas.getContext('2d');
    const loop = () => {
      _petalsAnimId = requestAnimationFrame(loop);
      const w = canvas.width = window.innerWidth || 1920;
      const h = canvas.height = window.innerHeight || 1080;
      ctx.clearRect(0, 0, w, h);
      stepPetals(w, h);
      for (const p of _petals) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };
    loop();
  }

  function stopPetalsCanvas() {
    if (_petalsAnimId && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(_petalsAnimId);
    }
    _petalsAnimId = 0;
  }

  const BRANCH_LABELS_VN = { wood: 'Mộc', fire: 'Hỏa', earth: 'Thổ', metal: 'Kim', water: 'Thủy' };

  function getBranchLayout40() {
    const list = (typeof PLUM_REFORMS_40 !== 'undefined' && Array.isArray(PLUM_REFORMS_40))
      ? PLUM_REFORMS_40
      : [];
    const branches = ['wood', 'fire', 'earth', 'metal', 'water'];
    const nodes = [];
    branches.forEach((br) => {
      const brReforms = list.filter((r) => (r.wx || r.branch) === br).slice(0, 8);
      const coords = BRANCH_COORDS[br];
      for (let i = 0; i < 8; i++) {
        const labelVn = BRANCH_LABELS_VN[br] || 'Thổ';
        const r = brReforms[i] || { id: `${br}_r${i + 1}`, name: `Cải Cách ${labelVn} #${i + 1}`, wx: br, cost: 1, desc: 'Gia tăng quốc lực Ngũ Hành.' };
        nodes.push({
          id: r.id,
          name: r.name,
          branch: br,
          desc: r.desc || r.effectText || 'Hiệu lực toàn triều đình.',
          cost: r.cost || 1,
          prereq: r.prereq || null,
          tier: r.tier || (i + 1),
          xPct: coords[i][0],
          yPct: coords[i][1],
        });
      }
    });
    return nodes;
  }

  function renderCharacterV60(genId) {
    _activeMode = 'character';
    stopPetalsCanvas();
    const pf = (typeof Campaign !== 'undefined' && Campaign.playerFaction) ? Campaign.playerFaction : 'BL';
    const allGens = (typeof GENERALS !== 'undefined') ? Object.values(GENERALS) : [];
    const ownGens = allGens.filter((c) => c && c.faction === pf);
    const orderedGens = [...ownGens, ...allGens.filter((c) => c && c.faction !== pf)];
    const defaultGenId = (ownGens[0] && ownGens[0].id) || (allGens[0] && allGens[0].id) || 'tu_phuong_nien';
    if (genId) {
      _selectedGenId = genId;
    } else if (!_selectedGenId || (typeof GENERALS !== 'undefined' && GENERALS[_selectedGenId] && GENERALS[_selectedGenId].faction && GENERALS[_selectedGenId].faction !== pf && ownGens.length > 0)) {
      _selectedGenId = defaultGenId;
    }
    const g = (typeof GENERALS !== 'undefined' && GENERALS[_selectedGenId]) ? GENERALS[_selectedGenId] : (orderedGens[0] || { id: 'tu_phuong_nien', name: 'Từ Phượng Niên', wxClass: 'earth', level: 5 });

    const fullSrc = resolveSafePortraitPath(g.id, 'full');

    const rosterHtml = orderedGens.slice(0, 12).map((cand) => {
      const bSrc = resolveSafePortraitPath(cand.id, 'bust');
      return `<div class="tw3k-v60-roster-chip ${cand.id === g.id ? 'active' : ''}" data-v60-gen="${cand.id}" title="${cand.name}"><img src="${bSrc}" alt="${cand.name}" onerror="this.onerror=null;this.src='./assets/portraits/xu_fengnian_bust.webp';" /></div>`;
    }).join('');

    const wxBarsHtml = WX_META.map((w, idx) => {
      const val = Number.isFinite(g[w.key]) ? g[w.key] : (58 + ((g.name?.length || 5) * 7 + idx * 13) % 40);
      return `
        <div class="tw3k-v60-wx-row">
          <span style="color:${w.color};font-weight:700">${w.glyph} ${w.name.split(' ')[0]}</span>
          <div class="tw3k-v60-wx-track"><div class="tw3k-v60-wx-fill" style="width:${Math.min(100, val)}%;background:${w.color}"></div></div>
          <span style="text-align:right;font-weight:700">${val}</span>
        </div>`;
    }).join('');

    const medallionsHtml = SLOTS.map((s) => {
      const rawSrc = (typeof TW3KArtPackV57 !== 'undefined' && typeof TW3KArtPackV57.getAncillarySlotPath === 'function')
        ? TW3KArtPackV57.getAncillarySlotPath(s.key)
        : '';
      const src = (rawSrc && !/\/slot_[a-z]+\.png$/i.test(rawSrc)) ? rawSrc : s.fallbackImg;
      return `
        <div class="tw3k-v60-medallion" data-slot="${s.key}" title="${s.label}">
          <img src="${src}" alt="${s.label}" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex';" />
          <span class="tw3k-v60-medallion-glyph" style="display:none;width:100%;height:100%;align-items:center;justify-content:center;font-size:22px;font-weight:800;color:#f3d285;background:radial-gradient(circle,#3b281c,#19110c);border-radius:50%;">${s.glyph}</span>
          <span class="tw3k-v60-medallion-lbl">${s.label}</span>
        </div>`;
    }).join('');

    // 3x5 Wu Xing Skill Grid (15 Nodes wired to Campaign skill progression)
    const genProg = (typeof Campaign !== 'undefined' && typeof Campaign.ensureGeneralProgV51 === 'function')
      ? Campaign.ensureGeneralProgV51(g.id)
      : { skillPoints: 0, unlockedSkills: [] };
    const realGrid = (typeof Campaign !== 'undefined' && typeof Campaign.getSkillGridForGeneral === 'function')
      ? Campaign.getSkillGridForGeneral(g.id)
      : [];
    const skillNodes = realGrid.length > 0
      ? realGrid.slice(0, 15).map((n, i) => {
          const wx = WX_META[i % 5];
          const unlocked = (genProg.unlockedSkills || []).includes(n.id);
          const avail = !unlocked && typeof Campaign.canUnlockSkillNode === 'function' && Campaign.canUnlockSkillNode(g.id, n.id);
          const cls = unlocked ? 'unlocked' : (avail ? 'available' : '');
          return `
            <button type="button" class="tw3k-v60-skill-node ${cls}" data-v60-skill="${g.id}|${n.id}" title="${n.name}: ${n.desc || ''}" style="cursor:${avail ? 'pointer' : 'default'};${avail ? 'border-color:#d9b061;' : ''}">
              <span style="color:${wx.color};font-size:13px">${unlocked ? '✦' : wx.glyph}</span>
              <span style="font-size:9.5px;line-height:1.15">${n.name}</span>
            </button>`;
        })
      : Array.from({ length: 15 }, (_, i) => {
          const wx = WX_META[i % 5];
          return `
            <div class="tw3k-v60-skill-node" data-skill-idx="${i}" title="Kỹ năng ${wx.name} #${i + 1}">
              <span style="color:${wx.color};font-size:14px">${wx.glyph}</span>
              <span>Bậc ${Math.floor(i / 5) + 1}</span>
            </div>`;
        });

    const satVal = (typeof TW3KCourtOathswornV75 !== 'undefined' && typeof TW3KCourtOathswornV75.getSatisfaction === 'function')
      ? TW3KCourtOathswornV75.getSatisfaction(g.id)
      : (typeof Campaign !== 'undefined' && Campaign.generalStats?.[g.id]?.satisfaction != null ? Campaign.generalStats[g.id].satisfaction : 78);
    const satColor = satVal >= 65 ? '#22c55e' : (satVal >= 35 ? '#eab308' : '#ef4444');
    const courtEntry = (typeof TW3KCourtOathswornV75 !== 'undefined' && TW3KCourtOathswornV75.getGenerals)
      ? TW3KCourtOathswornV75.getGenerals()[g.id]
      : null;
    const officeLabel = (courtEntry?.officeId && TW3KCourtOathswornV75.COURT_OFFICES?.[courtEntry.officeId]?.name) || 'Chưa phong chức';
    const oathPartners = (typeof TW3KCourtOathswornV75 !== 'undefined' && typeof TW3KCourtOathswornV75.getOathswornPartners === 'function')
      ? TW3KCourtOathswornV75.getOathswornPartners(g.id)
      : [];
    const officesOpts = (typeof TW3KCourtOathswornV75 !== 'undefined' && TW3KCourtOathswornV75.COURT_OFFICES)
      ? Object.values(TW3KCourtOathswornV75.COURT_OFFICES).map((o) => `<option value="${o.id}" ${courtEntry?.officeId === o.id ? 'selected' : ''}>${o.name}</option>`).join('')
      : '';

    return `
      <div class="tw3k-v60-overlay" id="tw3kV60CharOverlay">
        <div class="tw3k-v60-topbar">
          <div class="tw3k-v60-title">⚔ SẢNH NHÂN VẬT — ${g.name} (Cấp ${g.level || 5})</div>
          <button type="button" class="tw3k-v60-close-btn" data-v60-close="1">✕ Trở Về Bản Đồ</button>
        </div>
        <div class="tw3k-v60-char-stage">
          <div class="tw3k-v60-char-left">
            <div style="font-size:12px;color:#d6b672;font-weight:700;letter-spacing:0.6px">DANH TƯỚNG TRONG TRIỀU</div>
            <div class="tw3k-v60-roster-strip">${rosterHtml}</div>
            <div style="font-size:13px;color:#f6e6c2;font-weight:800;margin-top:4px">NGŨ HÀNH THUỘC TÍNH</div>
            <div class="tw3k-v60-wx-bars">${wxBarsHtml}</div>
            <div style="margin-top:6px;padding:6px 8px;border-radius:6px;background:rgba(0,0,0,0.28);border:1px solid rgba(214,182,114,0.35)">
              <div style="display:flex;justify-content:space-between;font-size:11px;color:#f6e6c2;font-weight:700">
                <span>Hài Lòng Triều Đình</span>
                <span style="color:${satColor}">${satVal}/100</span>
              </div>
              <div style="height:6px;background:rgba(255,255,255,0.12);border-radius:4px;overflow:hidden;margin:3px 0 5px">
                <div style="height:100%;width:${Math.max(0, Math.min(100, satVal))}%;background:${satColor}"></div>
              </div>
              <div style="font-size:10.5px;color:#dfd2ba;margin-bottom:4px"><strong>Chức vị:</strong> ${officeLabel}</div>
              <div style="font-size:10.5px;color:#fde68a;margin-bottom:6px"><strong>Kết Nghĩa Kim Lan:</strong> ${oathPartners.length ? oathPartners.map((p) => p.name).join(', ') : 'Chưa kết nghĩa'}</div>
              <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center">
                <button type="button" data-v60-reward="${g.id}" style="padding:3px 8px;border-radius:4px;border:1px solid #d9b061;background:#7c2d12;color:#fef3c7;font-size:10.5px;font-weight:700;cursor:pointer">🎁 Thưởng Bạc (-300)</button>
                <select id="tw3kV60OfficePick" style="padding:2px 4px;border-radius:4px;border:1px solid #8c6632;background:#1c120d;color:#f5e6c8;font-size:10px">${officesOpts}</select>
                <button type="button" data-v60-appoint="${g.id}" style="padding:3px 8px;border-radius:4px;border:1px solid #d9b061;background:#14532d;color:#ecfdf5;font-size:10.5px;font-weight:700;cursor:pointer">🏛 Phong Chức</button>
              </div>
            </div>
            <div style="font-size:12px;color:#cbb892;line-height:1.5;margin-top:6px">
              <strong>Danh hiệu:</strong> ${g.title || 'Danh Tướng Trung Nguyên'}<br/>
              <strong>Hệ Ngũ Hành:</strong> ${({ earth: 'Thổ', fire: 'Hỏa', metal: 'Kim', wood: 'Mộc', water: 'Thủy' }[g.wxClass] || 'Thổ')}
            </div>
          </div>

          <div class="tw3k-v60-hero-arena">
            ${medallionsHtml}
            <img class="tw3k-v60-hero-full" src="${fullSrc}" alt="${g.name}" onerror="this.onerror=null;this.src='./assets/portraits/xu_fengnian_full.webp';" />
          </div>

          <div class="tw3k-v60-char-right">
            <div style="font-size:16px;font-weight:800;color:#4a1d14">LƯỚI KỸ NĂNG NGŨ HÀNH (3×5)</div>
            <div style="font-size:12px;color:#5c4a38">Điểm kỹ năng còn lại: <strong style="color:#9b1c1c">${genProg.skillPoints ?? 0}</strong> — bấm nút sáng để mở khóa thiên phú.</div>
            <div class="tw3k-v60-skill-grid" id="tw3kV60SkillGrid">${skillNodes.join('')}</div>
          </div>
        </div>
      </div>
    `;
  }

  function renderReformsV60() {
    _activeMode = 'reforms';
    if (typeof Campaign !== 'undefined' && typeof Campaign.ensureReformsV53 === 'function') {
      Campaign.ensureReformsV53();
    }
    const nodes = getBranchLayout40();
    const unlockedList = (typeof Campaign !== 'undefined' && Array.isArray(Campaign.unlockedReformsV53))
      ? Campaign.unlockedReformsV53
      : ((typeof CivicReformsV53 !== 'undefined' && typeof CivicReformsV53.getUnlockedReforms === 'function')
          ? CivicReformsV53.getUnlockedReforms()
          : []);
    const unlockedSet = new Set(unlockedList);
    const reformPts = (typeof Campaign !== 'undefined' && Number.isFinite(Campaign.reformPointsV53))
      ? Campaign.reformPointsV53
      : 0;
    if (!_selectedReformId && nodes.length > 0) _selectedReformId = nodes[0].id;
    const sel = nodes.find((n) => n.id === _selectedReformId) || nodes[0];
    const isUnlocked = unlockedSet.has(sel.id);
    const selCanUnlock = !isUnlocked && typeof Campaign !== 'undefined' && typeof Campaign.canUnlockPlumReformV53 === 'function'
      ? Campaign.canUnlockPlumReformV53(sel.id)
      : false;
    const selBranchLabel = BRANCH_LABELS_VN[sel.branch] || 'Thổ';
    const selCost = sel.cost || 1;
    const prereqNode = (sel.prereq && !unlockedSet.has(sel.prereq)) ? nodes.find((n) => n.id === sel.prereq) : null;
    const prereqHtml = prereqNode
      ? `<div style="font-size:11.5px;color:#eab308;margin-bottom:8px">Cần mở trước: <strong>${prereqNode.name}</strong></div>`
      : '';

    const nodesHtml = nodes.map((n) => {
      const done = unlockedSet.has(n.id);
      const canUnlock = !done && typeof Campaign !== 'undefined' && typeof Campaign.canUnlockPlumReformV53 === 'function'
        ? Campaign.canUnlockPlumReformV53(n.id)
        : false;
      const stateCls = done ? 'unlocked' : (canUnlock ? 'ready' : 'locked');
      const selectedStyle = (n.id === sel.id) ? ';outline:2px solid #facc15;outline-offset:2px' : '';
      const wx = WX_META.find((w) => w.key === n.branch) || WX_META[0];
      return `<button type="button" class="tw3k-v60-plum-node ${stateCls}" data-branch="${n.branch}" data-reform-id="${n.id}" style="left:${n.xPct}%;top:${n.yPct}%${selectedStyle}" title="${n.name} (${n.cost || 1} điểm)">${wx.glyph}</button>`;
    }).join('');

    const btnBg = isUnlocked ? '#14532d' : (selCanUnlock ? '#9b1c1c' : '#44403c');
    const btnExtraStyle = (!isUnlocked && !selCanUnlock) ? ';opacity:0.65;cursor:not-allowed' : '';
    const btnDisabled = (isUnlocked || !selCanUnlock) ? 'disabled' : '';
    const btnLabel = isUnlocked
      ? '✓ Đã Ban Hành'
      : (selCanUnlock ? `🌸 Ban Hành Cải Cách (${selCost} điểm)` : '🔒 Chưa Đủ Điều Kiện / Điểm');

    return `
      <div class="tw3k-v60-overlay" id="tw3kV60ReformsOverlay">
        <div class="tw3k-v60-topbar">
          <div class="tw3k-v60-title">🌸 ĐIỆN CẢI CÁCH — CÂY MAI HOA THƯ PHÁP (40 NÚT NGŨ HÀNH)</div>
          <div style="display:flex;align-items:center;gap:12px">
            <span style="padding:4px 12px;border-radius:999px;background:rgba(217,176,97,0.18);border:1px solid #d9b061;color:#fde68a;font-size:12.5px;white-space:nowrap">Điểm Cải Cách: <strong>${reformPts}</strong></span>
            <button type="button" class="tw3k-v60-close-btn" data-v60-close="1">✕ Trở Về Bản Đồ</button>
          </div>
        </div>
        <div class="tw3k-v60-reforms-stage">
          <canvas id="tw3kV60PetalsCanvas"></canvas>
          <div class="tw3k-v60-plum-nodes" id="tw3kV60PlumNodes">${nodesHtml}</div>
          <div class="tw3k-v60-reform-card" id="tw3kV60ReformCard">
            <div style="font-size:11px;color:#d9b061;font-weight:700;text-transform:uppercase">Nhánh ${selBranchLabel} • Bậc ${sel.tier} • Chi phí: ${selCost} điểm</div>
            <div style="font-size:17px;font-weight:800;color:#fff4d8;margin:4px 0">${sel.name}</div>
            <div style="font-size:12.5px;color:#dfd2ba;line-height:1.45;margin-bottom:8px">${sel.desc}</div>
            ${prereqHtml}
            <button type="button" class="tw3k-v60-close-btn" data-enact-reform="${sel.id}" ${btnDisabled} style="background:${btnBg}${btnExtraStyle}">
              ${btnLabel}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function installHooks() {
    if (typeof Campaign === 'undefined' || Campaign.__v60ChambersHooked) return false;
    Campaign.__v60ChambersHooked = true;

    const origOpen = Campaign.openGrandChamberV55.bind(Campaign);
    Campaign.openGrandChamberV55 = function patchedOpenV60(chamberId, opts = {}) {
      const box = document.getElementById('tw3kGrandChamberV55');
      if (box && (chamberId === 'character' || chamberId === 'reforms')) {
        box.classList.remove('hidden');
        if (chamberId === 'character') {
          box.innerHTML = renderCharacterV60(opts?.genId);
        } else {
          box.innerHTML = renderReformsV60();
          startPetalsCanvas();
        }
        bindBoxEvents(box);
        return true;
      }
      stopPetalsCanvas();
      return origOpen(chamberId, opts);
    };

    const origClose = Campaign.closeGrandChamberV55.bind(Campaign);
    Campaign.closeGrandChamberV55 = function patchedCloseV60() {
      stopPetalsCanvas();
      _activeMode = null;
      return origClose();
    };
    return true;
  }

  function bindBoxEvents(box) {
    if (!box || box.__v60Bound) return;
    box.__v60Bound = true;
    box.addEventListener('click', (e) => {
      if (e.target.closest && e.target.closest('[data-v60-close]')) {
        Campaign.closeGrandChamberV55();
        return;
      }
      const skillBtn = e.target.closest && e.target.closest('[data-v60-skill]');
      if (skillBtn) {
        const [gid, sid] = (skillBtn.getAttribute('data-v60-skill') || '').split('|');
        if (gid && sid && typeof Campaign !== 'undefined' && typeof Campaign.unlockSkillNode === 'function') {
          if (Campaign.unlockSkillNode(gid, sid)) {
            if (typeof Campaign.renderAll === 'function') Campaign.renderAll();
            if (typeof TW3KHudV58 !== 'undefined' && typeof TW3KHudV58.sync === 'function') TW3KHudV58.sync();
          }
          Campaign.openGrandChamberV55('character', { genId: gid });
        }
        return;
      }
      const genBtn = e.target.closest && e.target.closest('[data-v60-gen]');
      if (genBtn) {
        Campaign.openGrandChamberV55('character', { genId: genBtn.getAttribute('data-v60-gen') });
        return;
      }
      const rewardBtn = e.target.closest && e.target.closest('[data-v60-reward]');
      if (rewardBtn) {
        const gid = rewardBtn.getAttribute('data-v60-reward');
        if (typeof TW3KCourtOathswornV75 !== 'undefined' && typeof TW3KCourtOathswornV75.grantReward === 'function') {
          TW3KCourtOathswornV75.grantReward(gid);
          if (typeof Campaign !== 'undefined' && typeof Campaign.renderAll === 'function') Campaign.renderAll();
          if (typeof TW3KHudV58 !== 'undefined' && typeof TW3KHudV58.sync === 'function') TW3KHudV58.sync();
        }
        Campaign.openGrandChamberV55('character', { genId: gid });
        return;
      }
      const appointBtn = e.target.closest && e.target.closest('[data-v60-appoint]');
      if (appointBtn) {
        const gid = appointBtn.getAttribute('data-v60-appoint');
        const selEl = document.getElementById('tw3kV60OfficePick');
        const officeId = (selEl && selEl.value) ? selEl.value : 'thua_tuong';
        if (typeof TW3KCourtOathswornV75 !== 'undefined' && typeof TW3KCourtOathswornV75.appointMinister === 'function') {
          TW3KCourtOathswornV75.appointMinister(officeId, gid);
          if (typeof Campaign !== 'undefined' && typeof Campaign.renderAll === 'function') Campaign.renderAll();
          if (typeof TW3KHudV58 !== 'undefined' && typeof TW3KHudV58.sync === 'function') TW3KHudV58.sync();
        }
        Campaign.openGrandChamberV55('character', { genId: gid });
        return;
      }
      const refBtn = e.target.closest && e.target.closest('[data-reform-id]');
      if (refBtn) {
        _selectedReformId = refBtn.getAttribute('data-reform-id');
        Campaign.openGrandChamberV55('reforms');
        return;
      }
      const enactBtn = e.target.closest && e.target.closest('[data-enact-reform]');
      if (enactBtn) {
        const rid = enactBtn.getAttribute('data-enact-reform');
        let ok = false;
        if (typeof Campaign !== 'undefined' && typeof Campaign.unlockPlumReformV53 === 'function') {
          ok = Campaign.unlockPlumReformV53(rid);
        } else if (typeof CivicReformsV53 !== 'undefined' && typeof CivicReformsV53.unlockReform === 'function') {
          ok = !!CivicReformsV53.unlockReform(rid);
        }
        if (ok) {
          if (typeof Campaign !== 'undefined' && typeof Campaign.renderAll === 'function') Campaign.renderAll();
          if (typeof TW3KHudV58 !== 'undefined' && typeof TW3KHudV58.sync === 'function') TW3KHudV58.sync();
        }
        Campaign.openGrandChamberV55('reforms');
      }
    });
  }

  function getState() {
    return {
      version: '60.0',
      hooked: !!(typeof Campaign !== 'undefined' && Campaign.__v60ChambersHooked),
      activeMode: _activeMode,
      charBg: CHAR_BG,
      plumBg: PLUM_BG,
      plumNodesCount: getBranchLayout40().length,
      petalsCount: _petals.length,
    };
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => setTimeout(installHooks, 100));
    } else {
      setTimeout(installHooks, 60);
    }
  }

  return {
    version: '60.0',
    CHAR_BG,
    PLUM_BG,
    installHooks,
    renderCharacterV60,
    renderReformsV60,
    getBranchLayout40,
    initPetals,
    stepPetals,
    startPetalsCanvas,
    stopPetalsCanvas,
    getState,
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KChambersV60 = TW3KChambersV60;
}
