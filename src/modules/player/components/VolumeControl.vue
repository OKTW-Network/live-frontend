<script setup>
import UiIcon from '@/components/ui/UiIcon.vue'
import { convertVolume } from '../useVolumeBoost.js'

defineOptions({ name: 'PlayerVolumeControl' })

defineProps({
  isMuted: { type: Boolean, required: true },
  max: { type: Number, required: true }
})
const volume = defineModel('volume', { type: Number, required: true })
defineEmits(['toggle-mute', 'reset', 'wheel'])
</script>

<template>
  <div class="flex items-center gap-xs" @wheel="$emit('wheel', $event)">
    <button
      type="button"
      class="player-button"
      :aria-label="isMuted ? 'Unmute' : 'Mute'"
      @pointerup="$emit('toggle-mute', $event)"
      @click="$emit('toggle-mute', $event)"
    >
      <UiIcon v-if="isMuted || volume === 0" name="speaker-x-mark" class="size-5 md:size-6" />
      <!-- Heroicons has one "speaker on" icon: low volume is shown dimmer, boost is shown red. -->
      <UiIcon
        v-else
        name="speaker-wave"
        class="size-5 md:size-6"
        :class="{ 'opacity-60': volume <= 50, 'text-live': volume > 100 }"
      />
    </button>
    <input
      v-model.number="volume"
      type="range"
      class="player-slider hidden w-[5rem] md:block"
      :max="max"
      step="any"
      list="volume-markers"
      aria-label="Volume"
      :aria-valuetext="`${Math.round(convertVolume(volume))}%`"
    />
    <datalist id="volume-markers"><option value="100"></option></datalist>
    <button
      type="button"
      class="hidden min-w-[3rem] text-sm tabular-nums md:block"
      title="按一下重置音量"
      :aria-label="`Reset volume (now ${Math.round(convertVolume(volume))}%)`"
      @pointerup="$emit('reset', $event)"
      @click="$emit('reset', $event)"
    >
      {{ Math.round(convertVolume(volume)) }}%
    </button>
  </div>
</template>
