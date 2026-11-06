export interface DataStatus {
  isReady: boolean
  lastSync: string | null
  version: string
  entities: {
    characters: number
    weapons: number
    echoes: number
    bosses: number
  }
}

export interface SourceSyncReport {
  name: string
  status: string
  count?: number
  error?: string
}

export interface SyncResult {
  success: boolean
  message?: string
  timestamp: string
  sources?: SourceSyncReport[]
  summary?: {
    totalCharacters: number
    totalWeapons: number
    totalConflicts: number
  }
  diff?: {
    newCharacters: string[]
    updatedCharacters: string[]
    newWeapons: string[]
    removedCharacters: string[]
  }
}

export interface LoadRosterResult {
  success: boolean
  data: Record<string, unknown> | null
  recoveredFromBackup?: boolean
  error?: string
}

export interface SaveRosterResult {
  success: boolean
  error?: string
}

export interface ElectronAPI {
  loadRoster: () => Promise<LoadRosterResult>
  saveRoster: (data: Record<string, unknown>) => Promise<SaveRosterResult>
  getDataStatus: () => Promise<DataStatus>
  syncData: () => Promise<SyncResult>
}

declare global {
  interface Window {
    api?: ElectronAPI
  }
}
