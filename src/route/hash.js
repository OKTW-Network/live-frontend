// URL format (must stay compatible with existing links):
//   ''                        home
//   '<streamer>'              streamer page
//   '<streamer>/live'         live stream
//   '<streamer>/<file>'       recording, optionally followed by ':key=value' params, e.g. ':t=120'

const stripHash = (hash) => (hash.startsWith('#') ? hash.slice(1) : hash)

/** Parses a location hash into the route it represents. */
export function parseHash(hash) {
  const segments = stripHash(hash).split('/')
  const streamer = segments[0]

  if (segments.length === 2) {
    const [file, ...rawParams] = segments[1].split(':')
    if (file !== '') {
      const isLive = segments[1] === 'live'
      const params = {}
      for (const raw of rawParams) {
        const at = raw.indexOf('=')
        if (at > 0) params[raw.slice(0, at)] = raw.slice(at + 1)
      }
      return {
        streamer,
        file,
        isLive,
        targetFilename: isLive ? `${streamer}.m3u8` : `${file}.mp4`,
        params
      }
    }
  }

  return { streamer, file: undefined, isLive: false, targetFilename: undefined, params: {} }
}

/** Builds the hash (the part after '#') for a route; inverse of parseHash. */
export function formatHash({ streamer, file, params = {} }) {
  if (!file) return streamer
  const suffix = Object.entries(params)
    .map(([key, value]) => `:${key}=${value}`)
    .join('')
  return `${streamer}/${file}${suffix}`
}

/** Converts pre-2024 URL shapes to the current format; returns null when the hash is already current. */
export function migrateLegacyHash(hash) {
  const route = stripHash(hash).split('/')
  if (route.length === 1) return null

  const stripExtension = (name) => name.replace('.mp4', '').replace('.flv', '')

  // #record/cute_panda-1698758357.mp4, #live/cute_panda
  if (
    (route[0] === 'record' && !route[1].startsWith('record')) ||
    (route[0] === 'live' && !route[1].startsWith('live'))
  ) {
    const isLive = route[0] === 'live'
    const streamer = isLive ? route[1] : route[1].split('-').slice(0, -1).join('-')
    return `${streamer}/${isLive ? 'live' : stripExtension(route[1])}`
  }

  // #profile/cute_panda, #profile/cute_panda/cute_panda-1698758357.mp4, #profile/cute_panda/cute_panda.m3u8
  if (route[0] === 'profile' && !route[1].startsWith('profile')) {
    const streamer = route[1]
    if (route.length === 2) return streamer
    const isLive = route[2] === `${streamer}.m3u8`
    return `${streamer}/${isLive ? 'live' : stripExtension(route[2])}`
  }

  return null
}
