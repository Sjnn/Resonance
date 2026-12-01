import { Component, useState, useMemo, useEffect } from 'react'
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
import { RosterPage } from './pages/RosterPage'
import { BossPage } from './pages/BossPage'
import { BuildsPage } from './pages/BuildsPage'
import { MaterialsPage } from './pages/MaterialsPage'
import { BuildDetailModal } from './components/BuildDetailModal'
import { SyncModal } from './components/SyncModal'
import { subscribeToDataUpdates, useDataStore } from './store/dataStore'
import { AboutModal } from './components/AboutModal'
import type { Character, GameId } from './engine/types'

const games = getAllGames()
export const ROSTER_HYDRATION_TIMEOUT_MS = 3000

type TabKey = 'teams' | 'roster' | 'bosses' | 'builds' | 'materials'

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
            className="mt-4 px-4 py-2 rounded-xl bg-game-wuwa text-surface-950 text-xs font-bold cursor-pointer"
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
        <a className="brand" href="#" aria-label="Resonance home">
          <span className="brand-icon">
            <Activity size={23} />
          </span>
          <span>
            <strong>RESONANCE</strong>
            <small>TEAM INTELLIGENCE</small>
          </span>
        </a>

        <div className="sidebar-label">WORKSPACE</div>
        <button
          className={`nav-item ${activeTab === 'teams' ? 'active' : ''}`}
          onClick={() => setActiveTab('teams')}
        >
          <Layers3 size={18} /> Team Builder
        </button>
        <button
          className={`nav-item ${activeTab === 'roster' ? 'active' : ''}`}
          onClick={() => setActiveTab('roster')}
        >
          <Users size={18} /> My Roster <span className="nav-count">{owned.size}</span>
        </button>
        <button
          className={`nav-item ${activeTab === 'bosses' ? 'active' : ''}`}
          onClick={() => setActiveTab('bosses')}
        >
          <Crosshair size={18} /> Boss Encounters
        </button>
        <button
          className={`nav-item ${activeTab === 'builds' ? 'active' : ''}`}
          onClick={() => setActiveTab('builds')}
        >
          <BookOpen size={18} /> Build Guides
        </button>
        <button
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
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-200 hover:bg-cyan-500/20 text-xs font-semibold transition-all cursor-pointer shadow-sm"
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
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer shadow-sm ${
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
              onClick={openSyncModal}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-800/80 border border-surface-700/80 text-zinc-300 hover:text-white hover:border-cyan-500/40 text-xs font-semibold transition-all cursor-pointer shadow-sm"
              title="Synchronize game dataset and view source reports"
            >
              <RefreshCw size={13} className={`text-cyan-400 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing' : 'Sync Data'}</span>
            </button>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span title={dataError ?? undefined}>
                {dataLoading
                  ? 'LOADING DATA'
                  : dataError
                    ? 'DATA ERROR'
                    : `DATA ${dataset.version}`}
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
                  onClick={() => setActiveGame(item.meta.id as GameId)}
                  className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all flex-shrink-0 cursor-pointer ${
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
          </PageErrorBoundary>

          <footer className="page-footer mt-12 pt-6 border-t border-surface-800/80 flex items-center justify-between text-xs text-zinc-500">
            <span>RESONANCE <span className="footer-separator">/</span> SMART GACHA COMPANION</span>
            <span className="flex items-center gap-1.5">
              <Code2 size={14} /> DATA {dataset.version} · {dataset.characters.length} CHARACTERS · {dataset.weapons.length} WEAPONS · {rosterHydrated ? 'ROSTER READY' : 'ROSTER HYDRATING'}
            </span>
            <button
              type="button"
              onClick={() => setIsAboutModalOpen(true)}
              className="inline-flex items-center gap-1.5 text-zinc-500 hover:text-white transition-colors"
            >
              <Info size={14} /> About
            </button>
          </footer>
        </div>
      </section>

      {/* Global Build Detail Drawer/Modal */}
      {selectedBuildCharacter && (
        <BuildDetailModal
          character={selectedBuildCharacter}
          build={activeBuild}
          isOpen={true}
          onClose={() => setSelectedBuildCharacter(null)}
        />
      )}

      {/* Sync Data Modal */}
      <SyncModal
        isOpen={isSyncModalOpen}
        onClose={closeSyncModal}
        onSyncComplete={() => void refreshData()}
      />

      <AboutModal
        isOpen={isAboutModalOpen}
        dataset={dataset}
        onClose={() => setIsAboutModalOpen(false)}
      />
    </main>
  )
}
