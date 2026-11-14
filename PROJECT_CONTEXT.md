# Project Context: Resonance

## Current Status
- **Phase:** Phase 8 - Ultimate UI Modernization and Bulletproof Asset Resolution
- **State:** ✅ Complete
- **Completed in Phase 8:**
  - Permanent Bulletproof Image Resolution: Integrated verified direct CDN fallback mappings in `src/utils/imageUrl.ts` and `electron/pipeline/normalizer.cjs` for characters (Lily, Suoming/Souming, Rover variants) and Calamity bosses (Desolate Apparition, etc.).
  - Generated High-Fidelity Local Vector Assets: Provisioned all missing local SVGs in `public/images/wuwa/characters/` (`lily.svg`, `suoming.svg`, `souming.svg`) and `public/images/wuwa/bosses/` (`desolate-apparition.svg`, `mourning-aix.svg`, `tempest-mephis.svg`, `impermanence-heron.svg`, `bell-borne-geochelone.svg`, `feilian-beringal.svg`).
  - Procedural Holographic Resonator & Boss Avatars: Implemented `ProceduralAvatar.tsx` and `ProceduralBossAvatar.tsx` with dynamic element color gradients, holographic resonance rings, tactical crosshairs, and typography so no entity ever renders a blank circle or raw letter box.
  - UI/UX Modernization Overhaul: Upgraded layout, sidebar, topbar, character cards, boss encounter directory, build guides, and team builder with modern dark theme glassmorphism (`backdrop-blur-xl`), glowing active states, refined typography, and smooth micro-interactions.
  - Clean Roster & Data Integrity: Integrated defensive filtering in `dataStore.ts` and `normalizer.cjs` to permanently block non-playable event assets, banners, camera icons, or corrupted entries from appearing in the user roster.
  - Comprehensive Verification: 23 test suites, 140 tests passing (100%), 0 TypeScript errors, 0 ESLint warnings, clean Vite production build.
- **In Progress / Next Steps:**
  - Production packaging and release verification. B-24 remains documented as an open question for future manual verification.
- **Last Verified Check:**
  - `vitest`: 23 test suites, 140 tests passed (100%)
  - `tsc --noEmit`: 0 errors
  - `eslint src/ electron/`: 0 errors, 0 warnings
  - `npm run build`: Success (Vite + tsc)
  - `electron-builder`: Packaging configuration verified for Windows NSIS installer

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
