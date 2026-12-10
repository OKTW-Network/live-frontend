import { describe, it, expect } from 'vitest'
import { findViolations } from './check-units.js'

describe('findViolations', () => {
  it.each([
    'class="p-[0.75rem] gap-md text-heading"',
    'class="border-[1px] ring-[3px] shadow-[0_1px_2px_rgb(0_0_0/0.05)]"',
    'class="focus-visible:ring-[3px] has-[input:focus-visible]:ring-[3px]"',
    '@apply rounded-md hover:bg-white/15 focus-visible:ring-[3px];',
    'border: 1px solid var(--border);',
    'box-shadow: 0 1px 2px black;',
    'padding: 0.5rem 1rem;',
    '<svg viewBox="0 0 160 90" width="12rem">'
  ])('allows %s', (source) => {
    expect(findViolations(source)).toEqual([])
  })

  it.each([
    'class="p-[12px]"',
    'class="size-[30px]"',
    'class="hover:p-[12px]"',
    'font-size: 14px;',
    'margin: 0 4px;',
    '<div style="width: 50px">',
    'padding: 1.2em;'
  ])('rejects %s', (source) => {
    expect(findViolations(source)).toHaveLength(1)
  })
})
