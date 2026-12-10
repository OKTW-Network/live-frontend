<script setup>
import { BugAntIcon } from '@heroicons/vue/24/outline'

defineProps({
  title: { type: String, default: '阿喔 冒煙' },
  description: { type: String, default: '無法顯示內容，似乎有東西壞掉了' }
})
</script>

<template>
  <div class="grid size-full place-items-center p-md">
    <div
      class="flex max-w-full flex-col items-center gap-sm rounded-xl border bg-card p-xl text-center text-card-foreground shadow-sm"
    >
      <div class="grid size-10 place-items-center rounded-lg bg-muted text-foreground">
        <BugAntIcon class="size-6" aria-hidden="true" />
      </div>
      <div class="text-heading font-medium">{{ title }}</div>
      <p class="text-sm text-muted-foreground">{{ description }}</p>
    </div>
  </div>
</template>
