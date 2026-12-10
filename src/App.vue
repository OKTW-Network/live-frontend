<script setup>
import { computed, defineAsyncComponent, watch } from 'vue'
import AppShell from './layouts/AppShell.vue'
import AgeRestrictPage from './components/AgeRestrictPage.vue'
import PlaylistView from './components/PlaylistView.vue'
import UiEmpty from './components/ui/UiEmpty.vue'
import { useHashRoute } from './route/useHashRoute.js'
import { useMedia } from './composables/useMedia.js'
import { usePreferences } from './composables/usePreferences.js'

// The player and danmaku live in their own chunk; list pages never download them.
const WatchPage = defineAsyncComponent(() => import('./pages/WatchPage.vue'))

const { route } = useHashRoute()
const { streams, media, index, isError, load, ensureStream } = useMedia()
const { adult } = usePreferences()

load()
watch(
  () => route.value.isLive && route.value.streamer,
  (streamer) => streamer && ensureStream(streamer),
  { immediate: true }
)

const isWatching = computed(() => route.value.targetFilename !== undefined)

const playlist = computed(() =>
  route.value.streamer ? (index.value.byStreamer.get(route.value.streamer) ?? []) : media.value
)

const routeKey = computed(() => `${route.value.streamer}/${route.value.file ?? ''}`)
</script>

<template>
  <UiEmpty v-if="isError" class="h-dvh" />
  <AgeRestrictPage v-else-if="!adult" @enter="adult = 1" />
  <AppShell
    v-else
    v-slot="{ scrollToTop }"
    :streams="streams"
    :selected-streamer="route.streamer"
    :route-key="routeKey"
  >
    <WatchPage v-if="isWatching" :route="route" />
    <PlaylistView :list="playlist" @top="scrollToTop" />
  </AppShell>
</template>
