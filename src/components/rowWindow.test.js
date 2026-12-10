import { describe, it, expect } from 'vitest'
import { rowWindow } from './rowWindow.js'

const base = { scrollTop: 0, gridTop: 0, viewport: 1000, rowHeight: 250, totalRows: 100 }

describe('rowWindow', () => {
  it('keeps the viewport and one viewport below at the top of the list', () => {
    expect(rowWindow(base)).toEqual({ first: 0, last: 8 })
  })

  it('keeps one viewport above and below when scrolled into the middle', () => {
    expect(rowWindow({ ...base, scrollTop: 5000 })).toEqual({ first: 16, last: 28 })
  })

  it('accounts for content above the grid (the player on the watch page)', () => {
    expect(rowWindow({ ...base, scrollTop: 5000, gridTop: 1000 })).toEqual({ first: 12, last: 24 })
  })

  it('clamps to the last row', () => {
    expect(rowWindow({ ...base, scrollTop: 30000, totalRows: 10 })).toEqual({ first: 10, last: 10 })
  })

  it('returns an empty window for an empty list', () => {
    expect(rowWindow({ ...base, totalRows: 0 })).toEqual({ first: 0, last: 0 })
  })
})
