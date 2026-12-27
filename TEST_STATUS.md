# Resonance - Test Status & Verification Matrix

All tests below are verified with Vitest (`npx vitest run`), ESLint (`npx eslint src/ electron/`), TypeScript strict compilation (`npx tsc --noEmit`), and production build (`npm run build`).
Under project policy, no test is reported as passing unless it executes and passes.

## Test Summary
- **Total Test Files / Suites:** 28
- **Total Executed Tests:** 176
- **Total Passed:** 176 (100%)
- **Total Failed:** 0
- **Type Check Errors:** 0 (`tsc --noEmit` clean, 0 errors)
- **ESLint Errors:** 0 (`eslint src/ electron/` clean, 0 errors, 0 warnings)
- **Production Build:** Success (`npm run build` -> dist/ clean)
- **Release Status:** Pending manual verification checks T1–T8 (not marked release-ready yet)

## Phase 11 Verification: Verified-Only Upstream Data (`resonance-data`)
- [x] **Zero Fabricated / Derived Fallbacks:** Removed `ELEMENT_WEAKNESS_FALLBACK`, `curatedEnrichment.json`, `deriveSkillPriority`, `deriveRotationGuide`, synthetic `roleSummary`, and auto-`community-consensus` from `electron/pipeline/datasetTransform.cjs`; imported builds carry `evidenceTier: 'owner'` (`"Owner Curated"` badge in `BuildDetailModal`).
- [x] **Legacy Scrapers & Directories Removed:** Removed `akademiyaParser`, `arabwuwaParser`, `game8Parser`, `wuwaIdsParser`, `normalizer.cjs`, `mergeEngine.cjs`, legacy fixtures, `data/sources/arabwuwa`, `data/sources/wuwa-ids`, `electron/sources/wuwa-ids`, and `data/processed`; `Sjnn/resonance-data` is the sole primary data source (`61` characters, `87` weapons, `38` bosses, `36` echoes, `61` builds).
- [x] **Sync Security & Integrity:** `fetcher.cjs` enforces a strict `https://raw.githubusercontent.com/Sjnn/resonance-data/` allowlist; `pipeline.cjs` requires a valid upstream `manifest.json` with a 64-char hex `sha256` (fail-closed abort on missing/malformed manifest or `sha256` mismatch before any disk write) and short-circuits `upToDate: true` when cached `sourceSha256` matches.
- [x] **Honest UI Fallbacks & Offline-First Images:** `BossPage`, `BuildsPage`, and `BuildDetailModal` render `"Data not available yet"` for any missing upstream fields; `CharacterCard` renders `"Unknown weapon"` for unknown `weaponId`; `ImageWithFallback` rejects external `http:`/`https:` URLs cleanly.

## Phase D Verification: Build Config, Electron Test Types, Seed Script, and Attribution (D1 - D6)
- [x] **D1: Electron-builder Packaging Exclusions:**
  - `package.json` `build.files` updated to include `dist/**/*`, `electron/**/*`, `package.json`, and explicitly exclude `!electron/**/*.test.*` and `!electron/**/fixtures/**`.
  - `electron/sources/wuwa-ids/**` remains included so `LICENSE` ships.
  - Packaging installer was neither executed nor verified; app icon remains unprovisioned.
- [x] **D2: TypeScript Include & Electron Test Types:**
  - Added `"electron/**/*.test.ts"` to `tsconfig.json` `include` and `"node"` to `compilerOptions.types`.
  - Added declaration file `electron/rosterStorage.d.cts` and cleaned up inferred parameter types in `electron/pipeline/pipeline.test.ts`.
  - `tsc --noEmit` runs with 0 errors without `@ts-expect-error` or loosening strictness.
- [x] **D3: Dead Code Elimination & Seed Script Separation:**
  - Verified and deleted orphaned `electron/pipeline/assetManager.cjs`.
  - Removed unused `autoprefixer` from `package.json` `devDependencies`.
  - Created standalone `scripts/export-seed.mjs` for `npm run build:seed`.
  - Converted `scripts/exportSeed.test.ts` into a strictly read-only validation test that does not write to disk.
- [x] **D4: AboutModal Attribution & Kuro Disclaimer:**
  - Added "Data sources" section to `src/components/AboutModal.tsx` listing WuWa Akademiya ("Terms not verified"), ArabWuWa ("non-commercial only" per SOURCE.txt), Game8 ("Terms not verified"), and yuhkix/wuwa-ids (MIT License notice).
  - Preserved Kuro Games non-affiliation disclaimer.
  - Added 3 unit tests in `src/components/AboutModal.test.tsx` (all passing).
- [x] **D5: Documentation and Blocker Synchronization:**
  - Added Open Blockers (`L-01`, `L-02`, `L-03`, `B-24`) to `DEVELOPMENT_PLAN.md`.
  - Recorded accurate status for `R-06` (open/partial) and `F-04` (completed).
  - Recorded honest Phase 8 summary ("unrequested scope expansion, partially reverted in Phase 9").
  - Removed unverified claims regarding packaged installer.
- [x] **D6: Verification Suite Synchronization:**
  - Vitest suite count: 27 files, 189 passing tests.
  - `TEST_STATUS.md` and `DEVELOPMENT_PLAN.md` synchronized.

## Phase C Verification: State, Reactivity, Security, F-04 (C1 - C6)
- [x] **C1: Version Persistence (B-21):**
  - `src/store/rosterStorageAdapter.ts` preserves `{ version, state }` through Electron IPC rather than stripping version.
  - On load, returns `{ version, state }` unchanged when version is present; returns `{ version: 0, state }` for legacy files to trigger v0 -> v1 migration.
  - Second load does not re-run migration.
  - Legacy roster files (`{ activeGame, owned }` without version) load, migrate, and preserve all character IDs.
  - Verified by tests in `src/store/rosterStorageAdapter.test.ts` and `src/store/rosterStore.test.ts`.
- [x] **C2: IPC Roster Schema & Sender Origin Validation (B-16):**
  - `validateRosterPayload` in `electron/rosterStorage.cjs` strictly validates payloads: `activeGame` allowlist (`['wuwa', 'zzz', 'endfield', 'nte']`), plain object `owned`, `characterId === key`, integer `sequences` 0..6, `planningOnly` boolean, optional `weaponId` string.
  - Rejects unknown top-level keys, prototype pollution (`__proto__`, `constructor`), and payloads exceeding 1MB (`Buffer.byteLength`).
  - Accepts both Shape A (`{ version: 1, state: {...} }`) and Shape B legacy (`{ activeGame, owned }`).
  - `isSenderOriginValid` validates `event.senderFrame.url` across all IPC handlers (`roster:*`, `data:*`), allowing only dev origins (`http://localhost:5173`, `http://127.0.0.1:5173`) and packaged `file:` paths strictly relative to `dist/`.
  - Verified by 21 unit tests in `electron/ipcSecurity.test.ts`.
- [x] **C3: Secure Navigation & Process Monitoring (B-17):**
  - `will-navigate` in `electron/main.cjs` replaces prefix check with strict `path.relative(distDir, filePath)` check (disallowing `..` and absolute traversal).
  - Permission requests denied via `session.defaultSession.setPermissionRequestHandler((_, __, cb) => cb(false))`.
  - Renderer crash logging wired via `webContents.on('render-process-gone', ...)`.
- [x] **C4: Clean Encoding & Relative Favicon (U-12):**
  - Root `index.html` confirmed without UTF-8 BOM (no U+FEFF).
  - Favicon link set to relative `./favicon.svg` for `file://` compatibility.
  - Verified by `electron/csp.test.ts`.
- [x] **C5: Immutable DataStore & Page Reactivity:**
  - `applyDataset` in `src/store/dataStore.ts` eliminates `splice` mutations on static adapter arrays, updating Zustand store state immutably (`useDataStore.setState({ dataset })`).
  - `src/App.tsx` creates a reactive `activeAdapter` (`{ ...game, characters: dataset.characters, weapons: dataset.weapons, bosses: dataset.bosses, equipment: dataset.echoes }`) via `useMemo` and passes it to all workspace pages.
  - Pages (`RosterPage`, `TeamsPage`, `BossPage`, `BuildsPage`, `MaterialsPage`) derive collections reactively from `useDataStore` selectors so `useMemo` deps update dynamically after sync.
  - Verified by unit test in `src/pages/RosterPage.test.tsx` asserting new characters appear dynamically without filter interaction.
- [x] **C6: Elimination of Fake Builds & F-04 Inversion:**
  - `src/engine/fallbackBuild.ts` deleted.
  - `createFallbackBuild` removed from `electron/pipeline/normalizer.cjs` and its exports.
  - `BuildsPage` and `BuildDetailModal` render the exact text `Guide not available yet` with no weapons/echo/stat/rotation sections when `hasBuild(id) === false`.
  - `BuildsPage.test.tsx` verified to assert `Guide not available yet` is present for characters in `CHARACTERS_WITHOUT_BUILD` and absent for characters with verified builds.
  - `BuildDetailModal.test.tsx` verified for `build: undefined`.
  - `MaterialsPage.test.tsx` verified to skip characters without builds without error.

## Phase B Verification: Pipeline Safety & Mutex (B1 - B8)
- [x] **B1: Total-Failure Rule (B-06):**
  - In `runSyncPipeline`, if no source produces live data (`status === 'Success'` or `'Success (Fixture)'`) and `offlineOnly: false`: returns `{ success: false, reason: 'No source reachable; dataset unchanged', sources }` without writing dataset.json, conflicts.json, or modifying timestamps.
  - Verified by unit test asserting `dataset.json` and `conflicts.json` remain byte-identical before and after a totally failing sync.
- [x] **B2: Extended Candidate Validation (`validateCandidate`):**
  - Validates `characters`, `weapons`, `bosses`, and `echoes`.
  - Ensures all 4 collections are arrays and non-empty when previous dataset was non-empty.
  - Enforces count drop guard (<= 10% reduction per collection).
  - Enforces non-empty string `id` and `name` on all records, and unique IDs within each collection.
  - Enforces `element`, `weaponType`, and `rarity` on characters where `dataComplete === true`.
  - Comprehensive unit tests covering all reject and accept scenarios.
- [x] **B3: Single Atomic Write & Mutex Integration:**
  - Asset caching bounded with a 60s total deadline and non-fatal error handling.
  - Downloaded asset URLs applied directly to `candidate` before validation and single write.
  - Fire-and-forget second write (`void cacheDatasetAssets`) completely eliminated.
  - `isSyncing` mutex in `main.cjs` covers the entire sync pipeline lifecycle from initiation through single commit.
- [x] **B4: Write Return Value Verification:**
  - `saveConflicts` in `atomicStorage.cjs` updated to return `{ success: boolean, error?: string }`.
  - `runSyncPipeline` verifies return values of both `saveUnifiedDataset` and `saveConflicts`; on failure returns `{ success: false, error }`.
  - Unit tests verifying failure return when filesystem write fails.
- [x] **B5: Polite Crawling Rate Limiting:**
  - `PoliteFetcher` constructor enforces minimum `delayMs = Math.max(DEFAULT_ORIGIN_DELAY_MS, options.delayMs ?? DEFAULT_ORIGIN_DELAY_MS)` (2000ms minimum).
  - Removed `delayMs: 1000` override from `pipeline.cjs`.
  - Raised `SOURCE_DEADLINE_MS` to 45000ms to accommodate polite rate limiting.
  - Unit test verifying fake timer throttling on repeated same-origin calls.
- [x] **B6: Honest User-Agent Header:**
  - Fabricated GitHub URL removed from `DEFAULT_USER_AGENT`.
  - Set to `ResonanceApp/<version> (desktop fan tool)` with `// TODO(owner): add a real contact URL` comment.
  - Unit test asserting string pattern and absence of fabricated URLs/emails.
- [x] **B7: Schema Versioning & ISO Synced Version:**
  - Hardcoded `'1.1.0-synced'` replaced with `schemaVersion: 1` and `version: 'synced-<ISO timestamp>'`.
  - Backward compatibility verified: `loadUnifiedDataset` safely loads older payloads without `schemaVersion`.
- [x] **B8: External Sources Inventory Documented:**
  - Comprehensive inventory of all 12 external endpoints contacted by the pipeline recorded in `DEVELOPMENT_PLAN.md` with URL, purpose, and terms-of-use verification status.

## Phase A Verification: Offline-First Image Policy (A1 - A8)
- [x] **A1: Remote Image URLs & Hotlinking Removed:**
  - Deleted `DIRECT_CHARACTER_IMAGE_URLS` and `DIRECT_BOSS_IMAGE_URLS` from `src/utils/imageUrl.ts`, `src/pages/BossPage.tsx`, and `electron/pipeline/normalizer.cjs`.
  - Deleted `PRYDWEN_ROVER_CARD` and rover URL override from `src/components/CharacterCard.tsx`.
  - Deleted `getDirectCharacterImageUrl` and `getDirectBossImageUrl` from `electron/pipeline/normalizer.cjs`.
  - Zero runtime remote image URLs remain in `src/`.
- [x] **A2: Renderer Image Resolution Order:**
  - Resolution strictly limited to: (1) bundled `/images/...` or `resonance-asset://...`, (2) fallback procedural vector avatars (`ProceduralAvatar` / `ProceduralBossAvatar`).
  - Removed `remoteImageUrl` rendering from `ImageWithFallback`, `CharacterCard`, `BuildDetailModal`, `WeaponSelectModal`, `BossPage`, `BuildsPage`, and `TeamsPage`.
- [x] **A3: Strict Content Security Policy:**
  - Root `index.html` updated with `img-src 'self' data: blob: file: resonance-asset:;` (no `https:` or `http:` in `img-src`).
  - UTF-8 BOM removed from `index.html`.
  - Verified by `electron/csp.test.ts`.
- [x] **A4: Rover Duplicate Art Remediation:**
  - `Rover-Havoc.png` removed from `public/images/wuwa/characters/`.
  - `rover-havoc` configured with `imageUrl: undefined` to render via `ProceduralAvatar`.
  - Verified by `electron/characters.test.ts` (ensures no two character IDs share byte-identical bundled image files).
- [x] **A5: Bundled Image Path Resolution:**
  - `keepOnlyExistingBundledImages` stops using `process.cwd()`; resolves via injected `bundledRoots` (`path.join(app.getAppPath(), 'dist')` + `process.resourcesPath`).
  - Verified by unit test in `electron/pipeline/pipeline.test.ts`.
- [x] **A7: De-duplicated Junk-Entity Filter:**
  - Removed renderer blacklist in `src/store/dataStore.ts`.
  - All filtering preserved centrally in main-process pipeline validator `electron/pipeline/normalizer.cjs`.
  - Verified by unit test in `electron/pipeline/pipeline.test.ts`.
- [x] **A8: Image Attribution Registry Updated:**
  - `src/assets/IMAGE_SOURCES.md` updated to document offline-first policy, unverified provenance of community PNGs, and procedural SVG placeholders.

## Test Suite Inventory (28 Test Files, 176 Tests)
1. `electron/characters.test.ts` (1 test)
2. `electron/csp.test.ts` (3 tests)
3. `electron/ipcSecurity.test.ts` (21 tests)
4. `electron/pipeline/crossVerification.test.ts` (3 tests)
5. `electron/pipeline/pipeline.test.ts` (24 tests)
6. `electron/rosterStorage.test.ts` (7 tests)
7. `scripts/exportSeed.test.ts` (1 test)
8. `src/App.test.tsx` (1 test)
9. `src/components/AboutModal.test.tsx` (3 tests)
10. `src/components/BuildDetailModal.test.tsx` (3 tests)
11. `src/components/CharacterCard.test.tsx` (8 tests)
12. `src/components/ElementIcon.test.tsx` (3 tests)
13. `src/components/ImageWithFallback.test.tsx` (2 tests)
14. `src/components/SyncModal.test.tsx` (7 tests)
15. `src/components/WeaponSelectModal.test.tsx` (4 tests)
16. `src/engine/adapters/wuwa/builds.test.ts` (6 tests)
17. `src/engine/adapters/wuwa/materials.test.ts` (7 tests)
18. `src/engine/adapters/wuwa/synergy.test.ts` (13 tests)
19. `src/engine/optimizer.test.ts` (5 tests)
20. `src/pages/BossPage.test.tsx` (6 tests)
21. `src/pages/BuildsPage.test.tsx` (5 tests)
22. `src/pages/MaterialsPage.test.tsx` (6 tests)
23. `src/pages/RosterPage.test.tsx` (5 tests)
24. `src/pages/TeamsPage.test.tsx` (5 tests)
25. `src/store/dataStore.test.ts` (4 tests)
26. `src/store/rosterStorageAdapter.test.ts` (6 tests)
27. `src/store/rosterStore.test.ts` (11 tests)
28. `src/utils/imageUrl.test.ts` (6 tests)
