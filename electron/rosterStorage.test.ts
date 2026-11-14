import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'fs'
import path from 'path'
import os from 'os'
// @ts-expect-error CJS module
import { saveRosterFile, loadRosterFile, getDataStatus, getRosterPath, getBackupPath } from './rosterStorage.cjs'

describe('Electron Roster Storage & Corrupt-File Recovery', () => {
  let tempDir: string

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'resonance-storage-test-'))
  })

  afterEach(() => {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true })
    } catch {
      // Ignore cleanup error
    }
  })

  it('returns data: null when no roster file exists', () => {
    const result = loadRosterFile(tempDir)
    expect(result.success).toBe(true)
    expect(result.data).toBeNull()
  })

  it('rejects saving non-object payloads', () => {
    const res = saveRosterFile(tempDir, 'invalid' as any)
    expect(res.success).toBe(false)
    expect(res.error).toMatch(/must be an object/i)
  })

  it('atomically saves roster and creates backup on second write', () => {
    const initialData = {
      activeGame: 'wuwa',
      owned: { wuwa: { jiyan: { characterId: 'jiyan', sequences: 0, planningOnly: false } } },
    }

    const save1 = saveRosterFile(tempDir, initialData)
    expect(save1.success).toBe(true)
    expect(fs.existsSync(getRosterPath(tempDir))).toBe(true)

    const loaded1 = loadRosterFile(tempDir)
    expect(loaded1.success).toBe(true)
    expect(loaded1.data).toEqual(initialData)

    // Save updated data
    const updatedData = {
      activeGame: 'wuwa',
      owned: {
        wuwa: {
          jiyan: { characterId: 'jiyan', sequences: 1, planningOnly: false },
          jinhsi: { characterId: 'jinhsi', sequences: 0, planningOnly: false },
        },
      },
    }

    const save2 = saveRosterFile(tempDir, updatedData)
    expect(save2.success).toBe(true)
    expect(fs.existsSync(getBackupPath(tempDir))).toBe(true)

    const loaded2 = loadRosterFile(tempDir)
    expect(loaded2.success).toBe(true)
    expect(loaded2.data).toEqual(updatedData)

    // Verify backup contains the initialData
    const backupContent = JSON.parse(fs.readFileSync(getBackupPath(tempDir), 'utf8'))
    expect(backupContent).toEqual(initialData)
  })

  it('detects corrupt JSON, quarantines file, and recovers from backup', () => {
    const goodData = {
      activeGame: 'wuwa',
      owned: { wuwa: { jiyan: { characterId: 'jiyan', sequences: 2, planningOnly: false } } },
    }

    // Save good data twice so backup exists
    saveRosterFile(tempDir, goodData)
    saveRosterFile(tempDir, goodData)
    expect(fs.existsSync(getBackupPath(tempDir))).toBe(true)

    // Simulate corruption of roster.json
    fs.writeFileSync(getRosterPath(tempDir), '{ "corrupt_incomplete_json": [', 'utf8')

    const recoveryResult = loadRosterFile(tempDir)
    expect(recoveryResult.success).toBe(true)
    expect(recoveryResult.recoveredFromBackup).toBe(true)
    expect(recoveryResult.data).toEqual(goodData)

    // Check that corrupt file was quarantined
    const files = fs.readdirSync(tempDir)
    const corruptFile = files.find((f) => f.startsWith('roster.corrupt.'))
    expect(corruptFile).toBeDefined()
    expect(fs.readFileSync(path.join(tempDir, corruptFile!), 'utf8')).toContain('corrupt_incomplete_json')
  })

  it('handles corrupt JSON when no backup exists without crashing', () => {
    // Write corrupt JSON without prior backup
    fs.writeFileSync(getRosterPath(tempDir), '{"broken":', 'utf8')

    const result = loadRosterFile(tempDir)
    expect(result.success).toBe(false)
    expect(result.data).toBeNull()
    expect(result.error).toMatch(/corrupt/i)

    const files = fs.readdirSync(tempDir)
    const corruptFile = files.find((f) => f.startsWith('roster.corrupt.'))
    expect(corruptFile).toBeDefined()
  })

  it('provides verified data status information', () => {
    const status = getDataStatus(tempDir)
    expect(status.isReady).toBe(true)
    expect(status.version).toMatch(/1\.(0\.0-seed|1\.0-synced)/)
    expect(status.entities.characters).toBeGreaterThanOrEqual(30)
    expect(status.entities.weapons).toBeGreaterThanOrEqual(123)
    expect(status.entities.echoes).toBeGreaterThanOrEqual(9)
    expect(status.entities.bosses).toBeGreaterThanOrEqual(5)
  })

  it('protects valid backup from being overwritten when active file is corrupt (B-08)', () => {
    const validData = { activeGame: 'wuwa', owned: { wuwa: { jiyan: { characterId: 'jiyan', sequences: 0 } } } }

    // 1. Establish valid backup
    saveRosterFile(tempDir, validData)
    saveRosterFile(tempDir, validData)
    expect(fs.existsSync(getBackupPath(tempDir))).toBe(true)

    // 2. Corrupt active file
    fs.writeFileSync(getRosterPath(tempDir), '{invalid_corrupt_json', 'utf8')

    // 3. Save new data -> should write new active data but NOT rotate corrupt active file to backup
    const newData = { activeGame: 'wuwa', owned: { wuwa: { jinhsi: { characterId: 'jinhsi', sequences: 1 } } } }
    const res = saveRosterFile(tempDir, newData)
    expect(res.success).toBe(true)

    // 4. Verify backup still contains valid JSON from step 1
    const backupContent = JSON.parse(fs.readFileSync(getBackupPath(tempDir), 'utf8'))
    expect(backupContent).toEqual(validData)
  })
})
