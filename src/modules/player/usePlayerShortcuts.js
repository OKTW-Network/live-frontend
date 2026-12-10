import { useEventListener } from '@vueuse/core'

const isTyping = (element) =>
  element instanceof HTMLElement &&
  (element.isContentEditable ||
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLSelectElement ||
    (element instanceof HTMLInputElement && element.type !== 'range'))

/** Document-level player shortcuts; ignored while typing or with modifier keys held. */
export function usePlayerShortcuts(handlers, isEnabled = () => true) {
  const keys = {
    ' ': handlers.togglePlay,
    ArrowRight: handlers.seekForward,
    ArrowLeft: handlers.seekBackward,
    ArrowUp: handlers.volumeUp,
    ArrowDown: handlers.volumeDown,
    m: handlers.toggleMute,
    M: handlers.toggleMute
  }

  useEventListener(document, 'keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (isTyping(document.activeElement) || !isEnabled()) return
    const handler = keys[event.key]
    handlers.onActivity?.()
    if (!handler) return
    event.preventDefault()
    handler()
  })
}
