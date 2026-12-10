<script setup>
defineProps({ disabled: Boolean })
</script>

<template>
  <div
    class="flex h-9 w-full min-w-0 items-stretch overflow-hidden rounded-md border border-input bg-background shadow-xs transition-[color,box-shadow] has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-ring/50 dark:bg-input/30"
    :class="{ 'pointer-events-none opacity-50': disabled }"
  >
    <slot />
  </div>
</template>
