import { describe, it, expect } from 'vitest'
import { cjkCharacters } from './fonts.js'

describe('cjkCharacters', () => {
  it('keeps each non-ASCII character once', () => {
    expect(cjkCharacters('進入 Enter 進入 下午 2:02')).toBe('進入下午')
  })

  it('returns an empty string for ASCII-only text', () => {
    expect(cjkCharacters('ON Live\nHome Page')).toBe('')
  })
})
