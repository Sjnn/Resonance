import { useState, useMemo } from 'react'
import {
  Crosshair,
  ShieldAlert,
  Sparkles,
  Swords,
  ChevronRight,
  Info,
  CheckCircle2,
  ExternalLink,
  Search,
  RotateCcw,
} from 'lucide-react'
import type { GameAdapter } from '@/engine/GameAdapter'
import { wuwaAdapter } from '@/engine/adapters/wuwa'
import type { Boss, Character, Element } from '@/engine/types'
import { useRosterStore } from '@/store/rosterStore'
import { useDataStore } from '@/store/dataStore'
import { TeamCard } from '@/components/TeamCard'
import { ComingSoonPage } from '@/components/ComingSoonPage'
import { ImageWithFallback } from '@/components/ImageWithFallback'
import { getElementStyle } from '@/components/elementUtils'
import { ElementIcon } from '@/components/ElementIcon'
import { ProceduralBossAvatar } from '@/components/ProceduralBossAvatar'

interface BossPageProps {
  adapter: GameAdapter
  onNavigateToBuilderWithBoss?: (bossId: string) => void
  onViewBuild?: (character: Character) => void
}

export function BossPage({
  adapter,
  onNavigateToBuilderWithBoss,
  onViewBuild,
}: BossPageProps) {
  const activeGame = useRosterStore((state) => state.activeGame)
  const setActiveGame = useRosterStore((state) => state.setActiveGame)
  const ownedMap = useRosterStore((state) => state.owned[activeGame] ?? {})
  const toggleOwned = useRosterStore((state) => state.toggleOwned)

  const ownedIds = useMemo(() => new Set(Object.keys(ownedMap)), [ownedMap])

  const storeBosses = useDataStore((state) => state.dataset.bosses)
  const storeCharacters = useDataStore((state) => state.dataset.characters)
  const bosses =
    adapter.bosses !== wuwaAdapter.bosses
      ? adapter.bosses
      : storeBosses.length > 0
        ? storeBosses
        : adapter.bosses
  const characters =
    adapter.characters !== wuwaAdapter.characters
      ? adapter.characters
      : storeCharacters.length > 0
        ? storeCharacters
        : adapter.characters

  const activeAdapter = useMemo(() => {
    if (adapter.meta.id === 'wuwa') {
      return {
        ...adapter,
        characters,
        bosses,
      }
    }
    return adapter
  }, [adapter, characters, bosses])

  const [searchQuery, setSearchQuery] = useState<string>('')
  const [selectedBossId, setSelectedBossId] = useState<string>(
    bosses[0]?.id ?? ''
  )
  const [planningMode, setPlanningMode] = useState<boolean>(false)

  const filteredBosses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return bosses
    return bosses.filter((b) => b.name.toLowerCase().includes(q))
  }, [bosses, searchQuery])

  const selectedBoss: Boss | undefined =
    bosses.find((b) => b.id === selectedBossId) ?? filteredBosses[0] ?? bosses[0]

  const bossElement = selectedBoss?.weaknesses
    ?.map((weakness) => weakness.charAt(0).toUpperCase() + weakness.slice(1))
    .find((weakness): weakness is Element =>
      ['Aero', 'Glacio', 'Electro', 'Fusion', 'Havoc', 'Spectro'].includes(weakness)
    )

  const counterResult = useMemo(() => {
    if (!selectedBoss || activeAdapter.meta.status !== 'ACTIVE') {
      return { teams: [], warnings: [], excludedModules: [] }
    }

    return activeAdapter.generateTeams({
      game: activeGame,
      teamCount: 1,
      allowOverlap: false,
      planningMode,
      bossId: selectedBoss.id,
      ownedCharacterIds: ownedIds,
    })
  }, [activeAdapter, activeGame, selectedBoss, planningMode, ownedIds])

  if (adapter.meta.status !== 'ACTIVE') {
    return (
      <ComingSoonPage
        meta={adapter.meta}
        onSelectGame={(id) => setActiveGame(id)}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-surface-700/60">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-game-wuwa tracking-wider uppercase">
            <Crosshair size={14} />
            <span>Endgame Encounter Intelligence</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white mt-1">
            Boss Encounters & Counter-Teams
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Analyze boss mechanics, elemental vulnerabilities, and generate counter-lineups tailored to specific Tower of Adversity encounters.
          </p>
        </div>

        {/* Planning Mode toggle */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlanningMode(!planningMode)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-2 transition-all cursor-pointer shadow-sm ${
              planningMode
                ? 'bg-game-wuwa/20 text-game-wuwa border-game-wuwa/40 shadow-sm'
                : 'bg-surface-900 border-surface-700 text-zinc-300 hover:border-surface-600'
            }`}
          >
            <Sparkles size={13} />
            <span>{planningMode ? 'Planning Mode (All Resonators)' : 'Using Owned Roster'}</span>
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Boss Selection List (Left Column) */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <Swords size={14} />
              <span>Endgame Boss Directory ({filteredBosses.length})</span>
            </div>
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search bosses (e.g., Crownless, Jue, Hecate)..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-900/90 border border-surface-700/80 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-game-wuwa/60"
            />
          </div>

          <div className="flex flex-col gap-2.5 max-h-[68vh] overflow-y-auto pr-1">
            {filteredBosses.length > 0 ? (
              filteredBosses.map((boss) => {
                const isSelected = boss.id === selectedBoss?.id
                const weaknesses = Array.isArray(boss.weaknesses) ? boss.weaknesses : []
                const resistances = Array.isArray(boss.resistances) ? boss.resistances : []
                const firstWeakness = weaknesses[0]
                  ? (weaknesses[0].charAt(0).toUpperCase() + weaknesses[0].slice(1) as Element)
                  : undefined

                return (
                  <button
                    key={boss.id}
                    onClick={() => setSelectedBossId(boss.id)}
                    className={`group p-3.5 rounded-2xl border text-left transition-colors duration-200 cursor-pointer flex items-center gap-3.5 ${
                      isSelected
                        ? 'bg-surface-800 border-game-wuwa shadow-lg ring-1 ring-game-wuwa/30'
                        : 'bg-surface-900/80 border-surface-700/70 hover:border-surface-600 hover:bg-surface-850'
                    }`}
                  >
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-surface-950 border border-surface-700 flex-shrink-0 flex items-center justify-center shadow-inner">
                      <ImageWithFallback
                        imageUrl={boss.imageUrl}
                        fallbackImageUrl={`/images/wuwa/bosses/${boss.id}.svg`}
                        entityIdOrSlug={boss.id}
                        alt={boss.name}
                        className="w-full h-full object-cover"
                        fallback={(
                          <ProceduralBossAvatar
                            name={boss.name}
                            element={firstWeakness}
                            size="sm"
                          />
                        )}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-bold text-sm text-zinc-100 flex items-center gap-2 group-hover:text-white transition-colors truncate">
                          <span className="truncate">{boss.name}</span>
                          {isSelected && (
                            <span className="w-1.5 h-1.5 rounded-full bg-game-wuwa flex-shrink-0" />
                          )}
                        </h3>
                        <ChevronRight
                          size={15}
                          className={isSelected ? 'text-game-wuwa flex-shrink-0' : 'text-zinc-600 group-hover:text-zinc-400 flex-shrink-0'}
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                        <span className="text-[10px] font-bold text-zinc-500 uppercase mr-0.5">
                          Weak:
                        </span>
                        {weaknesses.length > 0 ? (
                          weaknesses.map((w) => {
                            const elStyle = getElementStyle(w.charAt(0).toUpperCase() + w.slice(1) as Element)
                            return (
                              <span
                                key={w}
                                className="inline-flex items-center gap-1 px-1.5 py-px rounded text-[9px] font-bold border"
                                style={{
                                  backgroundColor: elStyle.bg,
                                  borderColor: elStyle.border,
                                  color: elStyle.color,
                                }}
                              >
                                <ElementIcon element={w.charAt(0).toUpperCase() + w.slice(1)} size={16} /> {w}
                              </span>
                            )
                          })
                        ) : (
                          <span className="text-[10px] text-zinc-500">Data not available yet</span>
                        )}

                        {resistances.length > 0 && (
                          <>
                            <span className="text-[10px] font-bold text-zinc-500 uppercase ml-1.5 mr-0.5">
                              Resist:
                            </span>
                            {resistances.map((r) => (
                              <span
                                key={r}
                                className="px-1.5 py-px rounded text-[9px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/30 uppercase"
                              >
                                ✕ {r}
                              </span>
                            ))}
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                )
              })
            ) : (
              <div className="flex flex-col items-center justify-center p-8 rounded-2xl bg-surface-900/60 border border-dashed border-surface-700 text-center">
                <Swords size={24} className="text-zinc-500 mb-2" />
                <h3 className="font-bold text-sm text-zinc-300">No Bosses Found</h3>
                <p className="text-xs text-zinc-500 mt-1">
                  No bosses matched &ldquo;{searchQuery.trim()}&rdquo;.
                </p>
                {searchQuery.trim() !== '' && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-surface-800 hover:bg-surface-700 text-zinc-200 border border-surface-600 transition-colors cursor-pointer"
                  >
                    <RotateCcw size={12} />
                    <span>Clear search</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Selected Boss Encounter Brief & Counter-Team (Right Column) */}
        {selectedBoss ? (
          <div className="lg:col-span-7 flex flex-col gap-5 lg:sticky lg:top-6">
            <div className="p-5 rounded-2xl bg-surface-800/90 border border-surface-700/80 shadow-xl flex flex-col gap-4 backdrop-blur-xl">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-surface-700/60">
                <div className="flex items-start gap-4 min-w-0 flex-1">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-surface-950 border-2 border-red-500/30 flex-shrink-0 flex items-center justify-center shadow-lg">
                    <ImageWithFallback
                      imageUrl={selectedBoss.imageUrl}
                      fallbackImageUrl={`/images/wuwa/bosses/${selectedBoss.id}.svg`}
                      entityIdOrSlug={selectedBoss.id}
                      alt={selectedBoss.name}
                      className="w-full h-full object-cover"
                      fallback={(
                        <ProceduralBossAvatar
                          name={selectedBoss.name}
                          element={bossElement}
                          size="md"
                        />
                      )}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl sm:text-2xl font-black text-white">
                        {selectedBoss.name}
                      </h2>
                      {selectedBoss.element && (() => {
                        const elStyle = getElementStyle(selectedBoss.element)
                        return (
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border"
                            style={{
                              backgroundColor: elStyle.bg,
                              borderColor: elStyle.border,
                              color: elStyle.color,
                            }}
                          >
                            <ElementIcon element={selectedBoss.element} size={14} />
                            <span>{selectedBoss.element}</span>
                          </span>
                        )
                      })()}
                      {typeof selectedBoss.cost === 'number' && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-surface-700 border border-surface-600 text-zinc-300">
                          Cost {selectedBoss.cost}
                        </span>
                      )}
                    </div>
                    {selectedBoss.location && (
                      <p className="text-[11px] text-zinc-400 mt-1">
                        Location: <span className="text-zinc-300">{selectedBoss.location}</span>
                      </p>
                    )}
                    <p className="text-xs text-zinc-400 mt-1 max-w-xl leading-relaxed">
                      {(selectedBoss.description || 'Data not available yet')
                        .replace(/<[^>]+>/g, '')}
                    </p>
                  </div>
                </div>

                {onNavigateToBuilderWithBoss && (
                  <button
                    onClick={() => onNavigateToBuilderWithBoss(selectedBoss.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-game-wuwa/20 text-game-wuwa hover:bg-game-wuwa/30 border border-game-wuwa/40 transition-colors cursor-pointer"
                  >
                    <span>Open in Optimizer</span>
                    <ExternalLink size={13} />
                  </button>
                )}
              </div>

              <div className="p-4 rounded-xl bg-surface-950/80 border border-surface-800 space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                  <Info size={13} className="text-sky-400" />
                  <span>Tactical Strategy & Encounter Mechanics</span>
                </div>
                {Array.isArray(selectedBoss.tactics) && selectedBoss.tactics.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-zinc-300 list-disc list-inside">
                    {selectedBoss.tactics.map((tip, i) => (
                      <li key={i} className="leading-snug pl-0.5">
                        <span className="text-zinc-300">{tip}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-zinc-500">Data not available yet</p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-400" />
                  <h3 className="font-bold text-base text-white">
                    Recommended Counter-Lineup
                  </h3>
                </div>
                <span className="text-xs text-zinc-400">
                  {Array.isArray(selectedBoss.weaknesses) && selectedBoss.weaknesses.length > 0
                    ? `Optimized for ${selectedBoss.name} weaknesses`
                    : 'Weakness data not available yet'}
                </span>
              </div>

              {counterResult.teams.length > 0 ? (
                <TeamCard
                  teamResult={counterResult.teams[0]}
                  ownedIds={ownedIds}
                  onToggleOwned={(id) => toggleOwned(activeGame, id)}
                  onViewBuild={onViewBuild}
                />
              ) : (
                <div className="p-8 rounded-2xl bg-surface-900/60 border border-dashed border-surface-700 text-center">
                  <ShieldAlert size={28} className="mx-auto text-zinc-500 mb-2" />
                  <h4 className="font-bold text-sm text-zinc-300">
                    No Counter-Team Available
                  </h4>
                  <p className="text-xs text-zinc-500 max-w-md mx-auto mt-1 mb-4">
                    Your owned roster does not have enough characters meeting role minimums to fight this boss. Turn on Planning Mode to test all database resonators.
                  </p>
                  <button
                    onClick={() => setPlanningMode(true)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-game-wuwa text-surface-950 hover:bg-game-wuwa/90 transition-all cursor-pointer"
                  >
                    Enable Planning Mode
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}