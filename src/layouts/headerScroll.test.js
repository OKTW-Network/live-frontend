import { describe, it, expect } from 'vitest'
import { initialHeaderScroll, nextHeaderScroll, showHeader } from './headerScroll.js'

const H = 48 // line = 36
const max = 5000
// Feeds 2px steps, like a slow finger drag.
const scrollTo = (state, to) => {
  const step = to > state.last ? 2 : -2
  for (let y = state.last + step; step > 0 ? y <= to : y >= to; y += step)
    state = nextHeaderScroll(state, { y, max, headerHeight: H })
  return state
}

describe('nextHeaderScroll', () => {
  it('stays docked (scrolling with the content) until 75% of the header has gone', () => {
    expect(scrollTo(initialHeaderScroll, 34).mode).toBe('docked')
    expect(scrollTo(initialHeaderScroll, 36).mode).toBe('hidden')
  })

  it('docks again a few px above the 75% line, so resting on it cannot flicker', () => {
    const past = scrollTo(initialHeaderScroll, 40)
    expect(scrollTo(past, 34).mode).toBe('hidden')
    expect(scrollTo(past, 30).mode).toBe('docked')
  })

  it('slides in after 75% of the header height of upward travel, not before', () => {
    const hidden = scrollTo(initialHeaderScroll, 1000)
    expect(scrollTo(hidden, 966).mode).toBe('hidden')
    expect(scrollTo(hidden, 964).mode).toBe('revealed')
  })

  it('hides again after 75% of the header height of downward travel', () => {
    const revealed = scrollTo(scrollTo(initialHeaderScroll, 1000), 960)
    expect(scrollTo(revealed, 994).mode).toBe('revealed')
    expect(scrollTo(revealed, 996).mode).toBe('hidden')
  })

  it('a wiggle shorter than the threshold does not flip the state', () => {
    let state = scrollTo(initialHeaderScroll, 1000)
    for (let i = 0; i < 5; i++) state = scrollTo(scrollTo(state, 970), 1000)
    expect(state.mode).toBe('hidden')
  })

  it('stays revealed all the way up, then docks at the very top', () => {
    const revealed = scrollTo(scrollTo(initialHeaderScroll, 1000), 960)
    expect(scrollTo(revealed, 2).mode).toBe('revealed')
    expect(scrollTo(revealed, 0).mode).toBe('docked')
  })

  it('ignores overscroll bounce at the bottom', () => {
    const atBottom = scrollTo(initialHeaderScroll, max)
    const bounced = [max + 40, max + 20, max].reduce(
      (state, y) => nextHeaderScroll(state, { y, max, headerHeight: H }),
      atBottom
    )
    expect(bounced.mode).toBe('hidden')
  })

  it('showHeader brings a hidden header back and restarts travel', () => {
    const shown = showHeader(scrollTo(initialHeaderScroll, 1000))
    expect(shown.mode).toBe('revealed')
    expect(scrollTo(shown, 1034).mode).toBe('revealed')
    expect(scrollTo(shown, 1036).mode).toBe('hidden')
  })
})
