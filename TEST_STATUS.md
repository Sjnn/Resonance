# Resonance - Test Status & Verification Matrix

All tests below are verified with Vitest (`npx vitest run`), ESLint (`npx eslint src/ electron/`), TypeScript strict compilation (`npx tsc --noEmit`), and production build (`npm run build`).
Under project policy, no test is reported as passing unless it executes and passes.

## Test Summary
- **Total Test Files / Suites:** 25
- **Total Executed Tests:** 161
- **Total Passed:** 161 (100%)
- **Total Failed:** 0
- **Type Check Errors:** 0 (`tsc --noEmit` clean, 0 errors)
- **ESLint Errors:** 0 (`eslint src/ electron/` clean, 0 errors, 0 warnings)
- **Production Build:** Success (`npm run build` -> dist/ clean in ~699ms)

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

## Test Suite Inventory (25 Test Files, 161 Tests)
1. `electron/csp.test.ts` (3 tests)
2. `electron/characters.test.ts` (1 test)
3. `electron/rosterStorage.test.ts` (7 tests)
4. `electron/pipeline/pipeline.test.ts` (52 tests)
5. `electron/pipeline/crossVerification.test.ts` (3 tests)
6. `src/App.test.tsx` (1 test)
7. `src/components/BuildDetailModal.test.tsx` (2 tests)
8. `src/components/CharacterCard.test.tsx` (7 tests)
9. `src/components/ImageWithFallback.test.tsx` (2 tests)
10. `src/components/SyncModal.test.tsx` (7 tests)
11. `src/components/WeaponSelectModal.test.tsx` (4 tests)
12. `src/engine/optimizer.test.ts` (4 tests)
13. `src/engine/adapters/wuwa/builds.test.ts` (5 tests)
14. `src/engine/adapters/wuwa/materials.test.ts` (7 tests)
15. `src/engine/adapters/wuwa/synergy.test.ts` (8 tests)
16. `src/pages/BossPage.test.tsx` (5 tests)
17. `src/pages/BuildsPage.test.tsx` (4 tests)
18. `src/pages/MaterialsPage.test.tsx` (5 tests)
19. `src/pages/RosterPage.test.tsx` (4 tests)
20. `src/pages/TeamsPage.test.tsx` (4 tests)
21. `src/store/dataStore.test.ts` (3 tests)
22. `src/store/rosterStorageAdapter.test.ts` (5 tests)
23. `src/store/rosterStore.test.ts` (11 tests)
24. `src/utils/imageUrl.test.ts` (6 tests)
25. `scripts/exportSeed.test.ts` (1 test)
