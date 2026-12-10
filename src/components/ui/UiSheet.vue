<script setup>
import { nextTick, ref, watch } from 'vue'
import { onKeyStroke, useScrollLock } from '@vueuse/core'

// shadcn/ui Sheet (side="left") look.
defineProps({ label: { type: String, required: true } })
const open = defineModel('open', { type: Boolean, default: false })

const panel = ref(null)
const scrollLock = useScrollLock(document.body)

watch(open, async (isOpen) => {
  scrollLock.value = isOpen
  if (!isOpen) return
  await nextTick()
  panel.value?.focus()
})

onKeyStroke('Escape', () => {
  if (open.value) open.value = false
})
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-from-class="opacity-0"
      leave-to-class="opacity-0"
      enter-active-class="transition-opacity duration-300"
      leave-active-class="transition-opacity duration-200"
    >
      <div v-if="open" class="fixed inset-0 z-50 bg-black/50" @click="open = false" />
    </Transition>
    <Transition
      enter-from-class="-translate-x-full"
      leave-to-class="-translate-x-full"
      enter-active-class="transition-transform duration-300 ease-out"
      leave-active-class="transition-transform duration-200 ease-in"
    >
      <div
        v-if="open"
        ref="panel"
        role="dialog"
        aria-modal="true"
        :aria-label="label"
        tabindex="-1"
        class="fixed inset-y-0 left-0 z-50 flex h-full w-3/4 max-w-80 flex-col overflow-y-auto border-r bg-sidebar shadow-lg outline-none"
      >
        <slot />
      </div>
    </Transition>
  </Teleport>
</template>
