<script setup>
import { computed } from 'vue'
import { Player } from '@/modules/player'
import { useMedia } from '@/composables/useMedia.js'
import { useHashRoute } from '@/route/useHashRoute.js'

const props = defineProps({ route: { type: Object, required: true } })

const { index } = useMedia()
const { hrefWithParams, hrefWithoutParams } = useHashRoute()

// Depends only on the target file and the index, so chat traffic never recreates it.
const targetFilename = computed(() => props.route.targetFilename)
const media = computed(() => {
  const item = index.value.byName.get(targetFilename.value)
  if (!item) return null
  return {
    src: item.src,
    kind: item.isLive ? 'live' : 'recording',
    title: item.streamer,
    ...(item.isLive ? {} : { publishedAt: item.publishTime })
  }
})

const startTime = computed(() => {
  const value = props.route.params.t
  if (value === undefined || value === '') return undefined
  const seconds = Number(value)
  return Number.isFinite(seconds) ? Math.max(0, Math.trunc(seconds)) : undefined
})

const copy = (text) => navigator.clipboard?.writeText(text)
</script>

<template>
  <Player
    :key="media?.kind ?? 'none'"
    :media="media"
    :start-time="startTime"
    @copy-link="copy(hrefWithoutParams())"
    @copy-time-link="(t) => copy(hrefWithParams({ t: Math.floor(t) }))"
  />
</template>
