import { z } from 'zod'
import { gradePoints } from '../academic/hku/academic-record.ts'
import { validateEvent } from './calendar.ts'
import { verifyPlanner } from './model.ts'
import type { PlannerData } from './model.ts'

const term = z.string().regex(/^\d{4}-\d{2}-(s1|s2|summer)$/)
const code = z.string().regex(/^[A-Z][A-Z0-9-]{0,23}$/)
const credits = z.number().min(0).max(240)
const grade = z.string().refine((value) => {
  try { gradePoints(value); return true } catch { return false }
}, 'Unknown HKU grade')
const letter = z.object({ kind: z.literal('letter-grade'), grade })
const passFail = z.object({ kind: z.literal('pass-fail'), passed: z.boolean() })
const category = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('common-core'), area: z.enum(['CCST','CCHU','CCGL','CCCH','CCAI']), microcredential: z.boolean() }),
  z.object({ kind: z.literal('free-elective') }), z.object({ kind: z.literal('disciplinary-elective') }),
])
const event = z.object({ id: z.uuid(), title: z.string().trim().min(1).max(120), kind: z.enum(['class','exam','assignment']),
  date: z.string(), start: z.string(), end: z.string(), weeklyUntil: z.string(), done: z.boolean() })

const planner = z.object({
  activeTerm: term,
  courses: z.array(z.object({
    id: z.uuid(), courseCode: code, title: z.string().max(120), instructor: z.string().max(120), archived: z.boolean(),
    termId: term, credits, degreeCategory: category.optional(),
    result: z.discriminatedUnion('kind', [letter, passFail, z.object({ kind: z.literal('in-progress') }),
      z.object({ kind: z.literal('transfer-credit'), confirmed: z.boolean() }),
      z.object({ kind: z.literal('advanced-standing'), confirmed: z.boolean(), approvedHkuGrade: grade.optional() }),
    ]),
  })).max(300),
  plans: z.array(z.object({ id: z.uuid(), name: z.string().trim().min(1).max(120), courses: z.array(z.object({
    courseCode: code, termId: term, credits: credits.optional(), degreeCategory: category.optional(),
    expectedResult: z.discriminatedUnion('kind', [letter, passFail]).optional(),
  })).max(150) })).min(1).max(20),
  events: z.array(event).max(500),
})
const snapshot = z.object({ version: z.number().int().positive(), data: planner })

export function parsePlanner(data: unknown): PlannerData {
  const parsed = planner.parse(data)
  parsed.events.forEach(validateEvent)
  for (const entries of [parsed.events, parsed.plans]) {
    if (new Set(entries.map(({ id }) => id)).size !== entries.length) throw new Error('Planner IDs must be unique.')
  }
  return verifyPlanner(parsed)
}

export function parseSnapshot(value: unknown) {
  if (value === null) return null
  const result = snapshot.parse(value)
  return { version: result.version, data: parsePlanner(result.data) }
}
