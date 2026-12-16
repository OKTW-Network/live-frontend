import { onBeforeUnmount } from 'vue'

/**
 * Hides the player chrome after a short idle period by toggling `auto-hidden` on the container.
 * Plain variables keep `isVisible()` cheap on the timeupdate hot path.
 */
export function useAutoHide(containerRef, { canHide = () => true, onShow } = {}) {
  let timer = null
  let lastActivityAt = 0
  let delay = 1000
  let visible = true

  const clear = () => {
    clearTimeout(timer)
    timer = null
  }

  const hide = (force = false) => {
    if (!canHide()) {
      timer = null // re-armed by the next show()
      return
    }
    const idleFor = Date.now() - lastActivityAt
    if (!force && idleFor < delay) {
      timer = setTimeout(hide, delay - idleFor)
      return
    }
    clear()
    visible = false
    containerRef.value?.classList.add('auto-hidden')
  }

  const show = (isTouch = false) => {
    lastActivityAt = Date.now()
    delay = isTouch ? 2000 : 1000
    const wasHidden = !visible
    visible = true
    containerRef.value?.classList.remove('auto-hidden')
    if (wasHidden) onShow?.()
    // One pending timer at a time, so frequent pointermove calls stay cheap.
    if (!timer) timer = setTimeout(hide, delay)
  }

  onBeforeUnmount(clear)

  return { show, hide, isVisible: () => visible }
}
