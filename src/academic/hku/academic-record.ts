import type { StudentAttempt } from '../schema.ts'
import { hkuGradingPolicy, hkuStarterCatalogue } from './curriculum-2025-26.ts'

type Grade = keyof typeof hkuGradingPolicy.letterPointsTenths

export type PlannedCourse = Readonly<{
  courseCode: string
  termId: string
  credits?: number
  expectedResult?: Extract<StudentAttempt['result'], { kind: 'letter-grade' | 'pass-fail' }>
  degreeCategory?: StudentAttempt['degreeCategory']
}>

export type AcademicEntry = StudentAttempt & Readonly<{
  planned: boolean
  termOrder: number
  creditUnits: number
}>

const catalogue: Readonly<Record<string, number>> = hkuStarterCatalogue.creditsByCode

export function creditUnits(credits: number) {
  const units = Math.round(credits * 1000)
  if (!Number.isSafeInteger(units) || units < 0 || units / 1000 !== credits) {
    throw new RangeError('Credits must be a non-negative number with at most three decimal places.')
  }
  return units
}

export function courseCode(code: string) {
  const normalized = code.trim().toUpperCase()
  if (!/^[A-Z][A-Z0-9-]*$/.test(normalized)) throw new TypeError('Invalid course code.')
  return normalized
}

function termOrder(termId: string) {
  const match = /^(\d{4})-(\d{2})-(s1|s2|summer)$/.exec(termId)
  const year = Number(match?.[1])
  if (!match || Number(match[2]) !== (year + 1) % 100) {
    throw new TypeError('Expected a term ID such as 2025-26-s1, 2025-26-s2 or 2025-26-summer.')
  }
  return year * 3 + (match[3] === 's1' ? 0 : match[3] === 's2' ? 1 : 2)
}

export function gradePoints(grade: string) {
  const normalized = grade.trim().toUpperCase()
  if (!Object.hasOwn(hkuGradingPolicy.letterPointsTenths, normalized)) {
    throw new RangeError(`Unknown HKU letter grade: ${grade}`)
  }
  return hkuGradingPolicy.letterPointsTenths[normalized as Grade]
}

function validateResult(result: StudentAttempt['result']) {
  switch (result.kind) {
    case 'letter-grade':
      gradePoints(result.grade)
      return
    case 'pass-fail':
      if (typeof result.passed !== 'boolean') throw new TypeError('Pass/fail requires a boolean result.')
      return
    case 'advanced-standing':
      if (result.approvedHkuGrade !== undefined) {
        if (!result.confirmed) throw new TypeError('A GPA grade requires confirmed advanced standing.')
        gradePoints(result.approvedHkuGrade)
      }
      // Fall through to validate the confirmation flag.
    case 'transfer-credit':
      if (typeof result.confirmed !== 'boolean') throw new TypeError('Credit awards require a confirmation flag.')
      return
    case 'in-progress':
      return
    default:
      throw new TypeError('Unknown academic result.')
  }
}

function validateCategory(category: StudentAttempt['degreeCategory']) {
  if (category === undefined) return
  if (category.kind === 'common-core') {
    if (!category.area.trim() || typeof category.microcredential !== 'boolean') {
      throw new TypeError('Common Core classification requires an area and a microcredential flag.')
    }
    return
  }
  if (category.kind !== 'disciplinary-elective' && category.kind !== 'free-elective') {
    throw new TypeError('Unknown degree category.')
  }
}

export function academicEntries(attempts: readonly StudentAttempt[], plan: readonly PlannedCourse[] = []) {
  const attemptIds = new Set<string>()
  const scheduled = new Map<string, AcademicEntry>()
  const recorded = attempts.map((attempt): AcademicEntry => {
    if (!attempt.id.trim() || attemptIds.has(attempt.id)) throw new TypeError('Attempt IDs must be nonempty and unique.')
    attemptIds.add(attempt.id)
    validateResult(attempt.result)
    validateCategory(attempt.degreeCategory)
    const entry = { ...attempt, courseCode: courseCode(attempt.courseCode), termOrder: termOrder(attempt.termId),
      creditUnits: creditUnits(attempt.credits), planned: false }
    const key = `${entry.termId}/${entry.courseCode}`
    const previous = scheduled.get(key)
    if (!previous || previous.result.kind === 'in-progress') scheduled.set(key, entry)
    return entry
  })
  const plans = new Set<string>()
  const projected = plan.map((item): AcademicEntry => {
    const code = courseCode(item.courseCode)
    const key = `${item.termId}/${code}`
    const current = scheduled.get(key)
    if (plans.has(key) || (current && current.result.kind !== 'in-progress')) {
      throw new TypeError('A projection must identify a unique course and term without a recorded result.')
    }
    plans.add(key)
    const credits = item.credits ?? current?.credits ?? (Object.hasOwn(catalogue, code) ? catalogue[code] : undefined)
    if (credits === undefined) throw new TypeError(`Credits are required for planned course ${code}.`)
    const result = item.expectedResult ?? { kind: 'in-progress' }
    if (result.kind !== 'letter-grade' && result.kind !== 'pass-fail' && result.kind !== 'in-progress') {
      throw new TypeError('A projection must use an expected course grade or pass/fail result.')
    }
    const degreeCategory = item.degreeCategory ?? current?.degreeCategory
    validateResult(result)
    validateCategory(degreeCategory)
    return { id: current?.id ?? key, courseCode: code, termId: item.termId, credits, result, degreeCategory,
      creditUnits: creditUnits(credits), termOrder: termOrder(item.termId), planned: true }
  })

  return { recorded, projected, replaced: plans }
}

export function courseOutcome(entry: AcademicEntry): 'passed' | 'failed' | 'pending' {
  const { result } = entry
  switch (result.kind) {
    case 'in-progress':
      return 'pending'
    case 'letter-grade':
      return gradePoints(result.grade) >= hkuGradingPolicy.minimumPassingPointsTenths ? 'passed' : 'failed'
    case 'pass-fail':
      return result.passed ? 'passed' : 'failed'
    case 'transfer-credit':
    case 'advanced-standing':
      return result.confirmed ? 'passed' : 'pending'
  }
}
