import type { CurriculumRequirement, StudentAttempt } from '../schema.ts'
import { academicEntries, courseCode, courseOutcome, creditUnits } from './academic-record.ts'
import type { AcademicEntry, PlannedCourse } from './academic-record.ts'
import { hkuComputerScience2025 as curriculum, hkuStarterCatalogue } from './curriculum-2025-26.ts'

type Confirmation = Readonly<{ requirementId: string; courseCode?: string }>
type Options = Readonly<{ plan?: readonly PlannedCourse[]; confirmations?: readonly Confirmation[] }>
type CommonCore = Extract<CurriculumRequirement, { kind: 'common-core' }>

const disciplinaryElectives: readonly string[] = hkuStarterCatalogue.verifiedDisciplinaryElectives

function total(entries: readonly AcademicEntry[]) {
  return entries.reduce((sum, entry) => sum + entry.creditUnits, 0)
}

function chooseCredits(entries: readonly AcademicEntry[], limit: number) {
  // Choose a whole-course subset without exceeding the credit bucket.
  const selections = new Map<number, AcademicEntry[]>([[0, []]])
  for (const entry of entries) {
    if (entry.creditUnits <= 0 || entry.creditUnits > limit) continue
    for (const [sum, courses] of [...selections]) {
      const next = sum + entry.creditUnits
      if (next <= limit && !selections.has(next)) selections.set(next, [...courses, entry])
    }
    const exact = selections.get(limit)
    if (exact) return exact
  }
  return selections.get(Math.max(...selections.keys())) ?? []
}

function commonCoreCourses(courses: readonly AcademicEntry[], requirement: CommonCore) {
  const { areas, minimumCreditsPerArea, maximumCreditsPerArea, replacement } = requirement
  const standard = courses.filter((entry) => entry.degreeCategory?.kind === 'common-core' &&
    !entry.degreeCategory.microcredential && entry.creditUnits === creditUnits(replacement.courseCredits))
  const microcredentials = courses.filter((entry) => entry.degreeCategory?.kind === 'common-core' &&
    entry.degreeCategory.microcredential && entry.creditUnits === creditUnits(replacement.microcredentialCredits))
  const counts = new Map(areas.map((area) => [area, 0]))
  const chosen: AcademicEntry[] = []
  const areaOf = (entry: AcademicEntry) => entry.degreeCategory?.kind === 'common-core' ? entry.degreeCategory.area : ''
  const add = (entry: AcademicEntry) => {
    chosen.push(entry)
    const area = areaOf(entry)
    counts.set(area, (counts.get(area) ?? 0) + entry.creditUnits)
  }

  for (const area of areas) {
    const entry = standard.find((candidate) => areaOf(candidate) === area)
    if (entry) add(entry)
  }
  const missing = areas.filter((area) => (counts.get(area) ?? 0) < creditUnits(minimumCreditsPerArea))
  if (missing.length) {
    for (const area of missing) {
      const pair = microcredentials.filter((entry) => areaOf(entry) === area).slice(0, replacement.microcredentialCount)
      if (pair.length === replacement.microcredentialCount) {
        pair.forEach(add)
        break
      }
    }
  }

  // Keep each area's required slot open even when extra courses have already been taken.
  let extraUnits = creditUnits(requirement.credits - areas.length * minimumCreditsPerArea)
  for (const entry of standard) {
    if (extraUnits < entry.creditUnits) break
    const current = counts.get(areaOf(entry))
    if (!chosen.includes(entry) && current !== undefined &&
      current + entry.creditUnits <= creditUnits(maximumCreditsPerArea)) {
      add(entry)
      extraUnits -= entry.creditUnits
    }
  }

  if (!chosen.some((entry) => microcredentials.includes(entry)) &&
    extraUnits >= creditUnits(replacement.courseCredits)) {
    const capacity = new Map(counts)
    const pair: AcademicEntry[] = []
    for (const entry of microcredentials) {
      const area = areaOf(entry)
      const current = capacity.get(area)
      if (current === undefined || current < creditUnits(minimumCreditsPerArea) ||
        current + entry.creditUnits > creditUnits(maximumCreditsPerArea)) continue
      pair.push(entry)
      capacity.set(area, current + entry.creditUnits)
      if (pair.length === replacement.microcredentialCount) {
        pair.forEach(add)
        break
      }
    }
  }
  return { chosen, missingAreas: areas.filter((area) => (counts.get(area) ?? 0) < creditUnits(minimumCreditsPerArea)) }
}

function checkedConfirmations(values: readonly Confirmation[]) {
  const confirmations = new Map<string, string | undefined>()
  for (const value of values) {
    const code = value.courseCode === undefined ? undefined : courseCode(value.courseCode)
    const supported = (value.requirementId === 'chinese-language' && code !== undefined) ||
      (['academic-english', 'non-credit'].includes(value.requirementId) && code === undefined) ||
      (value.requirementId === 'internship' && code === 'COMP3413') ||
      (value.requirementId === 'ai-literacy' && code !== undefined && /^AILT\d{4}$/.test(code) &&
        code !== 'AILT1001' && code !== 'AILT9019')
    if (!supported || confirmations.has(value.requirementId)) {
      throw new TypeError('The requirement confirmation is unsupported or duplicated.')
    }
    confirmations.set(value.requirementId, code)
  }
  return confirmations
}

function evaluate(entries: readonly AcademicEntry[], confirmations: ReturnType<typeof checkedConfirmations>) {
  const eligible = [...entries].filter((entry) => courseOutcome(entry) === 'passed' ||
    (entry.planned && entry.result.kind === 'in-progress'))
    .sort((a, b) => Number(a.planned) - Number(b.planned) || a.termOrder - b.termOrder ||
      a.courseCode.localeCompare(b.courseCode) || a.id.localeCompare(b.id))
  const available = new Map<string, AcademicEntry>()
  for (const entry of eligible) {
    if (!available.has(entry.courseCode)) available.set(entry.courseCode, entry)
  }
  const used = new Set<string>()
  const optionsFor = (codes: readonly string[]) => codes.flatMap((code) => {
    const entry = available.get(code)
    return entry && !used.has(code) ? [entry] : []
  })
  const reservedCourses = new Set<string>(['CAES1001', 'AILT1001', 'AILT9019', ...[...confirmations.values()].filter((code) => code !== undefined)])
  const requirements: readonly CurriculumRequirement[] = curriculum.requirements
  const ordered = [...requirements.filter(({ kind }) => kind !== 'credit-pool'),
    ...requirements.filter(({ kind }) => kind === 'credit-pool')]
  for (const requirement of requirements) {
    if (requirement.kind !== 'course-options') continue
    for (const code of requirement.anyOf.flat()) {
      if (!disciplinaryElectives.includes(code)) reservedCourses.add(code)
    }
  }

  const results = ordered.map((requirement) => {
    const { id, kind, credits } = requirement
    const supportedCode = confirmations.get(id)
    const unused = [...available.values()].filter((entry) => !used.has(entry.courseCode))
    let chosen: AcademicEntry[] = []
    let missingAreas: readonly string[] = []
    let confirmed = false
    let fixedOptionCovered = false
    let creditMismatch = false
    if (kind === 'course-options') {
      const substitution = curriculum.confirmedSubstitutions.find((rule) => rule.requirementId === id)
      const options = substitution && supportedCode ? [
        ...requirement.anyOf, ...requirement.anyOf.map((codes) => codes.map((code) => code === substitution.replaces ? supportedCode : code)),
      ] : requirement.anyOf
      for (const option of options) {
        const matching = optionsFor(option).filter((entry) => {
          if (reservedForOtherArea(entry)) return false
          const canonical = entry.courseCode === supportedCode && substitution ? substitution.replaces : entry.courseCode
          const catalogue: Readonly<Record<string, number>> = hkuStarterCatalogue.creditsByCode
          if (catalogue[canonical] === entry.credits) return true
          creditMismatch = true
          return false
        })
        const candidates = chooseCredits(matching, creditUnits(credits))
        const candidateUnits = total(candidates)
        const chosenUnits = total(chosen)
        const coversOption = candidates.length === option.length && candidateUnits === creditUnits(credits)
        const moreRecorded = total(candidates.filter((entry) => !entry.planned)) >
          total(chosen.filter((entry) => !entry.planned))
        if ((coversOption && !fixedOptionCovered) || (coversOption === fixedOptionCovered &&
          (candidateUnits > chosenUnits || (candidateUnits === chosenUnits && moreRecorded)))) {
          chosen = candidates
          fixedOptionCovered = coversOption
        }
      }
    } else if (kind === 'confirmation') {
      const code = id === 'academic-english' ? 'CAES1001' : supportedCode
      if (code) chosen = optionsFor([code]).filter((entry) => !reservedForOtherArea(entry) && entry.creditUnits === creditUnits(credits))
      confirmed = credits === 0 && (confirmations.has(id) || chosen.length > 0)
    } else if (kind === 'common-core') {
      const selection = commonCoreCourses(unused, requirement)
      chosen = selection.chosen
      missingAreas = selection.missingAreas
    } else {
      const group = unused.filter((entry) => !reservedCourses.has(entry.courseCode) && !reservedForOtherArea(entry) &&
        (requirement.eligibility === 'disciplinary-elective'
          ? disciplinaryElectives.includes(entry.courseCode) || entry.degreeCategory?.kind === 'disciplinary-elective'
          : Object.hasOwn(hkuStarterCatalogue.creditsByCode, entry.courseCode) ||
            entry.degreeCategory?.kind === 'free-elective' || entry.degreeCategory?.kind === 'disciplinary-elective'))
      chosen = chooseCredits(group, creditUnits(credits))
    }
    for (const entry of chosen) used.add(entry.courseCode)
    const applied = total(chosen) / 1000
    const satisfied = confirmed || (kind === 'course-options' ? fixedOptionCovered :
      credits > 0 && applied === credits && missingAreas.length === 0)
    const alternative = curriculum.confirmedSubstitutions.find((rule) => rule.requirementId === id)
    const conditionalCourse = alternative && 'substitute' in alternative ? alternative.substitute : undefined
    const needsConfirmation = creditMismatch || kind === 'confirmation' ||
      (conditionalCourse !== undefined && available.has(conditionalCourse) && !confirmations.has(id)) ||
      (kind === 'common-core' && unused.some((entry) =>
        reservedForOtherArea(entry) && entry.degreeCategory?.kind !== 'common-core')) ||
      (kind === 'credit-pool' &&
      unused.some((entry) => entry.degreeCategory === undefined && !Object.hasOwn(hkuStarterCatalogue.creditsByCode, entry.courseCode) &&
        !reservedForOtherArea(entry)))
    const status = satisfied ? 'satisfied' : needsConfirmation ? 'needs-confirmation' : 'incomplete'
    return {
      requirementId: id, targetCredits: credits, appliedCredits: applied, status, missingAreas,
      allocations: chosen.map(({ courseCode, termId, credits, planned }) => ({ courseCode, termId, credits, planned })),
      evidence: kind === 'common-core' ? curriculum.commonCoreEvidence : curriculum.evidence,
      reason: satisfied ? 'The allocated courses or confirmed decision cover this requirement.' :
        kind === 'confirmation' ? requirement.subject :
          creditMismatch ? 'Confirm the recorded credit value against the curriculum.' :
            missingAreas.length ? 'Complete the remaining Common Core areas.' :
            needsConfirmation ? 'Confirm the course classification or approved substitution.' :
              'Additional eligible credits or courses are required.',
    }
  })
  const unallocated = [...available.values()].filter((entry) => !used.has(entry.courseCode))
  return {
    appliedCredits: results.reduce((sum, requirement) => sum + creditUnits(requirement.appliedCredits), 0) / 1000,
    targetCredits: curriculum.minimumCredits,
    requirementsSatisfied: results.every((requirement) => requirement.status === 'satisfied'),
    requirements: results,
    unallocatedCourses: unallocated.map(({ courseCode }) => courseCode),
  }
}

function reservedForOtherArea(entry: AcademicEntry) {
  return entry.degreeCategory?.kind === 'common-core' || /^(CCST|CCHU|CCGL|CCCH|CCAI)/.test(entry.courseCode)
}

export function evaluateHkuDegree(attempts: readonly StudentAttempt[], options: Options = {}) {
  const { recorded, projected } = academicEntries(attempts, options.plan)
  const confirmations = checkedConfirmations(options.confirmations ?? [])
  return {
    curriculumId: curriculum.id,
    release: curriculum.release,
    recorded: evaluate(recorded, confirmations),
    projected: options.plan === undefined ? null : evaluate([...recorded, ...projected], confirmations),
  }
}
