<script setup>
// Sonner-style toast body. Placement and timing are up to the caller.
defineProps({
  visible: Boolean,
  icon: { type: [Object, Function], default: null }
})
</script>

<template>
  <!-- The live region stays mounted: screen readers miss regions that appear with their content. -->
  <div role="status" aria-live="polite" class="pointer-events-none">
    <Transition
      enter-from-class="opacity-0 scale-95"
      leave-to-class="opacity-0 scale-95"
      enter-active-class="transition duration-150"
      leave-active-class="transition duration-300"
    >
      <div
        v-if="visible"
        class="flex items-center gap-xs rounded-lg border bg-popover px-md py-sm text-sm font-medium text-popover-foreground shadow-lg"
      >
        <component :is="icon" v-if="icon" class="size-4" aria-hidden="true" />
        <slot />
      </div>
    </Transition>
  </div>
</template>
