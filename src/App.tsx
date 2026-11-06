import { useState, useMemo } from 'react'
import {
  Activity,
  ChevronDown,
  CircleHelp,
  Gamepad2,
  Code2,
  Layers3,
  Search,
  Settings2,
  Users,
  Crosshair,
  BookOpen,
  RefreshCw,
  Gem,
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
import type { Character, GameId } from './engine/types'

const games = getAllGames()

type TabKey = 'teams' | 'roster' | 'bosses' | 'builds' | 'materials'

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('teams')
  const [search, setSearch] = useState('')
  const [selectedBuildCharacter, setSelectedBuildCharacter] = useState<Character | null>(null)
  const [initialBossId, setInitialBossId] = useState<string>('')
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false)

  const activeGame = useRosterStore((state) => state.activeGame)
  const setActiveGame = useRosterStore((state) => state.setActiveGame)
  const ownedRoster = useRosterStore((state) => state.owned[activeGame] ?? {})
  const owned = useMemo(() => new Set(Object.keys(ownedRoster)), [ownedRoster])
  const game = games.find((item) => item.meta.id === activeGame) ?? games[0]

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
    ? game.builds?.[selectedBuildCharacter.id]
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

        <div className="sidebar-bottom">
          <button className="nav-item">
            <Settings2 size={18} /> Settings
          </button>
          <div className="profile-card">
            <div className="avatar">R</div>
            <div>
              <strong>Resonance User</strong>
              <small>Local profile</small>
            </div>
            <ChevronDown size={16} />
          </div>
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
            <button
              onClick={() => setIsSyncModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-800/80 border border-surface-700/80 text-zinc-300 hover:text-white hover:border-cyan-500/40 text-xs font-semibold transition-all cursor-pointer shadow-sm"
              title="Synchronize game dataset and view source reports"
            >
              <RefreshCw size={13} className="text-cyan-400" />
              <span>Sync Data</span>
            </button>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>ENGINE READY</span>
            </div>
            <button className="icon-button" aria-label="Help">
              <CircleHelp size={18} />
            </button>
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
                    className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${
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
          {activeTab === 'teams' && (
            <TeamsPage
              adapter={game}
              initialBossId={initialBossId}
              onNavigateToRoster={() => setActiveTab('roster')}
              onViewBuild={handleOpenBuild}
            />
          )}

          {activeTab === 'roster' && (
            <RosterPage
              adapter={game}
              onNavigateToBuilder={() => setActiveTab('teams')}
              onViewBuild={handleOpenBuild}
            />
          )}

          {activeTab === 'bosses' && (
            <BossPage
              adapter={game}
              onNavigateToBuilderWithBoss={handleNavigateToBuilderWithBoss}
              onViewBuild={handleOpenBuild}
            />
          )}

          {activeTab === 'builds' && (
            <BuildsPage
              adapter={game}
              onSelectCharacterBuild={handleOpenBuild}
            />
          )}

          {activeTab === 'materials' && (
            <MaterialsPage adapter={game} />
          )}

          <footer className="page-footer mt-12 pt-6 border-t border-surface-800/80 flex items-center justify-between text-xs text-zinc-500">
            <span>RESONANCE <span className="footer-separator">/</span> SMART GACHA COMPANION</span>
            <span className="flex items-center gap-1.5">
              <Code2 size={14} /> PHASE 3 ACTIVE · VERIFIED DATA
            </span>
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
        onClose={() => setIsSyncModalOpen(false)}
      />
    </main>
  )
}
