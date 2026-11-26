import { useMemo } from 'react'
import {
  Gem,
  Users,
  Package,
  AlertTriangle,
  Sparkles,
  Layers,
  Flower2,
  Swords,
  Crown,
} from 'lucide-react'
import type { GameAdapter } from '@/engine/GameAdapter'
import { useRosterStore } from '@/store/rosterStore'
import { ComingSoonPage } from '@/components/ComingSoonPage'
import {
  aggregateMaterials,
  getMaterialSummary,
} from '@/engine/adapters/wuwa/materials'
import type { MaterialRequirement } from '@/engine/adapters/wuwa/materials'

interface MaterialsPageProps {
  adapter: GameAdapter
}

const CATEGORY_CONFIG: Record<string, { icon: typeof Gem; colorClass: string; bgClass: string; borderClass: string }> = {
  bossMaterial: { icon: Crown, colorClass: 'text-amber-400', bgClass: 'bg-amber-500/10', borderClass: 'border-amber-500/25' },
  specialty: { icon: Flower2, colorClass: 'text-emerald-400', bgClass: 'bg-emerald-500/10', borderClass: 'border-emerald-500/25' },
  forgeryMaterial: { icon: Swords, colorClass: 'text-cyan-400', bgClass: 'bg-cyan-500/10', borderClass: 'border-cyan-500/25' },
  weeklyBossMaterial: { icon: Sparkles, colorClass: 'text-purple-400', bgClass: 'bg-purple-500/10', borderClass: 'border-purple-500/25' },
}

function MaterialCard({ material }: { material: MaterialRequirement }) {
  const config = CATEGORY_CONFIG[material.category] ?? CATEGORY_CONFIG.bossMaterial
  const Icon = config.icon

  return (
    <div
      className={`p-3.5 rounded-xl ${config.bgClass} border ${config.borderClass} flex flex-col gap-2 transition-all hover:border-opacity-60`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon size={15} className={config.colorClass} />
          <strong className={`text-xs font-bold ${config.colorClass}`}>
            {material.materialName}
          </strong>
        </div>
        <span className="text-[10px] font-semibold text-zinc-500 uppercase">
          {material.categoryLabel}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] text-zinc-500 font-medium mr-0.5">
          Needed by:
        </span>
        {material.characterNames.map((name) => (
          <span
            key={name}
            className="px-2 py-0.5 rounded-md bg-surface-800 border border-surface-700 text-[10px] font-medium text-zinc-300"
          >
            {name}
          </span>
        ))}
      </div>
    </div>
  )
}

export function MaterialsPage({ adapter }: MaterialsPageProps) {
  const activeGame = useRosterStore((state) => state.activeGame)
  const setActiveGame = useRosterStore((state) => state.setActiveGame)
  const ownedMap = useRosterStore((state) => state.owned[activeGame] ?? {})

  const ownedIds = useMemo(() => Object.keys(ownedMap), [ownedMap])

  const materials = useMemo(() => {
    if (adapter.meta.status !== 'ACTIVE') return []
    return aggregateMaterials(ownedIds, adapter.builds)
  }, [adapter.meta.status, adapter.builds, ownedIds])

  const summary = useMemo(() => {
    if (adapter.meta.status !== 'ACTIVE') {
      return { totalCharacters: 0, withMaterialData: 0, withoutMaterialData: 0, uniqueMaterials: 0 }
    }
    return getMaterialSummary(ownedIds, adapter.builds)
  }, [adapter.meta.status, adapter.builds, ownedIds])

  // Group by category for section rendering
  const groupedMaterials = useMemo(() => {
    const groups: Record<string, MaterialRequirement[]> = {}
    for (const mat of materials) {
      const key = mat.category
      if (!groups[key]) groups[key] = []
      groups[key].push(mat)
    }
    return groups
  }, [materials])

  if (adapter.meta.status !== 'ACTIVE') {
    return (
      <ComingSoonPage
        meta={adapter.meta}
        onSelectGame={(id) => setActiveGame(id)}
      />
    )
  }

  const categoryOrder = ['bossMaterial', 'specialty', 'forgeryMaterial', 'weeklyBossMaterial']
  const categoryTitles: Record<string, string> = {
    bossMaterial: 'World Boss Materials',
    specialty: 'Regional Specialties',
    forgeryMaterial: 'Forgery Domain Materials',
    weeklyBossMaterial: 'Weekly Challenge Drops',
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-surface-700/60">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-game-wuwa tracking-wider uppercase">
            <Gem size={14} />
            <span>Ascension Material Planner</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white mt-1">
            Materials Tracker
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Aggregated ascension material requirements for your owned resonators. Plan farming routes efficiently.
          </p>
        </div>

        {/* Summary stats */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-900 border border-surface-700 text-xs">
            <Users size={13} className="text-zinc-400" />
            <span className="text-zinc-300">
              Tracked: <strong className="text-white">{summary.withMaterialData}</strong> / {summary.totalCharacters}
            </span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-900 border border-surface-700 text-xs">
            <Package size={13} className="text-zinc-400" />
            <span className="text-zinc-300">
              Unique Materials: <strong className="text-game-wuwa">{summary.uniqueMaterials}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Data coverage notice */}
      {summary.withoutMaterialData > 0 && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200">
          <AlertTriangle size={15} className="text-amber-400 flex-shrink-0 mt-0.5" />
          <span>
            {summary.withoutMaterialData} of your owned characters do not yet have verified ascension material data.
            Materials will appear here as build data is verified.
          </span>
        </div>
      )}

      {/* Empty State */}
      {materials.length === 0 && (
        <div className="flex flex-col items-center justify-center p-12 rounded-2xl bg-surface-900/60 border border-dashed border-surface-700 text-center">
          <div className="w-14 h-14 rounded-2xl bg-surface-800 flex items-center justify-center text-zinc-400 mb-4 border border-surface-700">
            <Gem size={26} />
          </div>
          <h3 className="font-bold text-base text-zinc-200 mb-1">
            No Material Requirements
          </h3>
          <p className="text-xs text-zinc-400 max-w-md leading-relaxed">
            {ownedIds.length === 0
              ? 'Add characters to your roster to see their ascension material requirements here.'
              : 'None of your owned characters have verified material data yet. Check back after data updates.'}
          </p>
        </div>
      )}

      {/* Material Groups */}
      {categoryOrder.map((category) => {
        const group = groupedMaterials[category]
        if (!group || group.length === 0) return null

        const config = CATEGORY_CONFIG[category]
        const Icon = config.icon

        return (
          <section key={category} className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Icon size={16} className={config.colorClass} />
              <h2 className="font-bold text-sm text-zinc-100 uppercase tracking-wide">
                {categoryTitles[category]}
              </h2>
              <span className="text-[10px] font-semibold text-zinc-500">
                {group.length} material{group.length > 1 ? 's' : ''}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {group.map((mat) => (
                <MaterialCard key={`${mat.category}::${mat.materialName}`} material={mat} />
              ))}
            </div>
          </section>
        )
      })}

      {/* Shared Materials Insight */}
      {materials.length > 0 && (
        <section className="mt-2 p-4 rounded-2xl bg-surface-900/70 border border-surface-800 text-xs text-zinc-400">
          <div className="flex items-start gap-2">
            <Layers size={15} className="text-game-wuwa flex-shrink-0 mt-0.5" />
            <div>
              <strong className="text-zinc-200 block mb-0.5">Farming Efficiency Insight</strong>
              <p className="text-[11px] text-zinc-400">
                {(() => {
                  const sharedMats = materials.filter((m) => m.characterIds.length > 1)
                  if (sharedMats.length === 0) {
                    return 'All your characters require distinct materials — no overlapping farm routes detected.'
                  }
                  return `${sharedMats.length} material${sharedMats.length > 1 ? 's are' : ' is'} shared between multiple characters. Focus on these for maximum value per resin spent.`
                })()}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
