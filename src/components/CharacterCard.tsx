import { Check, Plus, Minus, BookOpen, Sword, ShieldAlert } from 'lucide-react'
import type { Character, Weapon } from '@/engine/types'
import { getElementStyle } from './elementUtils'
import { ImageWithFallback } from './ImageWithFallback'
import { ProceduralAvatar } from './ProceduralAvatar'

const PRYDWEN_ROVER_CARD = 'https://cdn.prydwen.gg/images/ww/characters/rover_card.webp'

function isRoverCharacter(character: Character): boolean {
  return (
    character.id === 'rover' ||
    character.id.startsWith('rover-') ||
    character.name.toLowerCase().startsWith('rover')
  )
}

function getDisplayCharacterName(character: Character): string {
  if (!isRoverCharacter(character)) return character.name
  if (character.element && !character.name.toLowerCase().includes(character.element.toLowerCase())) {
    return `Rover (${character.element})`
  }
  return character.name
}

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
  const isRover = isRoverCharacter(character)

  const resolvedImageUrl = isRover ? PRYDWEN_ROVER_CARD : character.imageUrl
  const resolvedRemoteUrl = isRover ? PRYDWEN_ROVER_CARD : character.remoteImageUrl
  const displayName = getDisplayCharacterName(character)

  if (compact) {
    return (
      <div
        className={`group relative flex items-center gap-3 p-2.5 rounded-xl border backdrop-blur-md transition-all duration-200 overflow-hidden ${
          isOwned
            ? 'bg-surface-800/95 border-surface-600 hover:border-surface-500 shadow-md'
            : 'bg-surface-900/75 border-surface-700/60 opacity-90 hover:opacity-100 hover:border-surface-600'
        }`}
        style={{
          boxShadow: isS
            ? '0 0 16px rgba(251, 191, 36, 0.08)'
            : '0 0 16px rgba(168, 85, 247, 0.08)',
        }}
      >
        <div
          className="absolute left-0 top-0 bottom-0 w-1 transition-all group-hover:w-1.5"
          style={{ backgroundColor: elementStyle.color }}
        />

        <div className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-surface-950 border border-surface-700/80 flex items-center justify-center shadow-inner">
          <ImageWithFallback
            imageUrl={resolvedImageUrl}
            remoteImageUrl={resolvedRemoteUrl}
            fallbackImageUrl={`/images/wuwa/characters/${isRover ? 'rover' : character.id}.svg`}
            entityIdOrSlug={isRover ? 'rover' : character.id}
            alt={displayName}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
            fallback={(
              <ProceduralAvatar
                name={displayName}
                element={character.element}
                rarity={character.rarity}
                size="sm"
                showLabel={false}
              />
            )}
          />

          <span
            className={`absolute top-0.5 right-0.5 px-1 py-px text-[8px] font-black rounded shadow-sm ${
              isS ? 'bg-amber-400 text-amber-950' : 'bg-purple-500 text-white'
            }`}
          >
            {character.rarity}
          </span>
        </div>

        <div className="flex-1 min-w-0 pr-1">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-xs text-zinc-100 truncate group-hover:text-white transition-colors">
              {displayName}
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

          <div className="flex items-center gap-2 mt-0.5 text-[10px]">
            <span
              className="font-medium flex items-center gap-0.5"
              style={{ color: elementStyle.color }}
            >
              <span>{elementStyle.iconSymbol}</span>
              <span>{character.element}</span>
            </span>
            <span className="text-zinc-600">·</span>
            <span className="text-zinc-400 font-medium truncate capitalize">
              {character.roles[0]?.replace('-', ' ') ?? character.weaponType}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {onViewBuild && (
            <button
              type="button"
              onClick={onViewBuild}
              className="p-1 rounded text-zinc-400 hover:text-white hover:bg-surface-700/80 transition-colors cursor-pointer"
              title="View Build Guide"
              aria-label={`View ${displayName} build guide`}
            >
              <BookOpen size={13} />
            </button>
          )}

          {onToggleOwned && (
            <button
              type="button"
              onClick={onToggleOwned}
              className={`p-1 rounded transition-colors cursor-pointer ${
                isOwned
                  ? 'text-game-wuwa hover:bg-game-wuwa/20'
                  : 'text-zinc-500 hover:text-zinc-200 hover:bg-surface-700/80'
              }`}
              title={isOwned ? 'Remove from roster' : 'Add to roster'}
              aria-label={isOwned ? `Remove ${displayName} from roster` : `Add ${displayName} to roster`}
            >
              <Check size={14} className={isOwned ? 'opacity-100' : 'opacity-40'} />
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div
      className={`group relative flex flex-col rounded-2xl border backdrop-blur-xl transition-all duration-300 overflow-hidden ${
        isOwned
          ? 'bg-gradient-to-b from-surface-800/95 via-surface-850/90 to-surface-900/95 border-surface-600/90 shadow-xl hover:border-surface-500 hover:shadow-2xl hover:-translate-y-0.5'
          : 'bg-surface-900/70 border-surface-700/60 hover:border-surface-600 hover:bg-surface-850/80 hover:-translate-y-0.5'
      }`}
      style={{
        boxShadow: isOwned
          ? isS
            ? '0 8px 28px rgba(251, 191, 36, 0.12)'
            : '0 8px 28px rgba(168, 85, 247, 0.12)'
          : undefined,
      }}
    >
      {/* Top Banner with Element & Rarity */}
      <div className="relative h-44 w-full bg-surface-950 overflow-hidden flex items-center justify-center">
        <ImageWithFallback
          imageUrl={resolvedImageUrl}
          remoteImageUrl={resolvedRemoteUrl}
          fallbackImageUrl={`/images/wuwa/characters/${isRover ? 'rover' : character.id}.svg`}
          entityIdOrSlug={isRover ? 'rover' : character.id}
          alt={displayName}
          className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${
            isOwned ? '' : 'grayscale-[35%] contrast-90'
          }`}
          loading="lazy"
          fallback={(
            <ProceduralAvatar
              name={displayName}
              element={character.element}
              rarity={character.rarity}
              size="full"
            />
          )}
        />

        <div className="absolute inset-0 bg-gradient-to-t from-surface-900 via-transparent to-black/40 pointer-events-none" />

        {/* Element badge (top-left) */}
        <div
          className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1.5 backdrop-blur-md border shadow-sm"
          style={{
            backgroundColor: 'rgba(12, 14, 22, 0.85)',
            borderColor: elementStyle.border,
            color: elementStyle.color,
          }}
        >
          <span>{elementStyle.iconSymbol}</span>
          <span>{character.element}</span>
        </div>

        {/* Rarity Badge (top-right) */}
        <div
          className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider shadow-md ${
            isS
              ? 'bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-amber-950 shadow-[0_0_12px_rgba(251,191,36,0.35)]'
              : 'bg-gradient-to-r from-purple-500 via-indigo-500 to-purple-600 text-white shadow-[0_0_12px_rgba(168,85,247,0.35)]'
          }`}
        >
          {character.rarity}-RANK
        </div>

        {isOwned && (
          <div className="absolute bottom-2.5 right-2.5 w-6 h-6 rounded-full bg-game-wuwa text-surface-950 flex items-center justify-center shadow-lg font-bold">
            <Check size={14} strokeWidth={3} />
          </div>
        )}
        {!character.dataComplete && (
          <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-950/90 text-amber-200 border border-amber-500/50 text-[9px] font-bold backdrop-blur-md">
            <ShieldAlert size={10} />
            <span>Unverified data</span>
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-3.5 flex flex-col flex-1 justify-between gap-2.5">
        <div>
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-zinc-100 truncate group-hover:text-white transition-colors">
              {displayName}
            </h4>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-zinc-400 font-medium">
                {character.weaponType}
              </span>
              {onViewBuild && (
                <button
                  type="button"
                  onClick={onViewBuild}
                  className="p-1 rounded text-zinc-400 hover:text-white hover:bg-surface-700/80 transition-colors cursor-pointer"
                  title="View Build & Rotation Guide"
                  aria-label={`View ${displayName} build guide`}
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
              className="mt-2.5 w-full p-2 rounded-xl bg-surface-950/80 border border-surface-700/60 hover:border-game-wuwa/50 text-left transition-all flex items-center justify-between gap-2 cursor-pointer group/wep shadow-sm"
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

        {/* Card Footer */}
        <div className="pt-2.5 border-t border-surface-700/60 flex items-center justify-between gap-2">
          {onToggleOwned ? (
            <button
              onClick={onToggleOwned}
              className={`flex-1 py-1.5 px-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-sm ${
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

          {isOwned && onChangeSequences && (
            <div className="flex items-center gap-1 bg-surface-950 px-2 py-0.5 rounded-xl border border-surface-700/80 shadow-inner">
              <button
                disabled={sequences <= 0}
                onClick={() => onChangeSequences(Math.max(0, sequences - 1))}
                className="w-5 h-5 rounded text-zinc-400 hover:text-white disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center cursor-pointer"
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
                className="w-5 h-5 rounded text-zinc-400 hover:text-white disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center cursor-pointer"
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