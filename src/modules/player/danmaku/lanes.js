// Danmaku lane bookkeeping. `freeAt[i]` is the time lane i can take a new message
// (when the previous message's tail has cleared the right edge).

/** Index of the first lane free at `now` among the first `count` lanes, or -1 when all are busy. */
export function pickLane(freeAt, now, count = freeAt.length) {
  for (let i = 0; i < count; i++) {
    if ((freeAt[i] ?? 0) <= now) return i
  }
  return -1
}

/** Copy of `freeAt` with lane `index` busy until `until`. */
export function occupyLane(freeAt, index, until) {
  const next = freeAt.slice()
  next[index] = until
  return next
}
