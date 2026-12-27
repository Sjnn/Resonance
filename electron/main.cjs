const { app, BrowserWindow, ipcMain, shell, protocol, session, Notification } = require('electron')
const fs = require('fs')
const path = require('path')
const {
  loadRosterFile,
  saveRosterFile,
  validateRosterPayload,
  isSenderOriginValid,
} = require('./rosterStorage.cjs')
const { getDataStatus, buildSyncNotificationPayload } = require('./dataService.cjs')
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

  function detectMimeType(assetPath, buffer) {
    const extensionType = mimeTypes[path.extname(assetPath).toLowerCase()]
    if (extensionType) return extensionType
    if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png'
    if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg'
    if (buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP') return 'image/webp'
    if (buffer.subarray(0, 6).toString() === 'GIF89a' || buffer.subarray(0, 6).toString() === 'GIF87a') return 'image/gif'
    if (buffer.subarray(0, 100).toString('utf8').trimStart().startsWith('<svg')) return 'image/svg+xml'
    return 'application/octet-stream'
  }

  const allowedAssetCategories = new Set(['characters', 'weapons', 'bosses', 'echoes', 'elements'])
  const hasControlChars = (value) => {
    for (let i = 0; i < value.length; i += 1) {
      const code = value.charCodeAt(i)
      if (code <= 0x1f || code === 0x7f) return true
    }
    return false
  }

  protocol.handle('resonance-asset', async (request) => {
    try {
      if (hasControlChars(request.url)) {
        return new Response('Bad request', { status: 400 })
      }
      const assetRoot = path.resolve(app.getPath('userData'), 'assets')
      const parsedUrl = new URL(request.url)
      const category = parsedUrl.hostname.toLowerCase()
      if (!allowedAssetCategories.has(category)) {
        return new Response('Forbidden', { status: 403 })
      }
      const pathSegments = parsedUrl.pathname
        .split('/')
        .filter(Boolean)
        .map((segment) => decodeURIComponent(segment))
      if (pathSegments.length === 0 || pathSegments.some((segment) => hasControlChars(segment) || segment.includes('..'))) {
        return new Response('Forbidden', { status: 403 })
      }
      const relativePath = path.join(category, ...pathSegments)
      const assetPath = path.resolve(assetRoot, relativePath)
      const relativeToRoot = path.relative(assetRoot, assetPath)

      if (relativeToRoot.startsWith('..') || path.isAbsolute(relativeToRoot)) {
        return new Response('Forbidden', { status: 403 })
      }

      if (!fs.existsSync(assetPath) || !fs.statSync(assetPath).isFile()) {
        return new Response('Not found', { status: 404 })
      }

      const buffer = fs.readFileSync(assetPath)
      return new Response(new Uint8Array(buffer), {
        status: 200,
        headers: {
          'Content-Type': detectMimeType(assetPath, buffer),
          'Content-Length': String(buffer.length),
        },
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

function sendToMainWindow(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload)
  }
}

function showDesktopSyncNotification(result, errorMessage = null) {
  try {
    if (!Notification || (typeof Notification.isSupported === 'function' && !Notification.isSupported())) {
      return
    }
    const payload = buildSyncNotificationPayload(result, errorMessage)
    const notification = new Notification({
      title: payload.title,
      body: payload.body,
    })
    notification.on('click', () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        if (mainWindow.isMinimized()) mainWindow.restore()
        mainWindow.show()
        mainWindow.focus()
        sendToMainWindow('data:open-sync-report')
      }
    })
    notification.show()
  } catch (notifyErr) {
    console.warn('[DataService] Could not show desktop notification:', notifyErr.message)
  }
}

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
        const rel = path.relative(distDir, filePath)
        if (!rel.startsWith('..') && !path.isAbsolute(rel)) return
      }
    } catch {
      // Invalid URL - deny navigation
    }

    event.preventDefault()
  })

  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    console.error('[Resonance] Renderer process gone:', details.reason, details.exitCode)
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
ipcMain.handle('roster:load', async (event) => {
  if (!isSenderOriginValid(event?.senderFrame)) {
    return { success: false, error: 'Unauthorized IPC origin' }
  }
  const userData = app.getPath('userData')
  return loadRosterFile(userData)
})

ipcMain.handle('roster:save', async (event, data) => {
  if (!isSenderOriginValid(event?.senderFrame)) {
    return { success: false, error: 'Unauthorized IPC origin' }
  }
  const validation = validateRosterPayload(data)
  if (!validation.valid) {
    return { success: false, error: validation.error }
  }

  const userData = app.getPath('userData')
  return saveRosterFile(userData, data)
})

ipcMain.handle('data:status', async (event) => {
  if (!isSenderOriginValid(event?.senderFrame)) {
    return { success: false, error: 'Unauthorized IPC origin' }
  }
  const userData = app.getPath('userData')
  return getDataStatus(userData, seedSnapshot)
})

ipcMain.handle('data:get', async (event) => {
  if (!isSenderOriginValid(event?.senderFrame)) {
    return { success: false, error: 'Unauthorized IPC origin' }
  }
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

ipcMain.handle('data:restoreSeed', async (event) => {
  if (!isSenderOriginValid(event?.senderFrame)) {
    return { success: false, error: 'Unauthorized IPC origin' }
  }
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

ipcMain.handle('data:sync', async (event) => {
  if (!isSenderOriginValid(event?.senderFrame)) {
    return { success: false, error: 'Unauthorized IPC origin' }
  }
  if (isSyncing) {
    return { success: false, error: 'Sync pipeline is already in progress' }
  }

  isSyncing = true
  sendToMainWindow('data:sync-progress', {
    stage: 'starting',
    message: 'Starting background sync...',
    percent: 5,
  })
  try {
    const userData = app.getPath('userData')
    const bundledRoots = [
      path.join(app.getAppPath(), 'dist'),
      ...(process.resourcesPath ? [process.resourcesPath] : []),
    ]
    const result = await runSyncPipeline({
      userDataPath: userData,
      seedSnapshot,
      offlineOnly: false,
      bundledRoots,
      onAssetsUpdated: () => sendToMainWindow('data:updated'),
      onProgress: (progress) => sendToMainWindow('data:sync-progress', progress),
    })
    showDesktopSyncNotification(result)
    return result
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Synchronization failed'
    sendToMainWindow('data:sync-progress', {
      stage: 'error',
      message,
      percent: 100,
    })
    const failureResult = {
      success: false,
      error: message,
      timestamp: new Date().toISOString(),
    }
    showDesktopSyncNotification(failureResult, message)
    return failureResult
  } finally {
    isSyncing = false
  }
})

app.whenReady().then(() => {
  if (process.platform === 'win32') {
    app.setAppUserModelId('com.resonance.app')
  }
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false))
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

module.exports = {
  validateRosterPayload,
  isSenderOriginValid,
}
