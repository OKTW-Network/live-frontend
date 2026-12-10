<script setup>
import { computed, ref } from 'vue'
import UiCard from './ui/UiCard.vue'
import UiSkeleton from './ui/UiSkeleton.vue'
import { formatClock, formatDateTime } from '@/util/format.js'

const props = defineProps({
  media: { type: Object, required: true }
})

// Thumbnails sit next to the media file: <name>.jxl / .avif / .png.
const base = computed(() => props.media.src.slice(0, props.media.src.lastIndexOf('.') + 1))
const formats = ref(['jxl', 'avif', 'png'])
const isLoaded = ref(false)

// A chosen <source> that 404s does not fall back on its own; drop it so the browser tries the next.
const onError = () => {
  if (formats.value.length > 0) formats.value = formats.value.slice(1)
}

// Explicit name: content-visibility:auto leaves off-screen cards unrendered, so their text gives no name.
const label = computed(() =>
  props.media.isLive
    ? `${props.media.streamer}, live now`
    : `${props.media.streamer}, ${formatClock(props.media.duration)}, ${formatDateTime(props.media.publishTime)}`
)
</script>

<template>
  <UiCard
    as="a"
    :href="`#${media.streamer}/${media.slug}`"
    :aria-label="label"
    class="transition-[color,background-color,box-shadow] outline-none [contain-intrinsic-size:auto_16rem] [content-visibility:auto] hover:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
  >
    <div class="relative aspect-video bg-muted">
      <UiSkeleton v-if="!isLoaded && formats.length > 0" class="absolute inset-0 rounded-none" />
      <picture v-if="formats.length > 0">
        <source
          v-for="format in formats"
          :key="format"
          :type="`image/${format}`"
          :srcset="`${base}${format}`"
        />
        <img
          :src="`${base}png`"
          alt=""
          loading="lazy"
          class="relative size-full object-contain"
          @load="isLoaded = true"
          @error="onError"
        />
      </picture>
    </div>
    <div class="flex min-w-0 flex-1 flex-col gap-3xs bg-muted/50 p-sm md:p-md">
      <div class="truncate text-[0.9375rem] text-muted-foreground">{{ media.streamer }}</div>
      <div v-if="media.isLive" class="truncate text-heading font-bold text-live">Live</div>
      <div v-else class="truncate text-heading font-bold tabular-nums">
        {{ formatClock(media.duration) }}
      </div>
      <div class="text-[0.9375rem] text-muted-foreground">
        {{ media.isLive ? 'Now' : formatDateTime(media.publishTime) }}
      </div>
    </div>
  </UiCard>
</template>
