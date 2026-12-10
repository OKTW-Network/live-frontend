<script setup>
import { CheckIcon } from '@heroicons/vue/24/outline'

// `checked` is null for plain items; a boolean turns the item into a menuitemradio with a check mark.
defineProps({ checked: { type: Boolean, default: null } })
</script>

<template>
  <button
    type="button"
    :role="checked === null ? 'menuitem' : 'menuitemradio'"
    :aria-checked="checked === null ? undefined : checked"
    class="relative flex w-full cursor-default items-center gap-xs rounded-sm px-xs py-1.5 text-left text-sm whitespace-nowrap outline-none select-none hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
  >
    <span class="flex-1"><slot /></span>
    <span v-if="$slots.description" class="text-xs text-muted-foreground">
      <slot name="description" />
    </span>
    <CheckIcon v-if="checked" class="size-4" aria-hidden="true" />
  </button>
</template>
