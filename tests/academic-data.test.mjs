import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hkuAcademicCalendar } from '../src/academic/hku/calendar.ts'
import {
  hkuComputerScience2025 as curriculum, hkuCourseRules, hkuGradingPolicy,
  hkuSources, hkuStarterCatalogue, hkuUnresolvedRules,
} from '../src/academic/hku/curriculum-2025-26.ts'
import { sampleRecord } from '../src/academic/hku/sample-record.ts'

function checkEvidence(evidence) {
  assert.ok(Object.hasOwn(hkuSources, evidence.sourceId))
  assert.ok(evidence.locator.trim())
}

test('HKU sources use HTTPS and document a restricted reuse basis', () => {
  for (const source of Object.values(hkuSources)) {
    const url = new URL(source.url)
    assert.equal(url.protocol, 'https:')
    assert.match(url.hostname, /(?:^|\.)hku\.hk$/)
    assert.match(source.checkedOn, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok(['factual-summary-only', 'link-only'].includes(source.reuse))
  }
  checkEvidence(curriculum.evidence)
  checkEvidence(curriculum.commonCoreEvidence)
  checkEvidence(hkuStarterCatalogue.evidence)
  checkEvidence(hkuGradingPolicy.evidence)
  for (const rule of [...hkuCourseRules, ...hkuUnresolvedRules]) {
    checkEvidence(rule.evidence)
  }
})

test('2025–26 curriculum totals 240 credits with valid, exclusive course options', () => {
  assert.equal(curriculum.admissionYear, '2025-26')
  assert.equal(curriculum.minimumGraduationGpaTenths, 10)
  const { requirements } = curriculum
  assert.equal(new Set(requirements.map(({ id }) => id)).size, requirements.length)
  assert.equal(requirements.reduce((total, { credits }) => total + credits, 0), 240)
  assert.ok(curriculum.allocation.oncePerCredit)
  assert.ok(curriculum.allocation.freeElectivesExcludeCommonCore)

  for (const requirement of requirements.filter(({ kind }) => kind === 'course-options')) {
    for (const codes of requirement.anyOf) {
      assert.equal(new Set(codes).size, codes.length)
      const credits = codes.map((code) => hkuStarterCatalogue.creditsByCode[code])
      assert.ok(credits.every(Number.isInteger))
      assert.equal(credits.reduce((total, credit) => total + credit, 0), requirement.credits)
    }
  }

  assert.deepEqual(requirements.find(({ id }) => id === 'systems-core').anyOf, [['COMP3234'], ['COMP3278']])
  assert.ok(hkuStarterCatalogue.verifiedDisciplinaryElectives.includes('COMP3278'))
  assert.notDeepEqual(requirements.find(({ id }) => id === 'internship').anyOf, [['COMP3413']])
  assert.equal(curriculum.confirmedSubstitutions.find(({ requirementId }) => requirementId === 'internship').substitute, 'COMP3413')
})

test('Common Core records five distinct areas and the microcredential replacement', () => {
  const rule = curriculum.requirements.find(({ kind }) => kind === 'common-core')
  assert.deepEqual(rule.areas, ['CCST', 'CCHU', 'CCGL', 'CCCH', 'CCAI'])
  assert.equal(rule.credits, 36)
  assert.equal(rule.minimumCreditsPerArea, 6)
  assert.equal(rule.maximumCreditsPerArea, 12)
  assert.equal(rule.replacement.microcredentialCount * rule.replacement.microcredentialCredits, rule.replacement.courseCredits)
})

test('the grading scale retains failed letter grades and excludes pass/fail points', () => {
  assert.deepEqual(Object.values(hkuGradingPolicy.letterPointsTenths), [43, 40, 37, 33, 30, 27, 23, 20, 17, 13, 10, 0])
  assert.ok(hkuGradingPolicy.includeFailedLetterGrades)
  assert.equal(hkuGradingPolicy.passFailHasPoints, false)
  assert.equal(hkuGradingPolicy.transferGradesIncluded, false)
})

test('course rules model alternatives, alongside an explicit confirmation path', () => {
  const linked = hkuCourseRules.find((rule) => rule.courseCode === 'SDST2601' && rule.kind === 'prerequisite-or-corequisite')
  assert.deepEqual(linked.anyOf, [['MATH2014'], ['MATH2101', 'MATH2211']])
  assert.ok(hkuUnresolvedRules.some((rule) => rule.courseCode === 'COMP3252' && rule.status === 'needs-confirmation'))
  assert.ok(hkuCourseRules.every((rule) => rule.courseCode !== 'COMP3252'))
  assert.equal(hkuStarterCatalogue.coverage, 'selected-courses')
  assert.equal(Object.hasOwn(hkuStarterCatalogue, 'offerings'), false)
})

test('academic dates retain scope, Hong Kong time and inclusive all-day ends', () => {
  const { dates, timeZone } = hkuAcademicCalendar
  assert.equal(timeZone, 'Asia/Hong_Kong')
  assert.equal(dates.length, 32)
  for (const date of dates) {
    checkEvidence(date.evidence)
    const timing = date.timing
    if (timing.kind === 'all-day') {
      assert.ok(timing.firstDate <= timing.lastDateInclusive)
    } else {
      assert.ok(Date.parse(timing.startsAt) < Date.parse(timing.closesAt))
      assert.match(timing.startsAt, /\+08:00$/)
      assert.equal(timing.individualAccessVaries, true)
    }
  }

  const reading = dates.find((date) => date.academicYear === '2026-27' && date.term === 'semester-2' && date.kind === 'reading')
  assert.deepEqual(reading.timing, { kind: 'all-day', firstDate: '2027-03-08', lastDateInclusive: '2027-03-13' })
  assert.equal(reading.subjectToFacultyConfirmation, true)
})

test('the synthetic sample preserves repeat attempts and keeps plans separate', () => {
  assert.ok(sampleRecord.synthetic)
  assert.equal(sampleRecord.curriculumId, curriculum.id)
  assert.equal(new Set(sampleRecord.attempts.map(({ id }) => id)).size, sampleRecord.attempts.length)
  assert.equal(sampleRecord.attempts.filter(({ courseCode }) => courseCode === 'MATH1013').length, 2)
  for (const attempt of sampleRecord.attempts) {
    assert.equal(attempt.credits, hkuStarterCatalogue.creditsByCode[attempt.courseCode])
    if (attempt.result.kind === 'letter-grade') {
      assert.ok(Object.hasOwn(hkuGradingPolicy.letterPointsTenths, attempt.result.grade))
    }
  }
  assert.equal(sampleRecord.plans.length, 2)
  assert.ok(sampleRecord.plans.every((plan) => plan.courses.every((course) => !sampleRecord.attempts.some((attempt) => attempt.courseCode === course.courseCode))))
})
