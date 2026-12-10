import type { SourceReference, StudentAttempt } from '../schema.ts'
import { academicEntries, courseOutcome } from './academic-record.ts'
import type { AcademicEntry, PlannedCourse } from './academic-record.ts'
import { hkuCourseRules, hkuUnresolvedRules } from './curriculum-2025-26.ts'

type Evidence = SourceReference<'syllabus' | 'commonCore'>
type CourseCheck = Readonly<{
  kind: 'prerequisite' | 'prerequisite-or-corequisite' | 'mutual-exclusion' | 'coverage' | 'repeat'
  status: 'met' | 'not-met' | 'needs-confirmation'
  reason: string
  evidence?: Evidence
  courseCodes: readonly string[]
}>

function exclusionChecks(code: string, history: readonly AcademicEntry[], completeHistory: boolean): CourseCheck[] {
  return hkuCourseRules.flatMap((rule): CourseCheck[] => {
    if (rule.kind !== 'mutual-exclusion') return []
    const codes: readonly string[] = rule.anyOf.flat()
    const conflicts = rule.courseCode === code ? codes : codes.includes(code) ? [rule.courseCode] : []
    if (!conflicts.length) return []
    const matches = history.filter((entry) => conflicts.includes(entry.courseCode))
    const definite = matches.some((entry) => entry.planned || courseOutcome(entry) === 'passed')
    return [{
      kind: 'mutual-exclusion',
      status: definite ? 'not-met' : matches.length || !completeHistory ? 'needs-confirmation' : 'met',
      reason: definite ? 'The record or plan includes a mutually exclusive course.' :
        matches.length ? 'Confirm how the unfinished or unsuccessful attempt affects this exclusion.' :
          'No conflicting course appears in the supplied record or plan.',
      evidence: rule.evidence,
      courseCodes: conflicts,
    }]
  })
}

export function checkHkuPlannedCourses(
  attempts: readonly StudentAttempt[], plan: readonly PlannedCourse[],
  { completeHistory = false } = {},
) {
  const { recorded, projected, replaced } = academicEntries(attempts, plan)
  const history = [...recorded.filter((entry) => entry.result.kind !== 'in-progress' ||
    !replaced.has(`${entry.termId}/${entry.courseCode}`)), ...projected]

  return projected.map((target) => {
    const otherEntries = history.filter((entry) => entry !== target)
    const checks = hkuCourseRules.flatMap((rule): CourseCheck[] => {
      if (rule.courseCode !== target.courseCode || rule.kind === 'mutual-exclusion') return []
      const allowed = otherEntries.filter((entry) => entry.termOrder < target.termOrder ||
        (rule.kind === 'prerequisite-or-corequisite' && entry.termOrder === target.termOrder))
      const hasOption = (allowTentative: boolean) => rule.anyOf.some((option) =>
        option.every((code) => allowed.some((entry) => entry.courseCode === code &&
          ((!entry.planned && courseOutcome(entry) === 'passed') ||
            (allowTentative && courseOutcome(entry) !== 'failed')))))
      const completed = hasOption(false)
      const tentative = !completed && hasOption(true)
      return [{
        kind: rule.kind,
        status: completed ? 'met' : tentative || !completeHistory ? 'needs-confirmation' : 'not-met',
        reason: completed ? 'The recorded course history satisfies a verified option.' :
          tentative ? 'An option depends on planned or unconfirmed completion.' :
            completeHistory ? 'No prerequisite option is met by the required term.' :
              'The supplied history does not establish a prerequisite option.',
        evidence: rule.evidence,
        courseCodes: [...new Set(rule.anyOf.flat())],
      }]
    })
    const unresolved = hkuUnresolvedRules.find((rule) => 'courseCode' in rule && rule.courseCode === target.courseCode)
    if (unresolved) {
      checks.push({ kind: 'coverage', status: 'needs-confirmation', reason: unresolved.reason,
        evidence: unresolved.evidence, courseCodes: [] })
    } else if (!checks.length) {
      checks.push({ kind: 'coverage', status: 'needs-confirmation',
        reason: 'Prerequisite coverage is unavailable for this course.', courseCodes: [] })
    }
    checks.push(...exclusionChecks(target.courseCode, otherEntries, completeHistory))
    if (recorded.some((entry) => entry.courseCode === target.courseCode &&
      entry.termOrder < target.termOrder && courseOutcome(entry) === 'passed')) {
      checks.push({ kind: 'repeat', status: 'not-met', reason: 'The course has already been passed.',
        evidence: { sourceId: 'syllabus', locator: 'CS 7' }, courseCodes: [target.courseCode] })
    }

    return { courseCode: target.courseCode, termId: target.termId, checks }
  })
}
