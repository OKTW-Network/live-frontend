<script setup>
import UiIcon from '@/components/ui/UiIcon.vue'
import { computed, ref, shallowRef, watch } from 'vue'
import { useElementSize, useMediaQuery, usePreferredReducedMotion, useScroll } from '@vueuse/core'
import { initialHeaderScroll, nextHeaderScroll, showHeader } from './headerScroll.js'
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

// Mobile header: the state machine in headerScroll.js, drawn by the scoped styles below.
// Pages pin content at the top with `top-0 group-[.header-revealed]/shell:top-(--header-h)`.
const headerRef = ref(null)
const { height: headerHeight } = useElementSize(headerRef, undefined, { box: 'border-box' })
const headerScroll = shallowRef(initialHeaderScroll)
const headerMode = computed(() => headerScroll.value.mode)
const revealHeader = () => (headerScroll.value = showHeader(headerScroll.value))
watch(y, (now) => {
  if (drawerOpen.value) return revealHeader()
  const el = main.value
  headerScroll.value = nextHeaderScroll(headerScroll.value, {
    y: now,
    max: el.scrollHeight - el.clientHeight,
    headerHeight: headerHeight.value
  })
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

    <main
      ref="main"
      tabindex="-1"
      class="group/shell min-w-0 overflow-y-auto outline-none max-lg:portrait:snap-y max-lg:portrait:snap-proximity"
      :class="{ 'header-revealed': headerMode === 'revealed' }"
      :style="{ '--header-h': `${headerHeight}px` }"
    >
      <!-- Sticky inside the scroller so it can slide away without leaving a gap. -->
      <header
        v-if="!isDesktop"
        ref="headerRef"
        class="app-header z-30 flex items-center gap-xs border-b bg-sidebar px-xs py-2xs"
        :data-state="headerMode"
        @focusin="revealHeader"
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

<style scoped>
/* Sticky at -H: scrolls away with the content, then waits just above the viewport. */
.app-header {
  position: sticky;
  top: calc(var(--header-h) * -1);
  transition: opacity 200ms var(--ease-out-quint);
}
/* Fade out in place first, then park it above the viewport (top waits for the fade). */
.app-header[data-state='hidden'] {
  opacity: 0;
  pointer-events: none;
  transition:
    opacity 200ms var(--ease-out-quint),
    top 0s 200ms;
}
.app-header[data-state='revealed'] {
  top: 0;
  animation: header-slide-in 200ms var(--ease-out-quint);
}
@keyframes header-slide-in {
  from {
    translate: 0 -100%;
  }
}
@media (prefers-reduced-motion: reduce) {
  .app-header,
  .app-header[data-state] {
    transition: none;
    animation: none;
  }
}
</style>
