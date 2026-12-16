<script setup>
import UiIcon from '@/components/ui/UiIcon.vue'
import { computed, ref, toRef, watch } from 'vue'
import { useDebounceFn, useEventListener } from '@vueuse/core'

import ActionToast from './components/ActionToast.vue'
import VolumeControl from './components/VolumeControl.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiDropdownMenu from '@/components/ui/UiDropdownMenu.vue'
import UiDropdownMenuItem from '@/components/ui/UiDropdownMenuItem.vue'
import UiEmpty from '@/components/ui/UiEmpty.vue'
import UiSpinner from '@/components/ui/UiSpinner.vue'
import { useHlsPlayback } from './useHlsPlayback'
import { useAutoHide } from './useAutoHide.js'
import { useVolumeBoost } from './useVolumeBoost.js'
import { usePlayerShortcuts } from './usePlayerShortcuts.js'
import { useTapGestures } from './useTapGestures.js'
import { usePreferences } from '@/composables/usePreferences.js'
import { formatClock, formatDateTime } from '@/util/format.js'

defineOptions({ name: 'MediaPlayer' })

/**
 * Slots:
 * - `overlay`: drawn over the video inside the fullscreen element (danmaku layer)
 * - `title-extra`: next to the title in the top bar (viewer count)
 * - `actions`: extra buttons at the start of the bottom-right control group
 * - `controls`: inside the control bar, between the button groups on a wide player and on its own
 *   row under them on a narrow one (danmaku input)
 * Pass slot content that reads its own state; reactive props in slot content re-render the player.
 */
const props = defineProps({
  /** @type {import('./index.js').PlayerMedia | null} */
  media: { type: Object, default: null },
  startTime: { type: Number, default: undefined }
})
defineEmits(['copy-link', 'copy-time-link'])

const containerRef = ref(null)
const videoRef = ref(null)
const toastRef = ref(null)
const progressRef = ref(null)
const timeTextRef = ref(null)

const notify = (type, text) => toastRef.value?.show(type, text)

const { changeQuality, currentQuality, isError, qualityList } = useHlsPlayback(
  videoRef,
  toRef(props, 'media')
)

// ---- Media state -----------------------------------------------------------
// Phones start in touch mode, so the very first tap already falls through the bars to the video.
const isTouchMode = ref(window.matchMedia('(pointer: coarse)').matches)
const isVideoError = ref(false)
const isBuffering = ref(false)
const isPaused = ref(true)
const isFullscreen = ref(false)
const playbackRate = ref(1)
// NaN = unknown, matching HTMLMediaElement.duration before metadata.
const duration = ref(NaN)
// Second resolution only (share links); the progress bar is written straight to the DOM.
const currentTime = ref(0)
let draggingTime

const clampTime = (t) => {
  const x = Math.max(0, Number(t) || 0)
  return Number.isFinite(duration.value) ? Math.min(x, duration.value) : x
}

const writeProgressDom = (t) => {
  if (progressRef.value) {
    progressRef.value.value = String(t)
    progressRef.value.setAttribute('aria-valuetext', formatClock(t))
    const fill =
      Number.isFinite(duration.value) && duration.value > 0 ? (t / duration.value) * 100 : 0
    progressRef.value.style.setProperty('--fill', `${fill}%`)
  }
  if (timeTextRef.value) timeTextRef.value.textContent = formatClock(t)
}

// ---- Show / auto-hide chrome -----------------------------------------------
const openMenu = ref(null)
const isTyping = ref(false)

const syncCurrentTime = () => {
  // Hot path: while the chrome is hidden, skip all progress work until it is shown again.
  if (!autoHide.isVisible() && draggingTime === undefined) return
  if (draggingTime !== undefined) return writeProgressDom(draggingTime)
  const t = videoRef.value?.currentTime ?? 0
  writeProgressDom(t)
  if (Math.floor(t) !== Math.floor(currentTime.value)) currentTime.value = t
}

const autoHide = useAutoHide(containerRef, {
  // Stay visible while a menu is open, while typing, or while keyboard focus is on a control.
  canHide: () =>
    openMenu.value === null &&
    !isTyping.value &&
    !containerRef.value?.querySelector(':focus-visible'),
  onShow: syncCurrentTime
})

const onPointerActivity = (event) => {
  const isTouch = event?.pointerType === 'touch'
  isTouchMode.value = isTouch
  if (isTouch && event.type === 'pointermove') return
  autoHide.show(isTouch)
}

// Primary-button pointerup on a control: keep the chrome up, then act.
const withPointer = (event, action) => {
  if (!event.isPrimary || event.button !== 0) return
  event.preventDefault()
  onPointerActivity(event)
  action()
}

// Pointer handlers run on pointerup; keyboard activation (Enter/Space) arrives as a click with detail 0.
const activate = (event, action) => {
  if (event.type !== 'click') return withPointer(event, action)
  if (event.detail !== 0) return
  autoHide.show()
  action()
}

watch(openMenu, (menu) => menu === null && autoHide.show(isTouchMode.value))

const onFocusChange = (event) => {
  isTyping.value =
    event.type === 'focusin' &&
    event.target instanceof HTMLInputElement &&
    event.target.type !== 'range'
  if (!isTyping.value) autoHide.show(isTouchMode.value)
}

// ---- Seeking -----------------------------------------------------------------
const setTime = () => {
  const t = draggingTime ?? currentTime.value
  draggingTime = undefined
  if (videoRef.value) videoRef.value.currentTime = t
  currentTime.value = t
  writeProgressDom(t)
}
const debouncedSetTime = useDebounceFn(setTime, 500)

const onSeekInput = (event) => {
  const t = parseFloat(event.target.value)
  if (Number.isNaN(t)) return
  draggingTime = t
  writeProgressDom(t)
  debouncedSetTime()
}

const seekBy = (delta) => {
  draggingTime = clampTime((videoRef.value?.currentTime ?? currentTime.value) + delta)
  setTime()
  toastRef.value?.seek(delta)
}

const restoreTime = () => {
  if (!Number.isFinite(props.startTime)) return
  draggingTime = clampTime(props.startTime)
  setTime()
}
watch(() => props.startTime, restoreTime)

// ---- Playback ----------------------------------------------------------------
const togglePlay = (showAction = false) => {
  const video = videoRef.value
  if (!props.media || !video) return
  if (video.paused) video.play()
  else video.pause()
  isPaused.value = video.paused
  if (showAction === true) notify(video.paused ? 'pause' : 'play')
}

const toggleFullscreen = () => {
  if (!props.media) return
  if (!document.fullscreenElement) {
    containerRef.value
      ?.requestFullscreen()
      .then(() => screen.orientation?.lock?.('landscape').catch(() => {}))
      .catch((err) => console.error(`Error attempting to enable fullscreen mode: ${err.message}`))
  } else {
    document.exitFullscreen()
    screen.orientation?.unlock?.()
  }
}
useEventListener(document, 'fullscreenchange', () => {
  isFullscreen.value = document.fullscreenElement !== null
})

const playbackRates = [0.25, 0.5, 1, 1.5, 2, 3, 5]
const setPlaybackRate = (rate) => {
  if (videoRef.value) videoRef.value.playbackRate = rate
}

// ---- Volume ------------------------------------------------------------------
const { volume } = usePreferences()
const {
  isMuted,
  maxVolume,
  setVolume,
  syncVolumeState,
  onVolumeChange,
  muteSilently,
  volumeUp,
  volumeDown,
  resetVolume,
  toggleMute
} = useVolumeBoost(videoRef, volume, notify)

const onVolumeWheel = (event) => {
  event.preventDefault()
  onPointerActivity(event)
  if (event.deltaY > 0) volumeDown()
  else volumeUp()
}

// ---- Input -------------------------------------------------------------------
const tap = useTapGestures({
  setTouchMode: (isTouch) => (isTouchMode.value = isTouch),
  show: autoHide.show,
  hide: autoHide.hide,
  isVisible: autoHide.isVisible,
  togglePlay,
  seekForward: () => seekBy(5),
  seekBackward: () => seekBy(-5),
  toggleFullscreen
})

usePlayerShortcuts(
  {
    onActivity: () => autoHide.show(),
    togglePlay: () => togglePlay(true),
    seekForward: () => seekBy(5),
    seekBackward: () => seekBy(-5),
    volumeUp,
    volumeDown,
    toggleMute: () => toggleMute(true)
  },
  () => Boolean(props.media && videoRef.value)
)

// ---- Video element events ------------------------------------------------------
const onLoadedData = () => {
  const video = videoRef.value
  isBuffering.value = false
  duration.value = video.duration
  isPaused.value = video.paused
  playbackRate.value = video.playbackRate
  syncVolumeState()
  syncCurrentTime()
  restoreTime()
  autoHide.show()

  video.play()?.catch((error) => {
    if (error.name !== 'NotAllowedError') return
    muteSilently()
    notify('volumeUnavailable')
    video.play()
  })
}

const onVideoError = (event) => {
  const error = event.target.error
  console.error(`Video error: ${error.code} (${error.message})`)
  isBuffering.value = false
  isVideoError.value = true
  if (error.code !== MediaError.MEDIA_ERR_DECODE) return
  // Recover from decode errors by reloading at the same position.
  const video = videoRef.value
  const time = video.currentTime
  video.pause()
  video.load()
  video.currentTime = time
  video.play()
}

const publishedText = computed(() =>
  props.media?.publishedAt ? formatDateTime(props.media.publishedAt) : ''
)
// Opacity only (not visibility): hidden controls stay in the accessibility tree, and focusing one shows the bar.
const hideWithChrome =
  'group-[.auto-hidden]/player:pointer-events-none group-[.auto-hidden]/player:opacity-0'
const hidable = `transition-opacity duration-200 ${hideWithChrome}`
// The centre play/pause fades on a non-linear curve, like the other centre feedback.
const hidableSoft = `transition-opacity duration-600 ease-out-quint ${hideWithChrome}`
</script>

<template>
  <div
    ref="containerRef"
    class="player group/player relative flex w-full flex-col bg-black text-white"
    :class="{ 'touch-mode': isTouchMode }"
    @pointermove="onPointerActivity"
    @focusin="onFocusChange"
    @focusout="onFocusChange"
  >
    <div class="stage @container relative flex min-h-0 justify-center">
      <video
        ref="videoRef"
        crossorigin="anonymous"
        :aria-label="media?.title"
        class="block w-full transform-gpu"
        :src="media?.kind === 'live' ? undefined : media?.src"
        @timeupdate="syncCurrentTime"
        @seeking="syncCurrentTime"
        @durationchange="duration = videoRef.duration"
        @play="isPaused = false"
        @pause="isPaused = true"
        @volumechange="onVolumeChange"
        @ratechange="playbackRate = videoRef.playbackRate"
        @pointerup="tap.onPointerUp"
        @loadstart="isBuffering = true"
        @loadeddata="onLoadedData"
        @waiting="isBuffering = true"
        @playing="((isBuffering = false), (isVideoError = false))"
        @error="onVideoError"
      />

      <slot name="overlay" />

      <UiEmpty v-if="isError || isVideoError" class="absolute inset-0 text-foreground" />
      <ActionToast ref="toastRef" />

      <div
        v-if="isBuffering || !media"
        class="absolute inset-0 grid place-items-center bg-black/50"
        @pointerup="tap.onPointerUp"
      >
        <UiSpinner />
      </div>

      <!-- Touch: big centre play/pause -->
      <div
        v-if="media && isTouchMode"
        class="absolute top-1/2 left-1/2 -translate-1/2"
        :class="hidableSoft"
      >
        <button
          type="button"
          class="relative grid size-[3.5rem] place-items-center rounded-full md:size-[7rem]"
          :aria-label="isPaused ? 'Play' : 'Pause'"
          @pointerup="activate($event, togglePlay)"
          @click="activate($event, togglePlay)"
        >
          <span class="absolute inset-0 bg-black/50 mask-soft-disc" aria-hidden="true" />
          <UiIcon v-if="isPaused" name="play" class="relative size-1/2 drop-shadow" />
          <UiIcon v-else name="pause" class="relative size-1/2 drop-shadow" />
        </button>
      </div>

      <!-- Top bar: title, live state, share -->
      <div
        v-if="media"
        class="chrome-bar absolute inset-x-0 top-0 bg-linear-to-b from-black/90 via-black/10 to-transparent px-md pt-sm pb-xl"
        :class="hidable"
        @pointerup="onPointerActivity"
      >
        <div class="flex items-start justify-between gap-md">
          <div class="min-w-0">
            <div class="flex items-center gap-xs">
              <h2 class="truncate text-heading font-medium">{{ media.title }}</h2>
              <slot name="title-extra" />
            </div>
            <UiBadge v-if="media.kind === 'live'" variant="live">Live</UiBadge>
            <span v-else-if="publishedText" class="text-sm text-white/80">{{ publishedText }}</span>
          </div>
          <UiDropdownMenu
            label="Share"
            :open="openMenu === 'share'"
            align="end"
            @update:open="(o) => (openMenu = o ? 'share' : null)"
          >
            <template #trigger="{ toggle, attrs }">
              <button
                type="button"
                class="player-button"
                aria-label="Share"
                v-bind="attrs"
                @click="toggle"
              >
                <UiIcon name="share" class="size-5" />
              </button>
            </template>
            <UiDropdownMenuItem aria-label="Copy link" @click="$emit('copy-link')">
              <UiIcon name="link" class="size-4" />
            </UiDropdownMenuItem>
            <UiDropdownMenuItem
              v-if="media.kind !== 'live'"
              :aria-label="`Copy link at ${formatClock(currentTime)}`"
              @click="$emit('copy-time-link', currentTime)"
            >
              <span class="flex items-center gap-xs">
                <UiIcon name="clock" class="size-4" />
                <span class="tabular-nums">{{ formatClock(currentTime) }}</span>
              </span>
            </UiDropdownMenuItem>
          </UiDropdownMenu>
        </div>
      </div>

      <!-- Bottom bar: progress and controls -->
      <div
        v-if="media"
        class="chrome-bar absolute inset-x-0 bottom-0 flex flex-col gap-2xs bg-linear-to-t from-black/90 via-black/10 to-transparent px-md pt-xl pb-xs"
        :class="hidable"
        @pointerup="onPointerActivity"
      >
        <input
          v-if="!isTouchMode"
          ref="progressRef"
          type="range"
          class="player-slider w-full"
          :max="duration"
          step="any"
          value="0"
          aria-label="Seek"
          @input="onSeekInput"
        />
        <div class="flex flex-wrap items-center justify-between gap-x-sm gap-y-xs">
          <div class="flex min-w-0 items-center gap-sm">
            <button
              v-if="!isTouchMode"
              type="button"
              class="player-button"
              :aria-label="isPaused ? 'Play' : 'Pause'"
              @pointerup="activate($event, togglePlay)"
              @click="activate($event, togglePlay)"
            >
              <UiIcon v-if="isPaused" name="play" class="size-5 md:size-6" />
              <UiIcon v-else name="pause" class="size-5 md:size-6" />
            </button>
            <VolumeControl
              v-if="!isTouchMode"
              v-model:volume="volume"
              :is-muted="isMuted"
              :max="maxVolume"
              @update:volume="setVolume"
              @toggle-mute="activate($event, toggleMute)"
              @reset="activate($event, resetVolume)"
              @wheel="onVolumeWheel"
            />
            <span class="text-sm whitespace-nowrap tabular-nums">
              <span ref="timeTextRef">00:00:00</span>
              <span v-if="Number.isFinite(duration)"> / {{ formatClock(duration) }}</span>
            </span>
          </div>

          <!-- Wide: fills the gap between the groups. Narrow: wraps to a full-width row below them.
               56rem ≈ both groups (~30rem on a live page) + the danmaku input (~16.5rem: icon, 13rem message box,
               send button), with ~8rem to spare.
               `empty:` drops it when the slot renders nothing (only a v-if comment). -->
          <div
            class="order-last min-w-0 basis-full empty:hidden @4xl:order-none @4xl:flex-1 @4xl:basis-0"
          >
            <slot name="controls" />
          </div>

          <div class="flex items-center gap-2xs">
            <VolumeControl
              v-if="isTouchMode"
              v-model:volume="volume"
              :is-muted="isMuted"
              :max="maxVolume"
              @update:volume="setVolume"
              @toggle-mute="activate($event, toggleMute)"
              @reset="activate($event, resetVolume)"
              @wheel="onVolumeWheel"
            />
            <slot name="actions" />
            <UiDropdownMenu
              v-if="qualityList.length > 1"
              side="top"
              label="Quality"
              :open="openMenu === 'quality'"
              @update:open="(o) => (openMenu = o ? 'quality' : null)"
            >
              <template #trigger="{ toggle, attrs }">
                <button
                  type="button"
                  class="player-button"
                  aria-label="Quality"
                  v-bind="attrs"
                  @click="toggle"
                >
                  <UiIcon name="adjustments-horizontal" class="size-5 md:size-6" />
                </button>
              </template>
              <UiDropdownMenuItem :checked="currentQuality === -1" @click="changeQuality(-1)">
                Auto
              </UiDropdownMenuItem>
              <UiDropdownMenuItem
                v-for="(quality, index) in qualityList"
                :key="quality"
                :checked="currentQuality === index"
                @click="changeQuality(index)"
              >
                {{ quality }}
              </UiDropdownMenuItem>
            </UiDropdownMenu>
            <UiDropdownMenu
              side="top"
              label="Playback speed"
              :open="openMenu === 'speed'"
              @update:open="(o) => (openMenu = o ? 'speed' : null)"
            >
              <template #trigger="{ toggle, attrs }">
                <button
                  type="button"
                  class="player-button w-auto! px-2xs text-sm font-medium tabular-nums"
                  aria-label="Playback speed"
                  v-bind="attrs"
                  @click="toggle"
                >
                  {{ playbackRate }}x
                </button>
              </template>
              <UiDropdownMenuItem
                v-for="rate in playbackRates"
                :key="rate"
                :checked="rate === playbackRate"
                @click="setPlaybackRate(rate)"
              >
                {{ rate }}x
              </UiDropdownMenuItem>
            </UiDropdownMenu>
            <button
              type="button"
              class="player-button"
              :aria-label="isFullscreen ? 'Exit fullscreen' : 'Fullscreen'"
              @pointerup="activate($event, toggleFullscreen)"
              @click="activate($event, toggleFullscreen)"
            >
              <UiIcon v-if="isFullscreen" name="arrows-pointing-in" class="size-5 md:size-6" />
              <UiIcon v-else name="arrows-pointing-out" class="size-5 md:size-6" />
            </button>
          </div>
        </div>
        <input
          v-if="isTouchMode"
          ref="progressRef"
          type="range"
          class="player-slider w-full"
          :max="duration"
          step="any"
          value="0"
          aria-label="Seek"
          @input="onSeekInput"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.player:not(:fullscreen) video {
  aspect-ratio: 16 / 9;
  max-height: 80vh;
}
.player:fullscreen .stage {
  flex: 1;
}
.player:fullscreen video {
  height: 100%;
}
/* Touch: the bars cover most of a phone-sized video, so only their controls take taps;
   the rest falls through to the video for side double-tap seeking. */
.player.touch-mode .chrome-bar {
  pointer-events: none;
}
.player.touch-mode:not(.auto-hidden) .chrome-bar :deep(:is(button, input, [role='menu'])) {
  pointer-events: auto;
}
.player.auto-hidden,
.player.auto-hidden * {
  cursor: none;
}
</style>
