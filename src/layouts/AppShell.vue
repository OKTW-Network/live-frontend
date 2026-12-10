<script setup>
import { ref, watch } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import { Bars3Icon } from '@heroicons/vue/24/outline'
import HeaderBlock from '@/components/HeaderBlock.vue'
import StreamerList from '@/components/StreamerList.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiSheet from '@/components/ui/UiSheet.vue'

const props = defineProps({
  streams: { type: Array, required: true },
  selectedStreamer: { type: String, default: '' },
  // Changes on every navigation; used to close the drawer and reset scroll.
  routeKey: { type: String, default: '' },
  // Page heading for assistive tech (the visual design has no heading).
  heading: { type: String, required: true }
})

const isDesktop = useMediaQuery('(min-width: 64rem)')
const drawerOpen = ref(false)
const main = ref(null)

const scrollToTop = () => main.value?.scrollTo({ top: 0, left: 0, behavior: 'smooth' })

watch(
  () => props.routeKey,
  () => {
    drawerOpen.value = false
    scrollToTop()
  }
)
</script>

<template>
  <div class="grid h-dvh grid-rows-[auto_1fr] lg:grid-cols-[13%_1fr] lg:grid-rows-1">
    <!-- Hash routing owns location.hash, so the skip link focuses <main> instead of linking to #main. -->
    <UiButton
      class="fixed! top-xs left-xs z-50 -translate-y-[200%] focus-visible:translate-y-0"
      @click="main?.focus()"
    >
      Skip to content
    </UiButton>

    <aside v-if="isDesktop" class="overflow-y-auto border-r bg-sidebar" aria-label="Sidebar">
      <HeaderBlock />
      <StreamerList :streams="streams" :selected-streamer="selectedStreamer" />
    </aside>

    <header v-else class="flex items-center gap-xs border-b bg-sidebar px-xs py-2xs">
      <UiButton
        variant="ghost"
        size="icon"
        aria-label="Open streamer list"
        :aria-expanded="drawerOpen"
        @click="drawerOpen = true"
      >
        <Bars3Icon class="size-5" />
      </UiButton>
      <span class="font-medium">StreamerList</span>
      <UiSheet v-model:open="drawerOpen" label="Streamer list">
        <HeaderBlock />
        <StreamerList :streams="streams" :selected-streamer="selectedStreamer" />
      </UiSheet>
    </header>

    <main ref="main" tabindex="-1" class="min-w-0 overflow-y-auto outline-none">
      <h1 class="sr-only">{{ heading }}</h1>
      <slot :scroll-to-top="scrollToTop" />
    </main>
  </div>
</template>
