<script setup>
defineProps({ as: { type: [String, Object], default: 'div' } })
</script>

<template>
  <component
    :is="as"
    class="flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm"
  >
    <slot />
  </component>
</template>
