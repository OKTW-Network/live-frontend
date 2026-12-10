import { describe, it, expect } from 'vitest'
import { formatHash, migrateLegacyHash, parseHash } from './hash.js'

describe('parseHash', () => {
  it.each([
    ['', { streamer: '', file: undefined }],
    ['#cute_panda', { streamer: 'cute_panda', file: undefined, isLive: false }],
    [
      'cute_panda/live',
      { streamer: 'cute_panda', isLive: true, targetFilename: 'cute_panda.m3u8' }
    ],
    [
      'cute_panda/cute_panda-1698758357',
      { file: 'cute_panda-1698758357', targetFilename: 'cute_panda-1698758357.mp4', params: {} }
    ],
    ['cute_panda/cute_panda-1698758357:t=120', { params: { t: '120' } }]
  ])('%s', (hash, expected) => {
    expect(parseHash(hash)).toMatchObject(expected)
  })

  it.each(['', 'cute_panda', 'cute_panda/live', 'cute_panda/cute_panda-1698758357:t=120'])(
    'round-trips %s through formatHash',
    (hash) => {
      expect(formatHash(parseHash(hash))).toBe(hash)
    }
  )
})

describe('migrateLegacyHash', () => {
  it.each([
    ['record/cute_panda-1698758357.mp4', 'cute_panda/cute_panda-1698758357'],
    ['record/jimchen5209-test-1698758357.flv', 'jimchen5209-test/jimchen5209-test-1698758357'],
    ['live/cute_panda', 'cute_panda/live'],
    ['profile/cute_panda', 'cute_panda'],
    ['profile/cute_panda/cute_panda-1698758357.mp4', 'cute_panda/cute_panda-1698758357'],
    ['profile/cute_panda/cute_panda.m3u8', 'cute_panda/live']
  ])('%s → %s', (legacy, current) => {
    expect(migrateLegacyHash(legacy)).toBe(current)
  })

  it.each(['', 'cute_panda', 'cute_panda/live', 'cute_panda/cute_panda-1698758357:t=120'])(
    'leaves current hash %s alone',
    (hash) => {
      expect(migrateLegacyHash(hash)).toBeNull()
    }
  )
})
