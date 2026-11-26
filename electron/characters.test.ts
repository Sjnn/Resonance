import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import { wuwaCharacters } from '../src/engine/adapters/wuwa/characters'

describe('wuwaCharacters image asset uniqueness (A4)', () => {
  it('ensures no two different character ids map to byte-identical bundled image files in public/images/wuwa/characters', () => {
    const charsDir = path.resolve(__dirname, '../public/images/wuwa/characters')
    const md5ToCharGroup = new Map<string, string>()

    for (const char of wuwaCharacters) {
      if (!char.imageUrl || !char.imageUrl.startsWith('/images/wuwa/characters/')) {
        continue
      }

      const filename = path.basename(char.imageUrl)
      const filePath = path.join(charsDir, filename)
      if (fs.existsSync(filePath)) {
        const bytes = fs.readFileSync(filePath)
        const hash = crypto.createHash('md5').update(bytes).digest('hex')
        const canonicalGroup = char.id.startsWith('rover-') ? 'rover' : char.id

        if (md5ToCharGroup.has(hash) && md5ToCharGroup.get(hash) !== canonicalGroup) {
          const prevGroup = md5ToCharGroup.get(hash)
          expect.fail(
            `Duplicate bundled image detected: characters '${prevGroup}' and '${char.id}' map to byte-identical file '${filename}' (MD5: ${hash})`
          )
        }
        md5ToCharGroup.set(hash, canonicalGroup)
      }
    }
  })
})
