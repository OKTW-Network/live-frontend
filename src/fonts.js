// Noto Sans TC is large and loads after first paint: fetch its CSS, load the slices for the text on
// screen, then switch the font stack once via html.fonts-ready. CJK uses system fonts until then.
// A weight range makes Google serve one variable face per slice, covering 400–700 in one load.
const NOTO_SANS_TC =
  'https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400..700&display=swap'

/** Unique non-ASCII characters in `text`. */
export const cjkCharacters = (text) => [...new Set(text.replace(/[\p{ASCII}\s]/gu, ''))].join('')

function loadNotoSansTC() {
  const link = Object.assign(document.createElement('link'), {
    rel: 'stylesheet',
    href: NOTO_SANS_TC
  })
  link.addEventListener(
    'load',
    () => {
      const text = cjkCharacters(document.body.innerText) || '中'
      document.fonts
        .load('1rem "Noto Sans TC"', text)
        .then(() => document.documentElement.classList.add('fonts-ready'))
        .catch(() => {}) // stay on system CJK fonts
    },
    { once: true }
  )
  document.head.append(link)
}

export function loadFontsAfterFirstPaint() {
  if (typeof document.fonts?.load !== 'function') return
  if (PerformanceObserver.supportedEntryTypes?.includes('paint')) {
    const observer = new PerformanceObserver((list) => {
      if (!list.getEntries().some((entry) => entry.name === 'first-contentful-paint')) return
      observer.disconnect()
      loadNotoSansTC()
    })
    observer.observe({ type: 'paint', buffered: true })
  } else {
    const afterLoad = () => requestAnimationFrame(() => requestAnimationFrame(loadNotoSansTC))
    if (document.readyState === 'complete') afterLoad()
    else addEventListener('load', afterLoad, { once: true })
  }
}
