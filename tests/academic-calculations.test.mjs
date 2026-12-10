import assert from 'node:assert/strict'
import { test } from 'node:test'
import { calculateHkuGpa } from '../src/academic/hku/gpa.ts'
import { evaluateHkuDegree } from '../src/academic/hku/degree-progress.ts'
import { checkHkuPlannedCourses } from '../src/academic/hku/course-checks.ts'
import { sampleRecord } from '../src/academic/hku/sample-record.ts'

const firstTerm = '2025-26-s1'
const nextTerm = '2025-26-s2'
const letter = (grade) => ({ kind: 'letter-grade', grade })
const attempt = (code, { termId = firstTerm, credits = 6, result = letter('B'), degreeCategory, id = code } = {}) =>
  ({ id, courseCode: code, termId, credits, result, degreeCategory })
const plan = (code, termId = nextTerm, credits) => ({ courseCode: code, termId, credits })
const requirement = (report, id) => report.requirements.find(({ requirementId }) => requirementId === id)
const check = (report, kind) => report.checks.find((item) => item.kind === kind)

test('credit-weighted GPA uses all eligible attempts and reports semesters without rounding', () => {
  const result = calculateHkuGpa(sampleRecord.attempts)
  const { cumulative, semesters, contributions } = result.recorded
  assert.equal(cumulative.gpa, (3.7 + 0 + 3.0) / 3)
  assert.equal(cumulative.includedCredits, 18)
  assert.equal(cumulative.missingGradeCredits, 6)
  assert.deepEqual(semesters.map(({ termId, gpa }) => [termId, gpa]), [
    ['2025-26-s1', 1.85], ['2025-26-s2', 3], ['2026-27-s1', null],
  ])
  assert.equal(contributions.find(({ id }) => id === 'sample-2').pointsTenths, 0)
  assert.equal(contributions.find(({ id }) => id === 'sample-4').reason, 'pass-fail')
  assert.equal(result.evidence.sourceId, 'assessment')
  assert.equal(result.projected, null)
})

test('different credit weights, GPA exclusions and zero denominators', () => {
  const records = [
    attempt('TEST1001', { credits: 1.125, result: letter('A+') }),
    attempt('TEST1002', { credits: 2.25, result: letter('D') }),
    attempt('TEST1003', { result: { kind: 'transfer-credit', confirmed: true } }),
    attempt('TEST1004', { result: { kind: 'advanced-standing', confirmed: true } }),
    attempt('TEST1005', { credits: 0, result: letter('A') }),
    attempt('TEST1006', { result: { kind: 'pass-fail', passed: false } }),
  ]
  const { recorded } = calculateHkuGpa(records)
  assert.equal(recorded.cumulative.gpa, 2.1)
  assert.equal(recorded.cumulative.includedCredits, 3.375)
  assert.deepEqual(recorded.contributions.slice(2).map(({ reason }) => reason), [
    'transfer-credit', 'advanced-standing', 'zero-credit', 'pass-fail',
  ])
  assert.equal(calculateHkuGpa(records.slice(2)).recorded.cumulative.gpa, null)
  const approved = attempt('TEST1007', { result: { kind: 'advanced-standing', confirmed: true, approvedHkuGrade: 'A-' } })
  assert.equal(calculateHkuGpa([approved]).recorded.cumulative.gpa, 3.7)
})

test('projections can supply an in-progress grade without touching the recorded GPA', () => {
  const current = attempt('COMP2119', { result: { kind: 'in-progress' } })
  const historical = attempt('COMP1117', { result: letter('F') })
  const records = [current, historical]
  const projection = [ { ...plan('COMP2119', firstTerm), expectedResult: letter('B+') },
    { ...plan('COMP1117'), expectedResult: letter('A') }, plan('COMP3234') ]
  const result = calculateHkuGpa(records, projection)
  assert.equal(result.recorded.cumulative.gpa, 0)
  assert.equal(result.recorded.cumulative.missingGradeCredits, 6)
  assert.equal(result.projected.cumulative.gpa, 73 / 30)
  assert.equal(result.projected.cumulative.includedCredits, 18)
  assert.equal(result.projected.cumulative.missingGradeCredits, 6)
  assert.equal(result.projected.contributions.filter(({ courseCode }) => courseCode === 'COMP2119').length, 1)
  assert.equal(current.result.kind, 'in-progress')
})

test('degree progress retains partial options and allocates each eligible course once', () => {
  const records = [
    attempt('COMP3234'), attempt('COMP3278'), attempt('COMP3412'), attempt('COMP4801', { credits: 12 }),
    attempt('COMP1117', { id: 'failed', result: letter('F') }),
    attempt('COMP1117', { id: 'passed', termId: nextTerm }),
    attempt('MATH2012'), attempt('MATH2211'),
    attempt('TEST1001'),
  ]
  const { recorded } = evaluateHkuDegree(records)
  assert.equal(requirement(recorded, 'systems-core').appliedCredits, 6)
  assert.equal(requirement(recorded, 'disciplinary-electives').appliedCredits, 6)
  const allocations = recorded.requirements.flatMap((item) => item.allocations.map(({ courseCode }) => courseCode))
  assert.equal(new Set(allocations).size, allocations.length)
  assert.equal(requirement(recorded, 'foundation').appliedCredits, 12)
  assert.equal(requirement(recorded, 'free-electives').status, 'needs-confirmation')
  assert.equal(requirement(recorded, 'final-year-project').appliedCredits, 12)
  assert.equal(requirement(recorded, 'internship').appliedCredits, 6)
  assert.equal(recorded.requirementsSatisfied, false)
})

test('a recorded alternative stays credited when another option is projected', () => {
  const result = evaluateHkuDegree([attempt('COMP3278')], { plan: [plan('COMP3234')] })
  assert.equal(requirement(result.recorded, 'systems-core').allocations[0].courseCode, 'COMP3278')
  assert.equal(requirement(result.projected, 'systems-core').allocations[0].courseCode, 'COMP3278')
  assert.deepEqual(requirement(result.projected, 'disciplinary-electives').allocations, [
    { courseCode: 'COMP3234', termId: nextTerm, credits: 6, planned: true },
  ])
})

const commonCore = (area, suffix = '9000', microcredential = false) => attempt(area + suffix, {
  credits: microcredential ? 3 : 6,
  degreeCategory: { kind: 'common-core', area, microcredential },
})
const commonCoreAreas = ['CCST', 'CCHU', 'CCGL', 'CCCH', 'CCAI']

test('Common Core needs all five areas and can count one microcredential pair', () => {
  const fourAreas = commonCoreAreas.slice(0, -1).map((area) => commonCore(area))
  const extra = commonCore('CCST', '9900')
  const micro = commonCore('CCAI', '9001', true)
  const secondExtra = commonCore('CCGL', '9900')
  const incomplete = evaluateHkuDegree([...fourAreas, extra, secondExtra, micro]).recorded
  assert.deepEqual(requirement(incomplete, 'common-core').missingAreas, ['CCAI'])
  assert.equal(requirement(incomplete, 'common-core').appliedCredits, 30)

  const complete = evaluateHkuDegree([...fourAreas, extra, micro, commonCore('CCAI', '9002', true),
    commonCore('CCHU', '9001', true), commonCore('CCHU', '9002', true)]).recorded
  assert.equal(requirement(complete, 'common-core').status, 'satisfied')
  assert.equal(requirement(complete, 'common-core').appliedCredits, 36)
  assert.deepEqual(requirement(complete, 'common-core').missingAreas, [])
  assert.equal(requirement(complete, 'free-electives').appliedCredits, 0)
})

test('confirmed decisions cover language and internship without making them electives', () => {
  const records = [attempt('COMP3413'), attempt('CHIN9001'), attempt('AILT1001', { credits: 3 }),
    attempt('AILT9099', { credits: 3 }), attempt('CAES1001', { credits: 0 })]
  const normal = evaluateHkuDegree(records).recorded
  assert.equal(requirement(normal, 'internship').status, 'needs-confirmation')
  const { recorded } = evaluateHkuDegree(records, { confirmations: [
    { requirementId: 'internship', courseCode: 'COMP3413' },
    { requirementId: 'chinese-language', courseCode: 'CHIN9001' },
    { requirementId: 'ai-literacy', courseCode: 'AILT9099' },
    { requirementId: 'non-credit' },
  ] })
  for (const id of ['internship', 'chinese-language', 'ai-literacy', 'academic-english', 'non-credit']) {
    assert.equal(requirement(recorded, id).status, 'satisfied')
  }
  assert.equal(requirement(recorded, 'disciplinary-electives').appliedCredits, 0)
})

test('a complete 240-credit synthetic record satisfies the modelled requirements', () => {
  const requiredCodes = ['COMP1110', 'COMP1117', 'COMP2113', 'MATH1013', 'MATH2012', 'MATH2014',
    'COMP2119', 'COMP2120', 'COMP2121', 'SDST2601', 'COMP3230', 'COMP3297', 'COMP3314',
    'COMP3251', 'COMP3234', 'COMP3412', 'CAES9542', 'CHIN9001']
  const records = [
    ...requiredCodes.map((code) => attempt(code)),
    attempt('COMP4801', { credits: 12 }),
    ...['AILT1001', 'AILT9019'].map((code) => attempt(code, { credits: 3 })),
    ...commonCoreAreas.map((area) => commonCore(area)), commonCore('CCST', '9900'),
    ...Array.from({ length: 6 }, (_, index) => attempt(`DEMO10${index}`, { degreeCategory: { kind: 'disciplinary-elective' } })),
    ...Array.from({ length: 7 }, (_, index) => attempt(`DEMO20${index}`, { degreeCategory: { kind: 'free-elective' } })),
  ]
  const result = evaluateHkuDegree(records, { confirmations: [
    { requirementId: 'academic-english' }, { requirementId: 'non-credit' },
    { requirementId: 'chinese-language', courseCode: 'CHIN9001' },
  ] }).recorded
  assert.equal(result.appliedCredits, 240)
  assert.equal(result.requirementsSatisfied, true)
  assert.equal(result.unallocatedCourses.length, 0)
})

test('term-aware course checks distinguish alternatives, prerequisites and corequisites', () => {
  const records = [attempt('COMP2113'), attempt('COMP2120'), attempt('MATH2101')]
  const [networks, statistics, database] = checkHkuPlannedCourses(records, [
    plan('COMP3234'), plan('SDST2601'), plan('COMP3278'), plan('MATH2211'), plan('COMP2119'),
  ], { completeHistory: true })
  assert.equal(check(networks, 'prerequisite').status, 'met')
  assert.equal(check(networks, 'prerequisite').evidence.sourceId, 'syllabus')
  assert.equal(check(statistics, 'prerequisite-or-corequisite').status, 'needs-confirmation')
  assert.equal(check(database, 'prerequisite').status, 'not-met')

  const [later] = checkHkuPlannedCourses(records, [plan('COMP3278', '2026-27-s1'), plan('COMP2119')])
  assert.equal(check(later, 'prerequisite').status, 'needs-confirmation')
  const [completed] = checkHkuPlannedCourses([...records, attempt('MATH2211', { termId: nextTerm })], [plan('SDST2601')])
  assert.equal(check(completed, 'prerequisite-or-corequisite').status, 'met')
})

test('unverified coverage, failed attempts, exclusions and passed-course repeats are explicit', () => {
  const [algorithm, unknown, repeat] = checkHkuPlannedCourses([
    attempt('COMP3251'), attempt('TEST1002'), attempt('COMP2119', { result: letter('F') }),
  ], [plan('COMP3252'), plan('TEST1001', nextTerm, 6), plan('TEST1002', nextTerm, 6)])
  assert.equal(check(algorithm, 'coverage').status, 'needs-confirmation')
  assert.equal(check(algorithm, 'mutual-exclusion').status, 'not-met')
  assert.equal(check(unknown, 'coverage').status, 'needs-confirmation')
  assert.equal(check(repeat, 'repeat').status, 'not-met')
  const [database] = checkHkuPlannedCourses([attempt('COMP2119', { result: letter('F') })],
    [plan('COMP3278')], { completeHistory: true })
  assert.equal(check(database, 'prerequisite').status, 'not-met')
})

test('invalid academic inputs fail with explicit errors', () => {
  assert.throws(() => calculateHkuGpa([attempt('COMP1117'), attempt('MATH1013', { id: 'COMP1117' })]), /unique/)
  for (const credits of [-1, NaN, Infinity, 2.1234]) {
    assert.throws(() => calculateHkuGpa([attempt('COMP1117', { credits })]), /Credits/)
  }
  assert.throws(() => calculateHkuGpa([attempt('COMP1117', { result: letter('toString') })]), /Unknown HKU/)
  assert.throws(() => calculateHkuGpa([attempt('COMP1117', { termId: '2025-27-s1' })]), /term ID/)
  assert.throws(() => calculateHkuGpa([], [plan('TEST1001')]), /Credits are required/)
  assert.throws(() => calculateHkuGpa([], [plan('COMP1117'), plan('comp1117')]), /unique course/)
  assert.throws(() => calculateHkuGpa([attempt('COMP1117')], [plan('COMP1117', firstTerm)]), /recorded result/)
  assert.throws(() => evaluateHkuDegree([], { confirmations: [{ requirementId: 'internship', courseCode: 'COMP4801' }] }), /unsupported/)
})

test('an oversized credit entry cannot stand in for a missing mandatory course', () => {
  const result = evaluateHkuDegree([
    attempt('COMP1110', { credits: 12 }), ...['COMP1117', 'COMP2113', 'MATH1013', 'MATH2012', 'MATH2014'].map((code) => attempt(code)),
  ]).recorded
  assert.equal(requirement(result, 'foundation').status, 'needs-confirmation')
  assert.equal(requirement(result, 'foundation').appliedCredits, 30)
  assert.ok(result.unallocatedCourses.includes('COMP1110'))
})
