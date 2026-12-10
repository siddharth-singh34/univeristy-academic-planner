import type { StudentAttempt } from '../academic/schema.ts'
import { academicEntries } from '../academic/hku/academic-record.ts'
import type { PlannedCourse } from '../academic/hku/academic-record.ts'
import { sampleRecord } from '../academic/hku/sample-record.ts'

export type CourseRecord = StudentAttempt & { title: string; instructor: string; archived: boolean }
export type Scenario = { id: string; name: string; courses: PlannedCourse[] }
export type PlannerData = { activeTerm: string; courses: CourseRecord[]; plans: Scenario[] }

export function emptyPlanner(): PlannerData {
  return { activeTerm: '2026-27-s2', courses: [], plans: [{ id: crypto.randomUUID(), name: 'My semester plan', courses: [] }] }
}

export function samplePlanner(): PlannerData {
  return {
    activeTerm: '2026-27-s2',
    courses: sampleRecord.attempts.map((entry) => ({ ...entry, title: '', instructor: '', archived: false })),
    plans: sampleRecord.plans.map((scenario) => ({ ...scenario, id: crypto.randomUUID(), courses: [...scenario.courses] })),
  }
}

export function verifyPlanner(data: PlannerData) {
  academicEntries(data.courses)
  for (const scenario of data.plans) academicEntries(data.courses, scenario.courses)
  return data
}

export const starterTerms = ['2025-26-s1', '2025-26-s2', '2025-26-summer', '2026-27-s1', '2026-27-s2', '2026-27-summer']

export function termLabel(id: string) {
  return id.replace(/-(s1|s2|summer)$/, (_, term: string) => term === 'summer' ? ' · Summer' : ` · Semester ${term.slice(1)}`)
}

export function gradeLabel(result: StudentAttempt['result']) {
  switch (result.kind) {
    case 'letter-grade': return result.grade
    case 'pass-fail': return result.passed ? 'Pass' : 'Fail (pass/fail)'
    case 'in-progress': return 'In progress'
    case 'transfer-credit': return result.confirmed ? 'Transfer credit' : 'Pending transfer'
    case 'advanced-standing': return result.confirmed ? 'Advanced standing' : 'Pending advanced standing'
  }
}
