import { onBeforeUnmount, onMounted, ref } from 'vue'

const MAX_VOLUME = 150
const VOLUME_EPSILON = 1e-3

/** Slider value (0–150) → actual percentage; above 100 the boost doubles. */
export const convertVolume = (volume) => (volume <= 100 ? volume : 100 + (volume - 100) * 2)

/**
 * Slider value → native `video.volume` (0..1), Web Audio gain (>1 only),
 * and mute flag. Keeps `video.volume` authoritative for the 0–100% range so
 * external controls (Firefox PiP) stay in sync.
 */
export const splitVolume = (sliderVolume) => {
  const clamped = Number.isFinite(sliderVolume)
    ? Math.min(Math.max(sliderVolume, 0), MAX_VOLUME)
    : 100
  if (Math.round(clamped) === 0) return { videoVolume: 0, gain: 1, muted: true }
  if (clamped <= 100) return { videoVolume: clamped / 100, gain: 1, muted: false }
  return { videoVolume: 1, gain: convertVolume(clamped) / 100, muted: false }
}

/**
 * Player state + toast for a `volumechange` not caused by our own writes (Firefox PiP slider,
 * mute button, keyboard). Any change to `video.volume` takes over the slider and cancels boost;
 * a pure mute toggle keeps the current volume and boost. `writeBack` asks the caller to write
 * `nextVolume` back to the element, to keep "slider 0 = muted" and to unmute at an audible level.
 */
export const reconcileExternalVolume = ({
  currentVolume,
  currentMuted,
  lastNonZeroVolume,
  videoVolume,
  videoMuted,
  epsilon = VOLUME_EPSILON
}) => {
  const current = splitVolume(currentVolume)
  if (Math.abs(videoVolume - current.videoVolume) > epsilon) {
    const nextVolume = Math.round(Math.min(Math.max(videoVolume, 0), 1) * 100)
    if (nextVolume === 0) {
      return { nextVolume, nextMuted: true, writeBack: !videoMuted, toast: { type: 'volumeMute' } }
    }
    const type = nextVolume < currentVolume ? 'volumeDown' : 'volumeUp'
    return {
      nextVolume,
      nextMuted: videoMuted,
      writeBack: false,
      toast: { type, text: `${nextVolume}%` }
    }
  }
  if (videoMuted === currentMuted) {
    return { nextVolume: currentVolume, nextMuted: videoMuted, writeBack: false, toast: null }
  }
  if (!videoMuted && current.muted) {
    return {
      nextVolume: lastNonZeroVolume,
      nextMuted: false,
      writeBack: true,
      toast: { type: 'volumeUnmute' }
    }
  }
  const toast = { type: videoMuted ? 'volumeMute' : 'volumeUnmute' }
  return { nextVolume: currentVolume, nextMuted: videoMuted, writeBack: false, toast }
}

/**
 * Volume with a >100% boost. Web Audio is created only once the boost is first needed,
 * so ordinary playback stays on native video.volume (cheaper on Firefox).
 * `volume` is the persisted slider value; `notify(type, text)` shows a player toast.
 */
export function useVolumeBoost(videoRef, volume, notify) {
  const isMuted = ref(false)
  let amplifier = null
  let lastNonZeroVolume = 100
  let syncedVideoVolume = null
  let syncedMuted = null

  const ensureAmplifier = () => {
    if (amplifier || !videoRef.value) return amplifier
    const context = new (window.AudioContext || window.webkitAudioContext)()
    const gain = context.createGain()
    context.createMediaElementSource(videoRef.value).connect(gain)
    gain.connect(context.destination)
    amplifier = { context, gain }
    return amplifier
  }

  const applyToVideo = (video, { videoVolume, gain, muted }) => {
    video.muted = muted
    video.volume = videoVolume
    syncedVideoVolume = video.volume
    syncedMuted = video.muted
    if (gain > 1) ensureAmplifier()
    // Once created, the graph stays (createMediaElementSource runs once); at ≤100% its gain is 1.
    if (amplifier) {
      amplifier.gain.gain.value = gain
      if (!muted) amplifier.context.resume()
    }
    isMuted.value = video.muted
  }

  const setVolume = () => {
    const video = videoRef.value
    if (!video) return
    if (Math.round(volume.value) > 0) lastNonZeroVolume = volume.value
    applyToVideo(video, splitVolume(volume.value))
  }

  const announce = (type) => notify(type, `${Math.round(convertVolume(volume.value))}%`)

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
    const nextMuted = !video.muted
    if (!nextMuted && Math.round(volume.value) === 0) {
      volume.value = lastNonZeroVolume
      setVolume()
    } else {
      video.muted = nextMuted
      syncedMuted = video.muted
      if (!video.muted) amplifier?.context.resume()
      isMuted.value = video.muted
    }
    if (showAction === true) notify(video.muted ? 'volumeMute' : 'volumeUnmute')
  }

  /** Mute without a toast (autoplay-blocked fallback); echo is ignored by `onVolumeChange`. */
  const muteSilently = () => {
    const video = videoRef.value
    if (!video) return
    video.muted = true
    syncedMuted = true
    isMuted.value = true
  }

  /** Silent sync for loadeddata: adopt the element's state without a toast. */
  const syncVolumeState = () => {
    const video = videoRef.value
    if (!video) return
    isMuted.value = video.muted
    syncedVideoVolume = video.volume
    syncedMuted = video.muted
  }

  const onVolumeChange = () => {
    const video = videoRef.value
    if (!video) return
    if (
      syncedVideoVolume !== null &&
      Math.abs(video.volume - syncedVideoVolume) <= VOLUME_EPSILON &&
      video.muted === syncedMuted
    ) {
      isMuted.value = video.muted
      return
    }
    const { nextVolume, writeBack, toast } = reconcileExternalVolume({
      currentVolume: volume.value,
      currentMuted: isMuted.value,
      lastNonZeroVolume,
      videoVolume: video.volume,
      videoMuted: video.muted
    })
    volume.value = nextVolume
    if (writeBack) setVolume()
    else {
      if (Math.round(nextVolume) > 0) lastNonZeroVolume = nextVolume
      syncVolumeState()
      if (amplifier) amplifier.gain.gain.value = splitVolume(nextVolume).gain
      if (!video.muted) amplifier?.context.resume()
    }
    if (toast) notify(toast.type, toast.text)
  }

  onMounted(() => {
    if (!Number.isFinite(volume.value)) volume.value = 100
    volume.value = Math.min(Math.max(volume.value, 0), MAX_VOLUME)
    if (Math.round(volume.value) > 0) lastNonZeroVolume = volume.value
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
    syncVolumeState,
    onVolumeChange,
    muteSilently,
    volumeUp: () => changeVolume(5),
    volumeDown: () => changeVolume(-5),
    resetVolume,
    toggleMute
  }
}
