const fs = require('fs')
const path = require('path')

/**
 * Atomically writes JSON data to a file:
 * 1. Ensures destination directory exists.
 * 2. Writes serialized JSON to a unique temporary file.
 * 3. Calls fsync on file descriptor to guarantee bytes are flushed to disk.
 * 4. Atomically replaces destination with fs.renameSync (with fallback on locked files).
 *
 * @param {string} targetPath Absolute destination file path
 * @param {any} data Serializable object
 */
function writeJsonAtomic(targetPath, data) {
  const dir = path.dirname(targetPath)
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }

  const tempPath = `${targetPath}.tmp.${Date.now()}.${Math.random().toString(36).slice(2, 8)}`
  const serialized = JSON.stringify(data, null, 2)

  // Write and flush to disk
  const fd = fs.openSync(tempPath, 'w')
  try {
    fs.writeSync(fd, serialized, 0, 'utf8')
    fs.fsyncSync(fd)
  } finally {
    fs.closeSync(fd)
  }

  // Atomic replace
  try {
    fs.renameSync(tempPath, targetPath)
  } catch (renameErr) {
    // Windows fallback if destination is momentarily locked by indexing/antivirus
    try {
      fs.copyFileSync(tempPath, targetPath)
      fs.unlinkSync(tempPath)
    } catch {
      try {
        if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath)
      } catch {
        // Ignore cleanup error
      }
      throw renameErr
    }
  }
}

/**
 * Safely rotates active file to backup file ONLY if active exists and is valid JSON.
 * If active is corrupt, rotation is skipped to protect the existing backup.
 *
 * @param {string} activePath
 * @param {string} backupPath
 * @returns {boolean} Whether backup was rotated
 */
function rotateValidBackup(activePath, backupPath) {
  if (!fs.existsSync(activePath)) return false

  try {
    const raw = fs.readFileSync(activePath, 'utf8')
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') {
      writeJsonAtomic(backupPath, parsed)
      return true
    }
  } catch (err) {
    console.warn(`[AtomicFS] Active file at ${activePath} is corrupt. Preserving existing backup:`, err.message)
  }
  return false
}

module.exports = {
  writeJsonAtomic,
  rotateValidBackup,
}
