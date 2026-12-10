import type { StudentAttempt } from '../schema.ts'
import { academicEntries, gradePoints } from './academic-record.ts'
import type { AcademicEntry, PlannedCourse } from './academic-record.ts'
import { hkuGradingPolicy } from './curriculum-2025-26.ts'

function contribution(entry: AcademicEntry) {
  const { result } = entry
  if (result.kind === 'in-progress') return { reason: 'missing-grade', pointsTenths: null } as const
  if (result.kind === 'pass-fail') return { reason: 'pass-fail', pointsTenths: null } as const
  if (result.kind === 'transfer-credit') return { reason: 'transfer-credit', pointsTenths: null } as const
  const grade = result.kind === 'letter-grade' ? result.grade : result.approvedHkuGrade
  if (grade === undefined) return { reason: 'advanced-standing', pointsTenths: null } as const
  if (entry.creditUnits === 0) return { reason: 'zero-credit', pointsTenths: null } as const
  return { reason: 'included', pointsTenths: gradePoints(grade) } as const
}

function summarize(rows: ReturnType<typeof contributionRow>[]) {
  let weightedPoints = 0
  let credits = 0
  let missingCredits = 0
  for (const row of rows) {
    if (row.pointsTenths !== null) {
      credits += row.creditUnits
      weightedPoints += row.creditUnits * row.pointsTenths
    }
    if (row.reason === 'missing-grade') missingCredits += row.creditUnits
  }
  if (![credits, weightedPoints, missingCredits].every(Number.isSafeInteger)) {
    throw new RangeError('The GPA totals exceed the supported numeric precision.')
  }
  return {
    gpa: credits === 0 ? null : weightedPoints / (credits * 10),
    includedCredits: credits / 1000,
    missingGradeCredits: missingCredits / 1000,
  }
}

function contributionRow(entry: AcademicEntry) {
  const { id, courseCode, termId, credits, creditUnits, planned } = entry
  return { id, courseCode, termId, credits, creditUnits, planned, ...contribution(entry) }
}

function report(entries: readonly AcademicEntry[]) {
  const byTerm = new Map<string, ReturnType<typeof contributionRow>[]>()
  const rows = [...entries].sort((a, b) => a.termOrder - b.termOrder).map(contributionRow)
  for (const row of rows) {
    const termRows = byTerm.get(row.termId) ?? []
    termRows.push(row)
    byTerm.set(row.termId, termRows)
  }
  return {
    cumulative: summarize(rows),
    semesters: [...byTerm].map(([termId, termRows]) => ({ termId, ...summarize(termRows) })),
    contributions: rows.map(({ creditUnits, ...row }) => row),
  }
}

export function calculateHkuGpa(attempts: readonly StudentAttempt[], plan?: readonly PlannedCourse[]) {
  const { recorded, projected, replaced } = academicEntries(attempts, plan)
  const keep = recorded.filter((entry) => entry.result.kind !== 'in-progress' ||
    !replaced.has(`${entry.termId}/${entry.courseCode}`))
  return {
    evidence: hkuGradingPolicy.evidence,
    recorded: report(recorded),
    projected: plan === undefined ? null : report([...keep, ...projected]),
  }
}
