import { Check, Plus, Minus, BookOpen, Sword, ShieldAlert } from 'lucide-react'
import type { Character, Weapon } from '@/engine/types'
import { getElementStyle } from './elementUtils'
import { ImageWithFallback } from './ImageWithFallback'

interface CharacterCardProps {
  character: Character
  isOwned?: boolean
  sequences?: number
  equippedWeapon?: Weapon
  compact?: boolean
  onToggleOwned?: () => void
  onChangeSequences?: (next: number) => void
  onViewBuild?: () => void
  onEquipWeapon?: () => void
}

export function CharacterCard({
  character,
  isOwned = false,
  sequences = 0,
  equippedWeapon,
  compact = false,
  onToggleOwned,
  onChangeSequences,
  onViewBuild,
  onEquipWeapon,
}: CharacterCardProps) {
  const elementStyle = getElementStyle(character.element)
  const isS = character.rarity === 'S'

  if (compact) {
    return (
      <div
        className={`relative flex items-center gap-3 p-2.5 rounded-xl border transition-all duration-200 overflow-hidden ${
          isOwned
            ? 'bg-surface-800/90 border-surface-600 hover:border-surface-500'
            : 'bg-surface-900/60 border-surface-700/60 opacity-85'
        }`}
        style={{
          boxShadow: isS
            ? '0 0 14px rgba(251, 191, 36, 0.08)'
            : '0 0 14px rgba(168, 85, 247, 0.08)',
        }}
      >
        {/* Element tint bar on left edge */}
        <div
          className="absolute left-0 top-0 bottom-0 w-1"
          style={{ backgroundColor: elementStyle.color }}
        />

        {/* Thumbnail / Avatar */}
        <div className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-surface-950 border border-surface-700 flex items-center justify-center">
          <ImageWithFallback
            imageUrl={character.imageUrl}
            remoteImageUrl={character.remoteImageUrl}
            fallbackImageUrl={`/images/wuwa/characters/${character.id}.svg`}
            alt={character.name}
            className="w-full h-full object-cover"
            loading="lazy"
            fallback={(
              <div
              className="w-full h-full flex flex-col items-center justify-center font-bold text-sm"
              style={{
                background: `radial-gradient(circle at 50% 40%, ${elementStyle.bg}, rgba(10,10,15,0.95))`,
                color: elementStyle.color,
              }}
            >
              <span>{character.name.charAt(0)}</span>
              <span className="text-[9px] opacity-70">{elementStyle.iconSymbol}</span>
            </div>
            )}
          />

          {/* Rarity pip */}
          <span
            className={`absolute top-0.5 right-0.5 px-1 py-px text-[8px] font-black rounded ${
              isS ? 'bg-amber-400/90 text-amber-950' : 'bg-purple-500/90 text-white'
            }`}
          >
            {character.rarity}
          </span>
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0 pr-1">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-xs text-zinc-100 truncate">
              {character.name}
            </span>
            {isOwned && sequences > 0 && (
              <span className="px-1 py-px rounded text-[9px] font-bold bg-game-wuwa/20 text-game-wuwa border border-game-wuwa/30">
                S{sequences}
              </span>
            )}
            {!character.dataComplete && (
              <span className="px-1 py-px rounded text-[9px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                Unverified data
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 mt-0.5 text-[10px]">
            <span
              className="font-medium"
              style={{ color: elementStyle.color }}
            >
              {character.element}
            </span>
            <span className="text-zinc-600">•</span>
            <span className="text-zinc-400 capitalize">
              {character.roles[0]?.replace('-', ' ')}
            </span>
          </div>
        </div>

        {/* Optional View Build button */}
        {onViewBuild && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onViewBuild()
            }}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white bg-surface-900 hover:bg-surface-700 border border-surface-700 transition-colors flex-shrink-0 cursor-pointer"
            title="View Build & Rotation Guide"
            aria-label={`View ${character.name} build`}
          >
            <BookOpen size={13} />
          </button>
        )}

        {/* Equipped weapon thumbnail in compact view if present */}
        {equippedWeapon && (
          <div
            className="w-7 h-7 rounded-lg overflow-hidden bg-surface-950 border border-surface-700 flex items-center justify-center flex-shrink-0"
            title={`Equipped: ${equippedWeapon.name}`}
          >
            <ImageWithFallback
                imageUrl={equippedWeapon.imageUrl}
                remoteImageUrl={equippedWeapon.remoteImageUrl}
                fallbackImageUrl={`/images/wuwa/weapons/${equippedWeapon.id}.svg`}
                alt={equippedWeapon.name}
                className="w-full h-full object-cover"
                fallback={<Sword size={12} className="text-zinc-400" />}
              />
          </div>

        )}
      </div>
    )
  }

  return (
    <div
      className={`group relative flex flex-col rounded-2xl border transition-all duration-200 overflow-hidden ${
        isOwned
          ? 'bg-gradient-to-b from-surface-800 to-surface-900 border-surface-600 shadow-lg'
          : 'bg-surface-900/60 border-surface-700/60 hover:border-surface-600'
      }`}
      style={{
        boxShadow: isOwned
          ? isS
            ? '0 4px 20px rgba(251, 191, 36, 0.08)'
            : '0 4px 20px rgba(168, 85, 247, 0.08)'
          : undefined,
      }}
    >
      {/* Top Banner with Element & Rarity */}
      <div className="relative h-44 w-full bg-surface-950 overflow-hidden flex items-center justify-center">
        <ImageWithFallback
            imageUrl={character.imageUrl}
            remoteImageUrl={character.remoteImageUrl}
            fallbackImageUrl={`/images/wuwa/characters/${character.id}.svg`}
            alt={character.name}
            className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
              isOwned ? '' : 'grayscale-[40%] contrast-90'
            }`}
            loading="lazy"
            fallback={(
          <div
            className="w-full h-full flex flex-col items-center justify-center text-center p-4"
            style={{
              background: `radial-gradient(circle at 50% 30%, ${elementStyle.bg}, rgba(13, 13, 20, 0.98))`,
            }}
          >
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black mb-2 shadow-inner border"
              style={{
                backgroundColor: 'rgba(20,20,30,0.8)',
                borderColor: elementStyle.border,
                color: elementStyle.color,
              }}
            >
              {character.name.charAt(0)}
            </div>
            <span
              className="text-xs font-semibold tracking-wider uppercase"
              style={{ color: elementStyle.color }}
            >
              {elementStyle.iconSymbol} {character.element}
            </span>
          </div>
            )}
          />

        {/* Gradient shadow overlay for legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-surface-900 via-transparent to-black/40 pointer-events-none" />

        {/* Element badge (top-left) */}
        <div
          className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 backdrop-blur-md border"
          style={{
            backgroundColor: 'rgba(15, 15, 24, 0.75)',
            borderColor: elementStyle.border,
            color: elementStyle.color,
          }}
        >
          <span>{elementStyle.iconSymbol}</span>
          <span>{character.element}</span>
        </div>

        {/* Rarity Badge (top-right) */}
        <div
          className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider shadow-md ${
            isS
              ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-amber-950'
              : 'bg-gradient-to-r from-purple-500 to-indigo-400 text-white'
          }`}
        >
          {character.rarity}-RANK
        </div>

        {/* Ownership tick badge when owned */}
        {isOwned && (
          <div className="absolute bottom-2.5 right-2.5 w-6 h-6 rounded-full bg-game-wuwa text-surface-950 flex items-center justify-center shadow-lg font-bold">
            <Check size={14} strokeWidth={3} />
          </div>
        )}
        {!character.dataComplete && (
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-950/85 text-amber-200 border border-amber-500/40 text-[10px] font-bold">
            <ShieldAlert size={11} />
            <span>Unverified data</span>
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-3.5 flex flex-col flex-1 justify-between gap-2.5">
        <div>
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-zinc-100 truncate">
              {character.name}
            </h4>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-zinc-400 font-medium">
                {character.weaponType}
              </span>
              {onViewBuild && (
                <button
                  type="button"
                  onClick={onViewBuild}
                  className="p-1 rounded text-zinc-400 hover:text-white hover:bg-surface-700 transition-colors cursor-pointer"
                  title="View Build & Rotation Guide"
                  aria-label={`View ${character.name} build guide`}
                >
                  <BookOpen size={13} />
                </button>
              )}
            </div>
          </div>

          {/* Roles */}
          <div className="flex flex-wrap gap-1 mt-1.5">
            {character.roles.map((role) => (
              <span
                key={role}
                className="px-1.5 py-0.5 rounded text-[9px] font-medium bg-surface-700/70 text-zinc-300 border border-surface-600/50 capitalize"
              >
                {role.replace('-', ' ')}
              </span>
            ))}
          </div>

          {/* Equipped Weapon Slot */}
          {isOwned && onEquipWeapon && (
            <button
              type="button"
              onClick={onEquipWeapon}
              className="mt-2 w-full p-2 rounded-xl bg-surface-950/70 border border-surface-700/60 hover:border-game-wuwa/50 text-left transition-all flex items-center justify-between gap-2 cursor-pointer group/wep"
              title="Equip or change weapon"
            >
              {equippedWeapon ? (
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg overflow-hidden bg-surface-900 border border-surface-700 flex-shrink-0 flex items-center justify-center">
                    <ImageWithFallback
                        imageUrl={equippedWeapon.imageUrl}
                        remoteImageUrl={equippedWeapon.remoteImageUrl}
                        fallbackImageUrl={`/images/wuwa/weapons/${equippedWeapon.id}.svg`}
                        alt={equippedWeapon.name}
                        className="w-full h-full object-cover"
                        fallback={<Sword size={12} className="text-zinc-400" />}
                      />
                  </div>
                  <div className="min-w-0 truncate">
                    <span className="text-[11px] font-bold text-zinc-200 group-hover/wep:text-game-wuwa transition-colors truncate block">
                      {equippedWeapon.name}
                    </span>
                    <span className="text-[9px] text-zinc-500 block">
                      {equippedWeapon.rarity === 'S' ? '5★' : '4★'} {equippedWeapon.type}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-zinc-400 group-hover/wep:text-zinc-200 text-[11px] font-medium py-0.5">
                  <Sword size={12} className="text-zinc-500 group-hover/wep:text-game-wuwa transition-colors" />
                  <span>Equip Weapon...</span>
                </div>
              )}
              <span className="text-[10px] text-zinc-500 group-hover/wep:text-game-wuwa font-semibold">
                {equippedWeapon ? 'Swap' : '+'}
              </span>
            </button>
          )}
        </div>

        {/* Card Footer: Ownership Action & Sequence Controls */}
        <div className="pt-2 border-t border-surface-700/60 flex items-center justify-between gap-2">
          {onToggleOwned ? (
            <button
              onClick={onToggleOwned}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                isOwned
                  ? 'bg-surface-700 text-zinc-200 hover:bg-surface-600 border border-surface-500/40'
                  : 'bg-game-wuwa/15 text-game-wuwa hover:bg-game-wuwa/25 border border-game-wuwa/30'
              }`}
            >
              {isOwned ? (
                <>
                  <Check size={13} strokeWidth={2.5} /> Owned
                </>
              ) : (
                <>
                  <Plus size={13} strokeWidth={2.5} /> Add to Roster
                </>
              )}
            </button>
          ) : (
            <div className="text-[10px] text-zinc-400">
              {isOwned ? 'In Roster' : 'Not Owned'}
            </div>
          )}

          {/* Sequences Stepper if owned */}
          {isOwned && onChangeSequences && (
            <div className="flex items-center gap-1 bg-surface-950 px-1.5 py-0.5 rounded-lg border border-surface-700">
              <button
                disabled={sequences <= 0}
                onClick={() => onChangeSequences(Math.max(0, sequences - 1))}
                className="w-5 h-5 rounded text-zinc-400 hover:text-white disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center"
                aria-label="Decrease sequence"
              >
                <Minus size={11} />
              </button>
              <span className="text-[10px] font-bold text-game-wuwa min-w-[20px] text-center">
                S{sequences}
              </span>
              <button
                disabled={sequences >= 6}
                onClick={() => onChangeSequences(Math.min(6, sequences + 1))}
                className="w-5 h-5 rounded text-zinc-400 hover:text-white disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center"
                aria-label="Increase sequence"
              >
                <Plus size={11} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
