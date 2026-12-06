export interface DataStatus {
  isReady: boolean
  lastSync: string | null
  version: string
  isSeed?: boolean
  conflicts?: number
  entities: {
    characters: number
    weapons: number
    echoes: number
    bosses: number
    builds?: number
  }
}

export interface SyncedElementIcon {
  id: string
  name: string
  imageUrl?: string
  remoteImageUrl?: string
}

export interface SyncProgress {
  stage: 'starting' | 'manifest' | 'dataset' | 'transform' | 'assets' | 'saving' | 'complete' | 'error'
  message: string
  percent?: number
}

export interface UnifiedDataset {
  characters: import('@/engine/types').Character[]
  weapons: import('@/engine/types').Weapon[]
  echoes: import('@/engine/types').EquipmentSet[]
  bosses: import('@/engine/types').Boss[]
  elements?: SyncedElementIcon[]
  builds?: Record<string, import('@/engine/types').CharacterBuild>
  version: string
  updatedAt: string | null
  isSeed: boolean
  conflicts?: number
  sourceSha256?: string
}

export interface LoadDataResult {
  success: boolean
  data?: UnifiedDataset
  rolledBack?: boolean
  isSeed?: boolean
  error?: string
}

export interface SourceSyncReport {
  name: string
  status: string
  count?: number
  error?: string
}

export interface SyncResult {
  success: boolean
  upToDate?: boolean
  message?: string
  reason?: string
  error?: string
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
  getData: () => Promise<LoadDataResult>
  restoreSeed: () => Promise<LoadDataResult>
  syncData: () => Promise<SyncResult>
  onDataUpdated?: (callback: () => void) => () => void
  onSyncProgress?: (callback: (progress: SyncProgress) => void) => () => void
  onOpenSyncReport?: (callback: () => void) => () => void
}

declare global {
  interface Window {
    api?: ElectronAPI
  }
}
