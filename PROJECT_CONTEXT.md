# Project Context: Resonance

## Current Status
- **Phase:** Phase 0 - Technical Recon (WuWa Only - Report Only, No Extractors)
- **State:** ⏳ Awaiting User Approval (Reconnaissance complete; report presented; zero extractors written)
- **Last Verified Check:**
  - `vitest`: 13 test suites, 50 tests passed (100%)
  - `tsc --noEmit`: 0 errors
  - `eslint src/`: 0 errors, 0 warnings
  - `npm run build`: Success (Vite + tsc)
  - `electron-builder`: Successfully built `release/win-unpacked` and `release/Resonance Setup 1.0.0.exe` (126 MB NSIS installer)
  - Persistence: Atomic JSON in `app.getPath('userData')/roster.json` with `.bak` and corrupt-file quarantine/recovery verified by unit tests
  - Seed Snapshot: Packaged in `data/seed-snapshot.json` and `electron/seed-snapshot.json` for offline first launch

---

## Project Overview
Resonance is a smart, privacy-first desktop Gacha Team Optimizer and character intelligence platform supporting:
- **Wuthering Waves (WuWa)** (Primary active adapter)
- **Zenless Zone Zero (ZZZ)** (Adapter stub / Coming Soon)
- **Arknights: Endfield** (Adapter stub / Coming Soon)
- **Neverness to Everness (NTE)** (Adapter stub / Coming Soon)

The application provides:
- Visual character rosters with filters, rarity indicators, sequence/constellation trackers, and ownership management.
- Multi-team generation (1, 2, or 3 teams) with strict independent roster or shared-resonator constraints.
- Transparent synergy scoring separating game mechanics, community consensus, and heuristic estimates.
- Boss encounter tactics and elemental vulnerability counter-team generators.
- Verified character builds, 4-3-3-1-1 echo stat priorities, weapon recommendations, and step-by-step combat rotation guides.
- Offline-first execution: all core data bundled locally with zero paid services or required backend.

---

## Tech Stack
- **Desktop Shell:** Electron (contextIsolation: true, nodeIntegration: false, preload IPC bridge)
- **Frontend Framework:** React 18.3.1 + TypeScript ~6.0.3
- **Build Tool:** Vite 8.3.4 + Tailwind CSS 4.3.3
- **Routing:** HashRouter (for reliable `file://` protocol rendering in packaged Electron)
- **State Management:** Zustand 5.0.16 (persisting user roster via Electron IPC in Phase -1)
- **Icons & Motion:** Lucide React, Framer Motion
- **Testing:** Vitest 5.0.5, React Testing Library, jsdom
- **Linting & Formatting:** ESLint 10, typescript-eslint, Prettier

---

## Project Structure
```
Resonance/
├── data/                       # Source snapshots and processed game datasets
│   ├── processed/              # Merged and imported datasets
│   └── sources/                # Upstream source snapshots (arabwuwa, wuwa-ids, etc.)
├── public/
│   └── images/wuwa/            # Verified local character portrait assets
├── scripts/                    # Offline data processing and ingestion scripts
├── src/
│   ├── assets/                 # Metadata and image licensing registry (IMAGE_SOURCES.md)
│   ├── components/             # Reusable UI components
│   │   ├── BuildDetailModal.tsx
│   │   ├── CharacterCard.tsx
│   │   ├── ComingSoonPage.tsx
│   │   ├── elementUtils.ts
│   │   ├── ScoreBar.tsx
│   │   └── TeamCard.tsx
│   ├── engine/                 # Game optimizer & multi-game adapter architecture
│   │   ├── adapters/
│   │   │   ├── endfield/       # Arknights: Endfield adapter stub
│   │   │   ├── nte/            # Neverness to Everness adapter stub
│   │   │   ├── wuwa/           # Wuthering Waves adapter (characters, echoes, bosses, builds, weights)
│   │   │   └── zzz/            # Zenless Zone Zero adapter stub
│   │   ├── GameAdapter.ts      # Unified adapter interface contract
│   │   ├── optimizer.ts        # Pure combination and constraint evaluation engine
│   │   ├── registry.ts         # Multi-game registration map
│   │   └── types.ts            # Canonical data types and provenance schema
│   ├── pages/                  # Top-level view controllers
│   │   ├── BossPage.tsx        # Boss encounters, combat tactics, and counter-teams
│   │   ├── BuildsPage.tsx      # Weapon rankings, Echo sonatas, 4-3-3-1-1 stats, and rotations
│   │   ├── RosterPage.tsx      # Resonator ownership tracking and filter gallery
│   │   └── TeamsPage.tsx       # Live team composition optimizer and constraint manager
│   ├── store/
│   │   └── rosterStore.ts      # Roster ownership state and active game slice
│   ├── App.tsx                 # Root application layout and navigation shell
│   ├── index.css               # Tailwind tokens, surface palette, and element themes
│   └── main.tsx                # React DOM entry point
├── electron/                   # (To be created in Phase -1) Main process & preload scripts
├── package.json                # Project configuration and script hooks
├── tsconfig.json               # TypeScript strict configuration
├── vite.config.ts              # Vite configuration
└── vitest.config.ts            # Vitest environment setup
```

---

## Known Issues & Technical Debt
1. **4 ESLint React Hooks Errors (`react-hooks/rules-of-hooks`):**
   - In `src/pages/BossPage.tsx`, `src/pages/BuildsPage.tsx`, `src/pages/RosterPage.tsx`, and `src/pages/TeamsPage.tsx`, `useMemo` is invoked after an early return checking `if (adapter.meta.status !== 'ACTIVE') return <ComingSoonPage ... />`.
   - Scheduled for clean fix in Phase -1 by moving hooks before the conditional render check.
2. **Persistence Mechanism:**
   - Currently persists to browser `localStorage`; must be replaced in Phase -1 with atomic file persistence in `app.getPath('userData')/roster.json` with corrupt-file detection and backup recovery.
3. **Electron Shell:**
   - Electron wrapper, main process, preload script, and electron-builder configurations are not yet set up.

---

## Strict Development Rules
1. **Preserve Working Functionality:** Never rewrite or restructure existing UI or engine code arbitrarily. Make minimal, surgical changes.
2. **Dual Execution Mode:** `npm run dev` (web Vite dev server) must continue to work alongside Electron execution.
3. **Electron Security:** `contextIsolation: true`, `nodeIntegration: false`. No arbitrary IPC or filesystem access exposed to the renderer. All IPC inputs strictly validated in the main process.
4. **Data Integrity & Provenance:**
   - Never invent stats, damage numbers, or placeholder data as verified facts.
   - User roster and preferences must never be overwritten during data synchronizations.
   - Atomic writes (temp file then rename), rollback snapshots, and corrupt-file recovery must protect user and game data.
5. **Phase Gating:**
   - Execute phases sequentially: Phase Init -> Phase -1 -> Phase 0 -> Phase 1 -> Phase 2 -> Phase 3.
   - Phase 0 is strictly report-only. Stop and present the technical report for review before writing any Phase 1 extractors.
6. **Task Tracking:** Always update the Task Tracker in `DEVELOPMENT_PLAN.md` and the Current Status in `PROJECT_CONTEXT.md` before starting each task and immediately upon completion.
