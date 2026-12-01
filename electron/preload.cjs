const { contextBridge, ipcRenderer } = require('electron')

/**
 * Preload script exposing typed, secure IPC bridge to renderer.
 * Strictly adheres to security rules: contextIsolation: true, nodeIntegration: false.
 * No arbitrary shell execution or raw filesystem APIs are exposed.
 */
contextBridge.exposeInMainWorld('api', {
  loadRoster: () => ipcRenderer.invoke('roster:load'),
  saveRoster: (data) => ipcRenderer.invoke('roster:save', data),
  getDataStatus: () => ipcRenderer.invoke('data:status'),
  getData: () => ipcRenderer.invoke('data:get'),
  restoreSeed: () => ipcRenderer.invoke('data:restoreSeed'),
  syncData: () => ipcRenderer.invoke('data:sync'),
  onDataUpdated: (callback) => {
    const listener = () => callback()
    ipcRenderer.on('data:updated', listener)
    return () => ipcRenderer.removeListener('data:updated', listener)
  },
  onSyncProgress: (callback) => {
    const listener = (_event, progress) => callback(progress)
    ipcRenderer.on('data:sync-progress', listener)
    return () => ipcRenderer.removeListener('data:sync-progress', listener)
  },
  onOpenSyncReport: (callback) => {
    const listener = () => callback()
    ipcRenderer.on('data:open-sync-report', listener)
    return () => ipcRenderer.removeListener('data:open-sync-report', listener)
  },
})
