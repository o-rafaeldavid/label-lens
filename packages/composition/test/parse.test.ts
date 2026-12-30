import { describe, expect, test } from 'vitest'
import { parseComposition } from '../src/index.ts'

/** Compact form: "main: cotton 80, polyester 20 (recycled)". */
function summary(raw: string): string[] {
  return parseComposition(raw).parts.map(
    ({ type, materials }) =>
      `${type}: ${materials
        .map((m) => `${m.material} ${m.percentage}${m.isRecycled ? ' (recycled)' : ''}`)
        .join(', ')}`,
  )
}

describe('clean parses', () => {
  test.each<[string, string, string[]]>([
    ['single material', '100% algodão', ['main: cotton 100']],
    [
      'labelled parts',
      'Exterior: 80% algodão, 20% poliéster reciclado. Forro: 100% poliéster',
      ['main: cotton 80, polyester 20 (recycled)', 'lining: polyester 100'],
    ],
    ['name before percentage', 'Cotton 95%, Elastane 5%', ['main: cotton 95, elastane 5']],
    [
      'name first with parts glued together',
      'Shell: Polyester 100%Lining: Cotton 60%, Viscose 40%',
      ['main: polyester 100', 'lining: cotton 60, viscose 40'],
    ],
    [
      'percentage first without a separator before the label',
      'Shell: 100% cotton Lining: 100% polyester',
      ['main: cotton 100', 'lining: polyester 100'],
    ],
    [
      'labels as headings',
      'COMPOSICIÓN\nTEJIDO PRINCIPAL\n55% lino · 45% algodón\nFORRO\n100% viscosa',
      ['main: linen 55, cotton 45', 'lining: viscose 100'],
    ],
    ['decimal comma', '97,5% algodão, 2,5% elastano', ['main: cotton 97.5, elastane 2.5']],
    ['decimal point', '97.5% cotton, 2.5% spandex', ['main: cotton 97.5, elastane 2.5']],
    ['connector and slash', '50% lã e 30% seda / 20% linho', ['main: wool 50, silk 30, linen 20']],
    ['text after the composition', '100% cotton. Machine wash at 30 degrees', ['main: cotton 100']],
    ['text before the composition', 'Composição: 100% linho', ['main: linen 100']],
    ['compound label', 'Shell: 100% wool. Sleeve lining: 100% cupro', ['main: wool 100', 'lining: cupro 100']],
    ['unlisted label', 'Gola: 100% algodão', ['other: cotton 100']],
    ['virgin and recycled stay apart', '60% polyester, 40% recycled polyester', ['main: polyester 60, polyester 40 (recycled)']],
    ['same material is merged', '70% cotton, 30% organic cotton', ['main: cotton 100']],
    ['rounded total', '33% cotton, 33% linen, 33% silk', ['main: cotton 33, linen 33, silk 33']],
  ])('%s', (_name, raw, expected) => {
    expect(summary(raw)).toEqual(expected)
    expect(parseComposition(raw).warnings).toEqual([])
  })
})

describe('warnings', () => {
  test('unknown material is reported, never guessed', () => {
    expect(summary('90% cotton, 10% imitation leather')).toEqual(['main: cotton 90'])
    expect(parseComposition('90% cotton, 10% imitation leather').warnings).toEqual([
      { code: 'unknown-material', label: null, text: 'imitation leather', percentage: 10 },
    ])
  })

  test('total far from 100', () => {
    expect(parseComposition('Forro: 80% algodão').warnings).toEqual([
      { code: 'invalid-total', label: 'Forro', total: 80 },
    ])
  })

  test('partially recycled material', () => {
    const raw = '100% poliéster (dos quais 50% reciclado)'
    expect(summary(raw)).toEqual(['main: polyester 100'])
    expect(parseComposition(raw).warnings).toEqual([
      { code: 'partially-recycled', text: '(dos quais 50% reciclado)' },
    ])
  })

  test.each(['', 'Algodão'])('no percentages: "%s"', (raw) => {
    expect(parseComposition(raw)).toEqual({ parts: [], warnings: [{ code: 'no-percentages' }] })
  })
})

test('keeps the original label', () => {
  expect(parseComposition('Forro da manga: 100% viscose').parts[0]).toMatchObject({
    type: 'lining',
    label: 'Forro da manga',
  })
})
