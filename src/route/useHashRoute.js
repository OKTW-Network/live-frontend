import { computed, shallowRef } from 'vue'
import { formatHash, migrateLegacyHash, parseHash } from './hash.js'

// One shared route state and one hashchange listener for the whole app.
const raw = shallowRef('')
const route = computed(() => parseHash(raw.value))

const sync = () => {
  const legacy = migrateLegacyHash(location.hash)
  if (legacy !== null) {
    location.replace(`#${legacy}`) // fires hashchange, which syncs again
    return
  }
  raw.value = location.hash.slice(1)
}

window.addEventListener('hashchange', sync)
sync()

const toHref = (hash) => {
  const url = new URL(location.href)
  url.hash = `#${hash}`
  return url.href
}

export function useHashRoute() {
  /** Absolute URL of the current route with `values` merged into its params (undefined removes a key). */
  const hrefWithParams = (values) => {
    const params = { ...route.value.params }
    for (const [key, value] of Object.entries(values)) {
      if (value === undefined) delete params[key]
      else params[key] = value
    }
    return toHref(formatHash({ ...route.value, params }))
  }

  /** Absolute URL of the current route with its params stripped. */
  const hrefWithoutParams = () => toHref(formatHash({ ...route.value, params: {} }))

  return { route, hrefWithParams, hrefWithoutParams }
}
