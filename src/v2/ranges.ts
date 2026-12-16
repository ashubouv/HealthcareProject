import { evaluateRange, findRange, type RangeEval } from '../app/refRanges'
import type { Person } from '../api/client'

/**
 * v2: sex-aware reference ranges. The v1 table uses one general adult range, which
 * mislabels many results (e.g. haemoglobin 12.5 g/dL is normal for a woman but low
 * on the 12–17.5 range's upper half for a man). These overrides apply when the
 * patient's gender is known; everything else falls back to the v1 table.
 * Ranges are general guidance, not a diagnosis; labs and doctors may differ.
 */
interface Override { match: string[]; f?: [number | null, number | null]; m?: [number | null, number | null]; unit: string }
const OVERRIDES: Override[] = [
  { match: ['hemoglobin', 'haemoglobin', 'hgb'], f: [12, 15.5], m: [13.5, 17.5], unit: 'g/dL' },
  { match: ['hematocrit', 'haematocrit', 'pcv'], f: [36, 46], m: [41, 50], unit: '%' },
  { match: ['rbc', 'red blood'], f: [4.2, 5.4], m: [4.7, 6.1], unit: 'x10^6/µL' },
  { match: ['creatinine'], f: [0.6, 1.1], m: [0.7, 1.3], unit: 'mg/dL' },
  { match: ['uric acid'], f: [2.4, 6.0], m: [3.4, 7.0], unit: 'mg/dL' },
  { match: ['hdl'], f: [50, null], m: [40, null], unit: 'mg/dL' },
]
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1))

export function evaluate(name: string, num: number | null, person: Person | null): RangeEval | null {
  const g = (person?.gender ?? '').toLowerCase()
  const sex: 'f' | 'm' | null = g.startsWith('f') || g === 'woman' ? 'f' : g.startsWith('m') || g === 'man' ? 'm' : null
  const n = name.toLowerCase()
  if (sex) {
    let best: Override | null = null
    let bestLen = 0
    for (const o of OVERRIDES) for (const m of o.match) if (n.includes(m) && m.length > bestLen) { best = o; bestLen = m.length }
    const r = best?.[sex]
    if (best && r) {
      const [low, high] = r
      const label = low != null && high != null ? `Healthy range: ${fmt(low)}–${fmt(high)} ${best.unit}` : low != null ? `Target: over ${fmt(low)} ${best.unit}` : `Target: under ${fmt(high!)} ${best.unit}`
      if (num == null) return { label, tone: 'neutral' }
      const status = high != null && num > high ? 'above' : low != null && num < low ? 'below' : 'in'
      return {
        label, status, tone: status === 'in' ? 'good' : 'alert',
        statusLabel: status === 'above' ? 'Above target' : status === 'below' ? 'Below range' : 'In range',
        shortLabel: status === 'above' ? 'High' : status === 'below' ? 'Low' : 'Normal',
      }
    }
  }
  return evaluateRange(name, num)
}

/** Numeric low/high for drawing the healthy band on a chart. */
export function bounds(name: string, person: Person | null): { low: number | null; high: number | null } {
  const e = evaluate(name, null, person)
  const m = e?.label.match(/(-?[\d.]+)\s*[–-]\s*(-?[\d.]+)/)
  if (m) return { low: parseFloat(m[1]), high: parseFloat(m[2]) }
  const under = e?.label.match(/under\s+(-?[\d.]+)/)
  if (under) return { low: null, high: parseFloat(under[1]) }
  const over = e?.label.match(/over\s+(-?[\d.]+)/)
  if (over) return { low: parseFloat(over[1]), high: null }
  const r = findRange(name)
  return { low: r?.low ?? null, high: r?.high ?? null }
}

/** Plain-language "what to do" for an out-of-range result. Never advises medication changes. */
export function guidance(_name: string, status: 'above' | 'below' | undefined): string {
  if (!status) return 'These are outside the usual range. Bring them to the next doctor visit. Do not change any medicine or diet because of one result.'
  const dir = status === 'above' ? 'higher' : 'lower'
  return `This result is ${dir} than the usual range. Add it to the questions for the next doctor visit. Do not change any medicine or diet because of one result.`
}
