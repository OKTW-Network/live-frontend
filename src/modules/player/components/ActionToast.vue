<script setup>
import { computed, ref } from 'vue'
import {
  BackwardIcon,
  ForwardIcon,
  PauseIcon,
  PlayIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon
} from '@heroicons/vue/24/outline'
import UiToast from '@/components/ui/UiToast.vue'

defineOptions({ name: 'PlayerActionToast' })

const types = {
  play: { icon: PlayIcon, text: '播放' },
  pause: { icon: PauseIcon, text: '暫停' },
  forward: { icon: ForwardIcon, text: '+5s', position: 'left-3/4' },
  backward: { icon: BackwardIcon, text: '-5s', position: 'left-1/4' },
  volumeUp: { icon: SpeakerWaveIcon, text: '' },
  volumeDown: { icon: SpeakerWaveIcon, text: '' },
  volumeMute: { icon: SpeakerXMarkIcon, text: '靜音' },
  volumeUnmute: { icon: SpeakerWaveIcon, text: '取消靜音' },
  volumeUnavailable: {
    icon: SpeakerXMarkIcon,
    text: '缺少媒體自動播放權限，已預設靜音',
    timeout: 3000
  }
}

const type = ref('play')
const customText = ref(undefined)
const visible = ref(false)
let timer = null

const current = computed(() => types[type.value])

const show = (nextType, text = undefined) => {
  clearTimeout(timer)
  timer = setTimeout(() => {
    visible.value = false
    customText.value = undefined
  }, types[nextType].timeout ?? 1000)
  customText.value = text?.trim() ? text : undefined
  type.value = nextType
  visible.value = true
}

defineExpose({ show })
</script>

<template>
  <div
    class="pointer-events-none absolute top-1/2 z-20 -translate-1/2 opacity-90"
    :class="current.position ?? 'left-1/2'"
  >
    <UiToast :visible="visible" :icon="current.icon">{{ customText ?? current.text }}</UiToast>
  </div>
</template>
