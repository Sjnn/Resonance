const fs = require('fs')

/**
 * Parses markdown table mapping ID -> Name from wuwa-ids markdown files.
 * @param {string} markdownContent
 * @returns {Array<{ rawId: number, name: string }>}
 */
function parseMarkdownTable(markdownContent) {
  if (!markdownContent || typeof markdownContent !== 'string') return []

  const lines = markdownContent.split('\n')
  const results = []

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('|') || trimmed.includes('|----|') || trimmed.includes('| ID |')) {
      continue
    }

    const cells = trimmed
      .split('|')
      .map((c) => c.trim().replace(/`/g, ''))
      .filter((c) => c.length > 0)

    if (cells.length >= 2) {
      const idNum = parseInt(cells[0], 10)
      const name = cells[1]
      if (!isNaN(idNum) && name) {
        results.push({ rawId: idNum, name })
      }
    }
  }

  return results
}

/**
 * Checks if a weapon name is an internal test/training artifact.
 * @param {string} weaponName
 * @returns {boolean}
 */
function isTestOrTrainingWeapon(weaponName) {
  const lower = weaponName.toLowerCase()
  return (
    lower.startsWith('test') ||
    lower.startsWith('training ') ||
    lower.startsWith('tyro ') ||
    lower.includes('placeholder')
  )
}

module.exports = {
  parseMarkdownTable,
  isTestOrTrainingWeapon,
}
