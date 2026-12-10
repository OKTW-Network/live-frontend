/** Seconds → HH:MM:SS. */
export function formatClock(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0))
  return [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')
}

export const formatDateTime = (date) => `${date.toLocaleDateString()} ${date.toLocaleTimeString()}`
