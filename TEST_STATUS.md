# Resonance - Test Status & Verification Matrix

All tests below are verified with Vitest (`npx vitest run`), ESLint (`npx eslint src/ electron/`), TypeScript strict compilation (`npx tsc --noEmit`), and production build (`npm run build`).
Under project policy, no test is reported as passing unless it executes and passes.

## Test Summary
- **Total Test Files / Suites:** 25
- **Total Executed Tests:** 146
- **Total Passed:** 146 (100%)
- **Total Failed:** 0
- **Type Check Errors:** 0 (`tsc --noEmit` clean, 0 errors)
- **ESLint Errors:** 0 (`eslint src/ electron/` clean, 0 errors, 0 warnings)
- **Production Build:** Success (`npm run build` -> dist/ clean in ~930ms)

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

## Test Suite Inventory (25 Test Files, 146 Tests)
1. `electron/csp.test.ts` (3 tests)
2. `electron/characters.test.ts` (1 test)
3. `electron/rosterStorage.test.ts` (7 tests)
4. `electron/pipeline/pipeline.test.ts` (37 tests)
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
