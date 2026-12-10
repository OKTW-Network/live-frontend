<script setup>
import { computed, ref, watch } from 'vue'
import { useIntersectionObserver } from '@vueuse/core'
import RecordCard from './RecordCard.vue'

const PAGE_SIZE = 40

const props = defineProps({
  // Oldest first; the view shows the newest first.
  list: { type: Array, required: true }
})

const shown = ref(PAGE_SIZE)
watch(
  () => props.list,
  () => (shown.value = PAGE_SIZE)
)

const visible = computed(() => props.list.slice(-shown.value).reverse())
const hasMore = computed(() => shown.value < props.list.length)

// Load the next page when the sentinel comes within one viewport of the bottom.
// The sentinel is re-keyed per page, so a fresh observe reports "still visible" on tall screens.
const sentinel = ref(null)
useIntersectionObserver(
  sentinel,
  ([entry]) => {
    if (entry?.isIntersecting && hasMore.value) shown.value += PAGE_SIZE
  },
  // Root is the scrolling <main>: with the viewport as root, main's overflow clips the margin away.
  { root: computed(() => sentinel.value?.closest('main')), rootMargin: '0% 0% 100% 0%' }
)
</script>

<template>
  <div class="grid grid-cols-2 gap-md p-md md:grid-cols-3 lg:p-lg min-[85.375rem]:grid-cols-5">
    <h2 class="sr-only">Recordings</h2>
    <RecordCard v-for="media in visible" :key="media.name" :media="media" />
    <div v-if="hasMore" :key="shown" ref="sentinel" class="col-span-full h-1" aria-hidden="true" />
  </div>
</template>
