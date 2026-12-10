<script setup>
import { computed, ref, watch } from 'vue'
import { ArrowUpIcon } from '@heroicons/vue/24/outline'
import RecordCard from './RecordCard.vue'
import UiButton from './ui/UiButton.vue'

const PAGE_SIZE = 40

const props = defineProps({
  // Oldest first; the view shows the newest first.
  list: { type: Array, required: true }
})
defineEmits(['top'])

const shown = ref(PAGE_SIZE)
watch(
  () => props.list,
  () => (shown.value = PAGE_SIZE)
)

const visible = computed(() => props.list.slice(-shown.value).reverse())
</script>

<template>
  <div class="grid grid-cols-2 gap-md p-md md:grid-cols-3 lg:p-lg min-[85.375rem]:grid-cols-5">
    <h2 class="sr-only">Recordings</h2>
    <RecordCard v-for="media in visible" :key="media.name" :media="media" />
    <UiButton variant="secondary" class="col-span-full" @click="$emit('top')">
      <ArrowUpIcon aria-hidden="true" />Top
    </UiButton>
    <UiButton
      variant="outline"
      class="col-span-full"
      :disabled="list.length <= shown"
      @click="shown += PAGE_SIZE"
    >
      {{ list.length > shown ? 'Load more' : 'No more' }}
    </UiButton>
  </div>
</template>
