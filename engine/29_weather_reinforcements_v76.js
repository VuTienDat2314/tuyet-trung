/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 76 (v76.0)
 * Dynamic Battlefield Weather, Fire Spread Grid, Multi-Army Reinforcements
 * (2v2 / 3v2) & Pre-Battle AI Directives (Strict 0 Micro: MICRO_ALLOWED=false)
 * ============================================================================ */

const TW3KWeatherReinforcementsV76 = (() => {
  'use strict';

  const STORAGE_KEY = 'tuyet_trung_v76_weather_reinf_v1';
  const MICRO_ALLOWED = false;
  const GRID_COLS = 8;
  const GRID_ROWS = 5;
  const MAX_ARMIES_PER_SIDE = 3;

  const WEATHER_TYPES = {
    clear: {
      id: 'clear',
      name: 'Quang Đãng (Nắng Khô)',
      icon: '☀',
      visibility: 1.0,
      rangedAccMod: 1.0,
      fireSpreadRate: 1.25,
      fatigueRate: 1.0,
      cavalrySpeedMod: 1.0,
      moraleMod: 0,
      ambushBonus: 0,
      desc: 'Tầm nhìn tối đa, cỏ khô dễ bắt lửa (+25% tốc độ cháy lan).'
    },
    rain: {
      id: 'rain',
      name: 'Mưa Rào (Lầy Lội)',
      icon: '🌧',
      visibility: 0.78,
      rangedAccMod: 0.75,
      fireSpreadRate: 0.0,
      fatigueRate: 1.15,
      cavalrySpeedMod: 0.85,
      moraleMod: -4,
      ambushBonus: 0.05,
      desc: 'Dập tắt hoàn toàn lửa cháy, giảm 25% chính xác cung nỏ và 15% tốc độ kỵ binh.'
    },
    snow: {
      id: 'snow',
      name: 'Bão Tuyết Bắc Lương',
      icon: '❄',
      visibility: 0.65,
      rangedAccMod: 0.80,
      fireSpreadRate: 0.20,
      fatigueRate: 1.35,
      cavalrySpeedMod: 0.80,
      moraleMod: -6,
      ambushBonus: 0.10,
      desc: 'Tăng 35% tiêu hao thể lực (phe phương Bắc BL/BM kháng lạnh giảm một nửa).'
    },
    fog: {
      id: 'fog',
      name: 'Sương Mù Dày Đặc',
      icon: '🌫',
      visibility: 0.45,
      rangedAccMod: 0.65,
      fireSpreadRate: 0.55,
      fatigueRate: 1.05,
      cavalrySpeedMod: 0.90,
      moraleMod: -2,
      ambushBonus: 0.25,
      desc: 'Tầm nhìn giảm 55%, cung nỏ giảm 35%, tăng mạnh sát thương phục kích (+25%).'
    }
  };

  const WIND_DIRECTIONS = {
    N: { id: 'N', name: 'Gió Bắc (Thổi Xuống Nam)', dc: 0, dr: 1 },
    S: { id: 'S', name: 'Gió Nam (Thổi Lên Bắc)', dc: 0, dr: -1 },
    E: { id: 'E', name: 'Gió Đông (Thổi Sang Tây)', dc: -1, dr: 0 },
    W: { id: 'W', name: 'Gió Tây (Thổi Sang Đông)', dc: 1, dr: 0 }
  };

  const TERRAIN_FLAMMABILITY = {
    forest: { id: 'forest', name: 'Rừng Rậm', flammability: 0.90, burnDmg: 48 },
    tall_grass: { id: 'tall_grass', name: 'Cỏ Lau Khô', flammability: 0.78, burnDmg: 36 },
    wooden_wall: { id: 'wooden_wall', name: 'Trại Gỗ', flammability: 0.85, burnDmg: 52 },
    plains: { id: 'plains', name: 'Bình Nguyên', flammability: 0.22, burnDmg: 18 },
    river: { id: 'river', name: 'Sông Suối', flammability: 0.0, burnDmg: 0 }
  };

  const AI_DIRECTIVES = {
    hammer_anvil: {
      id: 'hammer_anvil',
      name: 'Búa Đe Thiết Kỵ',
      icon: '⚔',
      holdLineDefBonus: 0.18,
      flankChargeBonus: 0.22,
      fireIgnitionBonus: 0.0,
      rangedBlockBonus: 0.05,
      attackBonus: 0.05,
      moraleBonus: 4,
      speedMod: 1.0,
      desc: 'Bộ binh giữ vững trung quân (+18% Phòng Thủ), Kỵ binh tự động bọc sườn (+22% Xung Phong).'
    },
    fire_ambush: {
      id: 'fire_ambush',
      name: 'Hỏa Công Phục Kích',
      icon: '🔥',
      holdLineDefBonus: 0.0,
      flankChargeBonus: 0.10,
      fireIgnitionBonus: 0.35,
      rangedBlockBonus: 0.0,
      attackBonus: 0.12,
      moraleBonus: 6,
      speedMod: 1.05,
      desc: 'Cung thủ ưu tiên bắn hỏa tiễn vào rừng/cỏ (+35% tỷ lệ cháy lan), kích hoạt hoảng loạn sĩ khí địch.'
    },
    turtle_fortress: {
      id: 'turtle_fortress',
      name: 'Quy Giáp Thủ Thành',
      icon: '🛡',
      holdLineDefBonus: 0.28,
      flankChargeBonus: -0.10,
      fireIgnitionBonus: 0.0,
      rangedBlockBonus: 0.30,
      attackBonus: -0.05,
      moraleBonus: 12,
      speedMod: 0.80,
      desc: 'Toàn quân kết trận thuẫn chặt (+30% Chặn Tên, +28% Phòng Thủ, +12 Sĩ Khí), thích hợp chống viện binh áp đảo.'
    },
    all_out_charge: {
      id: 'all_out_charge',
      name: 'Toàn Quân Xung Phong',
      icon: '🐎',
      holdLineDefBonus: -0.15,
      flankChargeBonus: 0.25,
      fireIgnitionBonus: 0.05,
      rangedBlockBonus: -0.10,
      attackBonus: 0.20,
      moraleBonus: 8,
      speedMod: 1.15,
      desc: 'Đột phá tốc chiến (+20% Công Kích, +25% Xung Phong, +15% Tốc Độ) để đánh tan quân chính trước khi viện binh địch tới.'
    }
  };

  let _mounted = false;
  let _currentWeather = 'clear';
  let _windDir = 'W';
  let _activeDirective = 'hammer_anvil';
  let _battleLocked = false;
  let _battleTimeSec = 0;
  let _fireGrid = [];
  let _armies = [];
  let _eventLog = [];

  function _defaultFireGrid() {
    const layout = [
      ['plains', 'forest', 'forest', 'plains', 'tall_grass', 'tall_grass', 'forest', 'plains'],
      ['plains', 'tall_grass', 'forest', 'wooden_wall', 'plains', 'forest', 'tall_grass', 'plains'],
      ['river', 'river', 'plains', 'plains', 'wooden_wall', 'plains', 'plains', 'plains'],
      ['plains', 'tall_grass', 'tall_grass', 'plains', 'forest', 'forest', 'tall_grass', 'plains'],
      ['plains', 'plains', 'forest', 'plains', 'plains', 'tall_grass', 'plains', 'plains']
    ];
    const grid = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      const row = [];
      for (let c = 0; c < GRID_COLS; c++) {
        const terrain = layout[r][c];
        row.push({
          col: c,
          row: r,
          terrain,
          burning: false,
          intensity: 0,
          turnsBurning: 0
        });
      }
      grid.push(row);
    }
    return grid;
  }

  function _defaultArmies() {
    return [
      {
        id: 'ally_main_bl',
        name: 'Bắc Lương Trung Quân',
        generalName: 'Từ Phượng Niên',
        factionId: 'BL',
        side: 'ally',
        units: 12,
        power: 1450,
        entryEdge: 'west',
        arrivalDelaySec: 0,
        arrived: true,
        isReinforcement: false
      },
      {
        id: 'ally_reinf_1',
        name: 'Đại Tuyết Long Kỵ (Viện Binh 1)',
        generalName: 'Trần Chi Báo',
        factionId: 'BL',
        side: 'ally',
        units: 8,
        power: 1280,
        entryEdge: 'north',
        arrivalDelaySec: 35,
        arrived: false,
        isReinforcement: true
      },
      {
        id: 'ally_reinf_2',
        name: 'Thanh Lương Kiếm Vệ (Viện Binh 2)',
        generalName: 'Lý Thuần Cương',
        factionId: 'BL',
        side: 'ally',
        units: 6,
        power: 980,
        entryEdge: 'south',
        arrivalDelaySec: 60,
        arrived: false,
        isReinforcement: true
      },
      {
        id: 'enemy_main_bm',
        name: 'Bắc Mãng Vương Đình Tiền Quân',
        generalName: 'Thác Bạt Bồ Tát',
        factionId: 'BM',
        side: 'enemy',
        units: 14,
        power: 1620,
        entryEdge: 'east',
        arrivalDelaySec: 0,
        arrived: true,
        isReinforcement: false
      },
      {
        id: 'enemy_reinf_1',
        name: 'Nam Triều Viện Quân (Viện Binh Địch)',
        generalName: 'Cố Kiếm Đường',
        factionId: 'LD',
        side: 'enemy',
        units: 10,
        power: 1240,
        entryEdge: 'east',
        arrivalDelaySec: 45,
        arrived: false,
        isReinforcement: true
      }
    ];
  }

  function _saveState() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        currentWeather: _currentWeather,
        windDir: _windDir,
        activeDirective: _activeDirective,
        battleLocked: _battleLocked,
        battleTimeSec: _battleTimeSec,
        fireGrid: _fireGrid,
        armies: _armies,
        eventLog: _eventLog.slice(-15)
      }));
    } catch (_) {}
  }

  function _loadState() {
    try {
      if (typeof localStorage === 'undefined') {
        resetAll();
        return;
      }
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        resetAll();
        return;
      }
      const d = JSON.parse(raw);
      _currentWeather = WEATHER_TYPES[d.currentWeather] ? d.currentWeather : 'clear';
      _windDir = WIND_DIRECTIONS[d.windDir] ? d.windDir : 'W';
      _activeDirective = AI_DIRECTIVES[d.activeDirective] ? d.activeDirective : 'hammer_anvil';
      _battleLocked = Boolean(d.battleLocked);
      _battleTimeSec = Number.isFinite(d.battleTimeSec) ? d.battleTimeSec : 0;
      _fireGrid = Array.isArray(d.fireGrid) && d.fireGrid.length === GRID_ROWS ? d.fireGrid : _defaultFireGrid();
      _armies = Array.isArray(d.armies) && d.armies.length > 0 ? d.armies : _defaultArmies();
      _eventLog = Array.isArray(d.eventLog) ? d.eventLog : [];
    } catch (_) {
      resetAll();
    }
  }

  function resetAll() {
    _currentWeather = 'clear';
    _windDir = 'W';
    _activeDirective = 'hammer_anvil';
    _battleLocked = false;
    _battleTimeSec = 0;
    _fireGrid = _defaultFireGrid();
    _armies = _defaultArmies();
    _eventLog = ['Hệ thống Thời Tiết Động, Hỏa Công, Viện Binh 3v2 & Mệnh Lệnh AI v76 đã sẵn sàng (0 Micro).'];
    _saveState();
  }

  function setWeather(weatherId) {
    if (!WEATHER_TYPES[weatherId]) return { ok: false, reason: 'INVALID_WEATHER' };
    _currentWeather = weatherId;
    let extinguished = 0;
    if (weatherId === 'rain') {
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          if (_fireGrid[r][c].burning) {
            _fireGrid[r][c].burning = false;
            _fireGrid[r][c].intensity = 0;
            extinguished++;
          }
        }
      }
      if (extinguished > 0) {
        _eventLog.push(`Mưa rào đổ xuống, dập tắt toàn bộ ${extinguished} ô lửa trên chiến trường.`);
      }
    }
    _saveState();
    renderModal();
    return { ok: true, weather: WEATHER_TYPES[_currentWeather], extinguished };
  }

  function setWindDirection(dir) {
    if (!WIND_DIRECTIONS[dir]) return { ok: false, reason: 'INVALID_WIND' };
    _windDir = dir;
    _saveState();
    renderModal();
    return { ok: true, wind: WIND_DIRECTIONS[_windDir] };
  }

  function rollWeatherForSeason(season = 'winter', seedRoll = null) {
    const s = String(season || 'spring').toLowerCase();
    const r = Number.isFinite(seedRoll) ? Math.max(0, Math.min(0.9999, seedRoll)) : Math.random();
    let picked = 'clear';
    if (s.includes('winter') || s.includes('đông')) {
      picked = r < 0.55 ? 'snow' : r < 0.80 ? 'fog' : 'clear';
    } else if (s.includes('summer') || s.includes('hạ')) {
      picked = r < 0.55 ? 'clear' : r < 0.88 ? 'rain' : 'fog';
    } else if (s.includes('autumn') || s.includes('thu')) {
      picked = r < 0.45 ? 'clear' : r < 0.78 ? 'fog' : 'rain';
    } else {
      picked = r < 0.40 ? 'rain' : r < 0.80 ? 'clear' : 'fog';
    }
    return setWeather(picked);
  }

  function getWeatherModifiers(factionId = 'BL') {
    const w = WEATHER_TYPES[_currentWeather] || WEATHER_TYPES.clear;
    const isNorthern = factionId === 'BL' || factionId === 'BM';
    const effectiveFatigue = (w.id === 'snow' && isNorthern)
      ? 1 + (w.fatigueRate - 1) * 0.5
      : w.fatigueRate;
    return {
      weatherId: w.id,
      name: w.name,
      visibility: w.visibility,
      rangedAccMod: w.rangedAccMod,
      fireSpreadRate: w.fireSpreadRate,
      fatigueRate: Number(effectiveFatigue.toFixed(3)),
      cavalrySpeedMod: w.cavalrySpeedMod,
      moraleMod: w.moraleMod,
      ambushBonus: w.ambushBonus,
      winterResistantApplied: w.id === 'snow' && isNorthern
    };
  }

  function igniteCell(col, row, source = 'fire_arrows') {
    if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) {
      return { ok: false, ignited: false, reason: 'OUT_OF_BOUNDS' };
    }
    if (_currentWeather === 'rain') {
      return { ok: false, ignited: false, reason: 'RAIN_BLOCKS_FIRE' };
    }
    const cell = _fireGrid[row][col];
    const tInfo = TERRAIN_FLAMMABILITY[cell.terrain] || TERRAIN_FLAMMABILITY.plains;
    if (tInfo.flammability <= 0) {
      return { ok: false, ignited: false, reason: 'NON_FLAMMABLE_TERRAIN' };
    }
    cell.burning = true;
    cell.intensity = Math.min(100, Math.max(cell.intensity, Math.round(65 + tInfo.flammability * 35)));
    cell.turnsBurning = Math.max(1, cell.turnsBurning);
    _eventLog.push(`Hỏa công (${source}) thiêu rụi ô [${col},${row}] (${tInfo.name}).`);
    _saveState();
    renderModal();
    return { ok: true, ignited: true, cell };
  }

  function stepFireSpread(deterministicThreshold = 0.35) {
    const w = WEATHER_TYPES[_currentWeather] || WEATHER_TYPES.clear;
    if (w.fireSpreadRate <= 0) {
      // Rain extinguishes everything
      setWeather('rain');
      return { spreadCount: 0, burningCells: 0, totalBurnDamagePerTick: 0, moraleShockActive: false };
    }

    const dir = AI_DIRECTIVES[_activeDirective] || AI_DIRECTIVES.hammer_anvil;
    const wind = WIND_DIRECTIONS[_windDir] || WIND_DIRECTIONS.W;
    const toIgnite = [];

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const cell = _fireGrid[r][c];
        if (!cell.burning) continue;
        cell.turnsBurning += 1;
        cell.intensity = Math.min(100, cell.intensity + 8);

        const neighbors = [
          { nr: r - 1, nc: c, dr: -1, dc: 0 },
          { nr: r + 1, nc: c, dr: 1, dc: 0 },
          { nr: r, nc: c - 1, dr: 0, dc: -1 },
          { nr: r, nc: c + 1, dr: 0, dc: 1 }
        ];
        for (const nb of neighbors) {
          if (nb.nr < 0 || nb.nr >= GRID_ROWS || nb.nc < 0 || nb.nc >= GRID_COLS) continue;
          const target = _fireGrid[nb.nr][nb.nc];
          if (target.burning) continue;
          const tInfo = TERRAIN_FLAMMABILITY[target.terrain] || TERRAIN_FLAMMABILITY.plains;
          if (tInfo.flammability <= 0) continue;

          const windAligned = (nb.dr === wind.dr && nb.dc === wind.dc) ? 1.45 : 0.85;
          const spreadScore = tInfo.flammability * w.fireSpreadRate * windAligned * (1 + dir.fireIgnitionBonus);
          if (spreadScore >= deterministicThreshold) {
            toIgnite.push({ r: nb.nr, c: nb.nc, intensity: Math.min(100, Math.round(55 + tInfo.flammability * 35)) });
          }
        }
      }
    }

    let spreadCount = 0;
    for (const item of toIgnite) {
      const target = _fireGrid[item.r][item.c];
      if (!target.burning) {
        target.burning = true;
        target.intensity = item.intensity;
        target.turnsBurning = 1;
        spreadCount++;
      }
    }
    if (spreadCount > 0) {
      _eventLog.push(`Ngọn lửa theo ${wind.name} lan rộng thêm ${spreadCount} khu vực!`);
    }
    _saveState();
    renderModal();
    return Object.assign({ spreadCount }, getFireSummary());
  }

  function getFireSummary() {
    let burningCells = 0;
    let totalBurnDamagePerTick = 0;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const cell = _fireGrid[r][c];
        if (cell.burning) {
          burningCells++;
          const tInfo = TERRAIN_FLAMMABILITY[cell.terrain] || TERRAIN_FLAMMABILITY.plains;
          totalBurnDamagePerTick += Math.round(tInfo.burnDmg * (cell.intensity / 100));
        }
      }
    }
    return {
      burningCells,
      totalBurnDamagePerTick,
      moraleShockActive: burningCells >= 2,
      moraleShockPenalty: burningCells >= 2 ? -12 : 0,
      windDir: _windDir
    };
  }

  function registerReinforcementArmy(army) {
    if (!army || !army.id || (army.side !== 'ally' && army.side !== 'enemy')) {
      return { ok: false, reason: 'INVALID_ARMY' };
    }
    const existingIdx = _armies.findIndex(a => a.id === army.id);
    const sameSideCount = _armies.filter(a => a.side === army.side).length;
    if (existingIdx < 0 && sameSideCount >= MAX_ARMIES_PER_SIDE) {
      return { ok: false, reason: 'MAX_ARMIES_REACHED' };
    }
    const record = {
      id: army.id,
      name: army.name || 'Viện Binh',
      generalName: army.generalName || 'Phó Tướng',
      factionId: army.factionId || (army.side === 'ally' ? 'BL' : 'BM'),
      side: army.side,
      units: Math.max(1, Number(army.units) || 6),
      power: Math.max(100, Number(army.power) || 900),
      entryEdge: army.entryEdge || 'north',
      arrivalDelaySec: Math.max(0, Number(army.arrivalDelaySec) || 30),
      arrived: (Number(army.arrivalDelaySec) || 0) <= _battleTimeSec,
      isReinforcement: (Number(army.arrivalDelaySec) || 0) > 0
    };
    if (existingIdx >= 0) _armies[existingIdx] = record;
    else _armies.push(record);
    _saveState();
    renderModal();
    return { ok: true, army: record };
  }

  function tickReinforcements(deltaSec = 15) {
    const dt = Number.isFinite(deltaSec) && deltaSec > 0 ? deltaSec : 0;
    _battleTimeSec = Number((_battleTimeSec + dt).toFixed(1));
    const newlyArrived = [];
    for (const army of _armies) {
      if (!army.arrived && _battleTimeSec >= army.arrivalDelaySec) {
        army.arrived = true;
        newlyArrived.push(army);
        _eventLog.push(`Viện binh [${army.name}] (${army.generalName}) đã tiến vào chiến trường từ hướng ${army.entryEdge.toUpperCase()}!`);
      }
    }
    _saveState();
    renderModal();
    return {
      battleTimeSec: _battleTimeSec,
      newlyArrived,
      summary: getBattleForceSummary()
    };
  }

  function getBattleForceSummary() {
    const allyAll = _armies.filter(a => a.side === 'ally');
    const enemyAll = _armies.filter(a => a.side === 'enemy');
    const allyActive = allyAll.filter(a => a.arrived);
    const enemyActive = enemyAll.filter(a => a.arrived);
    return {
      formatLabel: `${allyAll.length}v${enemyAll.length}`,
      allyTotalArmies: allyAll.length,
      enemyTotalArmies: enemyAll.length,
      allyActiveArmies: allyActive.length,
      enemyActiveArmies: enemyActive.length,
      allyActiveUnits: allyActive.reduce((s, a) => s + a.units, 0),
      enemyActiveUnits: enemyActive.reduce((s, a) => s + a.units, 0),
      allyActivePower: allyActive.reduce((s, a) => s + a.power, 0),
      enemyActivePower: enemyActive.reduce((s, a) => s + a.power, 0)
    };
  }

  function setPreBattleDirective(directiveId) {
    if (_battleLocked) {
      return { ok: false, reason: 'MICRO_FORBIDDEN_MID_BATTLE', microAllowed: MICRO_ALLOWED };
    }
    if (!AI_DIRECTIVES[directiveId]) {
      return { ok: false, reason: 'INVALID_DIRECTIVE' };
    }
    _activeDirective = directiveId;
    _eventLog.push(`Đã thiết lập Mệnh Lệnh AI Tiền Chiến: ${AI_DIRECTIVES[directiveId].name} (0 Micro).`);
    _saveState();
    renderModal();
    return { ok: true, directive: AI_DIRECTIVES[_activeDirective] };
  }

  function lockBattleStart() {
    _battleLocked = true;
    _saveState();
    renderModal();
    return { ok: true, battleLocked: true, microAllowed: MICRO_ALLOWED };
  }

  function unlockBattleEnd() {
    _battleLocked = false;
    _saveState();
    renderModal();
    return { ok: true, battleLocked: false };
  }

  function openModal() {
    renderModal();
    const host = document.getElementById('tw3kV76TacticalModal');
    if (host) host.classList.remove('hidden');
  }

  function closeModal() {
    const host = document.getElementById('tw3kV76TacticalModal');
    if (host) host.classList.add('hidden');
  }

  function renderModal() {
    if (typeof document === 'undefined') return;
    const host = document.getElementById('tw3kV76TacticalModal');
    if (!host) return;

    const w = WEATHER_TYPES[_currentWeather];
    const wind = WIND_DIRECTIONS[_windDir];
    const fire = getFireSummary();
    const force = getBattleForceSummary();
    const dir = AI_DIRECTIVES[_activeDirective];

    const weatherBtns = Object.values(WEATHER_TYPES).map(item => `
      <button type="button" class="tw3k-v76-pill ${item.id === _currentWeather ? 'active' : ''}" data-v76-weather="${item.id}">
        ${item.icon} ${item.name}
      </button>
    `).join('');

    const dirCards = Object.values(AI_DIRECTIVES).map(d => `
      <div class="tw3k-v76-dir-card ${d.id === _activeDirective ? 'active' : ''} ${_battleLocked ? 'locked' : ''}" data-v76-dir="${d.id}">
        <div class="tw3k-v76-dir-title">${d.icon} ${d.name}</div>
        <div class="tw3k-v76-dir-desc">${d.desc}</div>
      </div>
    `).join('');

    const gridCells = _fireGrid.flat().map(cell => {
      const t = TERRAIN_FLAMMABILITY[cell.terrain];
      return `<div class="tw3k-v76-cell terrain-${cell.terrain} ${cell.burning ? 'burning' : ''}" data-v76-ignite="${cell.col},${cell.row}" title="${t.name}">
        ${cell.burning ? '🔥' : (cell.terrain === 'forest' ? '🌲' : cell.terrain === 'river' ? '〰' : cell.terrain === 'wooden_wall' ? '🏯' : '·')}
      </div>`;
    }).join('');

    const armyRows = _armies.map(a => `
      <div class="tw3k-v76-army-row side-${a.side}">
        <div>
          <strong>${a.name}</strong> <span>(${a.generalName} · ${a.units} đội)</span>
        </div>
        <div class="tw3k-v76-army-status">
          ${a.arrived ? 'ĐÃ XUẤT TRẬN' : `Viện binh sau ${Math.max(0, Math.round(a.arrivalDelaySec - _battleTimeSec))}s (${a.entryEdge.toUpperCase()})`}
        </div>
      </div>
    `).join('');

    host.innerHTML = `
      <div class="tw3k-v76-backdrop">
        <div class="tw3k-v76-panel">
          <div class="tw3k-v76-header">
            <div>
              <h2>⛈ CHIẾN TRƯỜNG ĐỘNG, HỎA CÔNG & VIỆN BINH ${force.formatLabel} (v76.0)</h2>
              <p>Thời tiết thực tế, lửa cháy lan theo chiều gió & Mệnh lệnh AI tiền chiến (MICRO_ALLOWED = false)</p>
            </div>
            <button type="button" class="tw3k-v76-close" data-v76-close="1">✕ Đóng</button>
          </div>

          <div class="tw3k-v76-grid-layout">
            <section class="tw3k-v76-box">
              <h3>1. THỜI TIẾT ĐỘNG & CHIỀU GIÓ</h3>
              <div class="tw3k-v76-pills">${weatherBtns}</div>
              <div class="tw3k-v76-stats">
                <span>Tầm nhìn: <b>${Math.round(w.visibility * 100)}%</b></span>
                <span>Cung nỏ: <b>${Math.round(w.rangedAccMod * 100)}%</b></span>
                <span>Cháy lan: <b>${Math.round(w.fireSpreadRate * 100)}%</b></span>
                <span>Gió: <b>${wind.name}</b></span>
              </div>
              <h3 style="margin-top:12px">2. LƯỚI HỎA CÔNG CHÁY LAN (${fire.burningCells} ô cháy · ${fire.totalBurnDamagePerTick} dmg/tick)</h3>
              <div class="tw3k-v76-fire-grid">${gridCells}</div>
              <div class="tw3k-v76-actions">
                <button type="button" class="tw3k-v76-btn" data-v76-stepfire="1">🔥 Mô Phỏng Lửa Cháy Lan</button>
                <button type="button" class="tw3k-v76-btn" data-v76-tickreinf="1">⏱ Tua +20s Viện Binh (${_battleTimeSec}s)</button>
              </div>
            </section>

            <section class="tw3k-v76-box">
              <h3>3. VIỆN BINH ĐA ĐẠO QUÂN (${force.formatLabel} — Đang tham chiến: ${force.allyActiveUnits} vs ${force.enemyActiveUnits} đội)</h3>
              <div class="tw3k-v76-army-list">${armyRows}</div>
              <h3 style="margin-top:12px">4. MỆNH LỆNH AI TIỀN CHIẾN (${_battleLocked ? 'ĐÃ KHÓA — 0 MICRO' : 'CHỌN TRƯỚC KHI KHAI CHIẾN'})</h3>
              <div class="tw3k-v76-dir-grid">${dirCards}</div>
              <div class="tw3k-v76-active-note">Đang chọn: <b>${dir.name}</b></div>
            </section>
          </div>
        </div>
      </div>
    `;

    if (typeof host.querySelectorAll === 'function') {
      host.querySelectorAll('[data-v76-weather]').forEach(b => {
        b.onclick = () => setWeather(b.dataset.v76Weather);
      });
      host.querySelectorAll('[data-v76-dir]').forEach(card => {
        card.onclick = () => setPreBattleDirective(card.dataset.v76Dir);
      });
      host.querySelectorAll('[data-v76-ignite]').forEach(cell => {
        cell.onclick = () => {
          const [c, r] = cell.dataset.v76Ignite.split(',').map(Number);
          igniteCell(c, r, 'manual_preview');
        };
      });
      const stepBtn = host.querySelector('[data-v76-stepfire]');
      if (stepBtn) stepBtn.onclick = () => stepFireSpread();
      const tickBtn = host.querySelector('[data-v76-tickreinf]');
      if (tickBtn) tickBtn.onclick = () => tickReinforcements(20);
      const closeBtn = host.querySelector('[data-v76-close]');
      if (closeBtn) closeBtn.onclick = () => closeModal();
    }
  }

  function getTelemetry() {
    return {
      version: '76.0',
      microAllowed: MICRO_ALLOWED,
      weatherCount: Object.keys(WEATHER_TYPES).length,
      directiveCount: Object.keys(AI_DIRECTIVES).length,
      currentWeather: _currentWeather,
      windDir: _windDir,
      activeDirective: _activeDirective,
      battleLocked: _battleLocked,
      battleTimeSec: _battleTimeSec,
      fire: getFireSummary(),
      forces: getBattleForceSummary()
    };
  }

  function mount() {
    if (_mounted) return;
    _mounted = true;
    _loadState();
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
      try { mount(); } catch (_) {}
    });
  }

  return {
    reloadFromStorage() { try { _loadState(); return true; } catch (_) { return false; } },
    version: '76.0',
    MICRO_ALLOWED,
    WEATHER_TYPES,
    WIND_DIRECTIONS,
    TERRAIN_FLAMMABILITY,
    AI_DIRECTIVES,
    mount,
    resetAll,
    setWeather,
    setWindDirection,
    rollWeatherForSeason,
    getWeatherModifiers,
    igniteCell,
    stepFireSpread,
    getFireSummary,
    getFireGrid: () => _fireGrid,
    registerReinforcementArmy,
    tickReinforcements,
    getArmies: () => _armies,
    getBattleForceSummary,
    setPreBattleDirective,
    lockBattleStart,
    unlockBattleEnd,
    isBattleLocked: () => _battleLocked,
    openModal,
    closeModal,
    renderModal,
    getTelemetry
  };
})();

if (typeof window !== 'undefined') {
  window.TW3KWeatherReinforcementsV76 = TW3KWeatherReinforcementsV76;
}
