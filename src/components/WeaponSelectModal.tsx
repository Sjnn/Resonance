import { useState, useMemo } from 'react'
import {
  X,
  Search,
  Sword,
  Check,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import * as Dialog from '@radix-ui/react-dialog'
import type { Character, Weapon, Rarity } from '@/engine/types'
import { ImageWithFallback } from './ImageWithFallback'

interface WeaponSelectModalProps {
  character: Character
  weapons: Weapon[]
  currentWeaponId?: string
  isOpen: boolean
  onClose: () => void
  onSelectWeapon: (weaponId: string | undefined) => void
}

export function WeaponSelectModal({
  character,
  weapons,
  currentWeaponId,
  isOpen,
  onClose,
  onSelectWeapon,
}: WeaponSelectModalProps) {
  const [search, setSearch] = useState('')
  const [selectedRarity, setSelectedRarity] = useState<Rarity | 'ALL'>('ALL')

  // Filter weapons to match character's weapon type, plus search and rarity
  const filteredWeapons = useMemo(() => {
    return weapons.filter((w) => {
      // Must match character's weapon type
      if (w.type !== character.weaponType) return false

      // Search by name
      if (search.trim() && !w.name.toLowerCase().includes(search.toLowerCase().trim())) {
        return false
      }

      // Filter by rarity
      if (selectedRarity !== 'ALL' && w.rarity !== selectedRarity) {
        return false
      }

      return true
    })
  }, [weapons, character.weaponType, search, selectedRarity])

  if (!isOpen) return null

  const currentWeapon = weapons.find((w) => w.id === currentWeaponId)

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[51] flex max-h-[90vh] w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl border border-surface-700 bg-surface-900 shadow-2xl">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-surface-950 via-surface-900 to-surface-950 border-b border-surface-800 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-surface-950 border border-surface-700 flex items-center justify-center text-game-wuwa flex-shrink-0">
              <Sword size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <Dialog.Title className="text-lg sm:text-xl font-black text-white">
                  Equip Weapon
                </Dialog.Title>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-surface-800 border border-surface-700 text-zinc-300">
                  {character.weaponType}
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Assign a weapon to <strong className="text-zinc-200">{character.name}</strong>
              </p>
            </div>
          </div>

          <Dialog.Close asChild>
            <button
              className="w-9 h-9 rounded-xl bg-surface-800 hover:bg-surface-700 text-zinc-400 hover:text-white border border-surface-700 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X size={18} />
            </button>
          </Dialog.Close>
        </div>

        {/* Current Equipped Weapon Banner (if any) */}
        {currentWeapon && (
          <div className="px-5 py-3 bg-surface-950/90 border-b border-surface-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl overflow-hidden bg-surface-900 border border-surface-700 flex-shrink-0 flex items-center justify-center">
                <ImageWithFallback
                    imageUrl={currentWeapon.imageUrl}
                    remoteImageUrl={currentWeapon.remoteImageUrl}
                    fallbackImageUrl={`/images/wuwa/weapons/${currentWeapon.id}.svg`}
                    alt={currentWeapon.name}
                    className="w-full h-full object-cover"
                    fallback={<Sword size={16} className="text-zinc-400" />}
                  />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] text-zinc-400 block font-medium uppercase tracking-wider">
                  Currently Equipped
                </span>
                <strong className="text-xs text-white truncate block">
                  {currentWeapon.name}
                </strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onSelectWeapon(undefined)
                onClose()
              }}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-all flex items-center gap-1 cursor-pointer flex-shrink-0"
            >
              <RotateCcw size={12} />
              <span>Unequip</span>
            </button>
          </div>
        )}

        {/* Filters Bar */}
        <div className="p-4 bg-surface-950/50 border-b border-surface-800/80 flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${character.weaponType} weapons...`}
              className="w-full bg-surface-900 border border-surface-700 rounded-xl pl-9 pr-3.5 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-500 outline-none focus:border-game-wuwa"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            {(['ALL', 'S', 'A'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setSelectedRarity(r)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                  selectedRarity === r
                    ? r === 'S'
                      ? 'bg-amber-400/20 text-amber-300 border-amber-400/40'
                      : r === 'A'
                        ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                        : 'bg-surface-700 text-white border-surface-600'
                    : 'bg-surface-900 text-zinc-400 border-surface-800 hover:text-zinc-200'
                }`}
              >
                {r === 'ALL' ? 'All Rarities' : r === 'S' ? '5 ★' : '4 ★'}
              </button>
            ))}
          </div>
        </div>

        {/* Weapons List / Grid */}
        <div className="p-4 sm:p-5 overflow-y-auto max-h-[50vh] space-y-2">
          {filteredWeapons.length > 0 ? (
            filteredWeapons.map((weapon) => {
              const isEquipped = weapon.id === currentWeaponId
              const isS = weapon.rarity === 'S'

              return (
                <div
                  key={weapon.id}
                  className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                    isEquipped
                      ? 'bg-game-wuwa/10 border-game-wuwa/50 shadow-md'
                      : 'bg-surface-950/70 border-surface-800 hover:border-surface-700'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {/* Weapon Icon */}
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-surface-900 border border-surface-700 flex-shrink-0 flex items-center justify-center shadow-md">
                      <ImageWithFallback
                          imageUrl={weapon.imageUrl}
                          remoteImageUrl={weapon.remoteImageUrl}
                          fallbackImageUrl={`/images/wuwa/weapons/${weapon.id}.svg`}
                          alt={weapon.name}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          fallback={<Sword size={20} className="text-zinc-400" />}
                        />
                      <span
                        className={`absolute top-0.5 right-0.5 px-1 rounded text-[7px] font-black uppercase ${
                          isS ? 'bg-amber-400 text-amber-950' : 'bg-purple-500 text-white'
                        }`}
                      >
                        {isS ? '5★' : '4★'}
                      </span>
                    </div>

                    {/* Details */}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <strong className="text-xs font-bold text-white truncate">
                          {weapon.name}
                        </strong>
                        {isEquipped && (
                          <span className="px-1.5 py-px rounded text-[9px] font-bold bg-game-wuwa/20 text-game-wuwa border border-game-wuwa/40">
                            Equipped
                          </span>
                        )}
                      </div>
                      {weapon.passiveDescription && (
                        <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                          {weapon.passiveDescription}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Select button */}
                  <button
                    type="button"
                    onClick={() => {
                      onSelectWeapon(weapon.id)
                      onClose()
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer flex-shrink-0 ${
                      isEquipped
                        ? 'bg-surface-800 text-zinc-400 border border-surface-700'
                        : 'bg-game-wuwa text-surface-950 hover:bg-game-wuwa/90 shadow-sm'
                    }`}
                  >
                    {isEquipped ? (
                      <>
                        <Check size={13} strokeWidth={2.5} />
                        <span>Active</span>
                      </>
                    ) : (
                      <>
                        <Sparkles size={13} />
                        <span>Equip</span>
                      </>
                    )}
                  </button>
                </div>
              )
            })
          ) : (
            <div className="text-center py-10 text-zinc-500 text-xs">
              <Sword size={24} className="mx-auto mb-2 opacity-40" />
              <span>No {character.weaponType} weapons match your search.</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-surface-950 border-t border-surface-800 flex items-center justify-between text-[11px] text-zinc-500">
          <span>{filteredWeapons.length} compatible weapons available</span>
          <span>Verified stats via Game8 & ArabWuWa</span>
        </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
