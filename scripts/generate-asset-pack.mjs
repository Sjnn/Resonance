import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')

const charactersDir = path.join(rootDir, 'public', 'images', 'wuwa', 'characters')
const weaponsDir = path.join(rootDir, 'public', 'images', 'wuwa', 'weapons')
const bossesDir = path.join(rootDir, 'public', 'images', 'wuwa', 'bosses')
const echoesDir = path.join(rootDir, 'public', 'images', 'wuwa', 'echoes')

// Ensure directories exist
for (const dir of [charactersDir, weaponsDir, bossesDir, echoesDir]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
}

// Elemental Themes
const ELEMENT_COLORS = {
  Glacio: { bg: '#0ea5e9', gradient: '#0284c7', glow: '#38bdf8', text: '#ffffff' },
  Fusion: { bg: '#f97316', gradient: '#ea580c', glow: '#fb923c', text: '#ffffff' },
  Electro: { bg: '#a855f7', gradient: '#9333ea', glow: '#c084fc', text: '#ffffff' },
  Aero: { bg: '#10b981', gradient: '#059669', glow: '#34d399', text: '#ffffff' },
  Spectro: { bg: '#eab308', gradient: '#ca8a04', glow: '#fde047', text: '#ffffff' },
  Havoc: { bg: '#ec4899', gradient: '#db2777', glow: '#f472b6', text: '#ffffff' },
}

const RARITY_COLORS = {
  S: { border: '#fbbf24', bg: '#451a03', badge: '#f59e0b', stars: '★★★★★' },
  A: { border: '#c084fc', bg: '#2e1065', badge: '#9333ea', stars: '★★★★' },
}

// 1. Generate Character SVG
function generateCharacterSvg(id, name, element, rarity) {
  const el = ELEMENT_COLORS[element] || ELEMENT_COLORS.Spectro
  const rar = RARITY_COLORS[rarity] || RARITY_COLORS.A
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <defs>
    <radialGradient id="charGlow" cx="50%" cy="40%" r="60%">
      <stop offset="0%" stop-color="${el.glow}" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="#0f172a" stop-opacity="0.95"/>
    </radialGradient>
    <linearGradient id="rarityBorder" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${rar.border}"/>
      <stop offset="100%" stop-color="${rar.badge}"/>
    </linearGradient>
  </defs>
  <rect width="256" height="256" rx="32" fill="#090d16"/>
  <rect x="6" y="6" width="244" height="244" rx="28" fill="url(#charGlow)"/>
  <rect x="6" y="6" width="244" height="244" rx="28" fill="none" stroke="url(#rarityBorder)" stroke-width="4" stroke-opacity="0.7"/>

  <!-- Stylized Emblem Silhouette -->
  <circle cx="128" cy="112" r="64" fill="#090d16" fill-opacity="0.6" stroke="${el.glow}" stroke-width="2" stroke-dasharray="6,4"/>
  <text x="128" y="128" font-family="system-ui, sans-serif" font-weight="900" font-size="44" fill="${el.text}" text-anchor="middle" letter-spacing="2">${initials}</text>

  <!-- Element Badge -->
  <rect x="20" y="20" width="84" height="26" rx="13" fill="${el.gradient}" fill-opacity="0.85"/>
  <text x="62" y="37" font-family="system-ui, sans-serif" font-weight="800" font-size="12" fill="#ffffff" text-anchor="middle">${element}</text>

  <!-- Rarity Stars Badge -->
  <rect x="180" y="20" width="56" height="26" rx="13" fill="${rar.bg}" stroke="${rar.border}" stroke-width="1.5"/>
  <text x="208" y="38" font-family="system-ui, sans-serif" font-weight="900" font-size="13" fill="${rar.border}" text-anchor="middle">${rarity === 'S' ? '5 ★' : '4 ★'}</text>

  <!-- Name Plate -->
  <rect x="14" y="202" width="228" height="40" rx="16" fill="#090d16" fill-opacity="0.85" stroke="#334155" stroke-width="1.5"/>
  <text x="128" y="228" font-family="system-ui, sans-serif" font-weight="800" font-size="14" fill="#f8fafc" text-anchor="middle">${name}</text>
</svg>`
}

// 2. Generate Weapon SVG
function generateWeaponSvg(id, name, type, rarity) {
  const rar = RARITY_COLORS[rarity] || RARITY_COLORS.A
  const initials = name.split(/[\s-#]+/).map(w => w[0]).join('').slice(0, 3).toUpperCase()

  const typeIcons = {
    Sword: '⚔',
    Broadblade: '🗡',
    Pistols: '⌖',
    Gauntlets: '🥊',
    Rectifier: '✦',
  }
  const icon = typeIcons[type] || '⚔'

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <defs>
    <radialGradient id="wepGlow" cx="50%" cy="40%" r="65%">
      <stop offset="0%" stop-color="${rar.badge}" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#0a0e17" stop-opacity="0.95"/>
    </radialGradient>
    <linearGradient id="wepBorder" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${rar.border}"/>
      <stop offset="100%" stop-color="${rar.badge}"/>
    </linearGradient>
  </defs>
  <rect width="256" height="256" rx="28" fill="#070a12"/>
  <rect x="6" y="6" width="244" height="244" rx="24" fill="url(#wepGlow)"/>
  <rect x="6" y="6" width="244" height="244" rx="24" fill="none" stroke="url(#wepBorder)" stroke-width="3" stroke-opacity="0.6"/>

  <!-- Weapon Type Icon & Initials -->
  <circle cx="128" cy="110" r="54" fill="#0b1120" stroke="${rar.border}" stroke-width="2"/>
  <text x="128" y="104" font-family="system-ui, sans-serif" font-size="28" fill="${rar.border}" text-anchor="middle">${icon}</text>
  <text x="128" y="132" font-family="system-ui, sans-serif" font-weight="900" font-size="16" fill="#f8fafc" text-anchor="middle" letter-spacing="1">${initials}</text>

  <!-- Top Badges -->
  <rect x="18" y="18" width="76" height="24" rx="12" fill="#1e293b" stroke="#334155" stroke-width="1"/>
  <text x="56" y="34" font-family="system-ui, sans-serif" font-weight="700" font-size="11" fill="#cbd5e1" text-anchor="middle">${type}</text>

  <rect x="188" y="18" width="50" height="24" rx="12" fill="${rar.bg}" stroke="${rar.border}" stroke-width="1.5"/>
  <text x="213" y="35" font-family="system-ui, sans-serif" font-weight="900" font-size="12" fill="${rar.border}" text-anchor="middle">${rarity === 'S' ? '5★' : '4★'}</text>

  <!-- Name banner -->
  <rect x="14" y="204" width="228" height="38" rx="14" fill="#0b1120" stroke="#334155" stroke-width="1.5"/>
  <text x="128" y="228" font-family="system-ui, sans-serif" font-weight="800" font-size="12" fill="#f1f5f9" text-anchor="middle">${name.length > 24 ? name.slice(0, 22) + '...' : name}</text>
</svg>`
}

// 3. Generate Boss SVG
function generateBossSvg(id, name, weaknesses = []) {
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

  const weakBadge = weaknesses.map((w, idx) => {
    const el = ELEMENT_COLORS[w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()] || { bg: '#64748b', text: '#fff' }
    const x = 20 + idx * 80
    return `<rect x="${x}" y="196" width="72" height="24" rx="12" fill="${el.bg}" fill-opacity="0.85"/>
    <text x="${x + 36}" y="212" font-family="system-ui, sans-serif" font-weight="800" font-size="11" fill="#fff" text-anchor="middle">${w.toUpperCase()}</text>`
  }).join('\n')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240" width="320" height="240">
  <defs>
    <radialGradient id="bossGlow" cx="50%" cy="45%" r="70%">
      <stop offset="0%" stop-color="#dc2626" stop-opacity="0.35"/>
      <stop offset="60%" stop-color="#1e1b4b" stop-opacity="0.7"/>
      <stop offset="100%" stop-color="#050814" stop-opacity="0.98"/>
    </radialGradient>
    <linearGradient id="bossFrame" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ef4444"/>
      <stop offset="50%" stop-color="#6366f1"/>
      <stop offset="100%" stop-color="#ec4899"/>
    </linearGradient>
  </defs>
  <rect width="320" height="240" rx="28" fill="#04060d"/>
  <rect x="6" y="6" width="308" height="228" rx="24" fill="url(#bossGlow)"/>
  <rect x="6" y="6" width="308" height="228" rx="24" fill="none" stroke="url(#bossFrame)" stroke-width="3" stroke-opacity="0.75"/>

  <!-- Boss Center Sigil -->
  <polygon points="160,45 220,105 160,165 100,105" fill="#0f172a" fill-opacity="0.75" stroke="#ef4444" stroke-width="2"/>
  <text x="160" y="115" font-family="system-ui, sans-serif" font-weight="900" font-size="28" fill="#f8fafc" text-anchor="middle" letter-spacing="3">${initials}</text>

  <!-- Boss Header -->
  <rect x="20" y="16" width="90" height="22" rx="11" fill="#ef4444" fill-opacity="0.2" stroke="#ef4444" stroke-width="1.5"/>
  <text x="65" y="31" font-family="system-ui, sans-serif" font-weight="900" font-size="10" fill="#fca5a5" text-anchor="middle" letter-spacing="1">TACTICAL BOSS</text>

  <!-- Name -->
  <text x="160" y="180" font-family="system-ui, sans-serif" font-weight="900" font-size="16" fill="#ffffff" text-anchor="middle" letter-spacing="0.5">${name}</text>

  <!-- Weaknesses -->
  ${weakBadge}
</svg>`
}

// 4. Generate Echo SVG
function generateEchoSvg(id, name, bonus) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <defs>
    <radialGradient id="echoGlow" cx="50%" cy="45%" r="65%">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#070c18" stop-opacity="0.95"/>
    </radialGradient>
  </defs>
  <rect width="256" height="256" rx="28" fill="#040711"/>
  <rect x="6" y="6" width="244" height="244" rx="24" fill="url(#echoGlow)"/>
  <rect x="6" y="6" width="244" height="244" rx="24" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-opacity="0.6"/>

  <!-- Echo Sonata Crest -->
  <circle cx="128" cy="105" r="50" fill="#0b1329" stroke="#38bdf8" stroke-width="2"/>
  <circle cx="128" cy="105" r="38" fill="none" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="4,4"/>
  <text x="128" y="112" font-family="system-ui, sans-serif" font-size="28" fill="#38bdf8" text-anchor="middle">❂</text>

  <!-- Sonata Tag -->
  <rect x="78" y="20" width="100" height="24" rx="12" fill="#0284c7" fill-opacity="0.8"/>
  <text x="128" y="36" font-family="system-ui, sans-serif" font-weight="800" font-size="11" fill="#ffffff" text-anchor="middle">SONATA EFFECT</text>

  <!-- Name -->
  <rect x="14" y="196" width="228" height="42" rx="14" fill="#0a1022" stroke="#1e293b" stroke-width="1.5"/>
  <text x="128" y="216" font-family="system-ui, sans-serif" font-weight="800" font-size="13" fill="#f8fafc" text-anchor="middle">${name}</text>
  <text x="128" y="230" font-family="system-ui, sans-serif" font-weight="600" font-size="9" fill="#94a3b8" text-anchor="middle">Sonata 5-Piece Effect</text>
</svg>`
}

export {
  generateCharacterSvg,
  generateWeaponSvg,
  generateBossSvg,
  generateEchoSvg,
  charactersDir,
  weaponsDir,
  bossesDir,
  echoesDir,
}
