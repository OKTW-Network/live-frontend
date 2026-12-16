import { describe, it, expect } from 'vitest'
import { convertVolume, reconcileExternalVolume, splitVolume } from './useVolumeBoost.js'

describe('convertVolume', () => {
  it.each([
    [50, 50],
    [100, 100],
    [125, 150],
    [150, 200]
  ])('slider %d → %d%%', (slider, percent) => {
    expect(convertVolume(slider)).toBe(percent)
  })
})

describe('splitVolume', () => {
  it.each([
    ['0 mutes', 0, { videoVolume: 0, gain: 1, muted: true }],
    ['below 0.5 rounds to 0 and mutes', 0.4, { videoVolume: 0, gain: 1, muted: true }],
    ['50 stays on video.volume', 50, { videoVolume: 0.5, gain: 1, muted: false }],
    ['100 stays on video.volume', 100, { videoVolume: 1, gain: 1, muted: false }],
    ['125 boosts on gain only', 125, { videoVolume: 1, gain: 1.5, muted: false }],
    ['150 boosts on gain only', 150, { videoVolume: 1, gain: 2, muted: false }],
    ['negative clamps to 0', -10, { videoVolume: 0, gain: 1, muted: true }],
    ['over max clamps to 150', 200, { videoVolume: 1, gain: 2, muted: false }],
    ['NaN falls back to 100', NaN, { videoVolume: 1, gain: 1, muted: false }]
  ])('%s', (_, slider, expected) => {
    expect(splitVolume(slider)).toEqual(expected)
  })

  it('never multiplies gain with a lowered video.volume', () => {
    for (let slider = 1; slider <= 150; slider++) {
      const { videoVolume, gain } = splitVolume(slider)
      expect(videoVolume * gain).toBeCloseTo(convertVolume(slider) / 100)
    }
  })
})

// Inputs mirror what Firefox's PiP window writes (toolkit/components/pictureinpicture/content/player.js):
// the slider sends SetVolume (and Mute at 0, Unmute when leaving mute); the button toggles muted only.
describe('reconcileExternalVolume', () => {
  const reconcile = (state) =>
    reconcileExternalVolume({ lastNonZeroVolume: 80, currentMuted: false, ...state })

  it.each([
    ['drop', 80, 0.4, { nextVolume: 40, toast: { type: 'volumeDown', text: '40%' } }],
    ['raise', 40, 0.9, { nextVolume: 90, toast: { type: 'volumeUp', text: '90%' } }],
    ['drag while boosted cancels boost', 125, 0.6, { nextVolume: 60 }],
    ['rounds to a whole slider step', 50, 0.4327, { nextVolume: 43 }]
  ])('follows a PiP slider %s', (_, currentVolume, videoVolume, expected) => {
    const result = reconcile({ currentVolume, videoVolume, videoMuted: false })
    expect(result).toMatchObject({ nextMuted: false, writeBack: false, ...expected })
    expect(splitVolume(result.nextVolume).gain).toBe(1)
  })

  it('takes a drag to 0 with mute as mute, without writing back', () => {
    expect(reconcile({ currentVolume: 100, videoVolume: 0, videoMuted: true })).toEqual({
      nextVolume: 0,
      nextMuted: true,
      writeBack: false,
      toast: { type: 'volumeMute' }
    })
  })

  it('mutes a volume of 0 that arrived without mute', () => {
    expect(reconcile({ currentVolume: 30, videoVolume: 0, videoMuted: false })).toMatchObject({
      nextVolume: 0,
      nextMuted: true,
      writeBack: true
    })
  })

  it.each([
    ['mute', false, true, { type: 'volumeMute' }],
    ['unmute', true, false, { type: 'volumeUnmute' }]
  ])('keeps volume and boost on a PiP %s', (_, currentMuted, videoMuted, toast) => {
    expect(reconcile({ currentVolume: 125, currentMuted, videoVolume: 1, videoMuted })).toEqual({
      nextVolume: 125,
      nextMuted: videoMuted,
      writeBack: false,
      toast
    })
  })

  it('restores the last audible volume when unmuted at 0', () => {
    expect(
      reconcile({ currentVolume: 0, currentMuted: true, videoVolume: 0, videoMuted: false })
    ).toEqual({
      nextVolume: 80,
      nextMuted: false,
      writeBack: true,
      toast: { type: 'volumeUnmute' }
    })
  })

  it('ignores float jitter within epsilon', () => {
    expect(reconcile({ currentVolume: 50, videoVolume: 0.5005, videoMuted: false })).toEqual({
      nextVolume: 50,
      nextMuted: false,
      writeBack: false,
      toast: null
    })
  })
})
