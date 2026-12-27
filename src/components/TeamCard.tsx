import { Sparkles, Swords, Heart, Trophy, AlertTriangle } from 'lucide-react'
import type { TeamResult, Element, Character } from '@/engine/types'
import { getAtkBuffMismatchWarnings, getPartnerSynergySummary } from '@/engine/adapters/wuwa/synergy'
import { CharacterCard } from './CharacterCard'
import { ScoreBar } from './ScoreBar'
import { getElementStyle } from './elementUtils'
import { ElementIcon } from './ElementIcon'

interface TeamCardProps {
  teamResult: TeamResult
  ownedIds: Set<string>
  onToggleOwned?: (characterId: string) => void
  onViewBuild?: (character: Character) => void
}

export function TeamCard({ teamResult, ownedIds, onToggleOwned, onViewBuild }: TeamCardProps) {
  const { teamIndex, characters, score, label } = teamResult

  // Check roles present in team
  const hasDPS = characters.some((c) => c.roles.includes('main-dps'))
  const hasSustain = characters.some((c) => c.roles.includes('sustain'))
  const hasSubOrBuffer = characters.some(
    (c) => c.roles.includes('sub-dps') || c.roles.includes('buffer') || c.roles.includes('debuffer')
  )

  // Detect shared elements (informational only — WuWa has no Element Resonance stat bonus)
  const elementCounts: Record<string, number> = {}
  characters.forEach((c) => {
    elementCounts[c.element] = (elementCounts[c.element] ?? 0) + 1
  })
  const sharedElements = Object.entries(elementCounts)
    .filter(([, count]) => count >= 2)
    .map(([el, count]) => ({ el, count }))

  const partnerSummary = getPartnerSynergySummary(characters)
  const atkMismatchWarnings = getAtkBuffMismatchWarnings(characters)

  return (
    <div className="relative flex flex-col rounded-2xl bg-surface-800/80 border border-surface-700/80 overflow-hidden shadow-xl transition-all duration-200 hover:border-surface-600">
      {/* Team Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-surface-900/90 border-b border-surface-700/60">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-game-wuwa/20 text-game-wuwa font-mono font-black text-xs border border-game-wuwa/30">
            0{teamIndex + 1}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-bold text-sm tracking-wide text-zinc-100 uppercase">
                Team {teamIndex + 1}
              </h3>
              {partnerSummary.isMetaCore && (
                <span
                  data-testid="meta-core-badge"
                  title={`${partnerSummary.mutualCount} mutual + ${partnerSummary.oneWayCount} directional best-partner link(s)`}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border bg-amber-500/15 text-amber-300 border-amber-400/40"
                >
                  <Trophy size={11} />
                  <span>Meta Core</span>
                </span>
              )}
              {atkMismatchWarnings.length > 0 && (
                <span
                  data-testid="atk-mismatch-warning"
                  title={atkMismatchWarnings.join(' · ')}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border bg-orange-500/10 text-orange-300 border-orange-400/35"
                >
                  <AlertTriangle size={11} />
                  <span>ATK Buff Mismatch</span>
                </span>
              )}
              {sharedElements.map(({ el, count }) => {
                const elStyle = getElementStyle(el as Element)
                return (
                  <span
                    key={el}
                    title="Informational badge: Wuthering Waves does not grant an Element Resonance stat bonus"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border"
                    style={{
                      backgroundColor: elStyle.bg,
                      borderColor: elStyle.border,
                      color: elStyle.color,
                    }}
                  >
                    <ElementIcon element={el} size={16} />
                    <span>{count >= 3 ? `Mono ${el}` : `Same Element (${el} ×${count})`}</span>
                  </span>
                )
              })}
            </div>
            <span className="text-[10px] text-zinc-400">
              3-Resonator Synergy Setup
            </span>
          </div>
        </div>

        {/* Roles Distribution Pills */}
        <div className="flex items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium border ${
              hasDPS
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
            }`}
          >
            <Swords size={11} />
            <span>DPS</span>
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium border ${
              hasSubOrBuffer
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-zinc-800 text-zinc-500 border-zinc-700'
            }`}
          >
            <Sparkles size={11} />
            <span>Support</span>
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium border ${
              hasSustain
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
            }`}
          >
            <Heart size={11} />
            <span>Sustain</span>
          </span>
        </div>
      </div>

      {/* Characters Lineup */}
      <div className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {characters.map((char) => {
            const isOwned = ownedIds.has(char.id)
            return (
              <CharacterCard
                key={char.id}
                character={char}
                isOwned={isOwned}
                compact={true}
                onToggleOwned={onToggleOwned ? () => onToggleOwned(char.id) : undefined}
                onViewBuild={onViewBuild ? () => onViewBuild(char) : undefined}
              />
            )
          })}
        </div>

        {/* Score & Synergy Breakdown */}
        <div className="mt-4">
          <ScoreBar score={score} label={label} />
        </div>
      </div>
    </div>
  )
}
