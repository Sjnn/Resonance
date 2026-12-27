import { Component, Suspense, lazy, useState, useMemo, useEffect } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import {
  Activity,
  Gamepad2,
  Code2,
  Layers3,
  Search,
  Users,
  Crosshair,
  BookOpen,
  RefreshCw,
  Gem,
  Info,
} from 'lucide-react'
import { getAllGames } from './engine/registry'
import { useRosterStore } from './store/rosterStore'
import { TeamsPage } from './pages/TeamsPage'
import { subscribeToDataUpdates, useDataStore } from './store/dataStore'
import type { Character, GameId } from './engine/types'

const RosterPage = lazy(() =>
  import('./pages/RosterPage').then((m) => ({ default: m.RosterPage }))
)
const BossPage = lazy(() =>
  import('./pages/BossPage').then((m) => ({ default: m.BossPage }))
)
const BuildsPage = lazy(() =>
  import('./pages/BuildsPage').then((m) => ({ default: m.BuildsPage }))
)
const MaterialsPage = lazy(() =>
  import('./pages/MaterialsPage').then((m) => ({ default: m.MaterialsPage }))
)
const BuildDetailModal = lazy(() =>
  import('./components/BuildDetailModal').then((m) => ({ default: m.BuildDetailModal }))
)
const SyncModal = lazy(() =>
  import('./components/SyncModal').then((m) => ({ default: m.SyncModal }))
)
const AboutModal = lazy(() =>
  import('./components/AboutModal').then((m) => ({ default: m.AboutModal }))
)

const games = getAllGames()
export const ROSTER_HYDRATION_TIMEOUT_MS = 3000

function formatDatasetVersionLabel(version: string): string {
  if (version.startsWith('synced-')) {
    const rawIso = version.slice('synced-'.length)
    const parsed = new Date(rawIso)
    if (!Number.isNaN(parsed.getTime())) {
      const datePart = new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(parsed)
      const timePart = new Intl.DateTimeFormat(undefined, {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(parsed)
      return `Synced ${datePart} · ${timePart}`
    }
  }
  return `DATA ${version}`
}

type TabKey = 'teams' | 'roster' | 'bosses' | 'builds' | 'materials'

const TAB_SHORTCUTS: Record<string, TabKey> = {
  '1': 'teams',
  '2': 'roster',
  '3': 'bosses',
  '4': 'builds',
  '5': 'materials',
}

function PageFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 py-20 text-xs text-zinc-400"
    >
      <RefreshCw size={14} className="animate-spin text-game-wuwa" />
      <span>Loading view...</span>
    </div>
  )
}

interface PageErrorBoundaryProps {
  children: ReactNode
}

interface PageErrorBoundaryState {
  hasError: boolean
}

class PageErrorBoundary extends Component<PageErrorBoundaryProps, PageErrorBoundaryState> {
  state: PageErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): PageErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Page view failed to render', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 rounded-2xl bg-surface-900/80 border border-rose-500/30 text-center">
          <h2 className="text-lg font-bold text-white">This view could not be rendered</h2>
          <p className="text-sm text-zinc-400 mt-2">
            The synced record may be incomplete. Reload the app to retry with the active dataset.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 rounded-xl bg-game-wuwa text-surface-950 text-xs font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-wuwa/70"
          >
            Reload view
          </button>
        </div>
      )
    }

    return this.props.children
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('teams')
  const [search, setSearch] = useState('')
  const [selectedBuildCharacter, setSelectedBuildCharacter] = useState<Character | null>(null)
  const [initialBossId, setInitialBossId] = useState<string>('')
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false)
  const [rosterHydrated, setRosterHydrated] = useState(() =>
    useRosterStore.persist.hasHydrated()
  )

  const activeGame = useRosterStore((state) => state.activeGame)
  const setActiveGame = useRosterStore((state) => state.setActiveGame)
  const ownedRoster = useRosterStore((state) => state.owned[activeGame] ?? {})
  const dataset = useDataStore((state) => state.dataset)
  const dataLoading = useDataStore((state) => state.isLoading)
  const dataError = useDataStore((state) => state.error)
  const isSyncing = useDataStore((state) => state.isSyncing)
  const syncProgress = useDataStore((state) => state.syncProgress)
  const syncError = useDataStore((state) => state.syncError)
  const hasUnreadSyncReport = useDataStore((state) => state.hasUnreadSyncReport)
  const isSyncModalOpen = useDataStore((state) => state.isSyncModalOpen)
  const openSyncModal = useDataStore((state) => state.openSyncModal)
  const closeSyncModal = useDataStore((state) => state.closeSyncModal)
  const loadData = useDataStore((state) => state.loadData)
  const refreshData = useDataStore((state) => state.refreshData)
  const owned = useMemo(() => new Set(Object.keys(ownedRoster)), [ownedRoster])
  const game = games.find((item) => item.meta.id === activeGame) ?? games[0]

  const activeAdapter = useMemo(() => {
    if (game.meta.id === 'wuwa') {
      return {
        ...game,
        characters: dataset.characters,
        weapons: dataset.weapons,
        bosses: dataset.bosses,
        equipment: dataset.echoes,
        builds: dataset.builds ?? game.builds,
        meta: {
          ...game.meta,
          dataVersion: dataset.version,
          dataUpdated: dataset.updatedAt?.slice(0, 10) ?? game.meta.dataUpdated,
        },
      }
    }
    return game
  }, [game, dataset])

  useEffect(() => {
    let active = true
    const finishHydration = () => {
      if (active) setRosterHydrated(true)
    }

    // Persistence can finish before this effect subscribes, especially with
    // localStorage or a fast Electron IPC response.
    if (useRosterStore.persist.hasHydrated()) {
      finishHydration()
      return
    }

    const unsubscribe = useRosterStore.persist.onFinishHydration(finishHydration)
    const timeoutId = window.setTimeout(finishHydration, ROSTER_HYDRATION_TIMEOUT_MS)

    // Close the subscription race between the initial check and registration.
    if (useRosterStore.persist.hasHydrated()) finishHydration()

    return () => {
      active = false
      unsubscribe()
      window.clearTimeout(timeoutId)
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  useEffect(() => subscribeToDataUpdates(), [])

  // Desktop keyboard shortcuts: Ctrl/Cmd+K focuses search; 1-5 switches workspace tabs
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const hasModalOpen =
        Boolean(selectedBuildCharacter) || isSyncModalOpen || isAboutModalOpen

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        if (hasModalOpen) return
        const searchInput =
          document.querySelector<HTMLInputElement>(
            '.content input[data-search-input], .content input[type="text"], .content input[type="search"]'
          ) ?? document.querySelector<HTMLInputElement>('.game-search input')
        if (searchInput) {
          event.preventDefault()
          searchInput.focus()
          searchInput.select()
        }
        return
      }

      if (event.ctrlKey || event.metaKey || event.altKey || hasModalOpen) return
      const target = event.target as HTMLElement | null
      const tag = target?.tagName
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return
      }

      const nextTab = TAB_SHORTCUTS[event.key]
      if (nextTab) {
        event.preventDefault()
        setActiveTab(nextTab)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedBuildCharacter, isSyncModalOpen, isAboutModalOpen])

  if (!rosterHydrated) {
    return (
      <main className="app-shell items-center justify-center">
        <p className="text-sm text-zinc-400">Loading your roster...</p>
      </main>
    )
  }

  if (!game) {
    return <main className="app-shell">Unable to load game data.</main>
  }

  const availableGames = games.filter((item) =>
    `${item.meta.name} ${item.meta.shortName}`.toLowerCase().includes(search.toLowerCase())
  )

  const handleOpenBuild = (char: Character) => {
    setSelectedBuildCharacter(char)
  }

  const handleNavigateToBuilderWithBoss = (bossId: string) => {
    setInitialBossId(bossId)
    setActiveTab('teams')
  }

  const activeBuild = selectedBuildCharacter
    ? activeAdapter.builds?.[selectedBuildCharacter.id]
    : undefined

  const getBreadcrumbTitle = () => {
    switch (activeTab) {
      case 'teams':
        return 'Team Builder & Optimizer'
      case 'roster':
        return 'Character Roster'
      case 'bosses':
        return 'Boss Encounters & Counter-Teams'
      case 'builds':
        return 'Character Builds & Rotations'
      case 'materials':
        return 'Ascension Materials Planner'
    }
  }

  return (
    <main className="app-shell">
      {/* Sidebar */}
      <aside className="sidebar">
        <button
          type="button"
          className="brand"
          onClick={() => setActiveTab('teams')}
          aria-label="Resonance home"
        >
          <span className="brand-icon">
            <Activity size={23} />
          </span>
          <span>
            <strong>RESONANCE</strong>
            <small>TEAM INTELLIGENCE</small>
          </span>
        </button>

        <div className="sidebar-label">WORKSPACE</div>
        <button
          type="button"
          aria-current={activeTab === 'teams' ? 'page' : undefined}
          title="Team Builder (1)"
          className={`nav-item ${activeTab === 'teams' ? 'active' : ''}`}
          onClick={() => setActiveTab('teams')}
        >
          <Layers3 size={18} /> Team Builder
        </button>
        <button
          type="button"
          aria-current={activeTab === 'roster' ? 'page' : undefined}
          title="My Roster (2)"
          className={`nav-item ${activeTab === 'roster' ? 'active' : ''}`}
          onClick={() => setActiveTab('roster')}
        >
          <Users size={18} /> My Roster <span className="nav-count">{owned.size}</span>
        </button>
        <button
          type="button"
          aria-current={activeTab === 'bosses' ? 'page' : undefined}
          title="Boss Encounters (3)"
          className={`nav-item ${activeTab === 'bosses' ? 'active' : ''}`}
          onClick={() => setActiveTab('bosses')}
        >
          <Crosshair size={18} /> Boss Encounters
        </button>
        <button
          type="button"
          aria-current={activeTab === 'builds' ? 'page' : undefined}
          title="Build Guides (4)"
          className={`nav-item ${activeTab === 'builds' ? 'active' : ''}`}
          onClick={() => setActiveTab('builds')}
        >
          <BookOpen size={18} /> Build Guides
        </button>
        <button
          type="button"
          aria-current={activeTab === 'materials' ? 'page' : undefined}
          title="Materials (5)"
          className={`nav-item ${activeTab === 'materials' ? 'active' : ''}`}
          onClick={() => setActiveTab('materials')}
        >
          <Gem size={18} /> Materials
        </button>

        <div className="sidebar-label games-label">
          YOUR GAMES <span>{games.length}</span>
        </div>
        <label className="game-search">
          <Search size={15} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Find a game..."
          />
        </label>

        <div className="game-list">
          {availableGames.map((item) => {
            const selected = item.meta.id === activeGame
            return (
              <button
                key={item.meta.id}
                type="button"
                aria-pressed={selected}
                className={`game-item ${selected ? 'selected' : ''}`}
                onClick={() => setActiveGame(item.meta.id as GameId)}
              >
                <span className={`game-dot ${item.meta.id}`} />
                <span className="game-name">{item.meta.shortName}</span>
                <span className={`status-dot ${item.meta.status === 'ACTIVE' ? 'online' : ''}`} />
              </button>
            )
          })}
        </div>
      </aside>

      {/* Main Workspace Area */}
      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumb">
            <span>{game.meta.name}</span>
            <span>/</span>
            <strong>{getBreadcrumbTitle()}</strong>
          </div>
          <div className="topbar-right">
            {isSyncing && (
              <button
                type="button"
                onClick={openSyncModal}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-200 hover:bg-cyan-500/20 text-xs font-semibold transition-colors cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
                title={syncProgress?.message || 'Background sync in progress'}
              >
                <RefreshCw size={13} className="text-cyan-400 animate-spin flex-shrink-0" />
                <span className="max-w-[190px] truncate">
                  {syncProgress?.message || 'Syncing dataset...'}
                </span>
                {typeof syncProgress?.percent === 'number' && (
                  <span className="font-mono text-[10px] text-cyan-300">
                    {syncProgress.percent}%
                  </span>
                )}
              </button>
            )}
            {!isSyncing && hasUnreadSyncReport && (
              <button
                type="button"
                onClick={openSyncModal}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-wuwa/70 ${
                  syncError
                    ? 'bg-rose-500/15 border-rose-500/35 text-rose-300 hover:bg-rose-500/25'
                    : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25'
                }`}
                title="Open completed sync report"
              >
                <span>{syncError ? 'Sync Failed · View Report' : 'Sync Complete · View Report'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={openSyncModal}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-800/80 border border-surface-700/80 text-zinc-300 hover:text-white hover:border-cyan-500/40 text-xs font-semibold transition-colors cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
              title="Synchronize game dataset and view source reports"
            >
              <RefreshCw size={13} className={`text-cyan-400 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing' : 'Sync Data'}</span>
            </button>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span title={dataError ?? dataset.version}>
                {dataLoading
                  ? 'LOADING DATA'
                  : dataError
                    ? 'DATA ERROR'
                    : formatDatasetVersionLabel(dataset.version)}
              </span>
            </div>
          </div>
        </header>

        <div className="content">
          {/* Game Quick Switcher Carousel */}
          <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {games.map((item) => {
              const selected = item.meta.id === activeGame
              const isActive = item.meta.status === 'ACTIVE'
              return (
                <button
                  key={item.meta.id}
                  type="button"
                  onClick={() => setActiveGame(item.meta.id as GameId)}
                  className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors flex-shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-wuwa/70 ${
                    selected
                      ? 'bg-surface-800 border-game-wuwa text-white shadow-lg'
                      : 'bg-surface-900/80 border-surface-700/60 text-zinc-400 hover:text-white hover:border-surface-600'
                  }`}
                >
                  <Gamepad2 size={15} style={{ color: item.meta.accentColor }} />
                  <span>{item.meta.name}</span>
                  <span
                    className={`text-[9px] font-bold px-1.5 py-px rounded border ${
                      isActive
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                        : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                    }`}
                  >
                    {isActive ? 'ACTIVE' : 'COMING SOON'}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Active View */}
          <PageErrorBoundary key={activeTab}>
            <Suspense fallback={<PageFallback />}>
              {activeTab === 'teams' && (
                <TeamsPage
                  adapter={activeAdapter}
                  initialBossId={initialBossId}
                  onNavigateToRoster={() => setActiveTab('roster')}
                  onViewBuild={handleOpenBuild}
                />
              )}

              {activeTab === 'roster' && (
                <RosterPage
                  adapter={activeAdapter}
                  onNavigateToBuilder={() => setActiveTab('teams')}
                  onViewBuild={handleOpenBuild}
                />
              )}

              {activeTab === 'bosses' && (
                <BossPage
                  adapter={activeAdapter}
                  onNavigateToBuilderWithBoss={handleNavigateToBuilderWithBoss}
                  onViewBuild={handleOpenBuild}
                />
              )}

              {activeTab === 'builds' && (
                <BuildsPage
                  adapter={activeAdapter}
                  onSelectCharacterBuild={handleOpenBuild}
                />
              )}

              {activeTab === 'materials' && (
                <MaterialsPage adapter={activeAdapter} />
              )}
            </Suspense>
          </PageErrorBoundary>

          <footer className="page-footer mt-12 pt-6 border-t border-surface-800/80 flex items-center justify-between text-xs text-zinc-500">
            <span>RESONANCE <span className="footer-separator">/</span> SMART GACHA COMPANION</span>
            <span className="flex items-center gap-1.5">
              <Code2 size={14} /> {formatDatasetVersionLabel(dataset.version)} · {dataset.characters.length} CHARACTERS · {dataset.weapons.length} WEAPONS · {rosterHydrated ? 'ROSTER READY' : 'ROSTER HYDRATING'}
            </span>
            <button
              type="button"
              onClick={() => setIsAboutModalOpen(true)}
              className="inline-flex items-center gap-1.5 text-zinc-500 hover:text-white transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-wuwa/70"
            >
              <Info size={14} /> About
            </button>
          </footer>
        </div>
      </section>

      {/* Global Build Detail Drawer/Modal */}
      {selectedBuildCharacter && (
        <Suspense fallback={null}>
          <BuildDetailModal
            character={selectedBuildCharacter}
            build={activeBuild}
            isOpen={true}
            onClose={() => setSelectedBuildCharacter(null)}
          />
        </Suspense>
      )}

      {/* Sync Data Modal */}
      {isSyncModalOpen && (
        <Suspense fallback={null}>
          <SyncModal
            isOpen={isSyncModalOpen}
            onClose={closeSyncModal}
            onSyncComplete={() => void refreshData()}
          />
        </Suspense>
      )}

      {isAboutModalOpen && (
        <Suspense fallback={null}>
          <AboutModal
            isOpen={isAboutModalOpen}
            dataset={dataset}
            onClose={() => setIsAboutModalOpen(false)}
          />
        </Suspense>
      )}
    </main>
  )
}
