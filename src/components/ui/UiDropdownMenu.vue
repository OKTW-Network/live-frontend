<script setup>
import { nextTick, ref, watch } from 'vue'
import { onClickOutside } from '@vueuse/core'

// shadcn/ui DropdownMenu look. The trigger slot receives `toggle` and the ARIA attrs to bind.
const props = defineProps({
  side: { type: String, default: 'bottom' },
  align: { type: String, default: 'end' },
  label: { type: String, default: '' }
})
const open = defineModel('open', { type: Boolean, default: false })

const root = ref(null)
const content = ref(null)
// Where the menu actually opens: `side` is a preference, flipped when the other side has more room.
const placedSide = ref(props.side)
const maxHeight = ref(null)

const items = () => [...(content.value?.querySelectorAll('[role^="menuitem"]') ?? [])]
const focusTrigger = () => root.value?.querySelector('[aria-haspopup="menu"]')?.focus()

const close = (returnFocus = false) => {
  open.value = false
  if (returnFocus) focusTrigger()
}
const toggle = () => (open.value = !open.value)

onClickOutside(root, () => close())

// The area the menu must stay inside: the fullscreen element, else the nearest scrolling
// ancestor (the app's <main>), else the viewport.
const boundary = () => {
  const fullscreen = document.fullscreenElement
  if (fullscreen?.contains(root.value)) return fullscreen.getBoundingClientRect()
  for (let el = root.value?.parentElement; el; el = el.parentElement) {
    if (getComputedStyle(el).overflowY !== 'visible') return el.getBoundingClientRect()
  }
  return { top: 0, bottom: window.innerHeight }
}

const place = () => {
  if (!root.value || !content.value) return
  const trigger = root.value.getBoundingClientRect()
  const area = boundary()
  const gap = 8
  const above = trigger.top - area.top - gap
  const below = area.bottom - trigger.bottom - gap
  const needed = content.value.scrollHeight
  const preferred = props.side === 'top' ? above : below
  const other = props.side === 'top' ? below : above
  const flip = preferred < needed && other > preferred
  placedSide.value = flip ? (props.side === 'top' ? 'bottom' : 'top') : props.side
  maxHeight.value = Math.max(0, flip ? other : preferred)
}

watch(open, async (isOpen) => {
  if (!isOpen) return
  placedSide.value = props.side
  maxHeight.value = null
  await nextTick()
  place()
  const list = items()
  ;(list.find((el) => el.getAttribute('aria-checked') === 'true') ?? list[0])?.focus()
})

const onKeydown = (event) => {
  // Keys inside the menu must not reach the player's document-level shortcuts.
  event.stopPropagation()
  const list = items()
  const index = list.indexOf(document.activeElement)
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    list[(index + 1) % list.length]?.focus()
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    list[(index - 1 + list.length) % list.length]?.focus()
  } else if (event.key === 'Escape') {
    event.preventDefault()
    close(true)
  } else if (event.key === 'Tab') {
    close()
  }
}

const onClick = (event) => {
  if (event.target.closest('[role^="menuitem"]')) close(true)
}

const position = {
  top: 'bottom-full mb-2xs',
  bottom: 'top-full mt-2xs'
}
</script>

<template>
  <div ref="root" class="relative inline-flex">
    <slot
      name="trigger"
      :open="open"
      :toggle="toggle"
      :attrs="{ 'aria-haspopup': 'menu', 'aria-expanded': open }"
    />
    <Transition
      enter-from-class="opacity-0 scale-95"
      leave-to-class="opacity-0 scale-95"
      enter-active-class="transition duration-100"
      leave-active-class="transition duration-75"
    >
      <div
        v-if="open"
        ref="content"
        role="menu"
        :aria-label="props.label || undefined"
        class="absolute z-50 min-w-32 overflow-y-auto overscroll-contain rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
        :class="[position[placedSide], align === 'end' ? 'right-0' : 'left-0']"
        :style="maxHeight === null ? undefined : { maxHeight: `${maxHeight}px` }"
        @keydown="onKeydown"
        @click="onClick"
      >
        <div
          v-if="label"
          aria-hidden="true"
          class="px-xs py-1.5 text-sm font-medium text-muted-foreground"
        >
          {{ label }}
        </div>
        <slot />
      </div>
    </Transition>
  </div>
</template>
