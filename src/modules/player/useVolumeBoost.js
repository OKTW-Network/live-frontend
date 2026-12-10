import { onBeforeUnmount, onMounted, ref } from 'vue'

const MAX_VOLUME = 150

/** Slider value (0–150) → actual percentage; above 100 the boost doubles. */
export const convertVolume = (volume) => (volume <= 100 ? volume : 100 + (volume - 100) * 2)

/**
 * Volume with a >100% boost. Web Audio is created only once the boost is first needed,
 * so ordinary playback stays on native video.volume (cheaper on Firefox).
 * `volume` is the persisted slider value; `notify(type, text)` shows a player toast.
 */
export function useVolumeBoost(videoRef, volume, notify) {
  const isMuted = ref(false)
  let amplifier = null

  const ensureAmplifier = () => {
    if (amplifier || !videoRef.value) return amplifier
    const context = new (window.AudioContext || window.webkitAudioContext)()
    const gain = context.createGain()
    context.createMediaElementSource(videoRef.value).connect(gain)
    gain.connect(context.destination)
    amplifier = { context, gain }
    return amplifier
  }

  const syncMuteState = () => (isMuted.value = videoRef.value?.muted ?? false)

  const setVolume = () => {
    const video = videoRef.value
    if (!video) return

    if (Math.round(volume.value) === 0) {
      video.muted = true
      syncMuteState()
      return
    }

    video.muted = false
    if (volume.value <= 100 && !amplifier) {
      video.volume = Math.min(volume.value / 100, 1)
    } else {
      // Once created, keep using the gain node with video.volume = 1.
      const amp = ensureAmplifier()
      video.volume = 1
      amp?.context.resume()
      if (amp) amp.gain.gain.value = convertVolume(volume.value) / 100
    }
    syncMuteState()
  }

  const announce = (type) => notify(type, `音量： ${Math.round(convertVolume(volume.value))}%`)

  const changeVolume = (delta) => {
    volume.value = Math.min(Math.max(volume.value + delta, 0), MAX_VOLUME)
    setVolume()
    announce(delta > 0 ? 'volumeUp' : 'volumeDown')
  }

  const resetVolume = () => {
    volume.value = 100
    setVolume()
    announce('volumeUp')
  }

  const toggleMute = (showAction = false) => {
    const video = videoRef.value
    if (!video) return
    video.muted = !video.muted
    amplifier?.context.resume()
    syncMuteState()
    if (showAction === true) notify(video.muted ? 'volumeMute' : 'volumeUnmute')
  }

  onMounted(() => {
    if (!Number.isFinite(volume.value)) volume.value = 100
    setVolume()
  })

  onBeforeUnmount(() => {
    amplifier?.context.close().catch(() => {})
    amplifier = null
  })

  return {
    isMuted,
    maxVolume: MAX_VOLUME,
    setVolume,
    syncMuteState,
    volumeUp: () => changeVolume(5),
    volumeDown: () => changeVolume(-5),
    resetVolume,
    toggleMute
  }
}
