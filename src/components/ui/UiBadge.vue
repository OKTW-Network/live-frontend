<script setup>
defineProps({ variant: { type: String, default: 'default' } })

const variants = {
  default: 'border-transparent bg-primary text-primary-foreground',
  secondary: 'border-transparent bg-secondary text-secondary-foreground',
  outline: 'text-foreground',
  live: 'border-transparent bg-live text-white'
}
</script>

<template>
  <span
    class="inline-flex w-fit shrink-0 items-center gap-2xs rounded-md border px-xs py-3xs text-xs font-medium whitespace-nowrap"
    :class="variants[variant]"
  >
    <span v-if="variant === 'live'" class="size-1.5 rounded-full bg-current" aria-hidden="true" />
    <slot />
  </span>
</template>
