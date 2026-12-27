# Resonance

An offline-first desktop team builder and roster companion for gacha RPGs, built with Electron, React, TypeScript, Tailwind CSS, and Vite.

**Wuthering Waves** is fully supported today with 61 resonators, 87 weapons, 38 bosses, 36 Echo Sonata sets, and 61 owner-curated build guides. **Zenless Zone Zero**, **Arknights: Endfield**, and **Neverness to Everness** are planned as future integrations (`COMING SOON`).

## Features

- **Meta-Accurate Wuthering Waves Team Builder**
  - Evaluates teams across 6 weighted scoring modules: **Role Coverage** (`25%`), **Buff/Debuff Synergy** (`35%`), **Meta Alignment** (`15%`), **Rotation Harmony** (`10%`), **Echo Sonata Synergy** (`5%`), and **Boss Weakness / RES Match** (`10%`).
  - Matches directed `providesTags → needsTags` buffs (Outro/damage-type/element amps, Negative Status, Tune mechanics) and caps generic utility buffs so non-synergistic lineups do not tie at the top.
  - Highlights verified **`Meta Core`** pairings (`bestPartners` + neutral handling for unranked newer resonators) and flags **`ATK Buff Mismatch`** warnings when an ATK-only support is paired with an HP- or DEF-scaling carry.
  - Favors ideal field-time balance (1 sustained carry + 2 quickswap supports) and active team-buffing Sonata sets (`Rejuvenating Glow`, `Moonlit Clouds`, `Empyrean Anthem`, `Midnight Veil`, etc.).
  - Precomputed optimizer tables evaluate full 61-character Planning Mode lineups cleanly and deterministically without alphabetical tie-break bias.
- **Boss Elemental RES Scoring**
  - Respects explicit boss `weaknesses` and `resistances` when present.
  - When upstream weaknesses/resistances are empty, infers elemental RES from `boss.element` and penalizes Main DPS matching the boss's element (clearly labeled as `[estimate]`).
- **Offline-First & Safe Data Sync**
  - Ships with a complete bundled seed snapshot and local icons — no runtime external image hotlinking.
  - Syncs in the background from [`Sjnn/resonance-data`](https://github.com/Sjnn/resonance-data) with a strict host/repo allowlist, redirect blocking, and fail-closed `sha256` manifest verification before touching disk.
  - Protects your saved roster using atomic writes, backup recovery, schema validation, and non-destructive orphan entry notices.
  - Displays honest `"Data not available yet"` fallbacks instead of fabricated stats or guides.
- **Desktop Polish & Keyboard Shortcuts**
  - `Ctrl+K` / `Cmd+K`: focus the active page's search input.
  - `1`–`5`: switch workspace tabs (**Team Builder**, **My Roster**, **Boss Encounters**, **Build Guides**, **Materials**).
  - Compact missing-details notice inside build modals and export/import support for roster backups.

## Installation (Windows)

1. Download the latest Windows installer (`Resonance Setup 1.0.0.exe`) from the [GitHub Releases](https://github.com/Sjnn/Resonance/releases) page.
2. Run the installer and follow the setup wizard.
3. Launch **Resonance**, optionally add your owned characters in **My Roster**, or toggle **Planning Mode** in **Team Builder** to explore all 61 resonators.
4. Click **Sync Data** in the top bar anytime to pull verified dataset updates from `Sjnn/resonance-data`.

> **Note:** The Windows installer is currently unsigned, so Windows SmartScreen may show an unrecognized publisher warning on first launch.

## Development

```bash
npm install
npm run dev          # Start Vite renderer dev server
npm run dev:electron # Launch Electron shell
npm test             # Run Vitest suite
npx tsc --noEmit     # Type-check renderer & electron tests
npm run lint         # Run ESLint across src/ and electron/
npm run build        # Type-check and build production bundle to dist/
npm run package      # Build Windows NSIS installer into release/
```

## Data Sources & Disclaimer

- Game dataset source: [`Sjnn/resonance-data`](https://github.com/Sjnn/resonance-data)
- **Resonance** is a fan-made companion tool and is **not affiliated with, endorsed by, or sponsored by Kuro Games**. *Wuthering Waves* and all related characters, names, marks, and game assets are trademarks and intellectual property of Kuro Games.
