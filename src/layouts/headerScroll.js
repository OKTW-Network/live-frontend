// Mobile header scroll state machine (H = header height, line = 0.75H):
// - docked:   at the top the header scrolls away with the content; at y ≥ line it fades out → hidden
// - hidden:   the player is pinned at the very top; 0.75H of upward travel → revealed; y < line − 4 → docked
// - revealed: header slides in over the content (player moves down); 0.75H down → hidden; y = 0 → docked
// Travel accumulates from the last turning point, so slow drags of 1–2px per event still count.

/** @typedef {'docked' | 'hidden' | 'revealed'} HeaderMode */
/** @typedef {{ mode: HeaderMode, anchor: number, last: number }} HeaderScroll */

/** @type {HeaderScroll} */
export const initialHeaderScroll = { mode: 'docked', anchor: 0, last: 0 }

/**
 * @param {HeaderScroll} state
 * @param {{ y: number, max: number, headerHeight: number }} event
 * @returns {HeaderScroll}
 */
export function nextHeaderScroll(state, { y, max, headerHeight }) {
  // Clamp first: overscroll bounce (y < 0 or y > max) must not read as a direction change.
  const at = Math.min(Math.max(y, 0), Math.max(max, 0))
  const reversed = Math.sign(at - state.last) * Math.sign(state.last - state.anchor) < 0
  const anchor = reversed ? state.last : state.anchor
  const travel = at - anchor
  const line = 0.75 * headerHeight

  let mode = state.mode
  if (at <= 0 || headerHeight <= 0) mode = 'docked'
  else if (mode === 'docked') mode = at >= line ? 'hidden' : 'docked'
  // 4px of hysteresis so resting right on the line cannot flicker.
  else if (mode === 'hidden')
    mode = at < line - 4 ? 'docked' : travel <= -line ? 'revealed' : 'hidden'
  else if (travel >= line) mode = 'hidden'

  return { mode, anchor: mode === state.mode ? anchor : at, last: at }
}

/** Drawer, focus in the header: bring it back and restart travel from here. */
export const showHeader = (state) => ({
  mode: state.mode === 'hidden' ? 'revealed' : state.mode,
  anchor: state.last,
  last: state.last
})
