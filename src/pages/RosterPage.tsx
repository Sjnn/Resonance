import { useState, useMemo, useRef } from 'react'
import type { ChangeEvent } from 'react'
import {
  Search,
  Filter,
  Check,
  RotateCcw,
  Sparkles,
  ShieldAlert,
} from 'lucide-react'
import type { GameAdapter } from '@/engine/GameAdapter'
import type { Character, Element, Rarity, Role } from '@/engine/types'
import { useRosterStore } from '@/store/rosterStore'
import { CharacterCard } from '@/components/CharacterCard'
import { ComingSoonPage } from '@/components/ComingSoonPage'
import { WeaponSelectModal } from '@/components/WeaponSelectModal'
import { ELEMENT_STYLES } from '@/components/elementUtils'
import { ElementIcon } from '@/components/ElementIcon'
import { ConfirmDialog } from '@/components/ConfirmDialog'

interface RosterPageProps {
  adapter: GameAdapter
  onNavigateToBuilder?: () => void
  onViewBuild?: (character: Character) => void
}

export function RosterPage({
  adapter,
  onNavigateToBuilder,
  onViewBuild,
}: RosterPageProps) {
  const activeGame = useRosterStore((state) => state.activeGame)
  const setActiveGame = useRosterStore((state) => state.setActiveGame)
  const ownedRoster = useRosterStore((state) => state.owned[activeGame] ?? {})
  const toggleOwned = useRosterStore((state) => state.toggleOwned)
  const setUnowned = useRosterStore((state) => state.setUnowned)
  const setSequences = useRosterStore((state) => state.setSequences)
  const setEquippedWeapon = useRosterStore((state) => state.setEquippedWeapon)
  const clearRoster = useRosterStore((state) => state.clearRoster)
  const exportSnapshot = useRosterStore((state) => state.exportSnapshot)
  const importSnapshot = useRosterStore((state) => state.importSnapshot)

  const [search, setSearch] = useState('')
  const [selectedElement, setSelectedElement] = useState<Element | 'ALL'>('ALL')
  const [selectedRarity, setSelectedRarity] = useState<Rarity | 'ALL'>('ALL')
  const [selectedRole, setSelectedRole] = useState<Role | 'ALL'>('ALL')
  const [ownedOnly, setOwnedOnly] = useState(false)
  const [selectedWeaponChar, setSelectedWeaponChar] = useState<Character | null>(null)
  const [isClearDialogOpen, setIsClearDialogOpen] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)
  const importInputRef = useRef<HTMLInputElement>(null)

  const characters = adapter.characters

  const ownedCount = Object.keys(ownedRoster).length
  const totalCharacters = characters.length
  const verifiedCharacters = characters.filter((char) => char.dataComplete).length

  const knownCharacterIds = useMemo(
    () => new Set(characters.map((char) => char.id)),
    [characters]
  )
  const orphanedCharacterIds = useMemo(
    () => Object.keys(ownedRoster).filter((id) => !knownCharacterIds.has(id)),
    [ownedRoster, knownCharacterIds]
  )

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

      if (selectedRarity !== 'ALL' && char.rarity !== selectedRarity) {
        return false
      }

      if (selectedRole !== 'ALL' && !char.roles.includes(selectedRole)) {
        return false
      }

      if (ownedOnly && !ownedRoster[char.id]) {
        return false
      }

      return true
    })
  }, [
    adapter.meta.status,
    characters,
    search,
    selectedElement,
    selectedRarity,
    selectedRole,
    ownedOnly,
    ownedRoster,
  ])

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
    search.trim() !== '' ||
    selectedElement !== 'ALL' ||
    selectedRarity !== 'ALL' ||
    selectedRole !== 'ALL' ||
    ownedOnly

  const resetFilters = () => {
    setSearch('')
    setSelectedElement('ALL')
    setSelectedRarity('ALL')
    setSelectedRole('ALL')
    setOwnedOnly(false)
  }

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(exportSnapshot(), null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'resonance-roster.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      const snapshot: unknown = JSON.parse(await file.text())
      importSnapshot(snapshot)
      setImportError(null)
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'Roster file could not be imported.')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-surface-700/60">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-game-wuwa tracking-wider uppercase">
            <Sparkles size={14} />
            <span>Character Collection & Inventory</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white mt-1">
            My Roster
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Track which resonators you own and their sequence / constellation levels to optimize team generation.
          </p>
        </div>

        {/* Ownership Counter Pill & Builder CTA */}
        <div className="flex items-center gap-3">
          <div className="px-3.5 py-1.5 rounded-xl bg-surface-900 border border-surface-700 text-xs font-semibold text-zinc-300">
            Owned: <strong className="text-game-wuwa">{ownedCount}</strong> / {totalCharacters}
            <span className="text-zinc-500"> · Verified: {verifiedCharacters}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-surface-700 text-zinc-300 hover:bg-surface-800 hover:text-white cursor-pointer"
            >
              Export
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-surface-700 text-zinc-300 hover:bg-surface-800 hover:text-white cursor-pointer"
            >
              Import
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImport}
              className="hidden"
            />
            {onNavigateToBuilder && (
              <button
                type="button"
                onClick={onNavigateToBuilder}
                className="px-4 py-1.5 rounded-xl text-xs font-bold bg-game-wuwa text-surface-950 hover:bg-game-wuwa/90 transition-colors shadow-md cursor-pointer"
              >
                Build Teams
              </button>
            )}
          </div>
        </div>
      </div>

      {importError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {importError}
        </div>
      )}

      {orphanedCharacterIds.length > 0 && (
        <div
          role="status"
          data-testid="orphaned-roster-notice"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200"
        >
          <div className="flex items-start gap-2 min-w-0">
            <ShieldAlert size={15} className="text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="min-w-0">
              <strong className="font-semibold text-amber-100">
                {orphanedCharacterIds.length} saved roster{' '}
                {orphanedCharacterIds.length === 1 ? 'entry is' : 'entries are'} not in the current dataset
              </strong>
              <p className="text-[11px] text-amber-200/80 mt-0.5 break-words">
                Kept automatically to protect your saved data:{' '}
                <span className="font-mono">
                  {orphanedCharacterIds.slice(0, 5).join(', ')}
                  {orphanedCharacterIds.length > 5 ? ` (+${orphanedCharacterIds.length - 5} more)` : ''}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              for (const id of orphanedCharacterIds) {
                setUnowned(activeGame, id)
              }
            }}
            className="px-3 py-1.5 rounded-lg text-[11px] font-semibold border border-amber-400/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-100 transition-colors cursor-pointer flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
          >
            Remove obsolete entries
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <section className="bg-surface-800/90 rounded-2xl border border-surface-700/80 p-4 shadow-lg flex flex-col gap-3.5">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              type="text"
              data-search-input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by resonator name or weapon type..."
              className="w-full bg-surface-950 border border-surface-700 rounded-xl pl-9 pr-4 py-2 text-xs text-zinc-200 placeholder:text-zinc-500 outline-none focus:border-game-wuwa"
            />
          </div>

          <button
            type="button"
            onClick={() => setOwnedOnly(!ownedOnly)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors w-full sm:w-auto justify-center cursor-pointer ${
              ownedOnly
                ? 'bg-game-wuwa/20 text-game-wuwa border-game-wuwa/40'
                : 'bg-surface-950 text-zinc-400 border-surface-700 hover:text-white'
            }`}
          >
            <Check size={14} className={ownedOnly ? 'text-game-wuwa' : 'opacity-40'} />
            <span>Owned Only</span>
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-3 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-white bg-surface-950 border border-surface-700 flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Reset all filters"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-surface-700/60">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-zinc-400 mr-1">
            <Filter size={12} />
            <span>Filters:</span>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setSelectedElement('ALL')}
              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                selectedElement === 'ALL'
                  ? 'bg-surface-600 text-white border-surface-500'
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
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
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

          <div className="flex items-center gap-1">
            {(['S', 'A'] as const).map((rarity) => {
              const isSelected = selectedRarity === rarity
              return (
                <button
                  key={rarity}
                  type="button"
                  onClick={() => setSelectedRarity(isSelected ? 'ALL' : rarity)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                    isSelected
                      ? rarity === 'S'
                        ? 'bg-amber-400/20 text-amber-300 border-amber-400/50'
                        : 'bg-purple-500/20 text-purple-300 border-purple-500/50'
                      : 'bg-surface-950/80 text-zinc-400 border-surface-800 hover:text-white'
                  }`}
                >
                  {rarity}-Rank
                </button>
              )
            })}
          </div>

          <div className="h-4 w-[1px] bg-surface-700 mx-1 hidden sm:block" />

          <div className="flex flex-wrap items-center gap-1">
            {rolesList.map((role) => {
              const isSelected = selectedRole === role.id
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setSelectedRole(isSelected ? 'ALL' : role.id)}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-medium border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-game-wuwa/20 text-game-wuwa border-game-wuwa/40'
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

      {/* Grid of Characters */}
      {filteredCharacters.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filteredCharacters.map((char) => {
            const entry = ownedRoster[char.id]
            const isOwned = !!entry
            const sequences = entry?.sequences ?? 0
            const equippedWeapon = entry?.weaponId
              ? adapter.weapons.find((w) => w.id === entry.weaponId)
              : undefined

            return (
              <CharacterCard
                key={char.id}
                character={char}
                isOwned={isOwned}
                sequences={sequences}
                equippedWeapon={equippedWeapon}
                equippedWeaponId={entry?.weaponId}
                onToggleOwned={() => toggleOwned(activeGame, char.id)}
                onChangeSequences={(seq) => setSequences(activeGame, char.id, seq)}
                onViewBuild={onViewBuild ? () => onViewBuild(char) : undefined}
                onEquipWeapon={() => setSelectedWeaponChar(char)}
              />
            )
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center p-12 rounded-2xl bg-surface-900/60 border border-dashed border-surface-700 text-center">
          <ShieldAlert size={28} className="text-zinc-500 mb-2" />
          <h3 className="font-bold text-sm text-zinc-300">No Resonators Found</h3>
          <p className="text-xs text-zinc-500 mt-1 max-w-sm">
            No characters matched your current filter criteria. Try clearing search keywords or resetting filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 px-3 py-1.5 rounded-xl text-xs font-semibold bg-surface-800 text-zinc-300 hover:bg-surface-700 border border-surface-700 transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* Footer Controls */}
      <div className="flex items-center justify-between text-xs text-zinc-500 pt-4 border-t border-surface-800">
        <span>
          Showing {filteredCharacters.length} of {totalCharacters} resonators ({verifiedCharacters} verified)
        </span>
        {ownedCount > 0 && (
          <button
            type="button"
            onClick={() => setIsClearDialogOpen(true)}
            className="text-zinc-500 hover:text-rose-400 text-[11px] underline cursor-pointer"
          >
            Clear Roster Data
          </button>
        )}
      </div>

      {/* Weapon Selection Modal */}
      {selectedWeaponChar && (
        <WeaponSelectModal
          character={selectedWeaponChar}
          weapons={adapter.weapons}
          currentWeaponId={ownedRoster[selectedWeaponChar.id]?.weaponId}
          isOpen={true}
          onClose={() => setSelectedWeaponChar(null)}
          onSelectWeapon={(weaponId) => {
            setEquippedWeapon(activeGame, selectedWeaponChar.id, weaponId)
          }}
        />
      )}

      <ConfirmDialog
        isOpen={isClearDialogOpen}
        title="Clear roster data?"
        description={`This removes all owned characters, sequences, and equipped weapons for ${activeGame}. This cannot be undone.`}
        confirmLabel="Clear roster"
        onCancel={() => setIsClearDialogOpen(false)}
        onConfirm={() => {
          clearRoster(activeGame)
          setIsClearDialogOpen(false)
        }}
      />
    </div>
  )
}
