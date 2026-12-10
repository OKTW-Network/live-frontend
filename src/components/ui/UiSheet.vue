<script setup>
import { nextTick, ref, watch } from 'vue'
import { onKeyStroke, useScrollLock } from '@vueuse/core'

// shadcn/ui Sheet (side="left") look.
defineProps({ label: { type: String, required: true } })
const open = defineModel('open', { type: Boolean, default: false })

const panel = ref(null)
const scrollLock = useScrollLock(document.body)
let returnFocusTo = null

watch(open, async (isOpen) => {
  scrollLock.value = isOpen
  if (!isOpen) {
    returnFocusTo?.focus()
    returnFocusTo = null
    return
  }
  returnFocusTo = document.activeElement
  await nextTick()
  panel.value?.focus()
})

onKeyStroke('Escape', () => {
  if (open.value) open.value = false
})

// Modal dialog: keep Tab inside the panel.
const trapTab = (event) => {
  if (event.key !== 'Tab') return
  const focusables = [...panel.value.querySelectorAll('a[href], button:not([disabled]), input')]
  if (focusables.length === 0) return
  const first = focusables[0]
  const last = focusables.at(-1)
  const active = document.activeElement
  if (event.shiftKey && (active === first || active === panel.value)) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && active === last) {
    event.preventDefault()
    first.focus()
  }
}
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
        @keydown="trapTab"
      >
        <slot />
      </div>
    </Transition>
  </Teleport>
</template>
