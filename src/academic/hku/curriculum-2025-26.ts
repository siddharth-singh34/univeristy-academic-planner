import type { AcademicSource, CourseRule, CurriculumRequirement } from '../schema'

export const hkuSources = {
  syllabus: {
    publisher: 'HKU School of Computing and Data Science',
    url: 'https://csai.cds.hku.hk/RegulationAndSyllabus/C22_0825_re-amended_BEng(CompSc)%20Regulations%20&%20syllabus%202025-26_Oct2026_For%20website.pdf',
    checkedOn: '2026-12-05',
    reuse: 'factual-summary-only',
  },
  assessment: {
    publisher: 'HKU Undergraduate Handbook',
    url: 'https://handbook.hku.hk/ug/files/pdf/2025-26/University%20Assessment%20Policy.pdf',
    checkedOn: '2026-12-05',
    reuse: 'factual-summary-only',
  },
  commonCore: {
    publisher: 'HKU Common Core',
    url: 'https://commoncore.hku.hk/requirements/',
    checkedOn: '2026-12-05',
    reuse: 'factual-summary-only',
  },
  dates: {
    publisher: 'HKU Academic Advising and Scholarships Office',
    url: 'https://aas.hku.hk/important-academic-dates/',
    checkedOn: '2026-12-05',
    reuse: 'factual-summary-only',
  },
} as const satisfies Record<string, AcademicSource>

export type HkuSourceId = keyof typeof hkuSources

const requirements = [
  { id: 'foundation', kind: 'course-options', credits: 36, anyOf: [
    ['COMP1110', 'COMP1117', 'COMP2113', 'MATH1013', 'MATH2012', 'MATH2014'],
    ['COMP1110', 'COMP1117', 'COMP2113', 'MATH1013', 'MATH2101', 'MATH2211'],
  ] },
  { id: 'introductory-core', kind: 'course-options', credits: 24, anyOf: [['COMP2119', 'COMP2120', 'COMP2121', 'SDST2601']] },
  { id: 'advanced-core-required', kind: 'course-options', credits: 18, anyOf: [['COMP3230', 'COMP3297', 'COMP3314']] },
  { id: 'algorithms-core', kind: 'course-options', credits: 6, anyOf: [['COMP3251'], ['COMP3252']] },
  { id: 'systems-core', kind: 'course-options', credits: 6, anyOf: [['COMP3234'], ['COMP3278']] },
  { id: 'disciplinary-electives', kind: 'credit-pool', credits: 36, eligibility: 'disciplinary-elective' },
  { id: 'free-electives', kind: 'credit-pool', credits: 42, eligibility: 'free-elective' },
  { id: 'final-year-project', kind: 'course-options', credits: 12, anyOf: [['COMP4801']] },
  { id: 'internship', kind: 'course-options', credits: 6, anyOf: [['COMP3412']] },
  { id: 'technical-english', kind: 'course-options', credits: 6, anyOf: [['CAES9542']] },
  { id: 'chinese-language', kind: 'confirmation', credits: 6, subject: 'Programme-specific Chinese language course or accepted substitute' },
  { id: 'academic-english', kind: 'confirmation', credits: 0, subject: 'CAES1001 completion or confirmed exemption' },
  { id: 'ai-literacy', kind: 'course-options', credits: 6, anyOf: [['AILT1001', 'AILT9019']] },
  { id: 'non-credit', kind: 'confirmation', credits: 0, subject: 'Applicable non-credit University requirements' },
  { id: 'common-core', kind: 'common-core', credits: 36, areas: ['CCST', 'CCHU', 'CCGL', 'CCCH', 'CCAI'],
    minimumCreditsPerArea: 6, maximumCreditsPerArea: 12,
    replacement: { courseCredits: 6, microcredentialCount: 2, microcredentialCredits: 3 } },
] as const satisfies readonly CurriculumRequirement[]

export const hkuComputerScience2025 = {
  id: 'hku-beng-compsc-2025-26',
  university: 'HKU',
  programme: 'BEng(CompSc)',
  admissionYear: '2025-26',
  release: '2026-10',
  minimumCredits: 240,
  minimumGraduationGpaTenths: 10,
  evidence: { sourceId: 'syllabus', locator: 'CS 13 and syllabus pp. 1–4' },
  requirements,
  commonCoreEvidence: { sourceId: 'commonCore', locator: '2025–26 onwards, 36-credit requirement' },
  allocation: { oncePerCredit: true, freeElectivesExcludeCommonCore: true },
  confirmedSubstitutions: [
    { requirementId: 'internship', replaces: 'COMP3412', substitute: 'COMP3413', confirmation: 'Undergraduate Research Fellowship Programme selection' },
    { requirementId: 'ai-literacy', replaces: 'AILT9019', confirmation: 'Programme Director approval for an alternative AILT course' },
  ],
} as const

export const hkuGradingPolicy = {
  evidence: { sourceId: 'assessment', locator: '§§7.2–7.3 and 8.1–8.2' },
  maximumPointsTenths: 43,
  letterPointsTenths: { 'A+': 43, A: 40, 'A-': 37, 'B+': 33, B: 30, 'B-': 27,
    'C+': 23, C: 20, 'C-': 17, 'D+': 13, D: 10, F: 0 },
  minimumPassingPointsTenths: 10,
  weightedByCredits: true,
  includeFailedLetterGrades: true,
  passFailHasPoints: false,
  transferGradesIncluded: false,
  advancedStanding: 'usually-excluded-unless-approved',
} as const

// Compact, manually checked facts used for the pilot. A catalogue item carries no offering information.
export const hkuStarterCatalogue = {
  evidence: { sourceId: 'syllabus', locator: 'Syllabus pp. 2–4, 11–26' },
  coverage: 'selected-courses',
  creditsByCode: {
    CAES1001: 0, AILT1001: 3, AILT9019: 3, CAES9542: 6,
    COMP1110: 6, COMP1117: 6, COMP2113: 6, COMP2119: 6, COMP2120: 6, COMP2121: 6,
    COMP2396: 6, COMP2501: 6, COMP3230: 6, COMP3234: 6, COMP3251: 6, COMP3252: 6,
    COMP3278: 6, COMP3297: 6, COMP3314: 6, COMP3412: 6, COMP3413: 6, COMP4801: 12,
    MATH1013: 6, MATH2012: 6, MATH2014: 6, MATH2101: 6, MATH2211: 6, SDST2601: 6,
  },
  verifiedDisciplinaryElectives: ['COMP2396', 'COMP2501', 'COMP3234', 'COMP3278', 'COMP3413'],
} as const

export const hkuCourseRules = [
  { courseCode: 'COMP2119', kind: 'prerequisite', anyOf: [['COMP2113'], ['COMP2123'], ['ENGG1340']], evidence: { sourceId: 'syllabus', locator: 'COMP2119, syllabus p. 13' } },
  { courseCode: 'COMP2119', kind: 'mutual-exclusion', anyOf: [['COMP2118']], evidence: { sourceId: 'syllabus', locator: 'COMP2119, syllabus p. 13' } },
  { courseCode: 'COMP3234', kind: 'prerequisite',
    anyOf: ['COMP2113', 'COMP2123', 'ELEC2543', 'ENGG1340'].flatMap((programming) =>
      ['COMP2120', 'ELEC2441'].map((architecture) => [programming, architecture])),
    evidence: { sourceId: 'syllabus', locator: 'COMP3234, syllabus pp. 14–15' } },
  { courseCode: 'COMP3234', kind: 'mutual-exclusion', anyOf: [['ELEC3443']], evidence: { sourceId: 'syllabus', locator: 'COMP3234, syllabus p. 15' } },
  { courseCode: 'COMP3251', kind: 'prerequisite', anyOf: [['COMP2119'], ['COMP2118']], evidence: { sourceId: 'syllabus', locator: 'COMP3251, syllabus p. 15' } },
  { courseCode: 'COMP3251', kind: 'mutual-exclusion', anyOf: [['COMP3250'], ['COMP3252']], evidence: { sourceId: 'syllabus', locator: 'COMP3251, syllabus p. 15' } },
  { courseCode: 'COMP3278', kind: 'prerequisite', anyOf: [['COMP2119'], ['COMP2118'], ['COMP2502'], ['ELEC2543'], ['FITE2000']], evidence: { sourceId: 'syllabus', locator: 'COMP3278, syllabus p. 16' } },
  { courseCode: 'COMP3278', kind: 'mutual-exclusion', anyOf: [['IIMT3601']], evidence: { sourceId: 'syllabus', locator: 'COMP3278, syllabus p. 16' } },
  { courseCode: 'COMP3297', kind: 'prerequisite', anyOf: [['COMP2113'], ['COMP2123'], ['ENGG1340']], evidence: { sourceId: 'syllabus', locator: 'COMP3297, syllabus pp. 16–17' } },
  { courseCode: 'SDST2601', kind: 'prerequisite-or-corequisite', anyOf: [['MATH2014'], ['MATH2101', 'MATH2211']], evidence: { sourceId: 'syllabus', locator: 'SDST2601, syllabus p. 26' } },
  { courseCode: 'SDST2601', kind: 'mutual-exclusion', anyOf: [['ELEC2844'], ['MATH3603'], ['SDST1603'], ['SDST2901']], evidence: { sourceId: 'syllabus', locator: 'SDST2601, syllabus p. 26' } },
] as const satisfies readonly CourseRule<HkuSourceId>[]

export const hkuUnresolvedRules = [
  { courseCode: 'COMP3252', status: 'needs-confirmation', reason: 'Confirm which prior grades qualify and whether instructor approval applies.', evidence: { sourceId: 'syllabus', locator: 'COMP3252, syllabus p. 15' } },
  { subject: 'Common Core credit-load exceptions', status: 'needs-confirmation', reason: 'Check programme and University wording for summer and failed-credit exceptions.', evidence: { sourceId: 'commonCore', locator: 'UG5 credit-load restriction' } },
] as const
