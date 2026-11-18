# Resonance - Image Sources & Licensing Tracking

This registry records the origin and licensing basis for character portraits, weapon icons, boss illustrations, and equipment media assets in Resonance.

## Offline-First Policy Notice
At runtime, Resonance is strictly offline-first. **No external images are loaded over the internet.** Image resolution is restricted to bundled assets (`/images/...`) and local `resonance-asset://` protocol caches. When a bundled asset is not present or unverified, the renderer falls back to local SVG placeholders and procedural vector avatars (`ProceduralAvatar` / `ProceduralBossAvatar`).

## 1. Character Portraits (`public/images/wuwa/characters/`)

- **Bundled PNGs:** Sourced from imported community media kits; origins and licensing are unverified.
- **Bundled SVGs:** Procedural vector placeholders generated for characters lacking verified raster portraits.
- **Rover art policy:** `rover-spectro` retains its bundled portrait (`Rover-Spectro.png`). Because `Rover-Havoc.png` was byte-identical to `Rover-Spectro.png` and did not truthfully represent Rover (Havoc), the duplicate was removed; `rover-havoc` resolves via `ProceduralAvatar`.

| Character ID | Image Path | Classification | Status / Notes |
|---|---|---|---|
| `jiyan` | `/images/wuwa/characters/Jiyan.png` | Bundled PNG | Unverified community asset |
| `jinhsi` | `/images/wuwa/characters/Jinhsi.png` | Bundled PNG | Unverified community asset |
| `changli` | `/images/wuwa/characters/Changli.png` | Bundled PNG | Unverified community asset |
| `calcharo` | `/images/wuwa/characters/Calcharo.png` | Bundled PNG | Unverified community asset |
| `encore` | `/images/wuwa/characters/Encore.png` | Bundled PNG | Unverified community asset |
| `yinlin` | `/images/wuwa/characters/Yinlin.png` | Bundled PNG | Unverified community asset |
| `zhezhi` | `/images/wuwa/characters/Zhezhi.png` | Bundled PNG | Unverified community asset |
| `verina` | `/images/wuwa/characters/Verina.png` | Bundled PNG | Unverified community asset |
| `shorekeeper` | `/images/wuwa/characters/Shorekeeper.png` | Bundled PNG | Unverified community asset |
| `mortefi` | `/images/wuwa/characters/Mortefi.png` | Bundled PNG | Unverified community asset |
| `sanhua` | `/images/wuwa/characters/Sanhua.png` | Bundled PNG | Unverified community asset |
| `baizhi` | `/images/wuwa/characters/Baizhi.png` | Bundled PNG | Unverified community asset |
| `rover-spectro` | `/images/wuwa/characters/Rover-Spectro.png` | Bundled PNG | Unverified community asset |
| `rover-havoc` | *None* | ProceduralAvatar | Duplicate PNG removed; renders via ProceduralAvatar |
| `camellya` | `/images/wuwa/characters/camellya.svg` | Procedural SVG | Bundled vector placeholder |
| `xiangli-yao` | `/images/wuwa/characters/xiangli-yao.svg` | Procedural SVG | Bundled vector placeholder |
| `lingyang` | `/images/wuwa/characters/lingyang.svg` | Procedural SVG | Bundled vector placeholder |
| `jianxin` | `/images/wuwa/characters/jianxin.svg` | Procedural SVG | Bundled vector placeholder |
| `danjin` | `/images/wuwa/characters/danjin.svg` | Procedural SVG | Bundled vector placeholder |
| `chixia` | `/images/wuwa/characters/chixia.svg` | Procedural SVG | Bundled vector placeholder |
| `yangyang` | `/images/wuwa/characters/yangyang.svg` | Procedural SVG | Bundled vector placeholder |
| `taoqi` | `/images/wuwa/characters/taoqi.svg` | Procedural SVG | Bundled vector placeholder |
| `aalto` | `/images/wuwa/characters/aalto.svg` | Procedural SVG | Bundled vector placeholder |
| `yuanwu` | `/images/wuwa/characters/yuanwu.svg` | Procedural SVG | Bundled vector placeholder |
| `youhu` | `/images/wuwa/characters/youhu.svg` | Procedural SVG | Bundled vector placeholder |
| `lumi` | `/images/wuwa/characters/lumi.svg` | Procedural SVG | Bundled vector placeholder |
| `carlotta` | `/images/wuwa/characters/carlotta.svg` | Procedural SVG | Bundled vector placeholder |
| `roccia` | `/images/wuwa/characters/roccia.svg` | Procedural SVG | Bundled vector placeholder |
| `phoebe` | `/images/wuwa/characters/phoebe.svg` | Procedural SVG | Bundled vector placeholder |
| `brant` | `/images/wuwa/characters/brant.svg` | Procedural SVG | Bundled vector placeholder |

## 2. Boss Portraits (`public/images/wuwa/bosses/`)

All boss portrait assets in `public/images/wuwa/bosses/` are procedural SVG vector placeholders:

| Boss ID | Image Path | Classification |
|---|---|---|
| `crownless` | `/images/wuwa/bosses/crownless.svg` | Procedural SVG placeholder |
| `dreamless` | `/images/wuwa/bosses/dreamless.svg` | Procedural SVG placeholder |
| `thundering-mephis` | `/images/wuwa/bosses/thundering-mephis.svg` | Procedural SVG placeholder |
| `inferno-rider` | `/images/wuwa/bosses/inferno-rider.svg` | Procedural SVG placeholder |
| `fallacy-of-no-return` | `/images/wuwa/bosses/fallacy-of-no-return.svg` | Procedural SVG placeholder |

## 3. Echo Sonata Sets (`public/images/wuwa/echoes/`)

All echo set assets in `public/images/wuwa/echoes/` are procedural SVG vector placeholders.

## 4. Weapons Database (`public/images/wuwa/weapons/`)

All weapon assets in `public/images/wuwa/weapons/` are procedural SVG vector placeholders.
