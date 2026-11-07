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
import type { DataStatus, SyncResult, SourceSyncReport } from '@/types/electron'

interface SyncModalProps {
  isOpen: boolean
  onClose: () => void
  onSyncComplete?: () => void
}

export function SyncModal({ isOpen, onClose, onSyncComplete }: SyncModalProps) {
  const [dataStatus, setDataStatus] = useState<DataStatus | null>(null)
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch current status on open
  useEffect(() => {
    if (!isOpen) return

    const fetchStatus = async () => {
      if (typeof window !== 'undefined' && window.api?.getDataStatus) {
        try {
          const res = await window.api.getDataStatus()
          setDataStatus(res)
        } catch {
          // In browser dev mode, show default seed status
          setDataStatus({
            isReady: true,
            lastSync: null,
            version: '1.0.0-seed',
            entities: { characters: 30, weapons: 123, echoes: 9, bosses: 5 },
          })
        }
      } else {
        setDataStatus({
          isReady: true,
          lastSync: null,
          version: '1.0.0-seed (Web)',
          entities: { characters: 30, weapons: 123, echoes: 9, bosses: 5 },
        })
      }
    }

    fetchStatus()
  }, [isOpen])

  if (!isOpen) return null

  const handleRunSync = async () => {
    setIsLoading(true)
    setError(null)

    try {
      if (typeof window !== 'undefined' && window.api?.syncData) {
        const result = await window.api.syncData()
        setSyncResult(result)
        if (result.success) {
          const updatedStatus = await window.api.getDataStatus()
          setDataStatus(updatedStatus)
          if (onSyncComplete) onSyncComplete()
        }
      } else {
        // Mock fallback for browser dev mode without Electron shell
        await new Promise((resolve) => setTimeout(resolve, 1200))
        const mockResult: SyncResult = {
          success: true,
          timestamp: new Date().toISOString(),
          sources: [
            { name: 'WuWa Akademiya', status: 'Success (Simulated)', count: 60 },
            { name: 'ArabWuWa', status: 'Success (Simulated)', count: 61 },
            { name: 'yuhkix/wuwa-ids', status: 'Success (Local Reference)', count: 56 },
            { name: 'Prydwen.gg', status: 'Blocked (403 Cloudflare - Skipped)' },
          ],
          summary: {
            totalCharacters: 61,
            totalWeapons: 123,
            totalConflicts: 0,
          },
          diff: {
            newCharacters: ['Carlotta', 'Zhezhi', 'Youhu'],
            updatedCharacters: [],
            newWeapons: ['Verdant Summit', 'Stringmaster'],
            removedCharacters: [],
          },
        }
        setSyncResult(mockResult)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Synchronization failed')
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl bg-surface-900 border border-surface-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-surface-950 via-surface-900 to-surface-950 border-b border-surface-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Database size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-wide">Data Synchronization</h2>
              <p className="text-xs text-zinc-400">Multi-source verified game intelligence & diff manager</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-surface-800 transition-colors"
            aria-label="Close"
          >
            <X size={18} />
          </button>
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
                Polite fetching across confirmed community sources (Akademiya, ArabWuWa, wuwa-ids).
              </div>
            </div>
            <button
              onClick={handleRunSync}
              disabled={isLoading}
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
                  <span>Sync Report ({new Date(syncResult.timestamp).toLocaleTimeString()})</span>
                </h3>
                {syncResult.summary && (
                  <span className="text-[11px] font-mono text-zinc-400">
                    {syncResult.summary.totalConflicts} conflicts resolved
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
          <span>Version: {dataStatus?.version || '1.0.0-seed'}</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-surface-800 text-zinc-200 hover:text-white hover:bg-surface-700 transition-colors font-semibold"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
