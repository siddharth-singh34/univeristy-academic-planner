import { hkuAcademicCalendar } from '../academic/hku/calendar.ts'

export type CalendarEntry = {
  id: string
  title: string
  kind: 'class' | 'exam' | 'assignment'
  date: string
  start: string
  end: string
  weeklyUntil: string
  done: boolean
}

const dayMilliseconds = 86_400_000

export function dateValue(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Enter a valid date.')
  const value = Date.parse(`${date}T00:00:00Z`)
  if (!Number.isFinite(value) || new Date(value).toISOString().slice(0, 10) !== date) throw new Error('Enter a valid date.')
  return value
}

export function addDays(date: string, days: number) {
  return new Date(dateValue(date) + days * dayMilliseconds).toISOString().slice(0, 10)
}

export function todayInHongKong(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Hong_Kong', dateStyle: 'short' }).formatToParts(now)
  const year = parts.find(({ type }) => type === 'year')?.value
  const month = parts.find(({ type }) => type === 'month')?.value
  const day = parts.find(({ type }) => type === 'day')?.value
  return `${year}-${month?.padStart(2, '0')}-${day?.padStart(2, '0')}`
}

export function mondayOf(date: string) {
  return addDays(date, -((new Date(dateValue(date)).getUTCDay() + 6) % 7))
}

export function formatDay(date: string) {
  return new Intl.DateTimeFormat('en-HK', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(dateValue(date))
}

const validTime = (time: string) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)

export function validateEvent(event: CalendarEntry) {
  dateValue(event.date)
  if (!event.title.trim() || event.title.length > 120 || !['class', 'exam', 'assignment'].includes(event.kind)) {
    throw new Error('Enter a title and event type.')
  }
  if (event.kind !== 'assignment' && (!validTime(event.start) || !validTime(event.end) || event.end <= event.start)) {
    throw new Error('Enter a start time and a later end time on the same date.')
  }
  if (event.kind === 'assignment' && ((event.start && !validTime(event.start)) || event.end)) {
    throw new Error('An assignment may have a due time, with no end time.')
  }
  if (event.weeklyUntil && (event.kind !== 'class' || dateValue(event.weeklyUntil) < dateValue(event.date))) {
    throw new Error('Weekly recurrence requires a class and an end date on or after the first class.')
  }
  return event
}

const officialLabels = {
  'teaching-start': 'Teaching begins',
  'teaching-end': 'Teaching ends',
  'course-selection': 'Course selection',
  'add-drop': 'Add/drop',
  reading: 'Reading period',
  revision: 'Revision period',
  assessment: 'Assessment period',
  'summer-teaching-and-assessment': 'Summer teaching and assessment',
}

export function agenda(entries: readonly CalendarEntry[], first: string) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(first, index)
    const personal = entries.filter((event) => event.date === date ||
      (event.weeklyUntil && event.date < date && event.weeklyUntil >= date &&
        (dateValue(date) - dateValue(event.date)) % (7 * dayMilliseconds) === 0))
      .sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title))
    const conflicts = personal.flatMap((event, index) => event.end ? personal.slice(index + 1)
      .filter((other) => other.end && event.start < other.end && other.start < event.end)
      .map((other) => [event.title, other.title]) : [])
    const official = hkuAcademicCalendar.dates.flatMap((item) => {
      const firstDate = item.timing.kind === 'all-day' ? item.timing.firstDate : item.timing.startsAt.slice(0, 10)
      const lastDate = item.timing.kind === 'all-day' ? item.timing.lastDateInclusive : item.timing.closesAt.slice(0, 10)
      if (date < firstDate || date > lastDate) return []
      return [{ title: officialLabels[item.kind], audience: item.audience.replaceAll('-', ' '),
        advisory: item.subjectToFacultyConfirmation || item.timing.kind === 'window' }]
    })
    return { date, personal, official, conflicts }
  })
}
