<script setup>
import { nextTick, ref, shallowRef, watch } from 'vue'
import { usePreferredReducedMotion } from '@vueuse/core'
import { useChat } from '@/composables/useChat.js'
import { usePreferences } from '@/composables/usePreferences.js'
import { occupyLane, pickLane } from './lanes.js'

const DURATION_MS = 8000
const MAX_ON_SCREEN = 40
const LANE_AREA = 0.75 // top 75% of the video
const GAP = 1.5 // in font sizes, between consecutive messages in a lane
const LIST_SIZE = 4
const LIST_TTL_MS = 6000

const { onBullet } = useChat()
const { danmakuEnabled } = usePreferences()
const reducedMotion = usePreferredReducedMotion()

const root = ref(null)
const flying = shallowRef([])
const list = shallowRef([])
const itemRefs = new Map()
let freeAt = []

const remove = (id) => {
  flying.value = flying.value.filter((item) => item.id !== id)
  itemRefs.delete(id)
}

// Hidden items never fire animationend; drop them so re-enabling starts clean instead of replaying.
watch(danmakuEnabled, (enabled) => {
  if (enabled) return
  flying.value = []
  list.value = []
  itemRefs.clear()
  freeAt = []
})

const launch = async (message) => {
  const el = root.value
  if (!el || flying.value.length >= MAX_ON_SCREEN) return
  const style = getComputedStyle(el)
  const fontSize = parseFloat(style.fontSize)
  const laneHeight = parseFloat(style.lineHeight) || fontSize * 1.4
  const lanes = Math.max(1, Math.floor((el.clientHeight * LANE_AREA) / laneHeight))
  const now = performance.now()
  const lane = pickLane(freeAt, now, lanes)
  if (lane === -1) return // screen full: drop rather than overlap

  // Hold the lane until we can measure the message, then until its tail clears the right edge.
  freeAt = occupyLane(freeAt, lane, now + 1000)
  flying.value = [...flying.value, { ...message, lane }]
  await nextTick()
  const width = itemRefs.get(message.id)?.offsetWidth ?? 0
  const speed = (el.clientWidth + width) / DURATION_MS
  freeAt = occupyLane(freeAt, lane, now + (width + GAP * fontSize) / speed)
}

const pushList = (message) => {
  list.value = [...list.value.slice(-(LIST_SIZE - 1)), message]
  setTimeout(() => (list.value = list.value.filter((m) => m.id !== message.id)), LIST_TTL_MS)
}

onBullet((message) => {
  if (!danmakuEnabled.value || !message.text) return
  if (reducedMotion.value === 'reduce') pushList(message)
  else launch(message)
})
</script>

<template>
  <div
    v-if="danmakuEnabled"
    ref="root"
    class="pointer-events-none absolute inset-0 overflow-hidden text-danmaku font-bold text-white [text-shadow:0_0_0.2rem_black,0_0_0.05rem_black]"
    aria-hidden="true"
  >
    <span
      v-for="item in flying"
      :key="item.id"
      :ref="(el) => el && itemRefs.set(item.id, el)"
      class="danmaku-item absolute left-full whitespace-pre"
      :class="{ 'rounded-sm px-2xs outline outline-brand': item.isSelf }"
      :style="{ top: `calc(${item.lane} * 1lh)` }"
      @animationend="remove(item.id)"
      >{{ item.text }}</span
    >

    <!-- Reduced motion: a short fading list instead of moving text. -->
    <TransitionGroup
      tag="ul"
      class="absolute bottom-[3.5rem] left-sm flex max-w-2/3 flex-col gap-3xs text-xs md:bottom-[4.5rem] md:left-md md:max-w-1/2 md:gap-2xs md:text-sm"
      leave-to-class="opacity-0"
      leave-active-class="transition-opacity duration-500"
    >
      <li
        v-for="item in list"
        :key="item.id"
        class="w-fit rounded-md bg-black/60 px-xs py-3xs"
        :class="{ 'outline outline-brand': item.isSelf }"
      >
        <span class="opacity-70">{{ item.author }}：</span>{{ item.text }}
      </li>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.danmaku-item {
  animation: danmaku-fly 8s linear forwards;
  will-change: transform;
}
@keyframes danmaku-fly {
  to {
    transform: translateX(calc(-100cqw - 100%));
  }
}
</style>
