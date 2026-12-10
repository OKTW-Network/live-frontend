<script setup>
import UiIcon from '@/components/ui/UiIcon.vue'
import { useChat } from '@/composables/useChat.js'

const { viewerCount, ready } = useChat()
</script>

<template>
  <span v-if="ready" class="flex items-center gap-3xs text-sm text-white/80" title="Viewers">
    <UiIcon name="eye" class="size-4" aria-hidden="true" />
    <span class="tabular-nums">{{ viewerCount }}</span>
    <span class="sr-only">viewers</span>
  </span>
</template>
