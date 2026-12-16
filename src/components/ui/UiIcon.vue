<script setup>
// Heroicons 24/outline from jsDelivr: origin bandwidth is paid, CDN bandwidth is free.
// Drawn as a CSS mask in currentColor. Decorative; the containing control carries the name.
defineProps({
  /** Heroicons file name, e.g. "play", "speaker-x-mark". */
  name: { type: String, required: true }
})

const CDN = 'https://cdn.jsdelivr.net/npm/heroicons@2.2.0/24/outline'
</script>

<template>
  <span class="ui-icon" aria-hidden="true" :style="{ '--icon': `url(${CDN}/${name}.svg)` }" />
</template>
