import { onBeforeUnmount } from 'vue'

const DOUBLE_TAP_MS = 300

/**
 * Click / tap handling on the video surface.
 * Mouse: click toggles play, double click toggles fullscreen.
 * Touch: centre tap toggles play, side tap toggles the chrome; double tap on a side seeks ±5s.
 */
export function useTapGestures(actions) {
  let count = 0
  let timer = null

  const reset = () => {
    clearTimeout(timer)
    timer = null
    count = 0
  }

  const zoneOf = (event) => {
    const x = event.clientX - event.currentTarget.getBoundingClientRect().x
    const third = event.currentTarget.clientWidth / 3
    return x < third ? 'left' : x > third * 2 ? 'right' : 'center'
  }

  const onPointerUp = (event) => {
    if (!event.isPrimary || event.button !== 0) return
    event.preventDefault()

    const isTouch = event.pointerType === 'touch'
    const zone = zoneOf(event)
    actions.setTouchMode(isTouch)
    count++

    if (count === 1) {
      if (!isTouch) {
        actions.show()
        actions.togglePlay(true)
      } else if (zone === 'center') {
        actions.show(true)
        actions.togglePlay()
      } else if (actions.isVisible()) {
        actions.hide(true)
      } else {
        actions.show(true)
      }
      clearTimeout(timer)
      timer = setTimeout(reset, DOUBLE_TAP_MS)
      return
    }

    reset()
    if (isTouch && zone === 'left') actions.seekBackward()
    else if (isTouch && zone === 'right') actions.seekForward()
    else {
      actions.toggleFullscreen()
      actions.togglePlay(!isTouch)
    }
    actions.hide()
  }

  onBeforeUnmount(reset)

  return { onPointerUp }
}
