<script setup>
import UiIcon from '@/components/ui/UiIcon.vue'
import { usePreferences } from '@/composables/usePreferences.js'

const { danmakuEnabled } = usePreferences()
</script>

<template>
  <button
    type="button"
    class="player-button"
    :aria-pressed="danmakuEnabled"
    :aria-label="danmakuEnabled ? 'Hide danmaku' : 'Show danmaku'"
    @click="danmakuEnabled = !danmakuEnabled"
  >
    <UiIcon
      name="chat-bubble-left-right"
      class="size-5 md:size-6"
      :class="danmakuEnabled ? 'text-brand' : 'opacity-60'"
    />
  </button>
</template>
