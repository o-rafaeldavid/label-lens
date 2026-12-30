import { normalize } from './normalize.ts'

export type PartType = 'main' | 'lining' | 'filling' | 'trim' | 'other'

/** Known labels (pt, en, es). "main" comes last so that "body lining" is a lining. */
const LABELS: [Exclude<PartType, 'other'>, string[]][] = [
  ['lining', ['forro', 'lining']],
  ['filling', ['enchimento', 'recheio', 'filling', 'padding', 'relleno']],
  ['trim', ['acabamento', 'acabamentos', 'aplicações', 'trim', 'trims', 'trimming', 'adornos']],
  [
    'main',
    [
      'exterior', 'tecido exterior', 'tecido principal', 'parte principal', 'principal', 'corpo',
      'composição', 'shell', 'outer shell', 'outer', 'main', 'main fabric', 'main material',
      'body', 'fabric', 'composition', 'tejido exterior', 'tejido principal', 'cuerpo',
      'composición',
    ],
  ],
]

const TYPE_BY_LABEL = new Map<string, PartType>(
  LABELS.flatMap(([type, labels]) => labels.map((label) => [normalize(label), type] as const)),
)

export function isKnownLabel(text: string): boolean {
  return TYPE_BY_LABEL.has(normalize(text))
}

/** Also handles compound labels such as "Forro da manga" or "Sleeve lining". */
export function partTypeOf(label: string): PartType {
  const key = normalize(label)
  const exact = TYPE_BY_LABEL.get(key)
  if (exact) return exact
  for (const [known, type] of TYPE_BY_LABEL) {
    if (key.startsWith(`${known} `) || key.endsWith(` ${known}`)) return type
  }
  return 'other'
}
