import { useState, useEffect } from 'react'
import {
  X,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Database,
  ShieldCheck,
  Globe,
  Sparkles,
} from 'lucide-react'
import * as Dialog from '@radix-ui/react-dialog'
import { wuwaAdapter } from '@/engine/adapters/wuwa'
import type { DataStatus, SyncResult, SourceSyncReport } from '@/types/electron'

interface SyncModalProps {
  isOpen: boolean
  onClose: () => void
  onSyncComplete?: () => void
}

export const SYNC_TIMEOUT_MS = 45000

async function withSyncTimeout<T>(promise: Promise<T>): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('Synchronization timed out. The previous dataset remains active.')), SYNC_TIMEOUT_MS)
  })

  try {
    return await Promise.race([promise, timeout])
  } finally {
    if (timeoutId) clearTimeout(timeoutId)
  }
}

export function formatSyncTimestamp(timestamp?: string): string {
  if (!timestamp) return 'Bundled Snapshot'
  const date = new Date(timestamp)
  return Number.isNaN(date.getTime()) ? 'Bundled Snapshot' : date.toLocaleTimeString()
}

function SyncModalContent({ isOpen, onClose, onSyncComplete }: SyncModalProps) {
  const [dataStatus, setDataStatus] = useState<DataStatus | null>(null)
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const browserMode = typeof window === 'undefined' || !window.api?.syncData

  useEffect(() => {
    if (!isOpen) return

    const fetchStatus = async () => {
      if (typeof window !== 'undefined' && window.api?.getDataStatus) {
        try {
          const res = await window.api.getDataStatus()
          setDataStatus(res)
        } catch (fetchError) {
          setError(fetchError instanceof Error ? fetchError.message : 'Dataset status could not be loaded.')
        }
      } else {
        setDataStatus({
          isReady: true,
          lastSync: null,
          version: '1.0.0-seed (Browser fallback)',
          isSeed: true,
          conflicts: 0,
          entities: {
            characters: wuwaAdapter.characters.length,
            weapons: wuwaAdapter.weapons.length,
            echoes: wuwaAdapter.equipment.length,
            bosses: wuwaAdapter.bosses.length,
          },
        })
      }
    }

    fetchStatus()
  }, [isOpen])

  if (!isOpen) return null

  const handleClose = () => {
    setDataStatus(null)
    setSyncResult(null)
    setIsLoading(false)
    setError(null)
    onClose()
  }

  const handleRunSync = async () => {
    setIsLoading(true)
    setError(null)

    try {
      if (typeof window !== 'undefined' && window.api?.syncData) {
        const result = await withSyncTimeout(window.api.syncData())
        setSyncResult(result)
        if (result.success) {
          const updatedStatus = await window.api.getDataStatus()
          setDataStatus(updatedStatus)
          if (onSyncComplete) onSyncComplete()
        }
      } else {
        setError('Live synchronization is unavailable in browser mode. Use the Electron app to sync data.')
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Synchronization failed')
    } finally {
      setIsLoading(false)
    }
  }

  const handleRestoreSeed = async () => {
    setIsLoading(true)
    setError(null)

    try {
      if (typeof window !== 'undefined' && window.api?.restoreSeed) {
        const result = await window.api.restoreSeed()
        if (!result.success) {
          throw new Error(result.error || 'Bundled data could not be restored.')
        }
        setSyncResult(null)
        const updatedStatus = await window.api.getDataStatus()
        setDataStatus(updatedStatus)
        onSyncComplete?.()
      } else {
        setError('Bundled data is already active in browser mode.')
      }
    } catch (restoreError) {
      setError(restoreError instanceof Error ? restoreError.message : 'Bundled data could not be restored.')
    } finally {
      setIsLoading(false)
    }
  }

  const renderSourceBadge = (source: SourceSyncReport) => {
    const isSuccess = source.status.toLowerCase().includes('success')
    const isBlocked = source.status.toLowerCase().includes('blocked')
    const isCached = source.status.toLowerCase().includes('cached')

    let colorClass = 'bg-zinc-800 text-zinc-300 border-zinc-700'
    if (isSuccess) colorClass = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
    else if (isBlocked) colorClass = 'bg-amber-500/10 text-amber-400 border-amber-500/30'
    else if (isCached) colorClass = 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30'

    return (
      <div
        key={source.name}
        className="flex items-center justify-between p-3 rounded-xl bg-surface-950/70 border border-surface-800"
      >
        <div className="flex items-center gap-2.5">
          <Globe size={16} className="text-zinc-400" />
          <span className="text-xs font-semibold text-zinc-200">{source.name}</span>
        </div>
        <div className="flex items-center gap-2">
          {source.count !== undefined && (
            <span className="text-[11px] font-mono text-zinc-400">{source.count} entities</span>
          )}
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${colorClass}`}>
            {source.status}
          </span>
        </div>
      </div>
    )
  }

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[51] flex max-h-[90vh] w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl border border-surface-700 bg-surface-900 shadow-2xl">
        {/* Top Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-surface-950 via-surface-900 to-surface-950 border-b border-surface-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Database size={20} />
            </div>
            <div>
              <Dialog.Title className="text-base font-bold text-white tracking-wide">Data Synchronization</Dialog.Title>
              <Dialog.Description className="text-xs text-zinc-400">Authoritative game dataset & icon bundle synchronizer</Dialog.Description>
            </div>
          </div>
          <Dialog.Close asChild>
            <button
              className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-surface-800 transition-colors"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </Dialog.Close>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {/* Safety & Integrity Guarantee Banner */}
          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 text-emerald-300 text-xs">
            <ShieldCheck size={18} className="flex-shrink-0 mt-0.5 text-emerald-400" />
            <div>
              <span className="font-bold">User Roster & Ownership Protected:</span>
              <p className="text-emerald-300/80 mt-0.5">
                Syncing updates factual entity lists (weapons, base stats, and echo sets). Your owned roster, sequences, and team configurations remain strictly private and untouched.
              </p>
            </div>
          </div>

          {browserMode && (
            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-amber-950/20 border border-amber-500/30 text-amber-200 text-xs">
              <AlertTriangle size={18} className="flex-shrink-0 mt-0.5 text-amber-400" />
              <p>
                Browser mode is offline and cannot contact external sources. The bundled seed dataset is shown; no simulated sync result is generated.
              </p>
            </div>
          )}

          {/* Current Local Dataset Stats */}
          {dataStatus && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-2xl bg-surface-950/60 border border-surface-800 text-center">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Characters</span>
                <div className="text-lg font-black text-white mt-0.5">{dataStatus.entities.characters}</div>
              </div>
              <div className="p-3 rounded-2xl bg-surface-950/60 border border-surface-800 text-center">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Weapons</span>
                <div className="text-lg font-black text-white mt-0.5">{dataStatus.entities.weapons}</div>
              </div>
              <div className="p-3 rounded-2xl bg-surface-950/60 border border-surface-800 text-center">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Echo Sets</span>
                <div className="text-lg font-black text-white mt-0.5">{dataStatus.entities.echoes}</div>
              </div>
              <div className="p-3 rounded-2xl bg-surface-950/60 border border-surface-800 text-center">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Bosses</span>
                <div className="text-lg font-black text-white mt-0.5">{dataStatus.entities.bosses}</div>
              </div>
            </div>
          )}

          {/* Sync Trigger Action */}
          <div className="flex flex-col sm:flex-row items-center justify-between p-4 rounded-2xl bg-surface-950/80 border border-surface-800 gap-3">
            <div>
              <div className="text-xs font-bold text-white">Trigger Manual Sync</div>
              <div className="text-[11px] text-zinc-400">
                {browserMode
                  ? 'Available only in the Electron app with an explicit user action.'
                  : 'Syncs verified characters, weapons, bosses, echoes, and builds from Sjnn/resonance-data.'}
              </div>
            </div>
            <button
              onClick={handleRunSync}
              disabled={isLoading || browserMode}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                isLoading
                  ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                  : 'bg-game-wuwa text-black hover:opacity-90 active:scale-95 shadow-md shadow-game-wuwa/20'
              }`}
            >
              <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
              <span>{isLoading ? 'Syncing...' : 'Sync Data Now'}</span>
            </button>
          </div>

          {/* Error Notice */}
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold">
              <AlertTriangle size={16} />
              <span>{error}</span>
            </div>
          )}

          {/* Sync Results & Source Breakdown */}
          {syncResult && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 size={15} className="text-emerald-400" />
                  <span>Sync Report ({formatSyncTimestamp(syncResult.timestamp)})</span>
                </h3>
                {syncResult.summary && (
                  <span className="text-[11px] font-mono text-zinc-400">
                    Conflicts: {syncResult.summary.totalConflicts}
                  </span>
                )}
              </div>

              {/* Per-site status list */}
              {syncResult.sources && (
                <div className="space-y-2">
                  {syncResult.sources.map(renderSourceBadge)}
                </div>
              )}

              {/* Diff Report */}
              {syncResult.diff && (
                <div className="p-4 rounded-2xl bg-surface-950/70 border border-surface-800 space-y-3">
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Sparkles size={14} className="text-amber-400" />
                    <span>Snapshot Changes Detected</span>
                  </div>

                  {syncResult.diff.newCharacters.length > 0 ? (
                    <div>
                      <span className="text-[11px] font-semibold text-emerald-400">
                        New Resonators ({syncResult.diff.newCharacters.length}):
                      </span>
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {syncResult.diff.newCharacters.map((c) => (
                          <span
                            key={c}
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                          >
                            +{c}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-[11px] text-zinc-400">No new resonators added.</div>
                  )}

                  {syncResult.diff.newWeapons.length > 0 && (
                    <div className="pt-2 border-t border-surface-800/80">
                      <span className="text-[11px] font-semibold text-cyan-400">
                        New Weapons ({syncResult.diff.newWeapons.length}):
                      </span>
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {syncResult.diff.newWeapons.slice(0, 8).map((w) => (
                          <span
                            key={w}
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-cyan-500/10 text-cyan-300 border border-cyan-500/20"
                          >
                            +{w}
                          </span>
                        ))}
                        {syncResult.diff.newWeapons.length > 8 && (
                          <span className="text-[10px] text-zinc-400 self-center">
                            +{syncResult.diff.newWeapons.length - 8} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-surface-950 border-t border-surface-800 flex items-center justify-between text-[11px] text-zinc-400">
          <div className="flex items-center gap-3">
            <span>Version: {dataStatus?.version || '1.0.0-seed'}</span>
            <button
              onClick={handleRestoreSeed}
              disabled={isLoading || browserMode}
              className="px-3 py-1.5 rounded-xl border border-surface-700 text-zinc-300 hover:text-white hover:bg-surface-800 disabled:cursor-not-allowed disabled:opacity-50 transition-colors font-semibold"
            >
              Restore bundled data
            </button>
          </div>
          <div className="flex items-center gap-2">
            <Dialog.Close asChild>
              <button
                className="px-3 py-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-surface-800 transition-colors font-semibold"
              >
                Cancel
              </button>
            </Dialog.Close>
            <Dialog.Close asChild>
              <button
                className="px-4 py-1.5 rounded-xl bg-surface-800 text-zinc-200 hover:text-white hover:bg-surface-700 transition-colors font-semibold"
              >
                Done
              </button>
            </Dialog.Close>
          </div>
        </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function SyncModal(props: SyncModalProps) {
  if (!props.isOpen) return null
  return <SyncModalContent key="sync-modal" {...props} />
}
