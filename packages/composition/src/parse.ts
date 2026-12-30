import { matchMaterial, type MaterialSlug } from './materials.ts'
import { isKnownLabel, partTypeOf, type PartType } from './parts.ts'

export interface PartMaterial {
  material: MaterialSlug
  percentage: number
  isRecycled: boolean
}

export interface CompositionPart {
  type: PartType
  /** Label as written by the brand, or null when the text had none. */
  label: string | null
  materials: PartMaterial[]
}

export type CompositionWarning =
  | { code: 'no-percentages' }
  | { code: 'unknown-material'; label: string | null; text: string; percentage: number }
  | { code: 'invalid-total'; label: string | null; total: number }
  /** e.g. "100% polyester (50% recycled)": the material is kept as not recycled. */
  | { code: 'partially-recycled'; text: string }

export interface Composition {
  parts: CompositionPart[]
  /** Anything that could not be fully understood. Empty means a clean parse. */
  warnings: CompositionWarning[]
}

const PERCENTAGE = /(\d+(?:[.,]\d+)?)\s*%/g
const PARTIALLY_RECYCLED = /\([^()]*\d\s*%[^()]*(?:recicl|recycl)[^()]*\)/gi
/** Labels round to whole numbers, so thirds may add up to 99 or 101. */
const TOTAL_TOLERANCE = 1

export function parseComposition(raw: string): Composition {
  const warnings: CompositionWarning[] = []
  const text = raw.replace(PARTIALLY_RECYCLED, (match) => {
    warnings.push({ code: 'partially-recycled', text: match })
    return ' '
  })

  const parts: CompositionPart[] = []
  for (const { label, body } of splitParts(text)) {
    const entries = readEntries(body)
    if (entries.length === 0) continue

    const materials: PartMaterial[] = []
    for (const { name, percentage } of entries) {
      const match = matchMaterial(name)
      if (!match) {
        warnings.push({ code: 'unknown-material', label, text: name, percentage })
        continue
      }
      const existing = materials.find(
        (m) => m.material === match.material && m.isRecycled === match.isRecycled,
      )
      if (existing) existing.percentage = round(existing.percentage + percentage)
      else materials.push({ ...match, percentage })
    }

    const total = round(entries.reduce((sum, entry) => sum + entry.percentage, 0))
    if (Math.abs(total - 100) > TOTAL_TOLERANCE) {
      warnings.push({ code: 'invalid-total', label, total })
    }
    parts.push({ type: label === null ? 'main' : partTypeOf(label), label, materials })
  }

  if (parts.length === 0) warnings.push({ code: 'no-percentages' })
  return { parts, warnings }
}

function splitParts(raw: string): { label: string | null; body: string }[] {
  // A known label alone on its line works as a heading, even without a colon.
  const text = raw
    .split(/\r?\n/)
    .map((line) => (isKnownLabel(line) && !line.includes(':') ? `${line.trim()}:` : line))
    .join('\n')

  const parts: { label: string | null; body: string }[] = []
  let label: string | null = null
  let bodyStart = 0
  for (const match of text.matchAll(/([^\d%:.,;|•·\n]+):/g)) {
    const candidate = match[1]!
    const labelStart = match.index + labelOffset(candidate, text[match.index - 1] === '%')
    parts.push({ label, body: text.slice(bodyStart, labelStart) })
    label = text.slice(labelStart, match.index + candidate.length).trim()
    bodyStart = match.index + match[0].length
  }
  parts.push({ label, body: text.slice(bodyStart) })
  return parts
}

/** In "100% cotton Lining:" only "Lining" is the label; "cotton" belongs to the previous part. */
function labelOffset(candidate: string, followsPercentage: boolean): number {
  if (!followsPercentage) return 0
  for (const word of candidate.matchAll(/\S+/g)) {
    if (isKnownLabel(candidate.slice(word.index))) return word.index
  }
  return 0
}

/** Reads both "80% cotton, 20% linen" and "Cotton 80%, Linen 20%". */
function readEntries(body: string): { name: string; percentage: number }[] {
  const matches = [...body.matchAll(PERCENTAGE)]
  const percentageFirst = /^[^\p{L}]*\d/u.test(body)
  return matches.map((match, i) => {
    const end = match.index + match[0].length
    const previous = matches[i - 1]
    const chunk = percentageFirst
      ? body.slice(end, matches[i + 1]?.index)
      : body.slice(previous ? previous.index + previous[0].length : 0, match.index)
    // Drops surrounding text, e.g. "100% cotton. Machine wash".
    const pieces = chunk.split(/[.,;|•·\n]/).map((s) => s.trim()).filter((s) => /\p{L}/u.test(s))
    return {
      name: pieces.at(percentageFirst ? 0 : -1) ?? '',
      percentage: Number(match[1]!.replace(',', '.')),
    }
  })
}

function round(value: number): number {
  return Math.round(value * 100) / 100
}
