<script setup>
import UiIcon from '@/components/ui/UiIcon.vue'
import { computed, ref, watch } from 'vue'
import { useMediaQuery, usePreferredReducedMotion, useScroll } from '@vueuse/core'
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

const reducedMotion = usePreferredReducedMotion()
const scrollToTop = () =>
  main.value?.scrollTo({ top: 0, behavior: reducedMotion.value === 'reduce' ? 'auto' : 'smooth' })

// Back-to-top appears once the user is more than one screen down.
const { y } = useScroll(main)
const showBackToTop = computed(() => y.value > (main.value?.clientHeight ?? Infinity))
const backToTop = () => {
  scrollToTop()
  // The button disappears at the top; keep keyboard focus somewhere sensible.
  main.value?.focus({ preventScroll: true })
}

// Mobile header: hides while scrolling down through content, returns on any scroll up,
// near the top, while the drawer is open, or when keyboard focus enters it.
const headerHidden = ref(false)
const SCROLL_SLACK = 6
watch(y, (now, before) => {
  if (drawerOpen.value || now < 64) headerHidden.value = false
  else if (now - before > SCROLL_SLACK) headerHidden.value = true
  else if (before - now > SCROLL_SLACK) headerHidden.value = false
})

watch(
  () => props.routeKey,
  () => {
    drawerOpen.value = false
    scrollToTop()
  }
)
</script>

<template>
  <div class="grid h-dvh lg:grid-cols-[13%_1fr]">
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

    <main ref="main" tabindex="-1" class="min-w-0 overflow-y-auto outline-none">
      <!-- Sticky inside the scroller so it can slide away without leaving a gap. -->
      <header
        v-if="!isDesktop"
        class="sticky top-0 z-30 flex items-center gap-xs border-b bg-sidebar px-xs py-2xs transition-transform duration-200 motion-reduce:transition-none"
        :class="{ '-translate-y-full': headerHidden }"
        @focusin="headerHidden = false"
      >
        <UiButton
          variant="ghost"
          size="icon"
          aria-label="Open streamer list"
          :aria-expanded="drawerOpen"
          @click="drawerOpen = true"
        >
          <UiIcon name="bars-3" class="size-5" />
        </UiButton>
        <span class="font-medium">StreamerList</span>
        <UiSheet v-model:open="drawerOpen" label="Streamer list">
          <HeaderBlock />
          <StreamerList :streams="streams" :selected-streamer="selectedStreamer" />
        </UiSheet>
      </header>
      <h1 class="sr-only">{{ heading }}</h1>
      <slot />
    </main>

    <Transition
      enter-from-class="opacity-0 translate-y-xs"
      leave-to-class="opacity-0 translate-y-xs"
      enter-active-class="transition duration-200"
      leave-active-class="transition duration-200"
    >
      <UiButton
        v-if="showBackToTop"
        variant="outline"
        size="icon"
        aria-label="Back to top"
        class="fixed! right-md bottom-md z-40 size-11! rounded-full! shadow-lg lg:right-lg lg:bottom-lg"
        @click="backToTop"
      >
        <UiIcon name="arrow-up" class="size-5" aria-hidden="true" />
      </UiButton>
    </Transition>
  </div>
</template>
