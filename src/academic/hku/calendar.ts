import type { AcademicDate } from '../schema'
import type { HkuSourceId } from './curriculum-2025-26'

type CalendarDate = AcademicDate<HkuSourceId>

const allDayDates = [
  ['2025-26', 'semester-1', 'teaching-start', '2025-09-01', '2025-09-01'],
  ['2025-26', 'semester-1', 'reading', '2025-10-13', '2025-10-18'],
  ['2025-26', 'semester-1', 'teaching-end', '2025-11-29', '2025-11-29'],
  ['2025-26', 'semester-1', 'revision', '2025-12-01', '2025-12-05'],
  ['2025-26', 'semester-1', 'assessment', '2025-12-06', '2025-12-23'],
  ['2025-26', 'semester-2', 'teaching-start', '2026-01-19', '2026-01-19'],
  ['2025-26', 'semester-2', 'reading', '2026-03-09', '2026-03-14'],
  ['2025-26', 'semester-2', 'teaching-end', '2026-05-02', '2026-05-02'],
  ['2025-26', 'semester-2', 'revision', '2026-05-04', '2026-05-09'],
  ['2025-26', 'semester-2', 'assessment', '2026-05-11', '2026-05-26'],
  ['2025-26', 'summer', 'summer-teaching-and-assessment', '2026-06-29', '2026-08-22'],
  ['2026-27', 'semester-1', 'teaching-start', '2026-09-01', '2026-09-01'],
  ['2026-27', 'semester-1', 'reading', '2026-10-12', '2026-10-17'],
  ['2026-27', 'semester-1', 'teaching-end', '2026-11-30', '2026-11-30'],
  ['2026-27', 'semester-1', 'revision', '2026-12-01', '2026-12-05'],
  ['2026-27', 'semester-1', 'assessment', '2026-12-07', '2026-12-23'],
  ['2026-27', 'semester-2', 'teaching-start', '2027-01-18', '2027-01-18'],
  ['2026-27', 'semester-2', 'reading', '2027-03-08', '2027-03-13'],
  ['2026-27', 'semester-2', 'teaching-end', '2027-04-30', '2027-04-30'],
  ['2026-27', 'semester-2', 'revision', '2027-05-03', '2027-05-07'],
  ['2026-27', 'semester-2', 'assessment', '2027-05-08', '2027-05-25'],
  ['2026-27', 'summer', 'summer-teaching-and-assessment', '2027-06-28', '2027-08-21'],
] as const

// These are published overall windows. Start times by year and suspensions remain in the source.
const windows = [
  ['2025-26', 'semester-1', 'course-selection', 'returning-undergraduates', '2025-08-05', '2025-08-11'],
  ['2025-26', 'semester-1', 'course-selection', 'first-year-and-other-eligible-students', '2025-08-19', '2025-08-25'],
  ['2025-26', 'semester-1', 'add-drop', 'undergraduates', '2025-09-01', '2025-09-15'],
  ['2025-26', 'semester-2', 'add-drop', 'undergraduates', '2026-01-19', '2026-02-02'],
  ['2025-26', 'summer', 'course-selection', 'non-final-year-undergraduates', '2026-06-15', '2026-06-22'],
  ['2026-27', 'semester-1', 'course-selection', 'returning-undergraduates', '2026-08-04', '2026-08-10'],
  ['2026-27', 'semester-1', 'course-selection', 'first-year-and-other-eligible-students', '2026-08-18', '2026-08-24'],
  ['2026-27', 'semester-1', 'add-drop', 'undergraduates', '2026-09-01', '2026-09-15'],
  ['2026-27', 'semester-2', 'add-drop', 'undergraduates', '2027-01-18', '2027-02-01'],
  ['2026-27', 'summer', 'course-selection', 'non-final-year-undergraduates', '2027-06-14', '2027-06-21'],
] as const

export const hkuAcademicCalendar = {
  timeZone: 'Asia/Hong_Kong',
  dates: [
    ...allDayDates.map(([academicYear, term, kind, firstDate, lastDateInclusive]): CalendarDate => ({
      academicYear, term, kind,
      audience: term === 'summer' ? 'non-final-year-undergraduates' : 'undergraduates',
      timing: { kind: 'all-day', firstDate, lastDateInclusive },
      subjectToFacultyConfirmation: term !== 'summer',
      evidence: { sourceId: 'dates', locator: `${academicYear} / ${term}` },
    })),
    ...windows.map(([academicYear, term, kind, audience, firstDate, lastDate]): CalendarDate => ({
      academicYear, term, kind, audience,
      timing: { kind: 'window', startsAt: `${firstDate}T10:00:00+08:00`, closesAt: `${lastDate}T16:00:00+08:00`, individualAccessVaries: true },
      subjectToFacultyConfirmation: false,
      evidence: { sourceId: 'dates', locator: `${academicYear} / ${term}` },
    })),
  ] satisfies readonly CalendarDate[],
} as const
