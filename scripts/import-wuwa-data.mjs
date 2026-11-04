import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()

const sourceDir = path.join(root, 'data', 'sources', 'wuwa-ids')
const outputDir = path.join(root, 'data', 'processed')

const characterSource = path.join(sourceDir, 'characters.md')
const weaponSource = path.join(sourceDir, 'weapons.md')
const currentCharactersFile = path.join(
  root,
  'src',
  'engine',
  'adapters',
  'wuwa',
  'characters.ts',
)

function readFile(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Required file not found: ${filePath}`)
  }

  return fs.readFileSync(filePath, 'utf8')
}

function parseMarkdownTable(filePath) {
  const content = readFile(filePath)
  const records = []

  for (const line of content.split(/\r?\n/)) {
    const match = line.match(
      /^\s*\|\s*`?(\d+)`?\s*\|\s*(.*?)\s*\|\s*$/,
    )

    if (!match) continue

    const id = match[1]
    const name = match[2].replace(/`/g, '').trim()

    if (!name) continue

    records.push({ id, name })
  }

  if (records.length === 0) {
    throw new Error(`No records found in ${path.basename(filePath)}`)
  }

  const seenIds = new Set()
  const duplicateIds = []
  const namesById = new Map()

  for (const record of records) {
    if (seenIds.has(record.id)) {
      duplicateIds.push(record.id)
    }

    seenIds.add(record.id)
    namesById.set(record.id, record.name)
  }

  const normalizedNames = new Map()

  for (const record of records) {
    const normalized = record.name
      .normalize('NFKC')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim()

    if (!normalizedNames.has(normalized)) {
      normalizedNames.set(normalized, [])
    }

    normalizedNames.get(normalized).push(record.id)
  }

  const duplicateNames = [...normalizedNames.entries()]
    .filter(([, ids]) => ids.length > 1)
    .map(([name, ids]) => ({ name, ids }))

  return {
    records,
    duplicateIds,
    duplicateNames,
  }
}

function normalizeName(name) {
  return name
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
}

function readCurrentCharacterNames(filePath) {
  const content = readFile(filePath)
  const names = []
  const pattern = /\bname:\s*['"]([^'"]+)['"]/g

  for (const match of content.matchAll(pattern)) {
    names.push(match[1])
  }

  return names
}

function compareCharacterNames(sourceRecords, currentNames) {
  const currentByNormalizedName = new Map()

  for (const name of currentNames) {
    const key = normalizeName(name)

    if (!currentByNormalizedName.has(key)) {
      currentByNormalizedName.set(key, [])
    }

    currentByNormalizedName.get(key).push(name)
  }

  const sourceNames = new Set(
    sourceRecords.map((record) => normalizeName(record.name)),
  )

  const sourceNamesMissingFromCurrent = sourceRecords
    .filter(
      (record) =>
        !currentByNormalizedName.has(normalizeName(record.name)),
    )
    .map((record) => record)

  const currentNamesMissingFromSource = currentNames
    .filter((name) => !sourceNames.has(normalizeName(name)))

  return {
    currentCharacterCount: currentNames.length,
    sourceRecordsMissingFromCurrent: sourceNamesMissingFromCurrent,
    currentNamesMissingFromSource: [
      ...new Set(currentNamesMissingFromSource),
    ],
  }
}

function main() {
  const characters = parseMarkdownTable(characterSource)
  const weapons = parseMarkdownTable(weaponSource)
  const currentNames = readCurrentCharacterNames(currentCharactersFile)

  const report = {
    generatedAt: new Date().toISOString(),
    source: 'yuhkix/wuwa-ids',
    sourceFiles: [
      'data/sources/wuwa-ids/characters.md',
      'data/sources/wuwa-ids/weapons.md',
    ],
    note:
      'Source IDs and names only. This output does not verify character builds, roles, stats, or team synergies.',
    characters: {
      count: characters.records.length,
      records: characters.records,
      duplicateIds: characters.duplicateIds,
      duplicateNames: characters.duplicateNames,
    },
    weapons: {
      count: weapons.records.length,
      records: weapons.records,
      duplicateIds: weapons.duplicateIds,
      duplicateNames: weapons.duplicateNames,
    },
    comparison: compareCharacterNames(
      characters.records,
      currentNames,
    ),
  }

  fs.mkdirSync(outputDir, { recursive: true })

  const outputFile = path.join(outputDir, 'wuwa-source-data.json')
  fs.writeFileSync(
    outputFile,
    `${JSON.stringify(report, null, 2)}\n`,
    'utf8',
  )

  console.log('\n========== WUWA IMPORT REPORT ==========')
  console.log(`Source character records: ${characters.records.length}`)
  console.log(`Source weapon records:    ${weapons.records.length}`)
  console.log(`Current app characters:   ${currentNames.length}`)

  console.log(
    `Duplicate character IDs:  ${characters.duplicateIds.length}`,
  )
  console.log(
    `Duplicate character names: ${characters.duplicateNames.length}`,
  )
  console.log(
    `Duplicate weapon IDs:     ${weapons.duplicateIds.length}`,
  )
  console.log(
    `Duplicate weapon names:   ${weapons.duplicateNames.length}`,
  )

  console.log(
    '\nSource characters not matched by current names:',
  )

  for (const record of report.comparison.sourceRecordsMissingFromCurrent) {
    console.log(`  ${record.id} | ${record.name}`)
  }

  console.log('\nCurrent app names not found in source:')

  for (const name of report.comparison.currentNamesMissingFromSource) {
    console.log(`  ${name}`)
  }

  console.log(`\nGenerated: ${outputFile}`)
  console.log('Existing application files were not modified.')
}

try {
  main()
} catch (error) {
  console.error('\nImport failed:', error.message)
  process.exitCode = 1
}
