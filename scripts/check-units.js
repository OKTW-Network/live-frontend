// Enforces the sizing rule: spacing/type use tokens or rem; px only for borders and shadows; no em.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Tailwind utility prefixes where a px arbitrary value is allowed (border widths, shadows, rings, outlines).
const PX_OK_UTILITY =
  /^-?(border(-[xytrblse])?|ring|ring-offset|shadow|inset-shadow|drop-shadow|outline|outline-offset|divide-[xy])$/
// CSS properties where px is allowed.
const PX_OK_PROPERTY =
  /^(border(-[a-z-]+)?|box-shadow|outline(-[a-z-]+)?|text-shadow|filter|--shadow[a-z-]*)$/

const PX = /\d*\.?\d+px\b/
const EM = /\d*\.?\d+em\b/

/** Returns a list of `line: message` strings for every violation in `source`. */
export function findViolations(source) {
  const problems = []
  source.split('\n').forEach((line, i) => {
    const at = `${i + 1}`

    for (const [, prefix, value] of line.matchAll(/([a-z-]+)-\[([^\]\s]+)\]/g)) {
      if (PX.test(value) && !PX_OK_UTILITY.test(prefix))
        problems.push(`${at}: px in ${prefix}-[${value}]`)
    }

    for (const [, property, value] of line.matchAll(
      /(?:^|[;{\s"'])(-{0,2}[a-z][a-z-]*)\s*:\s*([^;{}"']+)/g
    )) {
      // `variant:utility-[…]` in a class list is not a CSS declaration; the arbitrary-value check covers it.
      if (/^[\w-]*\[/.test(value)) continue
      if (PX.test(value) && !PX_OK_PROPERTY.test(property))
        problems.push(`${at}: px in ${property}`)
    }

    if (EM.test(line.replace(/\d*\.?\d+rem\b/g, ''))) problems.push(`${at}: em unit`)
  })
  return problems
}

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* walk(path)
    else if (/\.(vue|css)$/.test(entry.name)) yield path
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let failed = false
  for (const file of walk('src')) {
    for (const problem of findViolations(readFileSync(file, 'utf8'))) {
      console.error(`${file}:${problem}`)
      failed = true
    }
  }
  if (failed) {
    console.error(
      '\nUse --space-* / --text-* tokens or rem. px is only for borders and shadows; em is not allowed.'
    )
    process.exit(1)
  }
}
