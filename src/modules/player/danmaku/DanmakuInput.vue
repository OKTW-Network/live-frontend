<script setup>
import { ref, watch } from 'vue'
import UiInputGroup from '@/components/ui/UiInputGroup.vue'
import UiInput from '@/components/ui/UiInput.vue'
import { useChat } from '@/composables/useChat.js'

const { ready, nickname, setNickname, sendMessage } = useChat()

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
  <div class="border-b bg-background p-xs text-foreground">
    <UiInputGroup :disabled="!ready">
      <UiInput
        v-model="name"
        addon
        aria-label="Nickname"
        placeholder="Nickname"
        :disabled="!ready"
        @blur="commitName"
        @keydown.enter="$event.target.blur()"
      />
      <UiInput
        v-model="message"
        aria-label="Danmaku message"
        :placeholder="ready ? '發送彈幕… Enter 送出' : '連線中…'"
        :disabled="!ready"
        enterkeyhint="send"
        @keydown="onKeydown"
      />
    </UiInputGroup>
  </div>
</template>
