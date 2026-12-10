<script setup>
import { ChatBubbleLeftRightIcon } from '@heroicons/vue/24/outline'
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
    <ChatBubbleLeftRightIcon
      class="size-5 md:size-6"
      :class="danmakuEnabled ? 'text-brand' : 'opacity-60'"
    />
  </button>
</template>
