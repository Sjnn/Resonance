import { X, Sword, Shield, Zap, Sparkles, ArrowRight, ListOrdered, Info } from 'lucide-react'
import * as Dialog from '@radix-ui/react-dialog'
import type { Character, CharacterBuild } from '@/engine/types'
import { getElementStyle } from './elementUtils'
import { ElementIcon } from './ElementIcon'
import { ImageWithFallback } from './ImageWithFallback'
import { ProceduralAvatar } from './ProceduralAvatar'

interface BuildDetailModalProps {
  character: Character
  build?: CharacterBuild
  isOpen: boolean
  onClose: () => void
}

export function BuildDetailModal({
  character,
  build,
  isOpen,
  onClose,
}: BuildDetailModalProps) {
  if (!isOpen) return null

  const elementStyle = getElementStyle(character.element)
  const isS = character.rarity === 'S'
  const guideAvailable = Boolean(build)

  const hasRoleSummary = Boolean(build?.roleSummary?.trim())
  const hasAnyMainEchoSkill = Boolean(
    build?.bestEchoSets.some((echo) => Boolean(echo.mainEchoSkill?.trim()))
  )
  const hasSkillPriority = Boolean(build?.skillPriority && build.skillPriority.length > 0)
  const hasRotationGuide = Boolean(
    build?.rotationGuide &&
      (build.rotationGuide.overview?.trim() || build.rotationGuide.steps.length > 0)
  )

  const missingOptionalFields: string[] = []
  if (build) {
    if (!hasRoleSummary) missingOptionalFields.push('role summary')
    if (!hasAnyMainEchoSkill) missingOptionalFields.push('main echo skill')
    if (!hasSkillPriority) missingOptionalFields.push('skill priority')
    if (!hasRotationGuide) missingOptionalFields.push('rotation guide')
  }

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[51] flex max-h-[92vh] w-[calc(100%-1.5rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl border border-surface-700 bg-surface-900 shadow-2xl">
        {/* Top Header */}
        <div className="relative p-5 sm:p-6 bg-surface-950 border-b border-surface-800 flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* Portrait / Avatar */}
            <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-surface-950 border-2 border-surface-700 flex-shrink-0 flex items-center justify-center shadow-lg">
              <ImageWithFallback
                imageUrl={character.imageUrl}
                fallbackImageUrl={`/images/wuwa/characters/${character.id}.svg`}
                entityIdOrSlug={character.id}
                alt={character.name}
                className="w-full h-full object-cover"
                fallback={(
                  <ProceduralAvatar
                    name={character.name}
                    element={character.element}
                    rarity={character.rarity}
                    size="md"
                    showLabel={false}
                  />
                )}
              />
              <span
                className={`absolute top-1 right-1 px-1.5 py-px rounded text-[9px] font-black uppercase ${
                  isS ? 'bg-amber-400 text-amber-950' : 'bg-purple-500 text-white'
                }`}
              >
                {character.rarity}
              </span>
            </div>

            {/* Title & tags */}
            <div>
              <div className="flex items-center gap-2">
                <Dialog.Title className="text-xl sm:text-2xl font-black text-white">
                  {character.name}
                </Dialog.Title>
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border"
                  style={{
                    backgroundColor: elementStyle.bg,
                    borderColor: elementStyle.border,
                    color: elementStyle.color,
                  }}
                >
                  <ElementIcon element={character.element} size={18} /> {character.element}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-zinc-400">
                <span>{character.weaponType}</span>
                <span>•</span>
                <span className="capitalize">{character.roles.join(', ').replace(/-/g, ' ')}</span>
              </div>

              {build && hasRoleSummary && (
                <p className="text-xs text-zinc-300 mt-1 max-w-lg leading-relaxed">
                  {build.roleSummary}
                </p>
              )}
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

        {/* Modal Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          {guideAvailable && build ? (
            <>
              {/* Section 1: Weapon Recommendations */}
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-300 mb-3">
                  <Sword size={14} className="text-game-wuwa" />
                  <span>Weapon Recommendations</span>
                </div>

                {build.bestWeapons.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {build.bestWeapons.map((weapon, idx) => (
                      <div
                        key={weapon.name}
                        className="p-3 rounded-xl bg-surface-950/70 border border-surface-800 flex flex-col justify-between"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-zinc-500">
                              #{idx + 1}
                            </span>
                            <strong className="text-xs font-bold text-zinc-100">
                              {weapon.name}
                            </strong>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {weapon.isSignature && (
                              <span className="px-1.5 py-px rounded text-[8px] font-bold bg-amber-400/20 text-amber-300 border border-amber-400/40">
                                Signature
                              </span>
                            )}
                            <span
                              className={`px-1.5 py-px rounded text-[8px] font-bold ${
                                weapon.rarity === 'S'
                                  ? 'bg-amber-400/10 text-amber-400'
                                  : 'bg-purple-400/10 text-purple-400'
                              }`}
                            >
                              {weapon.rarity === 'S' ? '5★' : '4★'}
                            </span>
                          </div>
                        </div>
                        {weapon.notes && (
                          <p className="text-[11px] text-zinc-400 mt-1.5 leading-snug">
                            {weapon.notes}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-surface-950/70 border border-surface-800 text-xs text-zinc-500">
                    Data not available yet
                  </div>
                )}
              </div>

              {/* Section 2: Echo Sonata Sets & Main Skill */}
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-300 mb-3">
                  <Shield size={14} className="text-sky-400" />
                  <span>Echo Sonata Sets & Main Echo</span>
                </div>

                {build.bestEchoSets.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {build.bestEchoSets.map((echo) => (
                      <div
                        key={echo.setName}
                        className="p-3.5 rounded-xl bg-surface-950/70 border border-surface-800 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <strong className="text-xs font-bold text-sky-300">
                              {echo.setName}
                            </strong>
                            <span className="text-[10px] font-semibold text-zinc-500">
                              Optimal Set
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                            {echo.description}
                          </p>
                        </div>

                        {echo.mainEchoSkill?.trim() && (
                          <div className="mt-2 pt-2 border-t border-surface-800/80 flex items-start gap-1.5 text-[11px]">
                            <Sparkles size={12} className="text-amber-400 flex-shrink-0 mt-0.5" />
                            <span className="text-zinc-300">
                              <strong className="text-zinc-200">Main Echo:</strong>{' '}
                              {echo.mainEchoSkill}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-surface-950/70 border border-surface-800 text-xs text-zinc-500">
                    Data not available yet
                  </div>
                )}
              </div>

              {/* Section 3: Stat & Substat Priorities (4-3-3-1-1) */}
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-300 mb-3">
                  <Zap size={14} className="text-yellow-400" />
                  <span>Echo Stat Priorities (4-3-3-1-1 Setup)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-3">
                  <div className="p-3 rounded-xl bg-surface-950/60 border border-surface-800">
                    <span className="text-[10px] uppercase font-bold text-zinc-500 block mb-1">
                      4-Cost Main Stat
                    </span>
                    <span className="text-xs font-bold text-amber-300">
                      {build.statPriorities.cost4.length > 0
                        ? build.statPriorities.cost4.join(' / ')
                        : 'Data not available yet'}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-surface-950/60 border border-surface-800">
                    <span className="text-[10px] uppercase font-bold text-zinc-500 block mb-1">
                      3-Cost Main Stats (x2)
                    </span>
                    <span className="text-xs font-bold text-teal-300">
                      {build.statPriorities.cost3.length > 0
                        ? build.statPriorities.cost3.join(' + ')
                        : 'Data not available yet'}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-surface-950/60 border border-surface-800">
                    <span className="text-[10px] uppercase font-bold text-zinc-500 block mb-1">
                      1-Cost Main Stats (x2)
                    </span>
                    <span className="text-xs font-bold text-zinc-200">
                      {build.statPriorities.cost1.length > 0
                        ? build.statPriorities.cost1.join(' + ')
                        : 'Data not available yet'}
                    </span>
                  </div>
                </div>

                {/* Substats */}
                <div className="p-3.5 rounded-xl bg-surface-950/70 border border-surface-800 text-xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                    Substat Priority Order
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5 text-zinc-300">
                    {build.statPriorities.substats.length > 0 ? (
                      build.statPriorities.substats.map((sub, i) => (
                        <span key={sub} className="inline-flex items-center gap-1">
                          <span className="px-2 py-0.5 rounded-md bg-surface-800 border border-surface-700 text-[11px] font-medium">
                            {sub}
                          </span>
                          {i < build.statPriorities.substats.length - 1 && (
                            <ArrowRight size={11} className="text-zinc-600" />
                          )}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-zinc-500">Data not available yet</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 4: Skill Upgrade Priority (rendered only when available) */}
              {hasSkillPriority && build.skillPriority && (
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-300 mb-2">
                    <ListOrdered size={14} className="text-emerald-400" />
                    <span>Skill Level Priority</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-surface-950/70 border border-surface-800 flex flex-wrap items-center gap-1.5 text-xs">
                    {build.skillPriority.map((skill, idx) => (
                      <span key={skill} className="inline-flex items-center gap-1.5">
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-semibold">
                          {idx + 1}. {skill}
                        </span>
                        {idx < build.skillPriority!.length - 1 && (
                          <ArrowRight size={12} className="text-zinc-600" />
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Section 5: Ascension & Talent Progression Materials */}
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-300 mb-2">
                  <Sparkles size={14} className="text-amber-400" />
                  <span>Ascension & Progression Materials</span>
                </div>
                {build.ascensionMaterials ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="p-3 rounded-xl bg-surface-950/60 border border-surface-800">
                      <span className="text-[10px] uppercase font-bold text-zinc-500 block mb-1">
                        World Boss
                      </span>
                      <span className="text-xs font-bold text-amber-300">
                        {build.ascensionMaterials.bossMaterial}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-surface-950/60 border border-surface-800">
                      <span className="text-[10px] uppercase font-bold text-zinc-500 block mb-1">
                        Regional Flora
                      </span>
                      <span className="text-xs font-bold text-emerald-300">
                        {build.ascensionMaterials.specialty}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-surface-950/60 border border-surface-800">
                      <span className="text-[10px] uppercase font-bold text-zinc-500 block mb-1">
                        Forgery Domain
                      </span>
                      <span className="text-xs font-bold text-cyan-300">
                        {build.ascensionMaterials.forgeryMaterial}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-surface-950/60 border border-surface-800">
                      <span className="text-[10px] uppercase font-bold text-zinc-500 block mb-1">
                        Weekly Challenge
                      </span>
                      <span className="text-xs font-bold text-purple-300">
                        {build.ascensionMaterials.weeklyBossMaterial}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-surface-950/70 border border-surface-800 text-xs text-zinc-500">
                    Data not available yet
                  </div>
                )}
              </div>

              {/* Section 6: Combat Rotation Walkthrough (rendered only when available) */}
              {hasRotationGuide && build.rotationGuide && (
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-300 mb-2">
                    <Sparkles size={14} className="text-purple-400" />
                    <span>Combat Rotation Guide</span>
                  </div>
                  <div className="p-4 rounded-xl bg-surface-950/70 border border-surface-800 space-y-3">
                    {build.rotationGuide.overview && (
                      <p className="text-xs text-zinc-400 italic">
                        {build.rotationGuide.overview}
                      </p>
                    )}

                    {build.rotationGuide.steps.length > 0 && (
                      <ol className="space-y-2 list-decimal list-inside text-xs text-zinc-300">
                        {build.rotationGuide.steps.map((step, idx) => (
                          <li key={idx} className="leading-relaxed pl-1">
                            <span className="text-zinc-200">{step}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                </div>
              )}

              {/* Compact missing optional details notice */}
              {missingOptionalFields.length > 0 && (
                <div
                  data-testid="missing-optional-fields-notice"
                  className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-surface-950/60 border border-surface-800 text-[11px] text-zinc-400"
                >
                  <Info size={13} className="text-zinc-500 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-zinc-300">Data not available yet:</strong>{' '}
                    {missingOptionalFields.join(', ')}.
                  </span>
                </div>
              )}
            </>
          ) : (
            <div className="py-16 px-6 text-center flex flex-col items-center justify-center gap-2">
              <p className="text-sm font-semibold text-zinc-400">Guide not available yet</p>
            </div>
          )}
        </div>

        {/* Footer with citation */}
        {build && (
          <div className="px-6 py-3 bg-surface-950 border-t border-surface-800 flex items-center justify-between text-[11px] text-zinc-500">
            <div className="flex items-center gap-2">
              {build.evidenceTier === 'owner' ? (
                <span className="px-1.5 py-px rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[9px] font-bold">
                  Owner Curated
                </span>
              ) : build.evidenceTier === 'community-consensus' ? (
                <span className="px-1.5 py-px rounded bg-sky-500/10 text-sky-400 border border-sky-500/30 text-[9px] font-bold">
                  Community Consensus
                </span>
              ) : null}
              <span>Source: {build.dataSource}</span>
            </div>
            <span>Updated: {build.lastUpdated}</span>
          </div>
        )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
