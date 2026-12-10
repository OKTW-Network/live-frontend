<script setup>
import UiIcon from './ui/UiIcon.vue'
import UiButton from './ui/UiButton.vue'
import UiSeparator from './ui/UiSeparator.vue'

defineProps({
  streams: { type: Array, required: true },
  selectedStreamer: { type: String, default: '' }
})
</script>

<template>
  <nav class="flex flex-col gap-2xs px-2xs pb-md" aria-label="Streamers">
    <UiButton
      as="a"
      href="#"
      :variant="selectedStreamer === '' ? 'secondary' : 'ghost'"
      class="h-11! w-full justify-start! gap-sm! px-xs!"
    >
      <UiIcon name="home" class="size-5" aria-hidden="true" />
      <span class="truncate text-[0.9375rem]">Home Page</span>
    </UiButton>
    <UiSeparator />
    <UiButton
      v-for="stream in streams"
      :key="stream.streamer"
      as="a"
      :href="`#${stream.streamer}`"
      :variant="selectedStreamer === stream.streamer ? 'secondary' : 'ghost'"
      :aria-current="selectedStreamer === stream.streamer ? 'page' : undefined"
      class="h-11! w-full justify-start! gap-sm! px-xs!"
    >
      <UiIcon
        name="video-camera"
        class="size-5"
        :class="stream.isLive ? 'text-live' : 'text-muted-foreground'"
        aria-hidden="true"
      />
      <span class="truncate text-[0.9375rem]">{{ stream.streamer }}</span>
      <span v-if="stream.isLive" class="sr-only">(live)</span>
    </UiButton>
  </nav>
</template>
