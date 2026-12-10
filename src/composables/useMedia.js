import { computed, shallowRef } from 'vue'
import {
  checkLive,
  fetchRecordList,
  indexMedia,
  liveEntry,
  streamersByRecency
} from '@/data/records.js'

// App-wide media state. shallowRef + frozen items: ~2000 records never get deep proxies.
const records = shallowRef([])
const streams = shallowRef([]) // one live entry per known streamer, live ones first
const isError = shallowRef(false)
const isLoaded = shallowRef(false)

// Live streams come after recordings so the newest-first playlist shows them on top.
const media = computed(() => records.value.concat(streams.value.filter((s) => s.isLive)))
const index = computed(() => indexMedia(media.value))

const sortLiveFirst = (list) => list.toSorted((a, b) => Number(b.isLive) - Number(a.isLive))

let loading = null

/** Loads list.json and live status once; later calls reuse the same promise. */
function load() {
  loading ??= (async () => {
    try {
      records.value = await fetchRecordList()
    } catch (error) {
      console.error(error)
      isError.value = true
      return
    }
    const names = streamersByRecency(records.value)
    const live = await Promise.all(names.map(checkLive))
    streams.value = sortLiveFirst(names.map((name, i) => liveEntry(name, live[i])))
    isLoaded.value = true
  })()
  return loading
}

/** Adds a streamer that has no recordings yet when someone opens their live URL directly. */
async function ensureStream(streamer) {
  await load()
  if (!streamer || streams.value.some((s) => s.streamer === streamer)) return
  const isLive = await checkLive(streamer)
  if (streams.value.some((s) => s.streamer === streamer)) return
  streams.value = sortLiveFirst([...streams.value, liveEntry(streamer, isLive)])
}

export function useMedia() {
  return { records, streams, media, index, isError, isLoaded, load, ensureStream }
}
