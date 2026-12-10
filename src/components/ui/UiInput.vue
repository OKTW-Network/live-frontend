<script setup>
// Bare input meant to sit inside UiInputGroup; `addon` styles it as the leading label segment.
defineProps({ addon: Boolean })
const model = defineModel({ type: String, default: '' })
</script>

<template>
  <input
    v-model="model"
    class="min-w-0 bg-transparent px-sm text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
    :class="addon ? 'max-w-1/3 border-r bg-muted font-medium' : 'flex-1'"
  />
</template>
