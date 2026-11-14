import { act, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const hydration = vi.hoisted(() => ({
  hasHydrated: false,
}))

vi.mock('./store/rosterStore', () => {
  const state = {
    activeGame: 'wuwa',
    owned: { wuwa: {}, zzz: {}, endfield: {}, nte: {} },
    setActiveGame: vi.fn(),
  }
  const useRosterStore = Object.assign(
    (selector: (value: typeof state) => unknown) => selector(state),
    {
      persist: {
        hasHydrated: () => hydration.hasHydrated,
        onFinishHydration: () => () => undefined,
      },
    }
  )
  return { useRosterStore }
})

vi.mock('./engine/registry', () => ({
  getAllGames: () => [{
    meta: { id: 'wuwa', name: 'Wuthering Waves', shortName: 'WuWa', status: 'ACTIVE', accentColor: '#fff' },
    builds: {},
  }],
}))

vi.mock('./pages/TeamsPage', () => ({ TeamsPage: () => <div>Teams</div> }))
vi.mock('./pages/RosterPage', () => ({ RosterPage: () => <div>Roster</div> }))
vi.mock('./pages/BossPage', () => ({ BossPage: () => <div>Bosses</div> }))
vi.mock('./pages/BuildsPage', () => ({ BuildsPage: () => <div>Builds</div> }))
vi.mock('./pages/MaterialsPage', () => ({ MaterialsPage: () => <div>Materials</div> }))
vi.mock('./components/BuildDetailModal', () => ({ BuildDetailModal: () => null }))
vi.mock('./components/SyncModal', () => ({ SyncModal: () => null }))
vi.mock('./components/AboutModal', () => ({ AboutModal: () => null }))

import App from './App'

describe('App startup hydration gate', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    hydration.hasHydrated = false
    window.api = undefined
  })

  it('leaves the loading screen when roster hydration stalls', async () => {
    render(<App />)
    expect(screen.getByText('Loading your roster...')).toBeInTheDocument()

    await act(async () => {
      vi.advanceTimersByTime(3000)
    })

    expect(screen.queryByText('Loading your roster...')).not.toBeInTheDocument()
    expect(screen.getByText('Teams')).toBeInTheDocument()
    vi.useRealTimers()
  })
})
