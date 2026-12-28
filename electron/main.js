const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-webgl2');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');

let mainWin = null;

function sanitizeSlot(name) {
  const clean = String(name || 'autosave').replace(/[^a-zA-Z0-9_-]/g, '');
  return clean || 'autosave';
}

function getSavesDir() {
  const dir = path.join(app.getPath('userData'), 'saves');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function createWindow() {
  mainWin = new BrowserWindow({
    width: 1920,
    height: 1080,
    minWidth: 1280,
    minHeight: 720,
    title: 'Tuyết Trung Hãn Đao Hành — Đại Chiến Lược Cổ Trang',
    backgroundColor: '#14110e',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  mainWin.loadFile(path.join(__dirname, '..', 'index.html'));
}

ipcMain.handle('tw3k:save-file', async (_e, name, jsonText) => {
  try {
    const dir = getSavesDir();
    const slot = sanitizeSlot(name);
    const target = path.join(dir, `${slot}.json`);
    const tmp = path.join(dir, `${slot}.json.tmp`);
    const bak = path.join(dir, `${slot}.json.bak`);
    const content = String(jsonText || '{}');
    if (fs.existsSync(target)) {
      try { fs.copyFileSync(target, bak); } catch (_) {}
    }
    fs.writeFileSync(tmp, content, 'utf8');
    fs.renameSync(tmp, target);
    return { ok: true, slot, path: target, savesDir: dir, bytes: Buffer.byteLength(content, 'utf8') };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : 'save_failed' };
  }
});

ipcMain.handle('tw3k:load-file', async (_e, name) => {
  try {
    const dir = getSavesDir();
    const slot = sanitizeSlot(name);
    const target = path.join(dir, `${slot}.json`);
    const bak = path.join(dir, `${slot}.json.bak`);
    for (const candidate of [target, bak]) {
      if (fs.existsSync(candidate)) {
        try {
          const text = fs.readFileSync(candidate, 'utf8');
          JSON.parse(text);
          return { ok: true, slot, data: text, fromBackup: candidate === bak, savesDir: dir };
        } catch (_) {}
      }
    }
    return { ok: false, slot, reason: 'not_found', savesDir: dir };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : 'load_failed' };
  }
});

ipcMain.handle('tw3k:get-saves-dir', async () => {
  try {
    return { ok: true, savesDir: getSavesDir() };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : 'dir_failed' };
  }
});

ipcMain.handle('tw3k:list-saves', async () => {
  const dir = getSavesDir();
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
  const slots = files.map((f) => {
    const st = fs.statSync(path.join(dir, f));
    return { slot: f.replace(/\.json$/, ''), bytes: st.size, updatedAt: st.mtimeMs };
  }).sort((a, b) => b.updatedAt - a.updatedAt);
  return { ok: true, savesDir: dir, slots };
});

ipcMain.handle('tw3k:delete-save', async (_e, name) => {
  const dir = getSavesDir();
  const slot = sanitizeSlot(name);
  const target = path.join(dir, `${slot}.json`);
  if (fs.existsSync(target)) fs.unlinkSync(target);
  return { ok: true, slot };
});

ipcMain.handle('tw3k:get-sys-info', async () => ({
  ok: true,
  platform: process.platform,
  arch: process.arch,
  electronVersion: process.versions.electron || 'unknown',
  cpus: os.cpus().length,
  totalMemMB: Math.round(os.totalmem() / (1024 * 1024)),
  savesDir: getSavesDir(),
}));

ipcMain.handle('tw3k:toggle-fullscreen', async () => {
  if (!mainWin) return { ok: false };
  const next = !mainWin.isFullScreen();
  mainWin.setFullScreen(next);
  return { ok: true, fullscreen: next };
});


function getModsDir() {
  const dir = path.join(__dirname, '..', 'mods');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

ipcMain.handle('tw3k:list-mods', async () => {
  const dir = getModsDir();
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
  const mods = [];
  for (const f of files) {
    try {
      const full = path.join(dir, f);
      const st = fs.statSync(full);
      if (st.size > 512 * 1024) continue;
      const parsed = JSON.parse(fs.readFileSync(full, 'utf8'));
      if (parsed && parsed.id && parsed.microAllowed !== true) {
        mods.push(parsed);
      }
    } catch (_) {}
  }
  return { ok: true, modsDir: dir, mods };
});

ipcMain.handle('tw3k:read-mod', async (_e, modId) => {
  const dir = getModsDir();
  const safeId = sanitizeSlot(modId);
  const target = path.join(dir, `${safeId}.json`);
  if (!fs.existsSync(target)) return { ok: false, reason: 'not_found' };
  try {
    const parsed = JSON.parse(fs.readFileSync(target, 'utf8'));
    return { ok: true, mod: parsed };
  } catch (_) {
    return { ok: false, reason: 'invalid_json' };
  }
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
