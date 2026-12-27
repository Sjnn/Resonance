import { useState } from 'react'
import { ChevronDown, ChevronUp, ShieldCheck, Users, Zap, RotateCcw, Crosshair, AlertCircle, Sparkles, Trophy } from 'lucide-react'
import type { TeamScore, EvidenceTier } from '@/engine/types'

interface ScoreBarProps {
  score: TeamScore | null
  label: string
  compact?: boolean
}

function getEvidenceBadge(tier: EvidenceTier) {
  switch (tier) {
    case 'game-mechanic':
      return {
        label: 'Game Mechanics',
        color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
        dot: 'bg-emerald-400',
      }
    case 'community-consensus':
      return {
        label: 'Community Consensus',
        color: 'text-sky-400 bg-sky-500/10 border-sky-500/30',
        dot: 'bg-sky-400',
      }
    case 'estimate':
      return {
        label: 'Estimated Metric',
        color: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
        dot: 'bg-amber-400',
      }
    case 'placeholder':
      return {
        label: 'Data Pending',
        color: 'text-zinc-500 bg-zinc-500/10 border-zinc-500/30',
        dot: 'bg-zinc-500',
      }
  }
}

function getModuleIcon(id: string) {
  switch (id) {
    case 'roleCoverage':
      return <Users size={14} className="text-emerald-400" />
    case 'metaAlignment':
      return <Trophy size={14} className="text-amber-400" />
    case 'sonataSynergy':
      return <Sparkles size={14} className="text-amber-400" />
    case 'buffDebuffSynergy':
      return <ShieldCheck size={14} className="text-sky-400" />
    case 'rotationCompatibility':
      return <RotateCcw size={14} className="text-indigo-400" />
    case 'bossWeaknessMatch':
      return <Crosshair size={14} className="text-rose-400" />
    default:
      return <Zap size={14} className="text-zinc-400" />
  }
}

export function ScoreBar({ score, label, compact = false }: ScoreBarProps) {
  const [expanded, setExpanded] = useState(false)

  if (!score) {
    return (
      <div className="flex items-center gap-2 text-zinc-500 text-xs">
        <AlertCircle size={14} />
        <span>Synergy score unavailable</span>
      </div>
    )
  }

  const total = score.total
  const badgeInfo = getEvidenceBadge(score.confidence)

  // Gradient & tone based on score
  const barColor =
    total >= 75
      ? 'from-emerald-400 to-teal-400'
      : total >= 50
        ? 'from-teal-400 to-cyan-500'
        : 'from-amber-400 to-orange-500'

  const scoreTextColor =
    total >= 75
      ? 'text-emerald-300'
      : total >= 50
        ? 'text-teal-300'
        : 'text-amber-300'

  if (compact) {
    return (
      <div className="flex items-center gap-3">
        <div className="w-16 bg-surface-950 rounded-full h-2 overflow-hidden border border-surface-700">
          <div
            className={`h-full bg-gradient-to-r ${barColor} rounded-full transition-all duration-500`}
            style={{ width: `${total}%` }}
          />
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`font-mono font-bold text-sm ${scoreTextColor}`}>
            {total}
          </span>
          <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400">
            {label}
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2.5 bg-surface-900/90 rounded-xl p-3.5 border border-surface-700/80">
      {/* Top summary row */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-baseline gap-1">
            <span className={`font-mono text-2xl font-black ${scoreTextColor}`}>
              {total}
            </span>
            <span className="text-[10px] text-zinc-500 font-bold">/100</span>
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                {label}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-semibold border ${badgeInfo.color}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${badgeInfo.dot}`} />
                {badgeInfo.label}
              </span>
            </div>
            <span className="text-[10px] text-zinc-400 mt-0.5">
              Synergy & Composition Rating
            </span>
          </div>
        </div>

        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-white bg-surface-800 hover:bg-surface-700 border border-surface-700 transition-colors"
        >
          <span>{expanded ? 'Hide Details' : 'View Breakdown'}</span>
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-surface-950 rounded-full h-2 overflow-hidden border border-surface-700/70">
        <div
          className={`h-full bg-gradient-to-r ${barColor} rounded-full transition-all duration-500`}
          style={{ width: `${total}%` }}
        />
      </div>

      {/* Collapsible breakdown */}
      {expanded && (
        <div className="mt-2 pt-3 border-t border-surface-800 flex flex-col gap-2.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Scoring Module Breakdown
          </div>

          <div className="grid gap-2">
            {score.modules.map((m) => {
              const moduleBadge = getEvidenceBadge(m.confidence)
              return (
                <div
                  key={m.moduleId}
                  className="flex items-start justify-between gap-3 p-2 rounded-lg bg-surface-950/60 border border-surface-800/80 text-xs"
                >
                  <div className="flex items-start gap-2 min-w-0">
                    <span className="mt-0.5">{getModuleIcon(m.moduleId)}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-zinc-200 capitalize">
                          {m.moduleId.replace(/([A-Z])/g, ' $1').trim()}
                        </span>
                        <span
                          className={`text-[8px] font-bold px-1 rounded border ${moduleBadge.color}`}
                        >
                          {moduleBadge.label}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                        {m.explanation}
                      </p>
                    </div>
                  </div>

                  <div className="font-mono font-bold text-xs text-zinc-300 flex-shrink-0">
                    {m.value}
                    <span className="text-[9px] text-zinc-500 font-normal"> pts</span>
                  </div>
                </div>
              )
            })}
          </div>

          {!score.isReliable && (
            <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300/90">
              <AlertCircle size={14} className="flex-shrink-0 text-amber-400" />
              <span>
                Scoring incorporates community estimates. Recommendations are intended as strategic guidelines.
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
