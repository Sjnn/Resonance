# Resonance - Development Plan & Execution Roadmap

## Task Tracker
- [x] **Phase Init - Project Memory & State Tracking**
  - [x] Inspect actual repository structure and document reality ✅ Done
  - [x] Create `PROJECT_CONTEXT.md` with overview, stack, structure, known issues, and rules ✅ Done
  - [x] Create `DEVELOPMENT_PLAN.md` with full plan and Task Tracker ✅ Done
- [x] **Phase -1 - Desktop Shell (Electron)**
  - [x] Fix the 4 existing react-hooks ESLint errors in BossPage, BuildsPage, RosterPage, TeamsPage ✅ Done
  - [x] Verify `npx tsc --noEmit`, `npx eslint src/`, `npx vitest run`, and `npm run build` pass ✅ Done
  - [x] Download and verify Electron Windows binary ✅ Done
  - [x] Set up Electron main process, preload script, and types (`contextIsolation: true`, `nodeIntegration: false`) ✅ Done
  - [x] Define typed IPC API bridge in preload (`syncData`, `getDataStatus`, `getData`, `restoreSeed`, `loadRoster`, `saveRoster`) ✅ Done
  - [x] Implement atomic roster persistence in `app.getPath('userData')/roster.json` with corrupt-file detection & backup recovery ✅ Done
  - [x] Integrate HashRouter / fallback handling for Electron `file://` protocol without breaking `npm run dev` ✅ Done
  - [x] Create seed snapshot builder/bundler so the app operates fully offline on first launch ✅ Done
  - [ ] Configure `electron-builder` packaging (installer packaging not verified / unexecuted; app icon unprovisioned) ⚠️ Open
  - [x] QA & Verification: Run all checks, verify IPC bridge and persistence tests, update TEST_STATUS.md ✅ Done
- [x] **Phase 0 - Technical Recon (WuWa Only - Report Only, No Extractors)** ✅ Done
  - [x] Inspect technical mechanics of `wuwatracker.com` (verify firsthand) ✅ Done
  - [x] Inspect technical mechanics of `prydwen.gg/wuthering-waves` (verify firsthand) ✅ Done
  - [x] Inspect technical mechanics of `wuthering.gg` (verify firsthand) ✅ Done
  - [x] Inspect technical mechanics of `wuwa.akademiya.app` (verify firsthand) ✅ Done
  - [x] Inspect technical mechanics of `game8.co/games/Wuthering-Waves` (verify firsthand) ✅ Done
  - [x] Inspect community GitHub datasets (e.g. `yuhkix/wuwa-ids`, `hakush.in`, `arabwuwa`) ✅ Done
  - [x] Write detailed technical breakdown report for each source (format, endpoints, payloads, rate limits) ✅ Done
  - [x] **GATE:** Report presented and approved by user ✅ Done
- [x] **Phase 1 - Data Pipeline in Main Process (WuWa Only)** ✅ Done
  - [x] Install axios + cheerio; set up pipeline module structure in `electron/pipeline/` ✅ Done
  - [x] Implement polite fetcher: identifiable User-Agent, >= 2s delays, response cache, exponential backoff ✅ Done
  - [x] Implement Akademiya RSC parser (characters, weapons, echoes, enemies) ✅ Done
  - [x] Implement ArabWuWa JSON parser (characters, weapons with stat curves) ✅ Done
  - [x] Save HTML/JSON test fixtures from live sources for offline parser testing ✅ Done
  - [x] Schema validator & normalizer with provenance (source, URL, timestamp) per field ✅ Done
  - [x] Merge engine with explicit source priority, conflict resolution, and `conflicts.json` logger ✅ Done
  - [x] Incomplete character isolation (`dataComplete: false`, excluded unless planning mode) ✅ Done
  - [x] Atomic writes (temp file then swap), rollback snapshots, and isolated source cache files ✅ Done
  - [x] Asset handler: download missing icons to `userData/assets` with fallback placeholder ✅ Done
  - [x] Wire pipeline into `data:sync` IPC handler and update `data:status` ✅ Done
  - [x] QA & Tests: parser tests on saved fixtures, merge tests, incomplete character tests ✅ Done
- [x] **Phase 2 - Sync UI** ✅ Done
  - [x] Build Sync Data UI dialog/panel with per-site progress and status indicators ✅ Done
  - [x] Implement diff report display (new / changed / removed) against local snapshot ✅ Done
  - [x] Ensure sync is user-triggered or opt-in on startup (no hidden background scraping) ✅ Done
  - [x] Update TEST_STATUS.md and verify all suites pass ✅ Done
- [x] **Phase 3 - More Sources / Materials** ✅ Done
  - [x] Ascension materials added to all 14 verified character builds ✅ Done
  - [x] BuildDetailModal enriched with materials section ✅ Done
  - [x] Cross-verification: integrate wuwa-ids source data to validate character/weapon IDs (`electron/pipeline/crossVerification.test.ts`) ✅ Done
  - [x] Materials Planner UI: aggregate materials needed for owned roster characters (`MaterialsPage.tsx`, `materials.ts`) ✅ Done
  - [x] Update TEST_STATUS.md and final verification ✅ Done
- [x] **Phase 4 - Visual & Data Architecture Upgrade (Game8 Integration & Asset Packaging)** ✅ Done
  - [x] Explicitly integrate Game8 alongside Prydwen and WuWa Akademiya as primary source across `characters.ts`, `weapons.ts`, `bosses.ts`, `echoes.ts`, and `builds.ts` ✅ Done
  - [x] Complete character roster expansion to all 30 playable & preview resonators with `dataComplete: false` isolation for unreleased units ✅ Done
  - [x] Provision directory structure and assets for all entities in `public/images/wuwa/` (characters, weapons, bosses, echoes) ✅ Done
  - [x] Strictly record all image paths and licensing origins in `src/assets/IMAGE_SOURCES.md` ✅ Done
  - [x] Weapon database update: all 123 weapons equipped with `imageUrl` pointing to `/images/wuwa/weapons/` ✅ Done
  - [x] Bosses & echoes update: all 5 bosses and 9 echo sets equipped with `imageUrl` references ✅ Done
  - [x] Zustand state layer: update `rosterStore.ts` with `weaponId` assignment API (`setEquippedWeapon`, `getEquippedWeapon`) ✅ Done
  - [x] Weapon Selection UI: build interactive `WeaponSelectModal` and integrate visual weapon slot into `CharacterCard.tsx` ✅ Done
  - [x] Boss UI Integration: update `TeamsPage.tsx` to display selected boss card with image, weaknesses, and tactics ✅ Done

## Diagnostic Report and Fix List Execution
- [x] **Phase 0: Environment & Tooling Prep** ✅ Done
  - [x] Update `eslint.config.js` to include and lint `**/*.cjs` files within `electron/` directory with `globals.node` ✅ Done
  - [x] Clean unused variables and lint errors across `electron/` files ✅ Done
  - [x] Verify `npm run build` operates cleanly ✅ Done
  - [x] Create git branch `fix/diagnostic-report` ✅ Done
- [x] **Phase 1: Make the suite green & honest (P0/P1)** ✅ Done
  - [x] Fix B-01: Compute character counts dynamically from seed/dataset in `electron/dataService.cjs`, `electron/rosterStorage.cjs` and `main.cjs` ✅ Done
  - [x] Fix B-02 & B-03: Add `CHARACTERS_WITHOUT_BUILD` allowlist for missing characters in `builds.test.ts` and create `hasBuild()` helper in `builds.ts` and `index.ts` ✅ Done
- [x] **Phase 2: Data Safety & Security (P0)** ✅ Done
  - [x] Fix B-18 & B-19: Fix `setSequences` in `rosterStore.ts` (clamp 0-6, prevent unowned malformations). Prevent `setOwned` from resetting weapons ✅ Done
  - [x] Fix B-20 & B-21: Handle `{success: false}` in `rosterStorageAdapter.ts`. Add `version: 1` to persistence and migration test ✅ Done
  - [x] Fix B-08: Implement atomic writes (`writeJsonAtomic`) in `rosterStorage.cjs` and `atomicStorage.cjs` with verified backup rotation ✅ Done
  - [x] Fix B-16 & B-17: Harden IPC in `main.cjs` (schema validation, size limits, restrict URLs, add `isSyncing` mutex, single instance lock) ✅ Done
- [x] **Phase 3: Pipeline Correctness (P0/P1)** ✅ Done
  - [x] Fix B-04: Fix `toSlug()` hyphens; build alias map from matching `wuwa-ids` names ✅ Done
  - [x] Fix B-05 to B-07, B-09 to B-14: Normalize `loadUnifiedDataset()`, carry forward old data, fix path resolution, report weapon status, eliminate invented data defaults ✅ Done
- [x] **Phase 4: UI/UX Correctness (P0/P1)** ✅ Done
  - [x] Fix U-01: Remove duplicated Boss card in `TeamsPage.tsx` ✅ Done
  - [x] Fix U-02: Replace invalid Tailwind classes (`py-0.2`) with valid pixel spacing ✅ Done
  - [x] Fix U-04: Remove dead Settings, Help, and profile controls ✅ Done
  - [x] Fix U-06: Remove remote Google Fonts, install local `@fontsource` packages, consolidate CSS ✅ Done
  - [x] Fix U-12: Fix encoding/title in `index.html` and add strict CSP `<meta>` tag ✅ Done
- [x] **Phase 5: Make Sync & State Real (P0/P1)** ✅ Done
  - [x] Fix R-01, F-01, B-23: Add `data:get`/`data:restoreSeed` IPC, Zustand dataStore, and remove simulated sync ✅ Done
  - [x] Fix U-05: Tie header/footer status text to the active dataset version and entity counts ✅ Done
  - [x] Fix U-11: Add offline browser notice, conflict reporting, roster protection, cancel/close, and seed restore controls ✅ Done
  - [x] Fix B-22: Gate the main UI on `hasHydrated()` and `onFinishHydration` ✅ Done
- [x] **Phase 6: Feature Polish (P1/P2)** ✅ Done
  - [x] Fix F-04: Guide not available yet UI state for unverified guides (reversing placeholder/fallback build generation) ✅ Done
  - [x] Fix F-05: Add "Unverified data" badges and exclude incomplete characters from normal optimization ✅ Done
  - [x] Fix F-09: Add About/Info modal with app/dataset information and Kuro Games disclaimer ✅ Done
  - [x] Fix U-07 to U-09: Migrate modals to Radix Dialog, reset image fallback state, and add roster clear confirmation ✅ Done
  - [x] Fix F-10: Add schema-validated roster JSON export/import ✅ Done
  - [x] Remove verified duplicate root character PNG assets and update fixture paths ✅ Done
- [x] **Phase 7: Documentation & Dead-Code Cleanup** ✅ Done
  - [x] Fix R-04, R-05: Remove unused package-manager metadata, backup snapshots, starter code, unused dependencies, and orphaned exports ✅ Done
  - [ ] R-06: `electron-builder` exclusions added in `package.json` (D1); app icon remains unprovisioned and installer packaging was not verified ⚠️ Open
  - [x] Fix R-12: Synchronize final architecture, phase status, and verification documentation ✅ Done
  - [x] B-24: Record the WuWa team resonance rule as an Open Question without changing synergy logic ✅ Done
- [x] **Phase 8: UI Modernization and Asset Enhancements (unrequested scope expansion, partially reverted in Phase 9)** ✅ Done
  - [x] Provision missing local SVG assets for upcoming resonators and endgame bosses ✅ Done
  - [x] Implement ProceduralAvatar and ProceduralBossAvatar vector fallback avatars ✅ Done
  - [x] Dark glassmorphism theme styling across App shell, CharacterCard, BossPage, BuildsPage, TeamsPage ✅ Done
- [x] **Phase A: Offline-First Image Policy (Phase 9 Corrective Pass)** ✅ Done
  - [x] A1: Remove all hardcoded external image URLs, hotlinks, and CDN helpers (`imageUrl.ts`, `CharacterCard.tsx`, `normalizer.cjs`, `BossPage.tsx`) ✅ Done
  - [x] A2: Renderer image resolution order restricted strictly to (1) bundled `/images/...` or `resonance-asset://...`, (2) procedural avatars; `remoteImageUrl` stripped from renderer components ✅ Done
  - [x] A3: Root `index.html` CSP updated to `img-src 'self' data: blob: file: resonance-asset:;` (no `https:`), UTF-8 BOM removed, relative favicon ✅ Done
  - [x] A4: Rover duplicate image resolved: byte-identical `Rover-Havoc.png` removed; `rover-havoc` resolves via `ProceduralAvatar`; uniqueness test added ✅ Done
  - [x] A5: `keepOnlyExistingBundledImages` in `pipeline.cjs` stops using `process.cwd()`; resolves via injected `bundledRoots` (`dist` + `resourcesPath`); test added ✅ Done
  - [x] A6: Remote asset caching restricted strictly to user-triggered sync with scraped records ✅ Done
  - [x] A7: De-duplicated `NON_CHARACTER_NAME_PATTERNS`: removed renderer blacklist in `dataStore.ts`, consolidated in pipeline validator with tests ✅ Done
  - [x] A8: `src/assets/IMAGE_SOURCES.md` updated to document offline-first policy, unverified provenance of community PNGs, and procedural placeholders ✅ Done
- [x] **Phase B: Pipeline Safety (Phase 9 Corrective Pass)** ✅ Done
  - [x] B1: Total-failure rule in `runSyncPipeline`: if no live data produced and not `offlineOnly`, return failure and write nothing; byte-identical test added ✅ Done
  - [x] B2: Extended `validateCandidate(prev, next)` across characters, weapons, bosses, and echoes with array, drop-guard, non-empty string id/name, uniqueness, and dataComplete checks; unit tests added ✅ Done
  - [x] B3: Single write + mutex: asset caching integrated before write (60s cap, non-fatal); fire-and-forget second write eliminated; `isSyncing` covers entire sync ✅ Done
  - [x] B4: Return values checked: `saveUnifiedDataset` and `saveConflicts` return checked; failures return `{ success: false, error }` ✅ Done
  - [x] B5: Politeness: `PoliteFetcher` minimum 2000ms delay enforced, `delayMs: 1000` removed from pipeline, `SOURCE_DEADLINE_MS` raised to 45000; timer test added ✅ Done
  - [x] B6: User-Agent: fabricated URL removed; formatted as `ResonanceApp/<version> (desktop fan tool)` with TODO comment; test added ✅ Done
  - [x] B7: Version format: hardcoded `1.1.0-synced` replaced with `schemaVersion: 1` and `synced-<ISO date>`; backward-compatibility test added ✅ Done
  - [x] B8: External sources inventory recorded below with purpose and terms of use verification status ✅ Done
- [x] **Phase C: State, Reactivity, Security, F-04 (Phase 9 Corrective Pass)** ✅ Done
  - [x] C1: Version persistence (B-21): `rosterStorageAdapter.ts` preserves `{ version, state }`, legacy files load and migrate v0 -> v1, validation accepts both shapes, tests verify migration non-recurrence and ID preservation ✅ Done
  - [x] C2: Roster save schema & sender origin validation (B-16): strict validation in `rosterStorage.cjs` (activeGame allowlist, plain object `owned`, integer sequences 0..6, planningOnly boolean, optional weaponId, prototype pollution check, 1MB cap, `isSenderOriginValid` origin verification on all IPC handlers, 21 unit tests in `electron/ipcSecurity.test.ts`) ✅ Done
  - [x] C3: Navigation hardening (B-17): `will-navigate` uses `path.relative` check against `distDir`, `session.defaultSession.setPermissionRequestHandler` denies all permissions, `render-process-gone` logged ✅ Done
  - [x] C4: Clean encoding (U-12): `index.html` confirmed free of UTF-8 BOM, relative favicon `./favicon.svg`, tested in `csp.test.ts` ✅ Done
  - [x] C5: DataStore reactivity: `applyDataset` eliminates `splice` mutations, active dataset exposed through `useDataStore` selector, fresh adapter object passed to pages, tested dynamic character addition in `RosterPage.test.tsx` ✅ Done
  - [x] C6: F-04 reversal: deleted `fallbackBuild.ts` and `createFallbackBuild` from `normalizer.cjs`, rendered exact text `Guide not available yet` without build sections when `hasBuild(id) === false`, updated tests in `BuildsPage.test.tsx`, `BuildDetailModal.test.tsx`, and `MaterialsPage.test.tsx` ✅ Done
- [x] **Phase D: Build Config, Electron Test Types, Seed Script, and Attribution (Phase 9 Corrective Pass)** ✅ Done
  - [x] D1: `package.json` `build.files` updated with exclusions `!electron/**/*.test.*` and `!electron/**/fixtures/**` while keeping `electron/sources/wuwa-ids/**` (and LICENSE) shipped; installer packaging not run/verified ✅ Done
  - [x] D2: `"electron/**/*.test.ts"` added to `tsconfig.json` `include`; type definitions added cleanly without `@ts-expect-error` or loosening strictness ✅ Done
  - [x] D3: Dead code cleaned: deleted unused `electron/pipeline/assetManager.cjs`, removed unused `autoprefixer`, separated seed export to `scripts/export-seed.mjs` and updated `scripts/exportSeed.test.ts` to be read-only validation ✅ Done
  - [x] D4: Data sources section added to `AboutModal.tsx` listing WuWa Akademiya, ArabWuWa, Game8, and yuhkix/wuwa-ids (with MIT license notice and terms statuses); unit tests added in `AboutModal.test.tsx` ✅ Done
  - [x] D5: Open blockers (`L-01`, `L-02`, `L-03`, `B-24`) documented, honest status for `R-06` and `F-04` updated, Phase 8 summary corrected, and unverified installer claims removed ✅ Done
  - [x] D6: Full verification suite executed and `TEST_STATUS.md` regenerated with real suite and test counts (27 test files, 192 tests passing) ✅ Done

## External Sources Inventory
The main-process data synchronization pipeline (`electron/pipeline/`) can contact the following external endpoints when triggered by the user (`data:sync`):

| External URL | Purpose | Terms of Use Status |
| :--- | :--- | :--- |
| `https://wuwa.akademiya.app/en/characters` | Ingestion of character names, raw IDs, elements, weapon types, and rarities | NOT VERIFIED |
| `https://wuwa.akademiya.app/en/weapons` | Ingestion of weapon names, rarities, weapon types, and stats | NOT VERIFIED |
| `https://wuwa.akademiya.app/enemies` | Ingestion of enemy/boss catalog, categories, and monster IDs | NOT VERIFIED |
| `https://arabwuwa.com/data/characters.json` | Secondary character verification, skill metadata, and ascension stats | Non-commercial only (per `SOURCE.txt` in repo) |
| `https://arabwuwa.com/data/weapons.json` | Secondary weapon verification, base stats, and stat curve definitions | Non-commercial only (per `SOURCE.txt` in repo) |
| `https://game8.co/games/Wuthering-Waves/archives/452489` | Tertiary character directory and build guides cross-verification | NOT VERIFIED |
| `https://game8.co/games/Wuthering-Waves/archives/452490` | Tertiary weapon directory and stat curves cross-verification | NOT VERIFIED |
| `https://game8.co/games/Wuthering-Waves/archives/572519` | Tertiary boss catalog and weekly hologram encounters cross-verification | NOT VERIFIED |
| `https://raw.githubusercontent.com/yuhkix/wuwa-ids/main/characters.md` | Authoritative ID cross-verification table for Kuro rawId to canonical slug mapping | MIT License (per `electron/sources/wuwa-ids/LICENSE`) |
| `https://raw.githubusercontent.com/yuhkix/wuwa-ids/main/weapons.md` | Authoritative ID cross-verification table for weapon IDs | MIT License (per `electron/sources/wuwa-ids/LICENSE`) |
| `https://wuwa.akademiya.app/UIResources/...` | Remote character/boss icon asset caching (bounded sync only, downloaded to `userData/assets`) | NOT VERIFIED |
| `https://assets.game8.jp/...` | Remote character/boss icon asset caching (bounded sync only, downloaded to `userData/assets`) | NOT VERIFIED |

## Open Blockers
- **L-01 — ArabWuWa Non-Commercial Restriction:** ArabWuWa data is marked non-commercial only in `SOURCE.txt` (`"Use: non-commercial project only. Do not sell, rent, or monetize."`), which restricts commercial distribution and licensing.
- **L-02 — Unverified Character Asset Provenance:** Bundled character PNG files in `public/images/wuwa/characters/` are community imports of unverified origin and provenance.
- **L-03 — Scraped Web Sources Terms of Use:** Terms of use of scraped websites (`wuwa.akademiya.app`, `game8.co`) are unverified.
- **B-24 — Wuthering Waves Element Resonance Verification:** Open design question regarding Wuthering Waves element team resonance synergy; synergy logic left untouched until verified against authoritative in-game mechanics.

## Deferred / Noticed
- **Desktop App Icon:** No app icon asset exists in the repository for electron-builder packaging (D1); packaging installer was neither executed nor verified.
- **Dead Code Cleanup:** `electron/pipeline/assetManager.cjs` and `autoprefixer` cleaned up in Phase D (D3).
- **Licensing Restrictions:**
  - ArabWuWa data is marked non-commercial only in `SOURCE.txt`, which restricts commercial distribution (L-01).
  - Bundled character PNG files are community imports of unverified origin (L-02).
  - Terms of use of scraped websites (Akademiya, Game8) are unverified (L-03).
- **Element Resonance Rule (B-24):** Open design question regarding Wuthering Waves element team resonance synergy; synergy logic left untouched.

## Open Questions / Future Considerations
- **B-24 — Wuthering Waves Element Resonance verification:** Confirm the exact in-game
  Element Resonance/team synergy rule and its applicability to all supported team
  contexts with a manually verified authoritative source. Until that verification is
  completed, `src/engine/adapters/wuwa/synergy.ts` remains unchanged and its current
  scoring behavior must not be presented as an authoritative game formula.

---

## Detailed Master Plan

### Phase -1 - Desktop shell (Electron) -- no scraping yet
- Wrap the existing React/Vite UI in Electron: main process, preload script,
  contextIsolation: true, nodeIntegration: false. Use HashRouter if file://
  causes blank renders.
- Renderer talks to main only through a typed IPC API exposed in preload:
  `window.api.syncData()`, `getDataStatus()`, `loadRoster()`, `saveRoster()`.
- Fix the 4 existing react-hooks eslint errors first; then tsc, eslint, vitest
  and build must all pass.
- Roster persisted as a JSON file in `app.getPath('userData')` with corrupt-file
  detection and backup recovery (replaces localStorage).
- Configure and package a Windows installer (.exe) with electron-builder (installer build not verified / unexecuted in this phase).
- Ship a seed snapshot (built from the repo's existing data) so the app works
  on first launch offline.

### Phase 0 - Technical Recon (report only, no extractors)
*Note: Phases 0 and 1 are currently restricted to the Wuthering Waves (WuWa) adapter only. Other games will follow later.*
For `wuwatracker.com`, `prydwen.gg/wuthering-waves`, `wuthering.gg`,
`wuwa.akademiya.app`, `game8.co/games/Wuthering-Waves`, and any community
GitHub datasets: inspect and report exact technical mechanics where data lives
(embedded JSON, XHR endpoints, sitemap + DOM structure, or JS client bundles)
and its precise format. Do not assume `__NEXT_DATA__` or manifest files; verify
firsthand. Write a technical breakdown report for each source. Stop and show me
the report before writing any extractors.

### Phase 1 - Data pipeline in the main process (WuWa Only)
- Fetching/parsing runs only in the main process: axios + cheerio; for dynamic
  pages use a hidden Electron BrowserWindow (no Playwright bundle).
- Identifiable User-Agent (app name + version), >= 2s between requests,
  response cache, exponential backoff on 429/5xx. On 403 or block, skip that
  site and mark as "failed/blocked".
- Extract facts only: IDs, names, element, weapon type, rarity, stats, material
  lists. No guide prose, no tier-list opinions.
- Handle assets for new/missing entities: Download character/weapon icons
  locally into `app.getPath('userData')/assets`. **Store paths relative to
  `userData/assets` in the JSON schema; resolve to absolute paths only in the
  main process.** Fall back to a default local placeholder icon if an
  image fetch fails or is missing.
- Normalize all sources into `src/engine/types.ts` with a validator. Record
  source + URL + fetched_at per field. Merge with explicit source priority and
  write `conflicts.json` on disagreement. Never invent missing fields.
- New characters are added with `dataComplete: false` and no roles/synergyTags;
  the optimizer warns or excludes them until reviewed.
- Writes are atomic (temp file then swap); keep the previous snapshot for
  rollback; one failing source must not affect the others.
- **Data Saving:** Save raw fetched data from each source into separate,
  isolated cache files first. Then, merge these files into the program's
  default unified local dataset in `app.getPath('userData')`. The UI must only
  read from this default merged file. Regenerate the data entities (e.g.,
  weapons, characters) from this final merged dataset.
- Start with `arabwuwa` + `wuwa-ids` (already in `data/sources`) and add additional
  sources as identified in Phase 0. Regenerate `weapons.ts` from merged data:
  drop Training/Tyro/test items, add missing weapons (Verdant Summit, etc.).

### Phase 2 - Sync UI
- "Sync Data" button: show per-site progress and per-site status (e.g.,
  "Prydwen: Success", "Game8: Blocked"), displaying actual source names so the
  user knows exactly which site succeeded or failed. The UI should also
  reflect a diff report (new / changed / removed) against the local snapshot.
- Update checks are user-triggered or opt-in on startup. No hidden background
  scraping.

### Phase 3 - More sources / materials
- Additional sources for cross-verification (roles, echo sets, builds) based
  on Phase 0 findings. Materials/ascension only together with a UI feature
  that uses it.

### QA (every phase)
- Parser tests run on saved fixtures, never on the live network.
- Add tests for the IPC bridge, file persistence/corruption recovery, merge and
  conflict handling, and **incomplete-character handling**.
- Update `TEST_STATUS.md` with real results only.

---

### Additional Requirements — Reliability, Data Integrity, and Delivery

1. **Protect existing user data:**
   - Keep the bundled seed data, synchronized game data, and personal user data logically separate.
   - Sync operations must never overwrite the user's owned roster, character settings, preferences, or other personal data.
   - Include schema versioning and safe migrations. **If a migration fails, preserve the original data and report the failure.**

2. **Safe synchronization:**
   - Validate the complete candidate snapshot before replacing the active snapshot.
   - Write to temporary files, validate them, and use a recoverable commit process.
   - **Preserve the last known-good snapshot and provide rollback.**
   - Never interpret an HTTP error, parser failure, timeout, or incomplete response as evidence that an entity was removed. Only report removals when supported by a complete and valid source snapshot.
   - **If a source fails, preserve its previous data and continue processing independent sources.**

3. **Honest technical source analysis:**
   - Phase 0 is strictly report-only. Do not implement extractors or modify datasets. Distinguish verified findings from assumptions.

4. **Data provenance and conflict handling:**
   - Store provenance per field. Define explicit source-priority and conflict-resolution rules.
   - Record disagreements in `conflicts.json`. Never invent missing fields or silently resolve an unresolved conflict.

5. **Electron security:**
   - Use `contextIsolation: true` and `nodeIntegration: false`.
   - **Do not expose unrestricted filesystem access, shell execution, or arbitrary IPC channels to the renderer. Do not bundle source-site credentials, API keys, or private tokens.**
   - Validate IPC inputs in the main process. Restrict navigation and external URL handling.

6. **Verification and reporting:**
   - Before each phase, inspect the existing implementation.
   - Run the required checks and report actual exit codes and results. Keep `TEST_STATUS.md` synchronized.

7. **Phase gates:**
   - Complete Phase Init and Phase -1, then verify the Electron application before proceeding to Phase 0.
   - Complete Phase 0 and present the source-by-source technical report for review.
   - **Stop and wait for explicit approval before starting any part of Phase 1 (including local data processing) and before implementing any extractors.**
   - The same explicit approval gating applies before proceeding to Phase 2 and Phase 3.
   - Do not silently proceed to a later phase if the current phase has failing checks.
