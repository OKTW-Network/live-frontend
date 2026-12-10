<script setup>
import { ref, watch } from 'vue'
import UiInputGroup from '@/components/ui/UiInputGroup.vue'
import UiInput from '@/components/ui/UiInput.vue'
import { useChat } from '@/composables/useChat.js'
import { usePreferences } from '@/composables/usePreferences.js'

const { ready, nickname, setNickname, sendMessage } = useChat()
// Turning danmaku off hides its input too.
const { danmakuEnabled } = usePreferences()

const name = ref(nickname.value)
watch(nickname, (value) => (name.value = value))
const message = ref('')

const commitName = () => {
  const value = name.value.trim()
  if (value && value !== nickname.value) setNickname(value)
  else name.value = nickname.value
}

const onKeydown = (event) => {
  // Enter that confirms an IME composition (Chinese/Japanese input) must not send.
  if (event.key !== 'Enter' || event.isComposing || !message.value.trim()) return
  sendMessage(message.value)
  message.value = ''
}
</script>

<template>
  <!-- Lives in the player's dark control bar: light-on-dark, button height. `!` beats UiInputGroup's own surface.
       Nickname is ~15 Latin characters wide; on the narrowest phones it shrinks before the message box does. -->
  <UiInputGroup
    v-if="danmakuEnabled"
    :disabled="!ready"
    class="h-[1.875rem]! border-white/20! bg-black/45! backdrop-blur-md"
  >
    <UiInput
      v-model="name"
      addon
      class="box-content w-[15ch] max-w-none! border-white/20! bg-white/10! placeholder:text-white/60!"
      aria-label="Nickname"
      placeholder="Nickname"
      :disabled="!ready"
      @blur="commitName"
      @keydown.enter="$event.target.blur()"
    />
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
