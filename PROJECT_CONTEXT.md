# Project Context: Resonance

## Current Status
- **Phase:** Phase 7 - Documentation & Dead-Code Cleanup (Final Phase)
- **State:** ✅ Complete
- **Completed in Phases 4-7:**
  - Game8 Data Sourcing: Integrated Game8 (game8.co) alongside Prydwen and WuWa Akademiya across `characters.ts`, `weapons.ts`, `bosses.ts`, `echoes.ts`, and `builds.ts`.
  - Complete Roster: Expanded `wuwaCharacters` from 14 to 30 resonators (Camellya, Xiangli Yao, Lingyang, Jianxin, Danjin, Chixia, Yangyang, Taoqi, Aalto, Yuanwu, Youhu, Lumi, plus Carlotta, Roccia, Phoebe, Brant with `dataComplete: false`).
  - Asset System: Provisioned structured directories in `public/images/wuwa/` (`characters/`, `weapons/`, `bosses/`, `echoes/`) and generated vector assets for all 123 weapons, 5 bosses, 9 echoes, and all characters.
  - Asset Registry: Strictly logged every entity path, license basis, and attribution in `src/assets/IMAGE_SOURCES.md`.
  - Weapons Database: All 123 weapons equipped with `imageUrl: '/images/wuwa/weapons/{id}.svg'` and Game8 cross-referencing.
  - Bosses & Echoes: All 5 bosses and 9 echo sets equipped with `imageUrl` references.
  - State Layer: Enhanced `rosterStore.ts` with `weaponId` per character and `setEquippedWeapon` / `getEquippedWeapon` actions (tested in `rosterStore.test.ts`).
  - Offline Seed: Updated `data/seed-snapshot.json` and `electron/seed-snapshot.json` to 30 characters, 123 weapons, 9 echoes, 5 bosses.
  - Phase 5 data IPC/store, real sync behavior, and roster hydration gate.
  - Phase 6 missing-guide and unverified-data states, optimizer guard, accessible Radix dialogs, About modal, roster JSON transfer, confirmation dialog, and duplicate image cleanup.
  - Phase 7 npm-only dependency cleanup, removal of stale backups/starter code/orphaned exports, final documentation synchronization, and B-24 open-question logging.
- **In Progress / Next Steps:**
  - No planned diagnostic phases remain. B-24 is documented as an open question for future manual verification.
- **Last Verified Check:**
  - `vitest`: 20 test suites, 107 tests passed (100%)
  - `tsc --noEmit`: 0 errors
  - `eslint src/`: 0 errors, 0 warnings
  - `npm run build`: Success (Vite + tsc) in ~2.33s
  - `electron-builder`: Packaging configuration remains verified (`Resonance Setup 1.0.0.exe` NSIS installer)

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
- **State Management:** Zustand 5.0.16 (persisted roster state plus unified `dataStore`)
- **Data Layer:** Electron `dataService` with atomic unified snapshots and typed preload IPC
- **UI:** Lucide React, local `@fontsource/dm-sans`, local `@fontsource/space-grotesk`, and Radix Dialog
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
│   │   ├── AboutModal.tsx
│   │   ├── ConfirmDialog.tsx
│   │   ├── elementUtils.ts
│   │   ├── ScoreBar.tsx
│   │   ├── SyncModal.tsx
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
│   │   ├── dataStore.ts        # Unified dataset state and adapter hydration
│   │   └── rosterStore.ts      # Roster ownership state and active game slice
│   ├── App.tsx                 # Root application layout and navigation shell
│   ├── index.css               # Tailwind tokens, surface palette, and element themes
│   └── main.tsx                # React DOM entry point
├── electron/                   # Main process, preload bridge, data service, and pipeline
├── package.json                # Project configuration and script hooks
├── tsconfig.json               # TypeScript strict configuration
├── vite.config.ts              # Vite configuration
└── vitest.config.ts            # Vitest environment setup
```

---

## Open Questions / Future Considerations
1. **B-24 — Wuthering Waves Element Resonance verification:**
   Confirm the exact in-game Element Resonance/team synergy rule with a manually
   verified authoritative source before changing any scoring behavior. The current
   `src/engine/adapters/wuwa/synergy.ts` implementation is intentionally unchanged
   and is not an authoritative formula claim.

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
