const BACK_URL = import.meta.env.VITE_BACK_URL ?? ''
export const LIVE_URL = `${BACK_URL}/live`
export const RECORD_URL = `${BACK_URL}/record`

/**
 * One ffprobe entry of /record/list.json → a frozen recording.
 * Filenames look like `<streamer>-<unix seconds>.flv`; the streamer name may contain '-'.
 */
export function parseRecord(format, recordUrl = RECORD_URL) {
  const filename = format.filename.split('/').at(-1)
  const name = filename.replace(/\.flv$/, '.mp4')
  return Object.freeze({
    streamer: filename.slice(0, -15),
    publishTime: new Date(Number(filename.slice(-14, -4)) * 1000),
    duration: Number(format.duration),
    src: `${recordUrl}/${name}`,
    name,
    slug: name.slice(0, name.lastIndexOf('.')),
    isLive: false
  })
}

/** Raw list.json → recordings sorted oldest first; empty or zero-byte entries are dropped. */
export function parseRecordList(list, recordUrl = RECORD_URL) {
  return list
    .filter((entry) => 'format' in entry && Number(entry.format.size) !== 0)
    .map((entry) => parseRecord(entry.format, recordUrl))
    .sort((a, b) => a.publishTime - b.publishTime)
}

/** The playlist entry for a streamer's live stream. */
export function liveEntry(streamer, isLive, liveUrl = LIVE_URL) {
  return Object.freeze({
    streamer,
    publishTime: new Date(),
    duration: 0,
    src: `${liveUrl}/${streamer}.m3u8`,
    name: `${streamer}.m3u8`,
    slug: 'live',
    isLive
  })
}

/** Streamer names, most recently recorded first. */
export function streamersByRecency(records) {
  return [...new Set(records.toReversed().map((record) => record.streamer))]
}

/** Lookup tables so pages do not rescan the whole list. */
export function indexMedia(media) {
  const byName = new Map()
  const byStreamer = new Map()
  for (const item of media) {
    byName.set(item.name, item)
    if (!byStreamer.has(item.streamer)) byStreamer.set(item.streamer, [])
    byStreamer.get(item.streamer).push(item)
  }
  return { byName, byStreamer }
}

export async function fetchRecordList() {
  const response = await fetch(`${RECORD_URL}/list.json`)
  if (!response.ok) throw new Error(`list.json: HTTP ${response.status}`)
  const records = parseRecordList(await response.json())
  if (records.length === 0) throw new Error('list.json is empty')
  return records
}

export async function checkLive(streamer) {
  try {
    return (await fetch(`${LIVE_URL}/${streamer}.m3u8`)).ok
  } catch (error) {
    console.error('Failed to fetch live status', error)
    return false
  }
}
