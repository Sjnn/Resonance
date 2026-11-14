# Resonance - Test Status & Verification Matrix

All tests below are verified with Vitest (`npx vitest run`), ESLint (`npm run lint`), TypeScript strict compilation (`npx tsc --noEmit`), and packaging via `electron-builder`.
Under project policy, no test is reported as passing unless it executes and passes.

## Test Summary
- **Total Test Suites:** 20
- **Total Executed Tests:** 107
- **Total Passed:** 107 (100%)
- **Total Failed:** 0
- **Type Check Errors:** 0 (`tsc --noEmit` clean, 0 errors)
- **ESLint Errors:** 0 (`eslint src/ electron/` clean, 0 errors, 0 warnings)
- **Production Build:** Success (`npm run build` -> dist/ in ~800ms)
- **Packaged Electron Installer:** Verified configured (`release/Resonance Setup 1.0.0.exe`)

## Diagnostic Report Phases
- **Phase 3 (B-04 through B-14):** Complete; pipeline correctness fixes verified.
- **Phase 4 (U-01, U-02, U-04, U-06, U-12):** Complete; UI/UX correctness fixes verified.
- **Phase 5 (R-01, F-01, B-23, U-05, U-11, B-22):** Complete; unified dataset IPC/store, real sync states, and hydration gating verified.
- **Phase 6 (F-04, F-05, F-09, U-07 to U-09, F-10):** Complete; guide availability, data-quality states, accessible dialogs, roster transfer, and asset cleanup verified.
- **Phase 7 (R-04, R-05, R-06, R-12, B-24):** Complete; dead code/dependencies removed, documentation synchronized, and B-24 recorded as an open question without synergy changes.
- **Phases 0-2:** Complete; environment preparation, technical reconnaissance, data pipeline, sync UI, and data-safety foundations verified in prior phase commits.

### Phase 5 Focused Tests
- [x] `dataStore-browser-fallback`: Uses bundled adapter data without network access (`dataStore.test.ts`)
- [x] `dataStore-ipc-refresh`: Loads active unified dataset and updates the WuWa adapter (`dataStore.test.ts`)
- [x] `dataStore-restore-seed`: Restores bundled data through the IPC bridge (`dataStore.test.ts`)
- [x] `SyncModal-browser-offline`: Does not fabricate synchronization results in browser mode (`SyncModal.test.tsx`)
- [x] `SyncModal-conflicts`: Displays the reported conflict count (`SyncModal.test.tsx`)
- [x] `SyncModal-reset`: Clears synchronization results after close and reopen (`SyncModal.test.tsx`)

### Phase 6 Focused Tests
- [x] `roster-snapshot-export-import`: Exports versioned roster data and restores it through schema validation (`rosterStore.test.ts`)
- [x] `roster-snapshot-rejection`: Rejects malformed imports without changing the existing roster (`rosterStore.test.ts`)
- [x] `CharacterCard-unverified`: Displays an explicit unverified-data badge (`CharacterCard.test.tsx`)
- [x] `CharacterCard-image-reset`: Resets image fallback when the character image changes (`CharacterCard.test.tsx`)
- [x] `BuildsPage-missing-guide`: Displays the missing-guide state for characters without verified builds (`BuildsPage.test.tsx`)

### Phase 7 Verification
- [x] `dead-code-cleanup`: TypeScript no-unused checks and ESLint pass after removing verified orphaned files, dependencies, and exports.
- [x] `synergy-logic-preserved`: No changes made to `src/engine/adapters/wuwa/synergy.ts`.
- [x] `documentation-sync`: Phase status, architecture, open questions, and exact test totals are synchronized across project documentation.

---

## 1. Sync UI & Diff Presentation Tests (`src/components/SyncModal.test.tsx`)
- [x] `modal-visibility`: Renders only when `isOpen` is true (`SyncModal.test.tsx`)
- [x] `dataset-stats-guarantee`: Displays entity breakdown (Characters, Weapons, Echoes, Bosses) and user roster protection guarantee (`SyncModal.test.tsx`)
- [x] `per-site-status-and-diff`: Invokes `window.api.syncData()`, displays per-site badges (Akademiya, ArabWuWa, wuwa-ids, Prydwen) and snapshot diff cards (`SyncModal.test.tsx`)
- [x] `modal-close-action`: Invokes `onClose` callback when user clicks Done or Close (`SyncModal.test.tsx`)

## 2. Main Process Data Pipeline Tests (`electron/pipeline/pipeline.test.ts`)
- [x] `parser-akademiya-characters`: Extracts and unescapes React Server Components `initialData` into normalized character entities (`pipeline.test.ts`)
- [x] `parser-akademiya-weapons-echoes`: Parses weapon and echo entities from Akademiya HTML fixtures (`pipeline.test.ts`)
- [x] `parser-arabwuwa-json`: Parses ArabWuWa JSON entities with stat curves, buffs, and beneficial echo substats (`pipeline.test.ts`)
- [x] `parser-wuwa-ids-markdown`: Extracts canonical Kuro game IDs from markdown and identifies test/training weapons (`pipeline.test.ts`)
- [x] `normalizer-seed-preservation`: Preserves established combat roles and synergy tags for existing resonators (`pipeline.test.ts`)
- [x] `normalizer-incomplete-character-isolation`: Newly synchronized resonators receive `dataComplete: false`, empty roles, and empty synergy tags until community verification (`pipeline.test.ts`)
- [x] `normalizer-weapon-cleaning`: Drops training, tyro, and test weapons while keeping signature weapons (`pipeline.test.ts`)
- [x] `merge-conflict-logging`: Logs disagreements to `conflicts.json` and enforces explicit primary source priority (`pipeline.test.ts`)
- [x] `storage-atomic-rollback`: Atomically writes unified dataset with `.bak` preservation and rolls back if dataset is corrupt (`pipeline.test.ts`)
- [x] `sync-e2e-roster-isolation`: Executes complete pipeline from fixtures and verifies `roster.json` is never overwritten or modified (`pipeline.test.ts`)

## 3. Electron Roster Persistence Tests (`electron/rosterStorage.test.ts`, `src/store/rosterStorageAdapter.test.ts`)
- [x] `storage-non-existent`: Loading when no file exists returns `{ success: true, data: null }` (`rosterStorage.test.ts`)
- [x] `storage-reject-invalid`: Rejects non-object payloads cleanly without saving (`rosterStorage.test.ts`)
- [x] `storage-atomic-backup`: Atomically saves roster JSON, maintains `.bak` copy on subsequent writes (`rosterStorage.test.ts`)
- [x] `storage-corruption-recovery`: Detects malformed/corrupt JSON, quarantines file to `roster.corrupt.<timestamp>.json`, restores cleanly from `.bak` copy (`rosterStorage.test.ts`)
- [x] `storage-unrecoverable-corruption`: Gracefully reports corrupt file when no backup exists without crashing (`rosterStorage.test.ts`)
- [x] `storage-data-status`: Reports verified offline dataset entity metrics computed dynamically (30 characters, 123 weapons, 9 echo sets, 5 bosses) (`rosterStorage.test.ts`)
- [x] `storage-backup-protection`: Protects existing backup file from being overwritten when active file is corrupt (B-08) (`rosterStorage.test.ts`)
- [x] `adapter-browser-mode`: Transparently uses `localStorage` when `window.api` is undefined (`rosterStorageAdapter.test.ts`)
- [x] `adapter-electron-ipc`: Bridges store mutations to `window.api.loadRoster` and `saveRoster` when in Electron shell (`rosterStorageAdapter.test.ts`)
- [x] `adapter-error-resilience`: Gracefully handles IPC disconnection without breaking state (`rosterStorageAdapter.test.ts`)
- [x] `adapter-corruption-rejection`: Rejects with error on `{ success: false }` load without silently wiping user roster (B-20) (`rosterStorageAdapter.test.ts`)
- [x] `adapter-save-failure-throw`: Throws on `{ success: false }` save error preventing silent save failures (B-20) (`rosterStorageAdapter.test.ts`)

## 4. Seed Snapshot Offline Tests (`scripts/exportSeed.test.ts`)
- [x] `seed-export`: Exports and verifies offline seed snapshot with exact counts (30 characters, 123 weapons, 9 echo sets, 5 bosses) (`exportSeed.test.ts`)

## 5. Store & Ownership State Tests (`src/store/rosterStore.test.ts`)
- [x] `ownership-toggle`: Adding and removing characters from owned state (`rosterStore.test.ts`)
- [x] `per-game-isolation`: WuWa roster state does not bleed into other game profiles (`rosterStore.test.ts`)
- [x] `sequence-tracking`: Supports sequence / constellation level tracking (S0-S6) (`rosterStore.test.ts`)
- [x] `active-game-switch`: Switching active game updates state and view (`rosterStore.test.ts`)
- [x] `weapon-equipment`: Assigns, updates, and removes equipped weapon on owned character (`rosterStore.test.ts`)
- [x] `sequence-unowned-safety`: Calling `setSequences` on unowned characters returns unchanged state without creating malformed entries (B-18) (`rosterStore.test.ts`)
- [x] `sequence-clamping`: Strictly clamps sequences between 0 and 6 (B-18) (`rosterStore.test.ts`)
- [x] `weapon-sequence-preservation`: Repeated `setOwned` calls preserve equipped weapon and sequences (B-19) (`rosterStore.test.ts`)
- [x] `schema-migration-v0-to-v1`: Migrates legacy unversioned state to version 1 while preserving all existing character IDs and deep-merging empty game defaults (B-21) (`rosterStore.test.ts`)
- [x] `roster-snapshot-export-import`: Exports and imports only schema-validated version 1 roster snapshots (`rosterStore.test.ts`)

## 6. Engine & Optimizer Tests (`src/engine/optimizer.test.ts`, `src/engine/adapters/wuwa/synergy.test.ts`, `src/engine/adapters/wuwa/builds.test.ts`)
- [x] `team-generation`: Given owned WuWa characters, generates team of 3 (`synergy.test.ts`)
- [x] `team-count`: Correctly generates 1, 2, or 3 teams (`synergy.test.ts`)
- [x] `overlap-enforced`: With `allowOverlap: false`, no character ID is shared between teams (`synergy.test.ts`)
- [x] `overlap-allowed`: With `allowOverlap: true`, characters can be shared when needed (`synergy.test.ts`)
- [x] `ownership-filter`: Standard mode only includes owned characters; planning mode includes all (`optimizer.test.ts`, `synergy.test.ts`)
- [x] `planning-mode`: Enables team generation even when owned roster is empty (`synergy.test.ts`)
- [x] `role-coverage`: Requires at least one Main DPS and one Sustain character (`optimizer.test.ts`)
- [x] `insufficient-roster`: Warns when candidate pool has fewer characters than needed (`synergy.test.ts`)
- [x] `meta-team-smoke`: Known meta-composition (Jiyan + Mortefi + Verina) scores high synergy (`synergy.test.ts`)
- [x] `boss-weakness-match`: Boosts score when team elements match target boss weaknesses (`synergy.test.ts`)
- [x] `score-confidence`: Maintains evidence tier indicators and honest confidence scoring (`synergy.test.ts`)
- [x] `weight-isolation`: Scoring weights remain isolated in configuration files (`synergy.test.ts`)
- [x] `combinations`: Iterative k-combinations engine handles arbitrary pool sizes (`optimizer.test.ts`)
- [x] `builds-lookup`: Validates verified character builds, enforces `CHARACTERS_WITHOUT_BUILD` allowlist, and tests `hasBuild()` helper (`builds.test.ts`)

## 7. UI Component & Page Tests
- [x] `CharacterCard-unowned`: Unowned card renders element, rarity, and "Add to Roster" action (`CharacterCard.test.tsx`)
- [x] `CharacterCard-owned`: Owned card displays sequence level (S0-S6) and stepper (`CharacterCard.test.tsx`)
- [x] `CharacterCard-no-image`: Gracefully falls back to procedural CSS element card when image is absent (`CharacterCard.test.tsx`)
- [x] `CharacterCard-compact`: Renders compact mode for horizontal lineup cards (`CharacterCard.test.tsx`)
- [x] `BuildDetailModal-render`: Displays 4-3-3-1-1 echo stat priorities and weapon rankings (`BuildDetailModal.test.tsx`)
- [x] `TeamsPage-empty`: Empty roster renders actionable empty state with planning mode trigger (`TeamsPage.test.tsx`)
- [x] `TeamsPage-planning`: Toggling planning mode generates teams immediately (`TeamsPage.test.tsx`)
- [x] `TeamsPage-results`: Renders generated lineups with score breakdowns (`TeamsPage.test.tsx`)
- [x] `TeamsPage-coming-soon`: Non-active game adapters display `ComingSoonPage` (`TeamsPage.test.tsx`)
- [x] `RosterPage-search`: Search input filters characters by name or weapon type (`RosterPage.test.tsx`)
- [x] `RosterPage-element-filter`: Element pills filter characters by specific element (`RosterPage.test.tsx`)
- [x] `RosterPage-owned-only`: "Owned only" toggle restricts view to owned resonators (`RosterPage.test.tsx`)
- [x] `BossPage-tactics`: Renders boss counter-team recommendations and elemental vulnerabilities (`BossPage.test.tsx`)
- [x] `BuildsPage-rotations`: Displays verified skill rotations and energy requirements (`BuildsPage.test.tsx`)
- [x] `BuildsPage-missing-guide`: Clearly marks characters without a verified build guide (`BuildsPage.test.tsx`)
- [x] `RosterPage-roster-transfer`: Provides JSON export/import controls and a confirmation dialog for clearing roster data (`RosterPage.tsx`)

## 8. Materials Planner & Aggregation Tests (`src/engine/adapters/wuwa/materials.test.ts`, `src/pages/MaterialsPage.test.tsx`)
- [x] `materials-aggregate-owned`: Groups material requirements for owned characters (`materials.test.ts`)
- [x] `materials-shared-grouping`: Identifies shared materials across resonators (e.g. Coriolus for Jiyan & Mortefi) (`materials.test.ts`)
- [x] `materials-empty-handling`: Safely handles empty input or unverified IDs (`materials.test.ts`)
- [x] `materials-summary-stats`: Computes tracked resonators and unique material counts (`materials.test.ts`)
- [x] `materials-category-sorting`: Enforces deterministic category ordering: Boss -> Specialty -> Forgery -> Weekly (`materials.test.ts`)
- [x] `MaterialsPage-empty-state`: Renders helpful empty state when no resonators are owned (`MaterialsPage.test.tsx`)
- [x] `MaterialsPage-aggregated-display`: Renders categorized cards for World Boss, Regional Flora, Forgery, and Weekly challenge drops (`MaterialsPage.test.tsx`)
- [x] `MaterialsPage-farming-efficiency`: Displays smart farming efficiency insight banner when shared materials exist (`MaterialsPage.test.tsx`)
- [x] `MaterialsPage-coming-soon`: Renders `ComingSoonPage` when non-active game adapter is selected (`MaterialsPage.test.tsx`)

## 9. Cross-Verification & Data Integrity Tests (`electron/pipeline/crossVerification.test.ts`)
- [x] `cross-verify-kuro-ids`: Confirms every seed character matches Kuro's official raw ID and element encoding prefix (`crossVerification.test.ts`)
- [x] `cross-verify-build-weapons`: Validates all weapon recommendations against verified catalogs and verifies no internal test/training artifacts are present (`crossVerification.test.ts`)
- [x] `cross-verify-ascension-coverage`: Ensures all 14 verified builds contain non-empty, community-confirmed 4-tier material definitions (`crossVerification.test.ts`)
