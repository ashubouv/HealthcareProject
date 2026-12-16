import { useMemo } from 'react'
import { useRecords } from '../app/recordsContext'
import { useSession } from '../state/session'
import { deriveLabs, type LabGroup } from '../app/derive'
import { categoryOf } from '../app/labCategories'
import type { RangeEval } from '../app/refRanges'
import { evaluate } from './ranges'

export interface Metric {
  key: string
  name: string
  unit: string | null
  category: string
  group: LabGroup
  num: number | null
  range: RangeEval | null
  /** True when the latest value is flagged by the report or outside the healthy range. */
  out: boolean
  /** Short status word: High / Low / Normal / Flagged. */
  status: string
}

/** One spelling of each unit everywhere ("gms/dl" and "g/dL" are the same unit). */
export function cleanUnit(u: string | null | undefined): string | null {
  if (!u) return null
  const t = u.trim()
  if (/^gm?s?\s*\/\s*dl$/i.test(t)) return 'g/dL'
  if (/^mg\s*\/\s*dl$/i.test(t)) return 'mg/dL'
  if (/^mmol\s*\/\s*l$/i.test(t)) return 'mmol/L'
  if (/^u\s*\/\s*l$/i.test(t)) return 'U/L'
  if (/^iu\s*\/\s*l$/i.test(t)) return 'IU/L'
  if (/^ng\s*\/\s*ml$/i.test(t)) return 'ng/mL'
  if (/^pg\s*\/\s*ml$/i.test(t)) return 'pg/mL'
  if (/^f[lL]$/.test(t)) return 'fL'
  return t
}

export const metricKey = (name: string) => encodeURIComponent(name)

export function useMetrics(): Metric[] {
  const { records } = useRecords()
  const { activePerson } = useSession()
  return useMemo(
    () =>
      deriveLabs(records).map((g) => {
        const range = evaluate(g.name, g.latest.num, activePerson)
        const flagged = !!g.latest.flag && !/^(normal|in range)$/i.test(g.latest.flag.trim())
        const outOfRange = !!range?.status && range.status !== 'in'
        const out = flagged || outOfRange
        const status = range?.shortLabel ?? (flagged ? 'Flagged' : 'Normal')
        return {
          key: metricKey(g.name),
          name: g.name,
          unit: cleanUnit(g.latest.unit),
          category: categoryOf(g.name).label,
          group: g,
          num: g.latest.num,
          range,
          out,
          status: outOfRange || !flagged ? status : g.latest.flag ?? 'Flagged',
        }
      }),
    [records, activePerson],
  )
}

export function valueText(m: Metric): string {
  const v = m.group.latest.value.trim()
  const u = m.unit
  return u && !v.toLowerCase().includes(u.toLowerCase()) ? `${v} ${u}` : v
}

export function today(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
