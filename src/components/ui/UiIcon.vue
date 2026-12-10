<script setup>
// Heroicons (24/outline) loaded from jsDelivr instead of the bundle: origin bandwidth is paid, CDN
// bandwidth is not. Drawn as a CSS mask so the icon takes currentColor. Decorative by default;
// name the control that contains it instead.
defineProps({
  /** Heroicons file name, e.g. "play", "speaker-x-mark". */
  name: { type: String, required: true }
})

const CDN = 'https://cdn.jsdelivr.net/npm/heroicons@2.2.0/24/outline'
</script>

<template>
  <span class="ui-icon" aria-hidden="true" :style="{ '--icon': `url(${CDN}/${name}.svg)` }" />
</template>
