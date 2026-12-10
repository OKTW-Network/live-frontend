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
  <!-- In fullscreen the player lays this under its controls on a dark band, so it goes light-on-dark. -->
  <div
    v-if="danmakuEnabled"
    class="border-b bg-background p-xs text-foreground [.player:fullscreen_&]:border-0 [.player:fullscreen_&]:bg-transparent [.player:fullscreen_&]:px-md [.player:fullscreen_&]:text-white"
  >
    <UiInputGroup
      :disabled="!ready"
      class="[.player:fullscreen_&]:border-white/20 [.player:fullscreen_&]:bg-black/45 [.player:fullscreen_&]:backdrop-blur-md"
    >
      <UiInput
        v-model="name"
        addon
        class="[.player:fullscreen_&]:border-white/20 [.player:fullscreen_&]:bg-white/10 [.player:fullscreen_&]:placeholder:text-white/60"
        aria-label="Nickname"
        placeholder="Nickname"
        :disabled="!ready"
        @blur="commitName"
        @keydown.enter="$event.target.blur()"
      />
      <UiInput
        v-model="message"
        class="[.player:fullscreen_&]:placeholder:text-white/60"
        aria-label="Danmaku message"
        :placeholder="ready ? '發送彈幕… Enter 送出' : '連線中…'"
        :disabled="!ready"
        enterkeyhint="send"
        @keydown="onKeydown"
      />
    </UiInputGroup>
  </div>
</template>
