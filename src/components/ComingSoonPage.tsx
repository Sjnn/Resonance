import { Construction, ArrowLeft, Database, CheckCircle2, ShieldAlert } from 'lucide-react'
import type { GameMeta } from '@/engine/types'

interface ComingSoonPageProps {
  meta: GameMeta
  onSelectGame: (gameId: 'wuwa') => void
}

export function ComingSoonPage({ meta, onSelectGame }: ComingSoonPageProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center p-8 max-w-2xl mx-auto my-12 rounded-3xl bg-surface-900/80 border border-surface-700/80 shadow-2xl relative overflow-hidden">
      {/* Accent glow backdrop */}
      <div
        className="absolute -top-24 w-72 h-72 rounded-full blur-3xl opacity-20 pointer-events-none"
        style={{ backgroundColor: meta.accentColor }}
      />

      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center mb-6 shadow-xl border"
        style={{
          backgroundColor: `${meta.accentColor}15`,
          borderColor: `${meta.accentColor}40`,
          color: meta.accentColor,
        }}
      >
        <Construction size={32} />
      </div>

      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-3 bg-surface-800 border border-surface-700 text-zinc-300">
        <span
          className="w-2 h-2 rounded-full animate-pulse"
          style={{ backgroundColor: meta.accentColor }}
        />
        <span>Database In Development</span>
      </div>

      <h2 className="text-3xl font-black tracking-tight text-white mb-3">
        {meta.name}
      </h2>

      <p className="text-zinc-400 text-sm leading-relaxed mb-6">
        Under Resonance policy, we never generate synthetic stats or publish speculative team scores.
        Character, role, and mechanics data for {meta.name} will be released once community validation and verified datasets are established.
      </p>

      {/* Roadmap check items */}
      <div className="w-full bg-surface-950/70 rounded-2xl p-4 border border-surface-800 text-left mb-6 flex flex-col gap-2.5 text-xs text-zinc-300">
        <div className="flex items-center gap-2 text-zinc-400">
          <CheckCircle2 size={15} className="text-game-wuwa flex-shrink-0" />
          <span>Core multi-game adapter architecture prepared</span>
        </div>
        <div className="flex items-center gap-2 text-zinc-400">
          <Database size={15} className="text-amber-400 flex-shrink-0" />
          <span>Character roster & role definitions in validation</span>
        </div>
        <div className="flex items-center gap-2 text-zinc-400">
          <ShieldAlert size={15} className="text-zinc-500 flex-shrink-0" />
          <span>Combat rotation & synergy scoring rules pending official release</span>
        </div>
      </div>

      <button
        onClick={() => onSelectGame('wuwa')}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm bg-game-wuwa text-surface-950 hover:bg-game-wuwa/90 transition-all shadow-lg shadow-game-wuwa/20 cursor-pointer"
      >
        <ArrowLeft size={16} />
        <span>Switch to Wuthering Waves (Active)</span>
      </button>
    </div>
  )
}
