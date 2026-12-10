<script setup>
import { HomeIcon, VideoCameraIcon } from '@heroicons/vue/24/outline'
import UiButton from './ui/UiButton.vue'
import UiSeparator from './ui/UiSeparator.vue'

defineProps({
  streams: { type: Array, required: true },
  selectedStreamer: { type: String, default: '' }
})
</script>

<template>
  <nav class="flex flex-col gap-3xs px-xs pb-md" aria-label="Streamers">
    <UiButton
      as="a"
      href="#"
      :variant="selectedStreamer === '' ? 'secondary' : 'ghost'"
      class="w-full justify-start!"
    >
      <HomeIcon aria-hidden="true" />
      <span class="truncate">Home Page</span>
    </UiButton>
    <UiSeparator />
    <UiButton
      v-for="stream in streams"
      :key="stream.streamer"
      as="a"
      :href="`#${stream.streamer}`"
      :variant="selectedStreamer === stream.streamer ? 'secondary' : 'ghost'"
      :aria-current="selectedStreamer === stream.streamer ? 'page' : undefined"
      class="w-full justify-start!"
    >
      <VideoCameraIcon
        :class="stream.isLive ? 'text-live' : 'text-muted-foreground'"
        :aria-label="stream.isLive ? 'Live' : undefined"
        :aria-hidden="stream.isLive ? undefined : 'true'"
      />
      <span class="truncate">{{ stream.streamer }}</span>
    </UiButton>
  </nav>
</template>
