import { useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, CircleAlert } from 'lucide-react'
import { calculateHkuGpa } from '../academic/hku/gpa.ts'
import { evaluateHkuDegree } from '../academic/hku/degree-progress.ts'
import { hkuAcademicCalendar } from '../academic/hku/calendar.ts'
import { hkuSources } from '../academic/hku/curriculum-2025-26.ts'
import { addDays, agenda, formatDay, mondayOf, todayInHongKong, validateEvent } from './calendar.ts'
import type { CalendarEntry } from './calendar.ts'
import { accountsEnabled } from './supabase.ts'
import { termLabel } from './model.ts'
import type { PlannerData } from './model.ts'

const labels = { class: 'Class', exam: 'Exam', assignment: 'Assignment' }

export function OverviewPage({ data, sample, openSample }: { data: PlannerData; sample: boolean; openSample: () => void }) {
  const days = agenda(data.events, sample ? '2027-01-18' : todayInHongKong())
  const degree = evaluateHkuDegree(data.courses).recorded
  const gpa = calculateHkuGpa(data.courses).recorded
  const term = gpa.semesters.find((semester) => semester.termId === data.activeTerm)
  const upcoming = days.flatMap((day) => day.personal.filter((event) => !event.done).map((event) => ({ ...event, occurrence: day.date })))
  const assignments = upcoming.filter((event) => event.kind === 'assignment').length
  const clashes = days.reduce((sum, day) => sum + day.conflicts.length, 0)
  const nextRequirement = degree.requirements.find((requirement) => requirement.status !== 'satisfied')
  return <>
    {!data.courses.length && !data.events.length ? <section className="welcome" aria-labelledby="welcome-title">
      <div><h2 id="welcome-title">Plan your next semester</h2><p>Compare course choices, check degree requirements and see how your projected GPA changes.</p>
        <div className="actions"><button className="button" onClick={openSample}>Try a sample plan <ArrowRight size={17} aria-hidden="true" /></button>
          <a className="button" href={accountsEnabled ? "#/settings" : "#/courses"}>{accountsEnabled ? "Create my plan" : "Open my course record"}</a></div></div>
      <div className="welcome-art" aria-hidden="true"><CalendarDays size={80} strokeWidth={0.85} /></div>
    </section> : <div className="metric-grid">
      <section className="panel"><h2>Semester GPA</h2><div className="metric">{term?.gpa?.toFixed(2) ?? '—'}</div><p className="muted">{termLabel(data.activeTerm)}</p></section>
      <section className="panel"><h2>Cumulative GPA</h2><div className="metric">{gpa.cumulative.gpa?.toFixed(2) ?? '—'}</div><a href="#/grades">Open grade history</a></section>
      <section className="panel"><h2>Degree credits</h2><div className="metric">{degree.appliedCredits}<span> / {degree.targetCredits}</span></div>
        <progress aria-label="Applied degree credits" value={degree.appliedCredits} max={degree.targetCredits} /><a href="#/plan">Continue planning</a></section>
    </div>}
    <div className="overview-grid">
      <section className="panel"><div className="section-bar"><h2>This week</h2><a href="#/calendar">Open calendar</a></div>
        {upcoming.length ? <ol className="record-list">{upcoming.slice(0, 5).map((event) => <li key={`${event.id}-${event.occurrence}`}><strong>{event.title}</strong><p className="muted">{formatDay(event.occurrence)} · {labels[event.kind]}{event.start ? ` · ${event.start}` : ''}</p></li>)}</ol> :
          <p className="muted">No upcoming classes, exams or unfinished assignments.</p>}
      </section>
      <section className="panel"><h2>Weekly workload</h2><p>{upcoming.length} commitments · {assignments} assignment {assignments === 1 ? 'deadline' : 'deadlines'}</p>
        {assignments > 1 && <p>Check the assignment dates together before planning your study time.</p>}
        {clashes > 0 && <p className="error">{clashes} overlapping {clashes === 1 ? 'pair' : 'pairs'} on your timetable.</p>}
        {data.courses.length > 0 && nextRequirement && <p className="muted">Next requirement to review · {nextRequirement.requirementId.replaceAll('-', ' ')}</p>}
        <p className="muted">Study sessions and goal progress will appear when study tracking is available.</p>
      </section>
    </div>
  </>
}

export function CalendarPage({ data, sample, update }: { data: PlannerData; sample: boolean; update: (data: PlannerData) => void }) {
  const [week, setWeek] = useState(() => mondayOf(sample ? '2027-01-18' : todayInHongKong()))
  const [editing, setEditing] = useState<CalendarEntry>()
  const [kind, setKind] = useState<CalendarEntry['kind']>('class')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const days = agenda(data.events, week)
  const hasSourceDates = hkuAcademicCalendar.dates.some((item) => {
    const year = Number(item.academicYear.slice(0, 4))
    return week >= `${year}-08-01` && week <= `${year + 1}-08-31`
  })

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const field = (name: string) => String(form.get(name) ?? '').trim()
    try {
      const next = validateEvent({ id: editing?.id ?? crypto.randomUUID(), kind, title: field('title'), date: field('date'),
        start: field('start'), end: field('end'), weeklyUntil: field('weeklyUntil'), done: editing?.done ?? false })
      update({ ...data, events: editing ? data.events.map((item) => item.id === editing.id ? next : item) : [...data.events, next] })
      setWeek(mondayOf(next.date))
      setMessage('Calendar entry saved.')
      setEditing(undefined)
      event.currentTarget.reset()
      setError('')
    } catch (problem) { setError(problem instanceof Error ? problem.message : 'Could not save the entry.') }
  }

  return <div className="stack">
    <section className="panel">
      <div className="section-bar"><h2>{formatDay(week)} – {formatDay(addDays(week, 6))}</h2>
        <div className="actions">
          <button className="secondary" aria-label="Previous week" onClick={() => setWeek(addDays(week, -7))}><ChevronLeft size={18} aria-hidden="true" /></button>
          <button className="secondary" onClick={() => setWeek(mondayOf(sample ? '2027-01-18' : todayInHongKong()))}>{sample ? 'Sample week' : 'This week'}</button>
          <button className="secondary" aria-label="Next week" onClick={() => setWeek(addDays(week, 7))}><ChevronRight size={18} aria-hidden="true" /></button>
        </div>
      </div>
      <p className="muted">Hong Kong time · {hasSourceDates ? <a href={hkuSources.dates.url}>Official academic dates and eligibility</a> : 'Official dates are available for 2025–26 and 2026–27.'}</p>
      <p role="status">{message}</p>
      <ol className="week-grid">{days.map((day) => <li key={day.date}>
        <h3>{formatDay(day.date)}</h3>
        {day.personal.map((item) => <details key={item.id} className="event">
          <summary><strong>{item.title}</strong><span>{labels[item.kind]} {item.start}{item.end ? `–${item.end}` : ''}{item.done ? ' · Done' : ''}</span></summary>
          <div className="event-actions"><button className="secondary" onClick={() => { setEditing(item); setKind(item.kind) }}>Edit</button>
            {item.kind === 'assignment' && <button className="secondary" onClick={() => update({ ...data, events: data.events.map((entry) => entry.id === item.id ? { ...entry, done: !entry.done } : entry) })}>{item.done ? 'Reopen' : 'Complete'}</button>}
            <button className="secondary" onClick={() => { update({ ...data, events: data.events.filter((entry) => entry.id !== item.id) }); if (editing?.id === item.id) setEditing(undefined) }}>Remove</button>
          </div>
        </details>)}
        {day.official.map((item) => <p className="official" key={`${item.title}-${item.audience}`}><strong>{item.title}</strong>
          <span>HKU · {item.audience}{item.advisory ? ' · Confirm details' : ''}</span></p>)}
        {day.conflicts.map(([a, b], index) => <p className="clash" key={`${index}-${a}-${b}`}><CircleAlert size={14} aria-hidden="true" />Overlap · {a} / {b}</p>)}
        {!day.personal.length && !day.official.length && <p className="muted">No events</p>}
      </li>)}</ol>
    </section>
    <section className="panel"><h2>{editing ? 'Edit calendar entry' : 'Add a calendar entry'}</h2>
      <form key={editing?.id ?? 'new'} className="form-grid" onSubmit={save}>
        <label>Event title<input name="title" required maxLength={120} defaultValue={editing?.title} /></label>
        <label>Event type<select name="kind" value={kind} onChange={(event) => setKind(event.target.value as CalendarEntry['kind'])}>
          <option value="class">Class</option><option value="exam">Exam</option><option value="assignment">Assignment</option>
        </select></label>
        <label>Date<input name="date" type="date" required defaultValue={editing?.date ?? week} /></label>
        <label>{kind === 'assignment' ? 'Due time' : 'Start time'}<input name="start" type="time" required={kind !== 'assignment'} defaultValue={editing?.start} /></label>
        {kind !== 'assignment' && <label>End time<input name="end" type="time" required defaultValue={editing?.end} /></label>}
        {kind === 'class' && <label>Repeat weekly until<input name="weeklyUntil" type="date" defaultValue={editing?.weeklyUntil} /></label>}
        {error && <p className="error full-row" role="alert">{error}</p>}
        <div className="actions full-row"><button className="button" type="submit">Save event</button>
          {editing && <button className="secondary" type="button" onClick={() => setEditing(undefined)}>Cancel</button>}</div>
      </form>
    </section>
  </div>
}
