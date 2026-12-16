<script setup>
import { ref } from 'vue'
import UiIcon from '@/components/ui/UiIcon.vue'
import UiInputGroup from '@/components/ui/UiInputGroup.vue'
import UiInput from '@/components/ui/UiInput.vue'
import { useChat } from '@/composables/useChat.js'
import { usePreferences } from '@/composables/usePreferences.js'

// Nickname input is hidden; messages go out under the stored nickname (default 'anonymous').
const { ready, sendMessage } = useChat()
// Turning danmaku off hides its input too.
const { danmakuEnabled } = usePreferences()

const message = ref('')

const submit = () => {
  if (!ready.value || !message.value.trim()) return
  sendMessage(message.value)
  message.value = ''
}

const onKeydown = (event) => {
  // Enter that confirms an IME composition (Chinese/Japanese input) must not send.
  if (event.key !== 'Enter' || event.isComposing) return
  submit()
}
</script>

<template>
  <!-- Lives in the player's dark control bar: light-on-dark, button height. `!` beats UiInputGroup's own surface. -->
  <UiInputGroup
    v-if="danmakuEnabled"
    :disabled="!ready"
    class="h-[1.875rem]! border-white/20! bg-black/45! backdrop-blur-md"
  >
    <span class="grid shrink-0 place-items-center pl-xs text-white/60" aria-hidden="true">
      <UiIcon v-if="ready" name="chat-bubble-left" class="size-4" />
      <UiIcon v-else name="arrow-path" class="size-4 animate-spin" />
    </span>
    <UiInput
      v-model="message"
      class="min-w-[13rem] placeholder:text-white/60!"
      aria-label="Danmaku message"
      :placeholder="ready ? '發送彈幕（按下 Enter 發送）' : '連線中…'"
      :disabled="!ready"
      enterkeyhint="send"
      @keydown="onKeydown"
    />
    <button
      type="button"
      class="grid shrink-0 place-items-center px-xs text-white/70 hover:text-white disabled:opacity-40"
      :disabled="!ready || !message.trim()"
      aria-label="Send danmaku"
      @click="submit"
    >
      <UiIcon name="paper-airplane" class="size-4" />
    </button>
  </UiInputGroup>
</template>
