export type SourceReference<SourceId extends string> = Readonly<{
  sourceId: SourceId
  locator: string
}>

export type AcademicSource = Readonly<{
  publisher: string
  url: `https://${string}`
  checkedOn: string
  reuse: 'factual-summary-only' | 'link-only'
}>

export type CourseRule<SourceId extends string> = Readonly<{
  courseCode: string
  kind: 'prerequisite' | 'prerequisite-or-corequisite' | 'mutual-exclusion'
  anyOf: readonly (readonly string[])[]
  evidence: SourceReference<SourceId>
}>

export type CurriculumRequirement = Readonly<{ id: string; credits: number }> &
  (Readonly<{ kind: 'course-options'; anyOf: readonly (readonly string[])[] }> |
   Readonly<{ kind: 'credit-pool'; eligibility: 'disciplinary-elective' | 'free-elective' }> |
   Readonly<{ kind: 'common-core'; areas: readonly string[]; minimumCreditsPerArea: number; maximumCreditsPerArea: number; replacement: { courseCredits: number; microcredentialCount: number; microcredentialCredits: number } }> |
   Readonly<{ kind: 'confirmation'; subject: string }>)

export type AcademicDate<SourceId extends string> = Readonly<{
  academicYear: string
  term: 'semester-1' | 'semester-2' | 'summer'
  kind: 'course-selection' | 'add-drop' | 'teaching-start' | 'teaching-end' | 'reading' | 'revision' | 'assessment' | 'summer-teaching-and-assessment'
  audience: 'returning-undergraduates' | 'first-year-and-other-eligible-students' | 'undergraduates' | 'non-final-year-undergraduates'
  timing: { kind: 'all-day'; firstDate: string; lastDateInclusive: string } |
    { kind: 'window'; startsAt: string; closesAt: string; individualAccessVaries: boolean }
  subjectToFacultyConfirmation: boolean
  evidence: SourceReference<SourceId>
}>

export type StudentAttempt = Readonly<{
  id: string
  termId: string
  courseCode: string
  credits: number
  degreeCategory?: { kind: 'common-core'; area: string; microcredential: boolean } |
    { kind: 'disciplinary-elective' | 'free-elective' }
  result: { kind: 'letter-grade'; grade: string } |
    { kind: 'pass-fail'; passed: boolean } |
    { kind: 'in-progress' } |
    { kind: 'transfer-credit'; confirmed: boolean } |
    { kind: 'advanced-standing'; confirmed: boolean; approvedHkuGrade?: string }
}>
