<script setup>
import { computed, ref } from 'vue'
import UiIcon from '@/components/ui/UiIcon.vue'
import UiToast from '@/components/ui/UiToast.vue'

defineOptions({ name: 'PlayerActionToast' })

// Three kinds of player feedback:
// - play / pause: an icon-only flash in the centre
// - seeking: a blurred half-ellipse on that side with the signed seconds, summed while it is shown
// - everything else (volume, autoplay notice): a toast with icon and text
const MESSAGES = {
  volumeUp: { icon: 'speaker-wave', text: '' },
  volumeDown: { icon: 'speaker-wave', text: '' },
  volumeMute: { icon: 'speaker-x-mark', text: '靜音' },
  volumeUnmute: { icon: 'speaker-wave', text: '取消靜音' },
  volumeUnavailable: {
    icon: 'speaker-x-mark',
    text: '缺少媒體自動播放權限，已預設靜音',
    timeout: 3000
  }
}

const flash = ref(null) // { icon, key }
const seeking = ref(null) // { seconds }
const toast = ref(null) // { icon, text }
// The flash and seek visuals have no text, so screen readers get this instead.
const announcement = ref('')

const timers = new Map()
const hideLater = (target, ms) => {
  clearTimeout(timers.get(target))
  timers.set(
    target,
    setTimeout(() => (target.value = null), ms)
  )
}

let flashKey = 0

/** play / pause flash, or a text toast for the other message types. */
const show = (type, text = undefined) => {
  if (type === 'play' || type === 'pause') {
    flash.value = { icon: type, key: ++flashKey }
    announcement.value = type === 'play' ? '播放' : '暫停'
    hideLater(flash, 600)
    return
  }
  const message = MESSAGES[type]
  toast.value = { icon: message.icon, text: text?.trim() ? text : message.text }
  hideLater(toast, message.timeout ?? 1000)
}

/** Seek feedback for a jump of `delta` seconds; same-direction jumps add up while it is visible. */
const seek = (delta) => {
  const previous = seeking.value?.seconds ?? 0
  const seconds = Math.sign(previous) === Math.sign(delta) ? previous + delta : delta
  seeking.value = { seconds }
  announcement.value = `${seconds > 0 ? '快轉' : '倒退'} ${Math.abs(seconds)} 秒`
  hideLater(seeking, 800)
}

const seekLabel = computed(() =>
  seeking.value ? `${seeking.value.seconds > 0 ? '+' : '−'}${Math.abs(seeking.value.seconds)}` : ''
)

defineExpose({ show, seek })
</script>

<template>
  <span class="sr-only" role="status" aria-live="polite">{{ announcement }}</span>

  <Transition
    enter-from-class="opacity-0 scale-75"
    leave-to-class="opacity-0 scale-125"
    enter-active-class="transition duration-150 ease-out motion-reduce:transition-none"
    leave-active-class="transition duration-300 ease-in motion-reduce:transition-none"
  >
    <div
      v-if="flash"
      :key="flash.key"
      class="pointer-events-none absolute top-1/2 left-1/2 z-20 grid size-16 -translate-1/2 place-items-center rounded-full bg-black/50 text-white backdrop-blur-sm md:size-20"
      aria-hidden="true"
    >
      <UiIcon :name="flash.icon" class="size-8 md:size-10" />
    </div>
  </Transition>

  <Transition
    enter-from-class="opacity-0"
    leave-to-class="opacity-0"
    enter-active-class="transition-opacity duration-150 motion-reduce:transition-none"
    leave-active-class="seek-leave transition-opacity motion-reduce:transition-none"
  >
    <div
      v-if="seeking"
      class="pointer-events-none absolute inset-y-0 z-20 grid w-[38%] place-items-center text-white"
      :class="seeking.seconds > 0 ? 'right-0' : 'left-0'"
      aria-hidden="true"
    >
      <!-- The dark blur is masked so it fades out softly; the number sits above it, unmasked. -->
      <div
        class="absolute inset-0 bg-black/45 backdrop-blur-md"
        :class="seeking.seconds > 0 ? 'seek-right' : 'seek-left'"
      />
      <span
        class="relative text-title font-bold tabular-nums"
        :class="seeking.seconds > 0 ? 'translate-x-[15%]' : '-translate-x-[15%]'"
        >{{ seekLabel }}</span
      >
    </div>
  </Transition>

  <div class="pointer-events-none absolute top-1/2 left-1/2 z-20 -translate-1/2 opacity-90">
    <UiToast :visible="toast !== null" :icon="toast?.icon ?? ''">{{ toast?.text }}</UiToast>
  </div>
</template>

<style scoped>
/* Half-ellipses that bulge in from the edge, like a thumb press on that side. The mask fades
   them out non-linearly: alpha = (1 - t)^2 from 20% to 100% of the radius, so the edge stays
   dense and the inner side tails off with no visible line. */
.seek-left,
.seek-right {
  -webkit-mask-image: var(--fade);
  mask-image: var(--fade);
}
.seek-left {
  --fade: radial-gradient(
    ellipse 100% 62% at 0% 50%,
    rgb(0 0 0 / 1) 20%,
    rgb(0 0 0 / 0.766) 30%,
    rgb(0 0 0 / 0.562) 40%,
    rgb(0 0 0 / 0.391) 50%,
    rgb(0 0 0 / 0.25) 60%,
    rgb(0 0 0 / 0.141) 70%,
    rgb(0 0 0 / 0.062) 80%,
    rgb(0 0 0 / 0.016) 90%,
    rgb(0 0 0 / 0) 100%
  );
}
.seek-right {
  --fade: radial-gradient(
    ellipse 100% 62% at 100% 50%,
    rgb(0 0 0 / 1) 20%,
    rgb(0 0 0 / 0.766) 30%,
    rgb(0 0 0 / 0.562) 40%,
    rgb(0 0 0 / 0.391) 50%,
    rgb(0 0 0 / 0.25) 60%,
    rgb(0 0 0 / 0.141) 70%,
    rgb(0 0 0 / 0.062) 80%,
    rgb(0 0 0 / 0.016) 90%,
    rgb(0 0 0 / 0) 100%
  );
}
/* Fade out over time on an ease-out-quint curve: quick at first, then a long soft tail. */
.seek-leave {
  transition-duration: 600ms;
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
}
</style>
