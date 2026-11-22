import * as Dialog from '@radix-ui/react-dialog'
import { Database, Info, X } from 'lucide-react'
import type { UnifiedDataset } from '@/types/electron'

interface AboutModalProps {
  isOpen: boolean
  dataset: UnifiedDataset
  onClose: () => void
}

export function AboutModal({ isOpen, dataset, onClose }: AboutModalProps) {
  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[51] max-h-[85vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl border border-surface-700 bg-surface-900 p-6 shadow-2xl">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
                <Info size={20} />
              </div>
              <div>
                <Dialog.Title className="text-base font-bold text-white">About Resonance</Dialog.Title>
                <Dialog.Description className="text-xs text-zinc-400">
                  Offline-first team intelligence
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded-xl p-2 text-zinc-400 hover:bg-surface-800 hover:text-white"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </Dialog.Close>
          </div>

          <div className="mt-5 space-y-4 text-xs leading-relaxed text-zinc-300">
            <p>
              Resonance is a privacy-first companion for organizing your roster and exploring team
              compositions from bundled, cited datasets.
            </p>
            <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-amber-200">
              Resonance is not affiliated with, endorsed by, or sponsored by Kuro Games.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-surface-800 bg-surface-950/70 p-3">
                <span className="block text-[10px] uppercase tracking-wider text-zinc-500">App version</span>
                <strong className="mt-1 block text-zinc-100">1.0.0</strong>
              </div>
              <div className="rounded-xl border border-surface-800 bg-surface-950/70 p-3">
                <span className="block text-[10px] uppercase tracking-wider text-zinc-500">Dataset</span>
                <strong className="mt-1 block text-zinc-100">{dataset.version}</strong>
              </div>
            </div>
            <div className="flex items-center gap-2 text-zinc-400">
              <Database size={14} className="text-game-wuwa" />
              <span>
                {dataset.characters.length} characters, {dataset.weapons.length} weapons,{' '}
                {dataset.bosses.length} bosses, and {dataset.echoes.length} echo sets
              </span>
            </div>

            <div className="border-t border-surface-800 pt-3">
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Data sources
              </h4>
              <div className="space-y-2 text-[11px] text-zinc-400">
                <div className="rounded-xl border border-surface-800 bg-surface-950/70 p-3">
                  <div className="flex items-center justify-between font-medium text-zinc-200">
                    <span>WuWa Akademiya</span>
                    <span className="font-mono text-[10px] text-amber-400/90">Terms not verified</span>
                  </div>
                  <p className="mt-1 text-[10px] text-zinc-400">
                    Character catalog, weapon directory, stats, and raw IDs. Terms not verified.
                  </p>
                </div>

                <div className="rounded-xl border border-surface-800 bg-surface-950/70 p-3">
                  <div className="flex items-center justify-between font-medium text-zinc-200">
                    <span>ArabWuWa</span>
                    <span className="font-mono text-[10px] text-amber-400/90">non-commercial only</span>
                  </div>
                  <p className="mt-1 text-[10px] text-zinc-400">
                    Secondary verification of characters, weapons, and stat curve definitions. Licensed for non-commercial only (per SOURCE.txt).
                  </p>
                </div>

                <div className="rounded-xl border border-surface-800 bg-surface-950/70 p-3">
                  <div className="flex items-center justify-between font-medium text-zinc-200">
                    <span>Game8</span>
                    <span className="font-mono text-[10px] text-amber-400/90">Terms not verified</span>
                  </div>
                  <p className="mt-1 text-[10px] text-zinc-400">
                    Cross-verification of character builds, weapons, and boss encounter strategies. Terms not verified.
                  </p>
                </div>

                <div className="rounded-xl border border-surface-800 bg-surface-950/70 p-3">
                  <div className="flex items-center justify-between font-medium text-zinc-200">
                    <span>yuhkix/wuwa-ids</span>
                    <span className="font-mono text-[10px] text-emerald-400/90">MIT License</span>
                  </div>
                  <p className="mt-1 text-[10px] text-zinc-400">
                    Canonical ID cross-verification table. Copyright (c) 2025 Yuhki. Released under the MIT License.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
