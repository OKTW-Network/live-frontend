<script setup>
import { computed, onUnmounted, watch } from 'vue'
import { Player } from '@/modules/player'
import DanmakuInput from '@/modules/player/danmaku/DanmakuInput.vue'
import DanmakuLayer from '@/modules/player/danmaku/DanmakuLayer.vue'
import DanmakuToggle from '@/modules/player/danmaku/DanmakuToggle.vue'
import ViewerCount from '@/modules/player/danmaku/ViewerCount.vue'
import { useChat } from '@/composables/useChat.js'
import { useMedia } from '@/composables/useMedia.js'
import { useHashRoute } from '@/route/useHashRoute.js'

const props = defineProps({ route: { type: Object, required: true } })

const { index } = useMedia()
const { hrefWithParams, hrefWithoutParams } = useHashRoute()
const { connect, disconnect } = useChat()

// Depends only on the target file and the index, so chat traffic never recreates it.
const targetFilename = computed(() => props.route.targetFilename)
const media = computed(() => {
  const item = index.value.byName.get(targetFilename.value)
  if (!item) return null
  return {
    src: item.src,
    kind: item.isLive ? 'live' : 'recording',
    title: item.streamer,
    ...(item.isLive ? {} : { publishedAt: item.publishTime })
  }
})

// One chat channel per media file, as before (e.g. `cute_panda.m3u8`, `cute_panda-1698758357.mp4`).
watch(targetFilename, (name) => name && connect(name), { immediate: true })
onUnmounted(disconnect)

const startTime = computed(() => {
  const value = props.route.params.t
  if (value === undefined || value === '') return undefined
  const seconds = Number(value)
  return Number.isFinite(seconds) ? Math.max(0, Math.trunc(seconds)) : undefined
})

const copy = (text) => navigator.clipboard?.writeText(text)
</script>

<template>
  <!-- Slot content reads its own state (useChat) so chat traffic does not re-render the player. -->
  <!-- Phone portrait: the header never rests half scrolled. These zero-height markers sit where the
       player starts (the sticky player itself cannot be a snap area): one snaps the page to the top,
       the other to "header gone, player at the top". AppShell's <main> is the proximity snap container. -->
  <div
    aria-hidden="true"
    class="max-lg:portrait:snap-start max-lg:portrait:scroll-mt-(--header-h)"
  />
  <div aria-hidden="true" class="max-lg:portrait:snap-start" />
  <!-- Phone portrait: pinned at the top, moved below the mobile header while it is slid back in. -->
  <Player
    :key="media?.kind ?? 'none'"
    class="z-20 transition-[top] duration-200 ease-out-quint motion-reduce:transition-none max-lg:portrait:sticky max-lg:portrait:top-0 max-lg:portrait:group-[.header-revealed]/shell:top-(--header-h)"
    :media="media"
    :start-time="startTime"
    @copy-link="copy(hrefWithoutParams())"
    @copy-time-link="(t) => copy(hrefWithParams({ t: Math.floor(t) }))"
  >
    <template #overlay><DanmakuLayer /></template>
    <template #title-extra><ViewerCount /></template>
    <template #actions><DanmakuToggle /></template>
    <template #controls><DanmakuInput /></template>
  </Player>
</template>
