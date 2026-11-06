const { app, BrowserWindow, ipcMain, shell } = require('electron')
const path = require('path')
const {
  loadRosterFile,
  saveRosterFile,
  getDataStatus,
} = require('./rosterStorage.cjs')
const { runSyncPipeline } = require('./pipeline/pipeline.cjs')
const { loadUnifiedDataset } = require('./pipeline/atomicStorage.cjs')
const seedSnapshot = require('./seed-snapshot.json')

let mainWindow = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: 'Resonance — Team Intelligence',
    backgroundColor: '#0a0d14',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  // Prevent navigation outside application scope; open external links in system browser
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const isDevUrl = url.startsWith('http://localhost:5173') || url.startsWith('http://127.0.0.1:5173')
    const isFileUrl = url.startsWith('file://')
    if (!isDevUrl && !isFileUrl) {
      event.preventDefault()
      shell.openExternal(url).catch((err) => console.error('Failed to open external url:', err))
    }
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http:') || url.startsWith('https:')) {
      shell.openExternal(url).catch((err) => console.error('Failed to open external link:', err))
    }
    return { action: 'deny' }
  })

  const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged
  const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173'

  if (isDev && !process.env.ELECTRON_SERVE_DIST) {
    mainWindow.loadURL(devUrl).catch(() => {
      // If dev server is not ready or offline, fallback to packaged dist
      mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
    })
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

// IPC Handlers
ipcMain.handle('roster:load', async () => {
  const userData = app.getPath('userData')
  return loadRosterFile(userData)
})

ipcMain.handle('roster:save', async (_event, data) => {
  const userData = app.getPath('userData')
  return saveRosterFile(userData, data)
})

ipcMain.handle('data:status', async () => {
  const userData = app.getPath('userData')
  const unified = loadUnifiedDataset(userData, seedSnapshot)
  if (unified.data && unified.data.entities) {
    return {
      isReady: true,
      lastSync: unified.data.updatedAt || null,
      version: unified.data.version || '1.0.0-seed',
      entities: {
        characters: unified.data.entities.characters || (unified.data.characters?.length ?? 14),
        weapons: unified.data.entities.weapons || (unified.data.weapons?.length ?? 123),
        echoes: unified.data.entities.echoes ?? 9,
        bosses: unified.data.entities.bosses ?? 5,
      },
    }
  }
  return getDataStatus(userData)
})

ipcMain.handle('data:sync', async () => {
  const userData = app.getPath('userData')
  return runSyncPipeline({
    userDataPath: userData,
    seedSnapshot,
    offlineOnly: false,
  })
})

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
