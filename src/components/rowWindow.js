/**
 * Which grid rows to keep mounted: the visible viewport plus `overscan` viewports above and below.
 * All lengths share one unit (CSS pixels from the DOM). Returns a half-open row range [first, last).
 */
export function rowWindow({ scrollTop, gridTop, viewport, rowHeight, totalRows, overscan = 1 }) {
  if (totalRows === 0 || rowHeight <= 0) return { first: 0, last: 0 }
  const top = scrollTop - gridTop - viewport * overscan
  const bottom = scrollTop - gridTop + viewport * (1 + overscan)
  const first = Math.min(totalRows, Math.max(0, Math.floor(top / rowHeight)))
  const last = Math.min(totalRows, Math.max(first, Math.ceil(bottom / rowHeight)))
  return { first, last }
}
