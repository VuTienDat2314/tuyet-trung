const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('TW3KDesktopAPI', {
  platform: process.platform,
  version: '112.0.0',
  saveNative: (name, jsonText) => ipcRenderer.invoke('tw3k:save-file', name, jsonText),
  loadNative: (name) => ipcRenderer.invoke('tw3k:load-file', name),
  listSavesNative: () => ipcRenderer.invoke('tw3k:list-saves'),
  deleteSaveNative: (name) => ipcRenderer.invoke('tw3k:delete-save', name),
  getSavesDir: () => ipcRenderer.invoke('tw3k:get-saves-dir'),
  getSystemInfo: () => ipcRenderer.invoke('tw3k:get-sys-info'),
  toggleFullscreen: () => ipcRenderer.invoke('tw3k:toggle-fullscreen'),
  listModsNative: () => ipcRenderer.invoke('tw3k:list-mods'),
  readModNative: (modId) => ipcRenderer.invoke('tw3k:read-mod', modId),
});
