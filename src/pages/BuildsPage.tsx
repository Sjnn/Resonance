import { useState, useMemo } from 'react'
import {
  BookOpen,
  Search,
  Filter,
  Sword,
  Shield,
  Sparkles,
  RotateCcw,
} from 'lucide-react'
import type { GameAdapter } from '@/engine/GameAdapter'
import type { Character, Element, Role } from '@/engine/types'
import { useRosterStore } from '@/store/rosterStore'
import { useDataStore } from '@/store/dataStore'
import { ComingSoonPage } from '@/components/ComingSoonPage'
import { ELEMENT_STYLES, getElementStyle } from '@/components/elementUtils'
import { ElementIcon } from '@/components/ElementIcon'
import { ImageWithFallback } from '@/components/ImageWithFallback'
import { ProceduralAvatar } from '@/components/ProceduralAvatar'
import { wuwaAdapter } from '@/engine/adapters/wuwa'

interface BuildsPageProps {
  adapter: GameAdapter
  onSelectCharacterBuild: (character: Character) => void
}

export function BuildsPage({
  adapter,
  onSelectCharacterBuild,
}: BuildsPageProps) {
  const setActiveGame = useRosterStore((state) => state.setActiveGame)

  const [search, setSearch] = useState('')
  const [selectedElement, setSelectedElement] = useState<Element | 'ALL'>('ALL')
  const [selectedRole, setSelectedRole] = useState<Role | 'ALL'>('ALL')

  const storeCharacters = useDataStore((state) => state.dataset.characters)
  const storeBuilds = useDataStore((state) => state.dataset.builds)
  const characters = adapter.meta.id === 'wuwa' && storeCharacters.length > 0 ? storeCharacters : adapter.characters
  const builds =
    adapter.builds !== wuwaAdapter.builds
      ? adapter.builds ?? {}
      : storeBuilds && Object.keys(storeBuilds).length > 0
        ? storeBuilds
        : adapter.builds ?? {}

  const filteredCharacters = useMemo(() => {
    if (adapter.meta.status !== 'ACTIVE') return []

    return characters.filter((char) => {
      if (
        search.trim() &&
        !char.name.toLowerCase().includes(search.toLowerCase().trim()) &&
        !char.weaponType.toLowerCase().includes(search.toLowerCase().trim())
      ) {
        return false
      }

      if (selectedElement !== 'ALL' && char.element !== selectedElement) {
        return false
      }

      if (selectedRole !== 'ALL' && !char.roles.includes(selectedRole)) {
        return false
      }

      return true
    })
  }, [adapter.meta.status, characters, search, selectedElement, selectedRole])

  if (adapter.meta.status !== 'ACTIVE') {
    return (
      <ComingSoonPage
        meta={adapter.meta}
        onSelectGame={(id) => setActiveGame(id)}
      />
    )
  }

  const elementsList = Object.keys(ELEMENT_STYLES) as Element[]
  const rolesList: { id: Role; label: string }[] = [
    { id: 'main-dps', label: 'Main DPS' },
    { id: 'sub-dps', label: 'Sub DPS' },
    { id: 'buffer', label: 'Buffer' },
    { id: 'sustain', label: 'Sustain' },
  ]

  const hasActiveFilters =
    search.trim() !== '' || selectedElement !== 'ALL' || selectedRole !== 'ALL'

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-surface-700/60">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-game-wuwa tracking-wider uppercase">
            <BookOpen size={14} />
            <span>Owner Curated Guides</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white mt-1">
            Character Builds & Combat Rotations
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Verified weapon rankings, Echo Sonata recommendations, 4-3-3-1-1 stat priorities, and step-by-step rotation guides.
          </p>
        </div>

        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-surface-900 border border-surface-700 text-xs font-semibold text-zinc-300">
          <span>Verified Guides:</span>
          <strong className="text-game-wuwa">{Object.keys(builds).length}</strong>
          <span className="text-zinc-500">/ {characters.length}</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <section className="bg-surface-800/90 rounded-2xl border border-surface-700/80 p-4 shadow-lg backdrop-blur-xl flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          {/* Search */}
          <div className="relative w-full sm:w-80">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by resonator name or weapon..."
              className="w-full bg-surface-950/80 border border-surface-700/80 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-game-wuwa transition-colors"
            />
          </div>

          {/* Active filter count / reset */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('')
                setSelectedElement('ALL')
                setSelectedRole('ALL')
              }}
              className="text-xs text-zinc-400 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer self-end sm:self-auto"
            >
              <RotateCcw size={12} />
              <span>Reset filters</span>
            </button>
          )}
        </div>

        {/* Filter chips */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-surface-700/50">
          <div className="flex items-center gap-1 text-[11px] font-bold text-zinc-400 uppercase tracking-wider mr-1">
            <Filter size={12} />
            <span>Filters:</span>
          </div>

          {/* Element chips */}
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setSelectedElement('ALL')}
              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                selectedElement === 'ALL'
                  ? 'bg-surface-600 text-white border-surface-500 shadow-sm'
                  : 'bg-surface-950/80 text-zinc-400 border-surface-800 hover:text-zinc-200'
              }`}
            >
              All Elements
            </button>
            {elementsList.map((el) => {
              const elStyle = ELEMENT_STYLES[el]
              const isSelected = selectedElement === el
              return (
                <button
                  key={el}
                  type="button"
                  onClick={() => setSelectedElement(isSelected ? 'ALL' : el)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                    isSelected
                      ? 'shadow-sm'
                      : 'bg-surface-950/80 opacity-70 hover:opacity-100'
                  }`}
                  style={{
                    backgroundColor: isSelected ? elStyle.bg : undefined,
                    borderColor: isSelected ? elStyle.border : undefined,
                    color: elStyle.color,
                  }}
                >
                  <ElementIcon element={el} size={18} /> {el}
                </button>
              )
            })}
          </div>

          <div className="h-4 w-[1px] bg-surface-700 mx-1 hidden sm:block" />

          {/* Role chips */}
          <div className="flex flex-wrap items-center gap-1">
            {rolesList.map((role) => {
              const isSelected = selectedRole === role.id
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setSelectedRole(isSelected ? 'ALL' : role.id)}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-medium border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-game-wuwa/20 text-game-wuwa border-game-wuwa/40 shadow-sm'
                      : 'bg-surface-950/80 text-zinc-400 border-surface-800 hover:text-white'
                  }`}
                >
                  {role.label}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* Builds Grid */}
      {filteredCharacters.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCharacters.map((char) => {
            const build = builds[char.id]
            const elementStyle = getElementStyle(char.element)
            const isS = char.rarity === 'S'

            return (
              <div
                key={char.id}
                className="p-4 rounded-2xl bg-surface-800/90 border border-surface-700/80 flex flex-col justify-between gap-3 hover:border-surface-600 transition-colors shadow-md group backdrop-blur-xl"
              >
                <div>
                  {/* Header */}
                  <div className="flex items-center gap-3 pb-3 border-b border-surface-700/60">
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-surface-950 border border-surface-700 flex-shrink-0 flex items-center justify-center shadow-inner">
                      <ImageWithFallback
                        imageUrl={char.imageUrl}
                        fallbackImageUrl={`/images/wuwa/characters/${char.id}.svg`}
                        entityIdOrSlug={char.id}
                        alt={char.name}
                        className="w-full h-full object-cover"
                        fallback={(
                          <ProceduralAvatar
                            name={char.name}
                            element={char.element}
                            rarity={char.rarity}
                            size="sm"
                            showLabel={false}
                          />
                        )}
                      />
                      <span
                        className={`absolute top-0.5 right-0.5 px-1 rounded text-[7px] font-black uppercase shadow-sm ${
                          isS ? 'bg-amber-400 text-amber-950' : 'bg-purple-500 text-white'
                        }`}
                      >
                        {char.rarity}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-sm text-zinc-100 truncate group-hover:text-white transition-colors">
                          {char.name}
                        </h3>
                        <span
                          className="inline-flex items-center gap-1 px-1.5 py-px rounded text-[9px] font-bold border"
                          style={{
                            backgroundColor: elementStyle.bg,
                            borderColor: elementStyle.border,
                            color: elementStyle.color,
                          }}
                        >
                          <ElementIcon element={char.element} size={16} />
                          <span>{char.element}</span>
                        </span>
                      </div>
                      <span className="text-[11px] text-zinc-400 block truncate mt-0.5">
                        {char.roles.join(' · ').replace(/-/g, ' ')}
                      </span>
                    </div>
                  </div>

                  {/* Build Summary Preview */}
                  {build ? (
                    <div className="mt-3 space-y-2 text-xs">
                      <div className="flex items-start gap-2 text-[11px]">
                        <Sword size={13} className="text-game-wuwa flex-shrink-0 mt-0.5" />
                        <div className="min-w-0 truncate">
                          <strong className="text-zinc-300">Weapon: </strong>
                          <span className="text-zinc-400">
                            {build.bestWeapons[0]?.name ?? 'Data not available yet'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-start gap-2 text-[11px]">
                        <Shield size={13} className="text-sky-400 flex-shrink-0 mt-0.5" />
                        <div className="min-w-0 truncate">
                          <strong className="text-zinc-300">Echo Set: </strong>
                          <span className="text-zinc-400">
                            {build.bestEchoSets[0]?.setName ?? 'Data not available yet'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-start gap-2 text-[11px]">
                        <Sparkles size={13} className="text-yellow-400 flex-shrink-0 mt-0.5" />
                        <div className="min-w-0 truncate">
                          <strong className="text-zinc-300">Main Echo: </strong>
                          <span className="text-zinc-400">
                            {build.bestEchoSets[0]?.mainEchoSkill?.split('(')[0]?.trim() ?? 'Data not available yet'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 p-3 rounded-xl bg-surface-950/60 border border-surface-800 text-center">
                      <p className="text-xs text-zinc-500 font-medium">Guide not available yet</p>
                    </div>
                  )}
                </div>

                {/* Action Button */}
                <button
                  type="button"
                  onClick={() => onSelectCharacterBuild(char)}
                  className="w-full py-2 px-3 rounded-xl text-xs font-bold bg-surface-950 hover:bg-game-wuwa hover:text-surface-950 text-zinc-200 border border-surface-700 hover:border-game-wuwa transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <BookOpen size={13} />
                  <span>View Full Build & Rotation</span>
                </button>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center p-12 rounded-2xl bg-surface-900/60 border border-dashed border-surface-700 text-center">
          <BookOpen size={28} className="text-zinc-500 mb-2" />
          <h3 className="font-bold text-sm text-zinc-300">No Build Guides Found</h3>
          <p className="text-xs text-zinc-500 mt-1 max-w-sm">
            No resonators matched your current search or filter criteria.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('')
                setSelectedElement('ALL')
                setSelectedRole('ALL')
              }}
              className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-surface-800 hover:bg-surface-700 text-zinc-200 border border-surface-600 transition-colors cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>Reset filters</span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}
