const { app, BrowserWindow, ipcMain, shell, protocol } = require('electron')
const fs = require('fs')
const path = require('path')
const {
  loadRosterFile,
  saveRosterFile,
} = require('./rosterStorage.cjs')
const { getDataStatus } = require('./dataService.cjs')
const { runSyncPipeline } = require('./pipeline/pipeline.cjs')
const {
  loadUnifiedDataset,
  saveUnifiedDataset,
  saveConflicts,
} = require('./pipeline/atomicStorage.cjs')
const seedSnapshot = require('./seed-snapshot.json')

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'resonance-asset',
    privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true },
  },
])

function registerAssetProtocol() {
  const mimeTypes = {
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.svg': 'image/svg+xml',
  }

  protocol.handle('resonance-asset', async (request) => {
    try {
      const assetRoot = path.resolve(app.getPath('userData'), 'assets')
      const parsedUrl = new URL(request.url)
      const relativePath = path.join(parsedUrl.hostname, decodeURIComponent(parsedUrl.pathname))
      const assetPath = path.resolve(assetRoot, relativePath)
      const relativeToRoot = path.relative(assetRoot, assetPath)

      if (relativeToRoot.startsWith('..') || path.isAbsolute(relativeToRoot)) {
        return new Response('Forbidden', { status: 403 })
      }

      if (!fs.existsSync(assetPath)) {
        return new Response('Not found', { status: 404 })
      }

      const contentType = mimeTypes[path.extname(assetPath).toLowerCase()] || 'application/octet-stream'
      return new Response(fs.readFileSync(assetPath), {
        headers: { 'Content-Type': contentType },
      })
    } catch (error) {
      console.warn('[DataService] Could not serve local asset:', error.message)
      return new Response('Bad request', { status: 400 })
    }
  })
}

// Enforce single application instance lock
const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
  app.quit()
  process.exit(0)
}

let mainWindow = null
let isSyncing = false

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

  const distDir = path.resolve(__dirname, '../dist')

  // Prevent navigation outside application scope; open verified external links in system browser
  mainWindow.webContents.on('will-navigate', (event, url) => {
    try {
      const parsedUrl = new URL(url)
      const isDevOrigin =
        parsedUrl.origin === 'http://localhost:5173' || parsedUrl.origin === 'http://127.0.0.1:5173'
      if (isDevOrigin) return

      if (parsedUrl.protocol === 'file:') {
        const filePath = path.resolve(decodeURIComponent(parsedUrl.pathname).replace(/^\/([a-zA-Z]:)/, '$1'))
        if (filePath.startsWith(distDir)) return
      }
    } catch {
      // Invalid URL - deny navigation
    }

    event.preventDefault()
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsedUrl = new URL(url)
      if (parsedUrl.protocol === 'https:') {
        shell.openExternal(url).catch((err) => console.error('Failed to open external link:', err))
      }
    } catch (err) {
      console.error('Invalid URL passed to setWindowOpenHandler:', err)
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

// Second instance focus
app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  }
})

// IPC Handlers
ipcMain.handle('roster:load', async () => {
  const userData = app.getPath('userData')
  return loadRosterFile(userData)
})

ipcMain.handle('roster:save', async (_event, data) => {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { success: false, error: 'Invalid payload: roster data must be a plain object' }
  }

  let serialized
  try {
    serialized = JSON.stringify(data)
  } catch {
    return { success: false, error: 'Invalid payload: data could not be serialized to JSON' }
  }

  // Cap payload size at 1 MB
  if (serialized.length > 1_000_000) {
    return { success: false, error: 'Payload too large: exceeds maximum permitted size of 1MB' }
  }

  // Basic schema validation
  if (data.owned !== undefined && (typeof data.owned !== 'object' || Array.isArray(data.owned))) {
    return { success: false, error: 'Invalid payload: owned property must be an object' }
  }

  const userData = app.getPath('userData')
  return saveRosterFile(userData, data)
})

ipcMain.handle('data:status', async () => {
  const userData = app.getPath('userData')
  return getDataStatus(userData, seedSnapshot)
})

ipcMain.handle('data:get', async () => {
  const userData = app.getPath('userData')
  const result = loadUnifiedDataset(userData, seedSnapshot)
  if (!result.success) return result

  const conflictsPath = path.join(userData, 'conflicts.json')
  let conflicts = 0
  try {
    if (fs.existsSync(conflictsPath)) {
      const parsed = JSON.parse(fs.readFileSync(conflictsPath, 'utf8'))
      conflicts = Array.isArray(parsed) ? parsed.length : 0
    }
  } catch (error) {
    console.warn('[DataService] Could not read conflicts.json:', error.message)
  }

  return {
    ...result,
    data: { ...result.data, conflicts },
  }
})

ipcMain.handle('data:restoreSeed', async () => {
  const userData = app.getPath('userData')
  const saved = saveUnifiedDataset(userData, seedSnapshot)
  if (!saved.success) return saved

  saveConflicts(userData, [])
  const restored = loadUnifiedDataset(userData, seedSnapshot)
  if (!restored.success) return restored

  return {
    ...restored,
    data: { ...restored.data, conflicts: 0, isSeed: true },
  }
})

ipcMain.handle('data:sync', async () => {
  if (isSyncing) {
    return { success: false, error: 'Sync pipeline is already in progress' }
  }

  isSyncing = true
  try {
    const userData = app.getPath('userData')
    return await runSyncPipeline({
      userDataPath: userData,
      seedSnapshot,
      offlineOnly: false,
      onAssetsUpdated: () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('data:updated')
        }
      },
    })
  } finally {
    isSyncing = false
  }
})

app.whenReady().then(() => {
  registerAssetProtocol()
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
