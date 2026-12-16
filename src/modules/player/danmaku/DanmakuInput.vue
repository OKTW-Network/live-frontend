<script setup>
import { ref } from 'vue'
import UiInputGroup from '@/components/ui/UiInputGroup.vue'
import UiInput from '@/components/ui/UiInput.vue'
import { useChat } from '@/composables/useChat.js'
import { usePreferences } from '@/composables/usePreferences.js'

// Nickname input is hidden; messages go out under the stored nickname (default 'anonymous').
const { ready, sendMessage } = useChat()
// Turning danmaku off hides its input too.
const { danmakuEnabled } = usePreferences()

const message = ref('')

const onKeydown = (event) => {
  // Enter that confirms an IME composition (Chinese/Japanese input) must not send.
  if (event.key !== 'Enter' || event.isComposing || !message.value.trim()) return
  sendMessage(message.value)
  message.value = ''
}
</script>

<template>
  <!-- Lives in the player's dark control bar: light-on-dark, button height. `!` beats UiInputGroup's own surface. -->
  <UiInputGroup
    v-if="danmakuEnabled"
    :disabled="!ready"
    class="h-[1.875rem]! border-white/20! bg-black/45! backdrop-blur-md"
  >
    <UiInput
      v-model="message"
      class="min-w-[13rem] placeholder:text-white/60!"
      aria-label="Danmaku message"
      :placeholder="ready ? '發送彈幕（按下 Enter 發送）' : '連線中…'"
      :disabled="!ready"
      enterkeyhint="send"
      @keydown="onKeydown"
    />
  </UiInputGroup>
</template>
