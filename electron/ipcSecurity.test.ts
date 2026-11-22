import { describe, it, expect } from 'vitest'
import path from 'path'
import { validateRosterPayload, isSenderOriginValid } from './rosterStorage.cjs'

describe('IPC Security & Roster Schema Validation (C2, C3, B-16, B-17)', () => {
  describe('validateRosterPayload', () => {
    const validEntry = {
      characterId: 'jiyan',
      sequences: 2,
      planningOnly: false,
      weaponId: 'verdant-summit',
    }

    const validState = {
      activeGame: 'wuwa',
      owned: {
        wuwa: {
          jiyan: validEntry,
        },
      },
    }

    it('accepts valid Shape A payload ({ version: 1, state: {...} })', () => {
      const payload = {
        version: 1,
        state: validState,
      }
      const result = validateRosterPayload(payload)
      expect(result.valid).toBe(true)
      expect(result.error).toBeUndefined()
    })

    it('accepts valid Shape B legacy payload ({ activeGame, owned })', () => {
      const result = validateRosterPayload(validState)
      expect(result.valid).toBe(true)
      expect(result.error).toBeUndefined()
    })

    it('accepts entries without optional weaponId', () => {
      const payload = {
        version: 1,
        state: {
          activeGame: 'wuwa',
          owned: {
            wuwa: {
              jiyan: { characterId: 'jiyan', sequences: 0, planningOnly: true },
            },
          },
        },
      }
      expect(validateRosterPayload(payload).valid).toBe(true)
    })

    it('rejects non-plain-object payloads', () => {
      expect(validateRosterPayload(null).valid).toBe(false)
      expect(validateRosterPayload(undefined).valid).toBe(false)
      expect(validateRosterPayload('string').valid).toBe(false)
      expect(validateRosterPayload(123).valid).toBe(false)
      expect(validateRosterPayload([]).valid).toBe(false)
    })

    it('rejects prototype pollution attempts', () => {
      const payload = JSON.parse('{"activeGame":"wuwa","owned":{},"__proto__":{"polluted":true}}')
      const result = validateRosterPayload(payload)
      expect(result.valid).toBe(false)
      expect(result.error).toMatch(/prototype property injection detected/i)
    })

    it('rejects payloads exceeding 1MB in serialized byte length', () => {
      const hugeId = 'x'.repeat(1_000_100)
      const payload = {
        version: 1,
        state: {
          activeGame: 'wuwa',
          owned: {
            wuwa: {
              [hugeId]: { characterId: hugeId, sequences: 0, planningOnly: false },
            },
          },
        },
      }
      const result = validateRosterPayload(payload)
      expect(result.valid).toBe(false)
      expect(result.error).toMatch(/Payload too large/i)
    })

    it('rejects unknown top-level keys in Shape A', () => {
      const payload = {
        version: 1,
        state: validState,
        hackedProperty: true,
      }
      const result = validateRosterPayload(payload)
      expect(result.valid).toBe(false)
      expect(result.error).toMatch(/unknown top-level property/i)
    })

    it('rejects invalid version number in Shape A', () => {
      const payload = {
        version: 2,
        state: validState,
      }
      const result = validateRosterPayload(payload)
      expect(result.valid).toBe(false)
      expect(result.error).toMatch(/version must be 1/i)
    })

    it('rejects unknown top-level keys in legacy Shape B', () => {
      const payload = {
        ...validState,
        unauthorizedKey: 123,
      }
      const result = validateRosterPayload(payload)
      expect(result.valid).toBe(false)
      expect(result.error).toMatch(/unknown top-level property/i)
    })

    it('rejects invalid activeGame value', () => {
      const payload = {
        activeGame: 'genshin',
        owned: {},
      }
      const result = validateRosterPayload(payload)
      expect(result.valid).toBe(false)
      expect(result.error).toMatch(/activeGame must be one of/i)
    })

    it('rejects non-object owned property', () => {
      const payload = {
        activeGame: 'wuwa',
        owned: 'not-an-object',
      }
      const result = validateRosterPayload(payload)
      expect(result.valid).toBe(false)
      expect(result.error).toMatch(/owned property must be a plain object/i)
    })

    it('rejects unknown game in owned', () => {
      const payload = {
        activeGame: 'wuwa',
        owned: {
          genshin: {},
        },
      }
      const result = validateRosterPayload(payload)
      expect(result.valid).toBe(false)
      expect(result.error).toMatch(/unknown game in owned/i)
    })

    it('rejects entry where characterId does not match the key', () => {
      const payload = {
        activeGame: 'wuwa',
        owned: {
          wuwa: {
            jiyan: { characterId: 'jinhsi', sequences: 0, planningOnly: false },
          },
        },
      }
      const result = validateRosterPayload(payload)
      expect(result.valid).toBe(false)
      expect(result.error).toMatch(/must match key/i)
    })

    it('rejects invalid sequences (negative, > 6, non-integer, non-number)', () => {
      const makePayload = (sequences: any) => ({
        activeGame: 'wuwa',
        owned: {
          wuwa: {
            jiyan: { characterId: 'jiyan', sequences, planningOnly: false },
          },
        },
      })

      expect(validateRosterPayload(makePayload(-1)).valid).toBe(false)
      expect(validateRosterPayload(makePayload(7)).valid).toBe(false)
      expect(validateRosterPayload(makePayload(3.5)).valid).toBe(false)
      expect(validateRosterPayload(makePayload('6')).valid).toBe(false)
    })

    it('rejects non-boolean planningOnly in Shape A', () => {
      const payload = {
        version: 1,
        state: {
          activeGame: 'wuwa',
          owned: {
            wuwa: {
              jiyan: { characterId: 'jiyan', sequences: 0, planningOnly: 'false' as any },
            },
          },
        },
      }
      const result = validateRosterPayload(payload)
      expect(result.valid).toBe(false)
      expect(result.error).toMatch(/planningOnly for "jiyan" must be a boolean/i)
    })

    it('rejects non-string weaponId when defined', () => {
      const payload = {
        activeGame: 'wuwa',
        owned: {
          wuwa: {
            jiyan: { characterId: 'jiyan', sequences: 0, planningOnly: false, weaponId: 12345 as any },
          },
        },
      }
      const result = validateRosterPayload(payload)
      expect(result.valid).toBe(false)
      expect(result.error).toMatch(/weaponId for "jiyan" must be a string if defined/i)
    })
  })

  describe('isSenderOriginValid', () => {
    const mockDistDir = path.resolve(__dirname, '../dist')

    it('allows dev server origins (localhost:5173 and 127.0.0.1:5173)', () => {
      expect(isSenderOriginValid({ url: 'http://localhost:5173' })).toBe(true)
      expect(isSenderOriginValid({ url: 'http://localhost:5173/index.html' })).toBe(true)
      expect(isSenderOriginValid({ url: 'http://127.0.0.1:5173' })).toBe(true)
      expect(isSenderOriginValid({ url: 'http://127.0.0.1:5173/index.html' })).toBe(true)
    })

    it('allows file: protocol paths strictly within dist directory', () => {
      const validDistUrl = `file://${mockDistDir.replace(/\\/g, '/')}/index.html`
      expect(isSenderOriginValid({ url: validDistUrl }, mockDistDir)).toBe(true)

      const subDirUrl = `file://${mockDistDir.replace(/\\/g, '/')}/assets/app.js`
      expect(isSenderOriginValid({ url: subDirUrl }, mockDistDir)).toBe(true)
    })

    it('rejects file: protocol paths attempting path traversal outside dist', () => {
      const traversalUrl = `file://${mockDistDir.replace(/\\/g, '/')}/../package.json`
      expect(isSenderOriginValid({ url: traversalUrl }, mockDistDir)).toBe(false)

      const prefixCollisionUrl = `file://${mockDistDir.replace(/\\/g, '/')}-evil/index.html`
      expect(isSenderOriginValid({ url: prefixCollisionUrl }, mockDistDir)).toBe(false)
    })

    it('rejects untrusted external web origins', () => {
      expect(isSenderOriginValid({ url: 'https://evil.com' })).toBe(false)
      expect(isSenderOriginValid({ url: 'http://localhost:3000' })).toBe(false)
      expect(isSenderOriginValid({ url: 'https://google.com' })).toBe(false)
    })

    it('rejects null, undefined, or missing url senderFrames', () => {
      expect(isSenderOriginValid(undefined)).toBe(false)
      expect(isSenderOriginValid(null as any)).toBe(false)
      expect(isSenderOriginValid({} as any)).toBe(false)
      expect(isSenderOriginValid({ url: '' })).toBe(false)
      expect(isSenderOriginValid({ url: 'not-a-valid-url' })).toBe(false)
    })
  })
})
