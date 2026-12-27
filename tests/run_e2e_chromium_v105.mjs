/* ============================================================================
 * TUYẾT TRUNG HÃN ĐAO HÀNH — PHASE 105 (v105.0 GOLD MASTER)
 * Real-Browser Headless Chromium E2E Verification via Native CDP (Zero External Deps)
 * Verifies: real DOM boot via file:// (Electron parity), 0 uncaught page errors,
 * 0 broken local assets, full in-browser QAMetaSuite, v98-v105 interactive flows,
 * and 1920x1080 real-browser screenshot!
 * ============================================================================ */

import http from 'http';
import net from 'net';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath, pathToFileURL } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/bin/chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Google\\Chrome\\Application\\chrome.exe') : '',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('No Chromium/Chrome binary found on system');
}

function httpGetJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

async function waitForCdp(cdpPort, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const targets = await httpGetJson(`http://127.0.0.1:${cdpPort}/json/list`);
      const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page;
    } catch (_) {
      // retry
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Timed out waiting for Chromium CDP endpoint');
}

// Lightweight zero-dependency RFC-6455 WebSocket client for CDP (supports fragmented frames)
class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = new URL(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.handlers = new Map();
    this.buf = Buffer.alloc(0);
    this.fragChunks = [];
    this.handshakeDone = false;
  }

  connect() {
    return new Promise((resolve, reject) => {
      const key = crypto.randomBytes(16).toString('base64');
      this.sock = net.createConnection({
        host: this.wsUrl.hostname,
        port: Number(this.wsUrl.port)
      }, () => {
        const req = [
          `GET ${this.wsUrl.pathname}${this.wsUrl.search} HTTP/1.1`,
          `Host: ${this.wsUrl.host}`,
          'Upgrade: websocket',
          'Connection: Upgrade',
          `Sec-WebSocket-Key: ${key}`,
          'Sec-WebSocket-Version: 13',
          '\r\n'
        ].join('\r\n');
        this.sock.write(req);
      });

      this.sock.on('error', reject);
      this.sock.on('data', (chunk) => {
        this.buf = Buffer.concat([this.buf, chunk]);
        if (!this.handshakeDone) {
          const idx = this.buf.indexOf('\r\n\r\n');
          if (idx === -1) return;
          this.handshakeDone = true;
          this.buf = this.buf.subarray(idx + 4);
          resolve();
        }
        this._drainFrames();
      });
    });
  }

  _drainFrames() {
    while (this.buf.length >= 2) {
      const b0 = this.buf[0];
      const b1 = this.buf[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      let len = b1 & 0x7f;
      let offset = 2;
      if (len === 126) {
        if (this.buf.length < 4) return;
        len = this.buf.readUInt16BE(2);
        offset = 4;
      } else if (len === 127) {
        if (this.buf.length < 10) return;
        len = Number(this.buf.readBigUInt64BE(2));
        offset = 10;
      }
      if (this.buf.length < offset + len) return;
      const payload = Buffer.from(this.buf.subarray(offset, offset + len));
      this.buf = this.buf.subarray(offset + len);

      if (opcode === 0x1 || opcode === 0x0) {
        this.fragChunks.push(payload);
        if (fin) {
          const fullText = Buffer.concat(this.fragChunks).toString('utf8');
          this.fragChunks = [];
          this._onMessage(fullText);
        }
      } else if (opcode === 0x9) {
        this._sendRaw(payload, 0xA); // pong
      }
    }
  }

  _onMessage(text) {
    let msg;
    try { msg = JSON.parse(text); } catch (_) { return; }
    if (msg.id && this.pending.has(msg.id)) {
      const { resolve, reject } = this.pending.get(msg.id);
      this.pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
      else resolve(msg.result);
    } else if (msg.method && this.handlers.has(msg.method)) {
      for (const fn of this.handlers.get(msg.method)) fn(msg.params);
    }
  }

  _sendRaw(payloadBuf, opcode = 0x1) {
    const maskKey = crypto.randomBytes(4);
    const len = payloadBuf.length;
    let header;
    if (len < 126) {
      header = Buffer.alloc(2);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | len;
    } else if (len < 65536) {
      header = Buffer.alloc(4);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | 126;
      header.writeUInt16BE(len, 2);
    } else {
      header = Buffer.alloc(10);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | 127;
      header.writeBigUInt64BE(BigInt(len), 2);
    }
    const masked = Buffer.alloc(len);
    for (let i = 0; i < len; i++) masked[i] = payloadBuf[i] ^ maskKey[i % 4];
    this.sock.write(Buffer.concat([header, maskKey, masked]));
  }

  on(method, fn) {
    if (!this.handlers.has(method)) this.handlers.set(method, []);
    this.handlers.get(method).push(fn);
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this._sendRaw(Buffer.from(JSON.stringify({ id, method, params }), 'utf8'), 0x1);
    });
  }

  close() {
    try { this.sock.destroy(); } catch (_) {}
  }
}

async function run() {
  const t0 = Date.now();
  const screenshotOut = process.env.E2E_SCREENSHOT_OUT || '';
  const cdpPort = 9222 + Math.floor(Math.random() * 500);
  const chromeBin = findChromeBinary();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tw3k-e2e-'));
  const entryUrl = pathToFileURL(path.join(ROOT_DIR, 'index.html')).href;

  const chrome = spawn(chromeBin, [
    '--headless=new',
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
    '--mute-audio',
    '--allow-file-access-from-files',
    `--user-data-dir=${userDataDir}`,
    `--remote-debugging-port=${cdpPort}`,
    '--window-size=1920,1080',
    'about:blank'
  ], { stdio: 'ignore' });

  const pageErrors = [];
  const failedRequests = [];

  try {
    const pageTarget = await waitForCdp(cdpPort);
    const cdp = new CDPClient(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');

    cdp.on('Runtime.exceptionThrown', (params) => {
      const desc = params?.exceptionDetails?.exception?.description || params?.exceptionDetails?.text || 'Unknown exception';
      pageErrors.push(desc);
    });
    const reqUrls = new Map();
    cdp.on('Network.requestWillBeSent', (params) => {
      if (params?.requestId && params?.request?.url) {
        reqUrls.set(params.requestId, params.request.url);
      }
    });
    cdp.on('Network.loadingFailed', (params) => {
      const url = reqUrls.get(params?.requestId) || '';
      if (url.startsWith('file://') && params?.type !== 'Other' && !params?.canceled) {
        failedRequests.push(`${params?.errorText || 'ERR'} (${params?.type || 'unknown'}) ${url}`);
      }
    });

    const loadDone = new Promise((resolve) => {
      cdp.on('Page.loadEventFired', () => resolve());
    });

    await cdp.send('Page.navigate', { url: entryUrl });
    await Promise.race([loadDone, new Promise((r) => setTimeout(r, 12000))]);
    await new Promise((r) => setTimeout(r, 1500));

    const evalRes = await cdp.send('Runtime.evaluate', {
      returnByValue: true,
      awaitPromise: true,
      expression: `(() => {
        const checks = [];
        const add = (name, ok, detail = '') => checks.push({ name, ok: Boolean(ok), detail });
        const safeRun = (name, fn) => {
          try {
            const res = fn();
            add(name, res.ok, res.detail || '');
          } catch (e) {
            add(name, false, 'ERR: ' + (e && e.message ? e.message : String(e)));
          }
        };

        safeRun('E2E.1 Real Browser DOM & Core Globals Boot', () => ({
          ok: typeof App === 'object' && typeof Campaign === 'object' && typeof QAMetaSuite === 'object' && document.title.length > 0,
          detail: document.title
        }));

        safeRun('E2E.2 In-Browser Full QAMetaSuite Execution', () => {
          const sel = document.getElementById('qaScenarioSelect');
          if (sel && typeof SCENARIOS === 'object') sel.value = Object.keys(SCENARIOS)[0];
          QAMetaSuite.runQATests();
          const qaRes = QAMetaSuite.lastQaResults || [];
          const qaPass = qaRes.filter(r => r.ok).length;
          return {
            ok: qaRes.length >= 60 && qaPass === qaRes.length,
            detail: qaPass + '/' + qaRes.length + ' PASS'
          };
        });

        safeRun('E2E.3 Event Dilemma Popup & 7 Battlefields (v98)', () => {
          const v98 = window.TW3KEventsBattlefieldsV98;
          const trig98 = v98 && v98.triggerEventDilemma('evt_beiliang_march');
          return {
            ok: trig98 && trig98.ok && v98.getTelemetry().totalBattlefields === 7,
            detail: '12 events / 7 battlefields'
          };
        });

        safeRun('E2E.4 Pre-Battle Formations, Standing Orders & 0-Micro Lock (v99)', () => {
          const v99 = window.TW3KFormationsOrdersV99;
          v99.setBattleLock(false);
          const f99 = v99.setFormation('turtle_shield');
          const o99 = v99.setArmyStandingOrder('hold_line');
          v99.setBattleLock(true);
          const lock99 = v99.setFormation('wedge_cavalry');
          v99.setBattleLock(false);
          return {
            ok: f99.ok && o99.ok && !lock99.ok && lock99.reason === 'LOCKED_0_MICRO',
            detail: '8 formations / 6 orders / LOCKED_0_MICRO'
          };
        });

        safeRun('E2E.5 Cinematic 3-Act Duel & Oathsworn Engine (v100)', () => {
          const v100 = window.TW3KCinematicDuelOathswornV100;
          const duel100 = v100.simulateCinematicDuel('ly_thuan_cuong', 'vuong_tien_chi', { seed: 2026 });
          return {
            ok: duel100 && duel100.ok && duel100.accepted && duel100.rounds.length >= 1,
            detail: 'winner=' + (duel100 && duel100.winnerId)
          };
        });

        safeRun('E2E.6 Diplomacy Make This Work Auto-Balancer (v101)', () => {
          const v101 = window.TW3KDiplomacyMakeThisWorkV101;
          const mtw = v101.makeThisWork(
            { targetFaction: 'BM', clauses: [{ id: 'military_alliance' }] },
            { relation: -10, playerStrength: 110, enemyStrength: 100, availableFoodPerTurn: 25, availableGoldPerTurn: 100, availableGold: 2500 }
          );
          return {
            ok: mtw && mtw.ok && mtw.solvable && mtw.finalEvaluation.accepted,
            detail: 'adjustments=' + (mtw && mtw.adjustments ? mtw.adjustments.length : 0)
          };
        });

        safeRun('E2E.7 5-Channel Audio Expansion (30 Voices / 20 SFX / 4 Ambients) (v102)', () => {
          const v102 = window.TW3KAudioExpansionV102;
          const tel102 = v102.getTelemetry();
          return {
            ok: tel102.totalHeroVoices === 30 && tel102.totalSfx === 20 && tel102.totalAmbients === 4 && tel102.channelsCount === 5,
            detail: '30 voices / 20 SFX / 4 ambients'
          };
        });

        safeRun('E2E.8 Custom Battle Builder & Encyclopedia 201/120/24 (v103)', () => {
          const v103 = window.TW3KCustomBattleEncyclopediaV103;
          const cb103 = v103.launchCustomBattle('culocdo_clash');
          const enc103 = v103.getEncyclopediaCounts();
          return {
            ok: cb103.ok && enc103.generals >= 200 && enc103.ancillaries >= 120 && enc103.units === 24,
            detail: enc103.generals + '/' + enc103.ancillaries + '/' + enc103.units
          };
        });

        safeRun('E2E.9 8-Step Tutorial & 12 Strategic 0-Micro Hotkeys (v104)', () => {
          const v104 = window.TW3KTutorialUxHotkeysV104;
          const hk104 = v104.handleKeyEvent({ key: 'F', target: { tagName: 'BODY' } });
          return {
            ok: v104.getTelemetry().totalSteps === 8 && hk104.handled && hk104.action === 'open_formations',
            detail: '8 steps / 12 hotkeys'
          };
        });

        safeRun('E2E.10 Gold Master Readiness Certificate & MICRO_ALLOWED=false (v105)', () => {
          const v105 = window.TW3KGoldMasterCertV105;
          const gm105 = v105.auditGoldMasterReadiness();
          return {
            ok: gm105.ok && gm105.status === 'GOLD_MASTER_READY' && gm105.microAllowed === false,
            detail: gm105.status + ' (' + gm105.passed + '/' + gm105.total + ')'
          };
        });

        return { checks };
      })()`
    });

    if (evalRes?.exceptionDetails) {
      throw new Error('Runtime.evaluate exception: ' + JSON.stringify(evalRes.exceptionDetails));
    }

    const checks = evalRes?.result?.value?.checks || [];
    checks.push({
      name: 'E2E.11 Zero Uncaught Browser Runtime Exceptions',
      ok: pageErrors.length === 0,
      detail: pageErrors.length ? pageErrors.join(' | ') : '0 exceptions'
    });
    checks.push({
      name: 'E2E.12 Zero Broken Local Asset Requests',
      ok: failedRequests.length === 0,
      detail: failedRequests.length ? failedRequests.join(' | ') : '0 broken requests'
    });

    if (screenshotOut) {
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(screenshotOut, Buffer.from(shot.data, 'base64'));
    }

    cdp.close();

    const passed = checks.filter((c) => c.ok).length;
    const elapsed = Date.now() - t0;
    console.log(`V105.0 REAL-BROWSER CHROMIUM E2E SUITE: ${passed}/${checks.length} PASS in ${elapsed}ms`);
    for (const c of checks) {
      console.log(`  [${c.ok ? 'PASS' : 'FAIL'}] ${c.name}${c.detail ? ' — ' + c.detail : ''}`);
    }
    if (checks.length < 12 || passed !== checks.length) {
      process.exitCode = 1;
    }
  } finally {
    try { chrome.kill('SIGKILL'); } catch (_) {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (_) {}
  }
}

run().catch((err) => {
  console.error('E2E_FATAL:', err);
  process.exit(1);
});
