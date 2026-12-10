<script setup>
import UiIcon from './UiIcon.vue'

// Sonner-style toast body. Placement and timing are up to the caller.
defineProps({
  visible: Boolean,
  /** Heroicons name, see UiIcon. */
  icon: { type: String, default: '' }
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
        <UiIcon v-if="icon" :name="icon" class="size-4" />
        <slot />
      </div>
    </Transition>
  </div>
</template>
