<script setup>
import { computed, nextTick, onMounted, ref, shallowRef, watch } from 'vue'
import { useEventListener, useResizeObserver } from '@vueuse/core'
import RecordCard from './RecordCard.vue'
import { rowWindow } from './rowWindow.js'

const props = defineProps({
  // Oldest first; the view shows the newest first.
  list: { type: Array, required: true }
})

// Virtual grid: only rows within one viewport above and below the visible area are mounted.
// Rows have uniform height, so the rest of the list is two spacers of rows × row height.
const ordered = computed(() => props.list.toReversed())

const grid = ref(null)
const scroller = shallowRef(null) // the scrolling <main>
const columns = ref(1)
const gap = ref(0)
const rowHeight = ref(0) // includes the row gap
const scrollTop = ref(0)
const gridTop = ref(0) // grid content top, relative to the scroller's content
const viewport = ref(0)
let paddingTop = 0

const totalRows = computed(() => Math.ceil(ordered.value.length / columns.value))

// Until a row has been measured, render a few rows so there is something to measure.
const range = computed(() =>
  rowHeight.value
    ? rowWindow({
        scrollTop: scrollTop.value,
        gridTop: gridTop.value,
        viewport: viewport.value,
        rowHeight: rowHeight.value,
        totalRows: totalRows.value
      })
    : { first: 0, last: Math.min(totalRows.value, 4) }
)
// Separate computeds so scrolling within the same rows does not re-render.
const first = computed(() => range.value.first)
const last = computed(() => range.value.last)

const visible = computed(() =>
  ordered.value.slice(first.value * columns.value, last.value * columns.value)
)
const spacer = (rows) => (rows > 0 ? `${rows * rowHeight.value - gap.value}px` : '0')
const topSpace = computed(() => spacer(first.value))
const bottomSpace = computed(() => spacer(totalRows.value - last.value))

const measureLayout = () => {
  const el = grid.value
  if (!el) return
  const style = getComputedStyle(el)
  columns.value = Math.max(1, style.gridTemplateColumns.split(' ').length)
  gap.value = parseFloat(style.rowGap) || 0
  viewport.value = scroller.value?.clientHeight ?? window.innerHeight
  paddingTop = parseFloat(style.paddingTop) || 0
  measureGridTop()
}

// Content above the grid (the player on the watch page) can change height without resizing the grid.
const measureGridTop = () => {
  if (!grid.value) return
  const scrollerTop = scroller.value?.getBoundingClientRect().top ?? 0
  gridTop.value =
    grid.value.getBoundingClientRect().top - scrollerTop + scrollTop.value + paddingTop
}

const measureRows = () => {
  const cards = grid.value?.querySelectorAll(':scope > a')
  if (!cards?.length) return
  const rows = Math.ceil(cards.length / columns.value)
  const span =
    cards[cards.length - 1].getBoundingClientRect().bottom - cards[0].getBoundingClientRect().top
  const measured = (span + gap.value) / rows
  // Ignore sub-pixel noise so the window cannot ping-pong between two measurements.
  if (Math.abs(measured - rowHeight.value) > 0.5) rowHeight.value = measured
}

const remeasure = async () => {
  measureLayout()
  await nextTick()
  measureRows()
}

const onScroll = () => {
  scrollTop.value = scroller.value?.scrollTop ?? 0
  measureGridTop()
}

onMounted(() => {
  scroller.value = grid.value?.closest('main') ?? null
  onScroll()
  remeasure()
})
useEventListener(scroller, 'scroll', onScroll, { passive: true })
useResizeObserver(grid, remeasure) // column count, card size and the player above all change it
watch(ordered, remeasure)
</script>

<template>
  <div
    ref="grid"
    class="grid grid-cols-2 gap-md p-md [overflow-anchor:none] md:grid-cols-3 lg:p-lg min-[85.375rem]:grid-cols-5"
  >
    <h2 class="sr-only">Recordings</h2>
    <div v-if="first > 0" class="col-span-full" :style="{ height: topSpace }" aria-hidden="true" />
    <RecordCard v-for="media in visible" :key="media.name" :media="media" />
    <div
      v-if="last < totalRows"
      class="col-span-full"
      :style="{ height: bottomSpace }"
      aria-hidden="true"
    />
  </div>
</template>
