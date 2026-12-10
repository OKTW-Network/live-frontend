import { describe, it, expect } from 'vitest'
import { occupyLane, pickLane } from './lanes.js'

describe('pickLane', () => {
  it('picks the first free lane', () => {
    expect(pickLane([500, 0, 0], 100)).toBe(1)
  })

  it('returns -1 when every lane is busy', () => {
    expect(pickLane([500, 500], 100)).toBe(-1)
  })

  it('reuses a lane once it frees up', () => {
    const lanes = occupyLane([0, 0], 0, 500)
    expect(pickLane(lanes, 600)).toBe(0)
  })

  it('treats lanes beyond the array as free, up to count', () => {
    expect(pickLane([500], 100, 3)).toBe(1)
  })
})
