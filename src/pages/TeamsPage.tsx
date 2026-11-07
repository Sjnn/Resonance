import { useState, useMemo } from 'react'
import {
  Sparkles,
  Users,
  Layers,
  Crosshair,
  SlidersHorizontal,
  AlertTriangle,
  Info,
  CheckCircle2,
  X,
} from 'lucide-react'
import type { GameAdapter } from '@/engine/GameAdapter'
import type { Character, Element } from '@/engine/types'
import { useRosterStore } from '@/store/rosterStore'
import { TeamCard } from '@/components/TeamCard'
import { ComingSoonPage } from '@/components/ComingSoonPage'
import { getElementStyle } from '@/components/elementUtils'

interface TeamsPageProps {
  adapter: GameAdapter
  onNavigateToRoster?: () => void
  onViewBuild?: (character: Character) => void
  initialBossId?: string
}

export function TeamsPage({
  adapter,
  onNavigateToRoster,
  onViewBuild,
  initialBossId = '',
}: TeamsPageProps) {
  const activeGame = useRosterStore((state) => state.activeGame)
  const setActiveGame = useRosterStore((state) => state.setActiveGame)
  const ownedMap = useRosterStore((state) => state.owned[activeGame] ?? {})
  const toggleOwned = useRosterStore((state) => state.toggleOwned)

  const ownedIds = useMemo(() => new Set(Object.keys(ownedMap)), [ownedMap])

  // Optimizer configuration state
  const [teamCount, setTeamCount] = useState<1 | 2 | 3>(1)
  const [allowOverlap, setAllowOverlap] = useState<boolean>(false)
  const [planningMode, setPlanningMode] = useState<boolean>(false)
  const [selectedBossId, setSelectedBossId] = useState<string>(initialBossId)
  const [selectedModeId, setSelectedModeId] = useState<string>('')

  // Run the optimizer
  const optimizerResult = useMemo(() => {
    if (adapter.meta.status !== 'ACTIVE') return { teams: [], warnings: [], excludedModules: [] }

    return adapter.generateTeams({
      game: activeGame,
      teamCount,
      allowOverlap,
      planningMode,
      bossId: selectedBossId || undefined,
      endgameModeId: selectedModeId || undefined,
      ownedCharacterIds: ownedIds,
    })
  }, [
    adapter,
    activeGame,
    teamCount,
    allowOverlap,
    planningMode,
    selectedBossId,
    selectedModeId,
    ownedIds,
  ])

  const selectedBoss = useMemo(() => {
    return adapter.bosses.find((b) => b.id === selectedBossId)
  }, [adapter.bosses, selectedBossId])

  // Handle coming soon state
  if (adapter.meta.status !== 'ACTIVE') {
    return (
      <ComingSoonPage
        meta={adapter.meta}
        onSelectGame={(id) => setActiveGame(id)}
      />
    )
  }

  const ownedCount = ownedIds.size
  const totalCharacters = adapter.characters.length
  const candidatePoolSize = planningMode ? totalCharacters : ownedCount

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-surface-700/60">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-game-wuwa tracking-wider uppercase">
            <Sparkles size={14} />
            <span>Smart Composition Optimizer</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white mt-1">
            Team Builder
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Generate and score synergy-optimized lineups based on your owned resonators and combat roles.
          </p>
        </div>

        {/* Quick status pill */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-900 border border-surface-700 text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-zinc-300 font-medium">
              Candidate Pool: <strong className="text-white">{candidatePoolSize}</strong> Resonators
            </span>
          </div>
        </div>
      </div>

      {/* Optimizer Controls Card */}
      <section className="bg-surface-800/90 rounded-2xl border border-surface-700/80 p-5 shadow-lg">
        <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-surface-700/50">
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={17} className="text-game-wuwa" />
            <h2 className="font-bold text-sm text-zinc-100 uppercase tracking-wide">
              Optimization Constraints
            </h2>
          </div>
          <span className="text-[11px] text-zinc-400">
            Real-time evaluation
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Control 1: Team Count */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
              <Layers size={13} className="text-zinc-400" />
              <span>Target Teams</span>
            </label>
            <div className="grid grid-cols-3 gap-1.5 bg-surface-950 p-1 rounded-xl border border-surface-700">
              {([1, 2, 3] as const).map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setTeamCount(count)}
                  className={`py-1.5 rounded-lg text-xs font-bold transition-all ${
                    teamCount === count
                      ? 'bg-game-wuwa text-surface-950 shadow-md'
                      : 'text-zinc-400 hover:text-white hover:bg-surface-800'
                  }`}
                >
                  {count} {count === 1 ? 'Team' : 'Teams'}
                </button>
              ))}
            </div>
            <span className="text-[10px] text-zinc-500">
              Generates up to {teamCount} prioritized lineup{teamCount > 1 ? 's' : ''}
            </span>
          </div>

          {/* Control 2: Overlap Rule */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
              <Users size={13} className="text-zinc-400" />
              <span>Resonator Sharing</span>
            </label>
            <button
              type="button"
              onClick={() => setAllowOverlap(!allowOverlap)}
              className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                allowOverlap
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-surface-950 border-surface-700 text-zinc-300 hover:border-surface-600'
              }`}
            >
              <span>{allowOverlap ? 'Allow Overlap' : 'Independent Teams'}</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  allowOverlap ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
              />
            </button>
            <span className="text-[10px] text-zinc-500">
              {allowOverlap
                ? 'Characters can appear in multiple teams'
                : 'Each character used at most once across all teams'}
            </span>
          </div>

          {/* Control 3: Planning Mode Toggle */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
              <Sparkles size={13} className="text-zinc-400" />
              <span>Planning Mode</span>
            </label>
            <button
              type="button"
              onClick={() => setPlanningMode(!planningMode)}
              className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                planningMode
                  ? 'bg-game-wuwa/20 border-game-wuwa/40 text-game-wuwa'
                  : 'bg-surface-950 border-surface-700 text-zinc-300 hover:border-surface-600'
              }`}
            >
              <span>{planningMode ? 'All Resonators (Theorycraft)' : 'Owned Roster Only'}</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  planningMode ? 'bg-game-wuwa' : 'bg-zinc-500'
                }`}
              />
            </button>
            <span className="text-[10px] text-zinc-500">
              {planningMode
                ? 'Using entire database for exploration'
                : `Restricted to ${ownedCount} owned characters`}
            </span>
          </div>

          {/* Control 4: Boss Target */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
              <Crosshair size={13} className="text-zinc-400" />
              <span>Target Boss / Weakness</span>
            </label>
            <select
              value={selectedBossId}
              onChange={(e) => setSelectedBossId(e.target.value)}
              className="bg-surface-950 border border-surface-700 text-zinc-200 text-xs rounded-xl px-3 py-2 outline-none focus:border-game-wuwa cursor-pointer"
            >
              <option value="">General (No Boss Weakness)</option>
              {adapter.bosses.map((boss) => (
                <option key={boss.id} value={boss.id}>
                  {boss.name} (Weak: {boss.weaknesses.join(', ')})
                </option>
              ))}
            </select>
            <span className="text-[10px] text-zinc-500">
              Boosts scores matching elemental weaknesses
            </span>
          </div>
        </div>

        {/* Optional: Endgame Mode selection */}
        {adapter.endgameModes.length > 0 && (
          <div className="mt-4 pt-3 border-t border-surface-700/50 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-zinc-400">
              Endgame Preset:
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedModeId('')
                setTeamCount(1)
                setAllowOverlap(false)
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                !selectedModeId
                  ? 'bg-surface-700 text-white border-surface-500'
                  : 'bg-surface-950 text-zinc-400 border-surface-800 hover:text-white'
              }`}
            >
              Custom
            </button>
            {adapter.endgameModes.map((mode) => {
              const isSelected = selectedModeId === mode.id
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => {
                    setSelectedModeId(mode.id)
                    setTeamCount(mode.maxTeams as 1 | 2 | 3)
                    setAllowOverlap(mode.allowsOverlap)
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                    isSelected
                      ? 'bg-game-wuwa/20 text-game-wuwa border-game-wuwa/40'
                      : 'bg-surface-950 text-zinc-400 border-surface-800 hover:text-white'
                  }`}
                >
                  {mode.name} ({mode.maxTeams} Teams)
                </button>
              )
            })}
          </div>
        )}
      </section>

      {/* Selected Boss Tactical Overview Card */}
      {selectedBoss && (
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-surface-900 via-surface-850 to-surface-900 border border-surface-700/80 p-4 sm:p-5 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0 flex-1">
            {/* Boss Portrait */}
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-surface-950 border-2 border-red-500/40 shadow-lg flex-shrink-0 flex items-center justify-center">
              {selectedBoss.imageUrl ? (
                <img
                  src={selectedBoss.imageUrl}
                  alt={selectedBoss.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Crosshair size={32} className="text-red-400" />
              )}
            </div>

            {/* Boss Info */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-red-500/20 text-red-300 border border-red-500/40">
                  Target Boss Encounter
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-black text-white mt-1 truncate">
                {selectedBoss.name}
              </h3>
              {selectedBoss.description && (
                <p className="text-xs text-zinc-400 mt-1 line-clamp-2 max-w-xl">
                  {selectedBoss.description}
                </p>
              )}

              {/* Weaknesses & Resistances */}
              <div className="flex flex-wrap items-center gap-2 mt-2.5">
                <span className="text-[11px] font-semibold text-zinc-400">Weaknesses:</span>
                {selectedBoss.weaknesses.map((w) => {
                  const elName = (w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()) as Element
                  const style = getElementStyle(elName)
                  return (
                    <span
                      key={w}
                      className="px-2 py-0.5 rounded-md text-[10px] font-bold border flex items-center gap-1"
                      style={{
                        backgroundColor: style.bg,
                        borderColor: style.border,
                        color: style.color,
                      }}
                    >
                      <span>{style.iconSymbol}</span>
                      <span>{elName}</span>
                    </span>
                  )
                })}

                {selectedBoss.resistances.length > 0 && (
                  <>
                    <span className="text-[11px] font-semibold text-zinc-500 ml-2">Resists:</span>
                    {selectedBoss.resistances.map((r) => (
                      <span
                        key={r}
                        className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-zinc-800 text-zinc-400 border border-zinc-700 capitalize"
                      >
                        {r}
                      </span>
                    ))}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Action button to clear boss target */}
          <button
            type="button"
            onClick={() => setSelectedBossId('')}
            className="self-end md:self-center px-3 py-1.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-surface-950 hover:bg-surface-800 border border-surface-700 transition-all flex items-center gap-1.5 cursor-pointer flex-shrink-0"
            title="Clear boss selection"
          >
            <X size={13} />
            <span>Clear Boss</span>
          </button>
        </section>
      )}

      {/* Warnings & Notices */}
      {optimizerResult.warnings.length > 0 && (
        <div className="flex flex-col gap-2 p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200">
          {optimizerResult.warnings.map((warn, i) => (
            <div key={i} className="flex items-start gap-2">
              <AlertTriangle size={15} className="text-amber-400 flex-shrink-0 mt-0.5" />
              <span>{warn}</span>
            </div>
          ))}
        </div>
      )}

      {/* Results Section */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="font-bold text-lg text-white">
              Generated Lineups ({optimizerResult.teams.length})
            </h2>
            <span className="text-xs text-zinc-400">
              Ranked by composite synergy score
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Info size={14} className="text-sky-400" />
            <span>Honest evaluation: estimates clearly tagged</span>
          </div>
        </div>

        {/* Generated Teams Grid */}
        {optimizerResult.teams.length > 0 ? (
          <div className="flex flex-col gap-5">
            {optimizerResult.teams.map((teamRes) => (
              <TeamCard
                key={teamRes.teamIndex}
                teamResult={teamRes}
                ownedIds={ownedIds}
                onToggleOwned={(id) => toggleOwned(activeGame, id)}
                onViewBuild={onViewBuild}
              />
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="flex flex-col items-center justify-center p-12 rounded-2xl bg-surface-900/60 border border-dashed border-surface-700 text-center">
            <div className="w-14 h-14 rounded-2xl bg-surface-800 flex items-center justify-center text-zinc-400 mb-4 border border-surface-700">
              <Users size={26} />
            </div>
            <h3 className="font-bold text-base text-zinc-200 mb-1">
              {ownedCount === 0 && !planningMode
                ? 'No Characters Marked as Owned'
                : 'Unable to Generate Valid Teams'}
            </h3>
            <p className="text-xs text-zinc-400 max-w-md mb-5 leading-relaxed">
              {ownedCount === 0 && !planningMode
                ? 'You have not marked any resonators as owned yet. Enable Planning Mode to build theoretical teams from all resonators, or add your characters in My Roster.'
                : 'Your current roster pool does not meet role requirements (e.g., at least 1 Main DPS and 1 Sustain resonator) or has insufficient characters for independent teams.'}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              {!planningMode && (
                <button
                  type="button"
                  onClick={() => setPlanningMode(true)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-game-wuwa text-surface-950 hover:bg-game-wuwa/90 transition-all flex items-center gap-2 shadow-lg cursor-pointer"
                >
                  <Sparkles size={14} />
                  <span>Enable Planning Mode (All Characters)</span>
                </button>
              )}
              {onNavigateToRoster && (
                <button
                  type="button"
                  onClick={onNavigateToRoster}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-surface-800 text-zinc-200 hover:bg-surface-700 border border-surface-700 transition-all cursor-pointer"
                >
                  Go to My Roster ({ownedCount} owned)
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Selected Boss Tactical Overview Card */}
      {selectedBoss && (
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-surface-900 via-surface-850 to-surface-900 border border-surface-700/80 p-4 sm:p-5 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0 flex-1">
            {/* Boss Portrait */}
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-surface-950 border-2 border-red-500/40 shadow-lg flex-shrink-0 flex items-center justify-center">
              {selectedBoss.imageUrl ? (
                <img
                  src={selectedBoss.imageUrl}
                  alt={selectedBoss.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Crosshair size={32} className="text-red-400" />
              )}
            </div>

            {/* Boss Info */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-red-500/20 text-red-300 border border-red-500/40">
                  Target Boss Encounter
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-black text-white mt-1 truncate">
                {selectedBoss.name}
              </h3>
              {selectedBoss.description && (
                <p className="text-xs text-zinc-400 mt-1 line-clamp-2 max-w-xl">
                  {selectedBoss.description}
                </p>
              )}

              {/* Weaknesses & Resistances */}
              <div className="flex flex-wrap items-center gap-2 mt-2.5">
                <span className="text-[11px] font-semibold text-zinc-400">Weaknesses:</span>
                {selectedBoss.weaknesses.map((w) => {
                  const elName = (w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()) as Element
                  const style = getElementStyle(elName)
                  return (
                    <span
                      key={w}
                      className="px-2 py-0.5 rounded-md text-[10px] font-bold border flex items-center gap-1"
                      style={{
                        backgroundColor: style.bg,
                        borderColor: style.border,
                        color: style.color,
                      }}
                    >
                      <span>{style.iconSymbol}</span>
                      <span>{elName}</span>
                    </span>
                  )
                })}

                {selectedBoss.resistances.length > 0 && (
                  <>
                    <span className="text-[11px] font-semibold text-zinc-500 ml-2">Resists:</span>
                    {selectedBoss.resistances.map((r) => (
                      <span
                        key={r}
                        className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-zinc-800 text-zinc-400 border border-zinc-700 capitalize"
                      >
                        {r}
                      </span>
                    ))}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Action button to clear boss target */}
          <button
            type="button"
            onClick={() => setSelectedBossId('')}
            className="self-end md:self-center px-3 py-1.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-surface-950 hover:bg-surface-800 border border-surface-700 transition-all flex items-center gap-1.5 cursor-pointer flex-shrink-0"
            title="Clear boss selection"
          >
            <X size={13} />
            <span>Clear Boss</span>
          </button>
        </section>
      )}

      {/* Methodology & Evidence Tier Transparency Banner */}
      <section className="mt-4 p-4 rounded-2xl bg-surface-900/70 border border-surface-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-400">
        <div className="flex items-start gap-3">
          <CheckCircle2 size={18} className="text-emerald-400 flex-shrink-0 mt-0.5" />
          <div>
            <strong className="text-zinc-200 block mb-0.5">
              Verified & Transparent Methodology
            </strong>
            <p className="text-[11px] text-zinc-400">
              Resonance strictly separates game mechanics from community consensus and qualitative estimates. No stats are fabricated, and weights can be inspected directly.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[10px] uppercase font-bold tracking-wider flex-shrink-0">
          <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            Mechanics
          </span>
          <span className="px-2 py-0.5 rounded bg-sky-500/10 text-sky-400 border border-sky-500/30">
            Consensus
          </span>
          <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
            Estimate
          </span>
        </div>
      </section>
    </div>
  )
}
