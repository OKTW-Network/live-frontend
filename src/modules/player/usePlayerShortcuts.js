import { useEventListener } from '@vueuse/core'

const isTyping = (element) =>
  element instanceof HTMLElement &&
  (element.isContentEditable ||
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLSelectElement ||
    (element instanceof HTMLInputElement && element.type !== 'range'))

const isControl = (element) =>
  element instanceof HTMLElement && element.matches('button, a[href], [role^="menuitem"]')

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

  // Enter/Space activate a control the user reached with the keyboard (Tab), but still drive
  // the player after a mouse click on a control. :focus-visible cannot tell these apart, because
  // Chrome turns it on for the clicked button as soon as any key is pressed.
  let lastInputWasKeyboard = false
  let focusFromKeyboard = false
  // Capture phase: the dropdown menu stops keydown propagation.
  useEventListener(document, 'keydown', () => (lastInputWasKeyboard = true), { capture: true })
  useEventListener(document, 'pointerdown', () => (lastInputWasKeyboard = false), { capture: true })
  useEventListener(document, 'focusin', () => (focusFromKeyboard = lastInputWasKeyboard), {
    capture: true
  })

  useEventListener(document, 'keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (isTyping(document.activeElement) || !isEnabled()) return
    if (
      (event.key === ' ' || event.key === 'Enter') &&
      focusFromKeyboard &&
      isControl(document.activeElement)
    )
      return
    const handler = keys[event.key]
    handlers.onActivity?.()
    if (!handler) return
    event.preventDefault()
    handler()
  })
}
