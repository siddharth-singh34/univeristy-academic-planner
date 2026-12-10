import { useState } from 'react'
import type { FormEvent } from 'react'
import type { StudentAttempt } from '../academic/schema.ts'
import type { PlannedCourse } from '../academic/hku/academic-record.ts'
import { courseCode } from '../academic/hku/academic-record.ts'
import { hkuGradingPolicy, hkuSources, hkuStarterCatalogue } from '../academic/hku/curriculum-2025-26.ts'
import { calculateHkuGpa } from '../academic/hku/gpa.ts'
import { checkHkuPlannedCourses } from '../academic/hku/course-checks.ts'
import { evaluateHkuDegree } from '../academic/hku/degree-progress.ts'
import { gradeLabel, starterTerms, termLabel, verifyPlanner } from './model.ts'
import type { CourseRecord, PlannerData, Scenario } from './model.ts'

const grades = Object.keys(hkuGradingPolicy.letterPointsTenths)
const catalogue: Readonly<Record<string, number>> = hkuStarterCatalogue.creditsByCode
const areas = ['CCST', 'CCHU', 'CCGL', 'CCCH', 'CCAI']
type UpdatePlanner = (data: PlannerData) => void

function read(form: FormData, name: string) { return String(form.get(name) ?? '').trim() }
function creditsOf(form: FormData, fallback?: number) {
  const credits = read(form, 'credits')
  if (!credits && fallback === undefined) throw new Error('Enter the course credits.')
  return credits ? Number(credits) : fallback!
}
function resultOf(grade: string): Extract<StudentAttempt['result'], { kind: 'letter-grade' | 'pass-fail' | 'in-progress' }> {
  if (grade === 'pass' || grade === 'fail') return { kind: 'pass-fail', passed: grade === 'pass' }
  return grade ? { kind: 'letter-grade', grade } : { kind: 'in-progress' }
}
function resultValue(result: StudentAttempt['result']) {
  return result.kind === 'letter-grade' ? result.grade : result.kind === 'pass-fail' ? result.passed ? 'pass' : 'fail' : ''
}
function courseCategory(form: FormData): StudentAttempt['degreeCategory'] {
  const category = read(form, 'category')
  if (category === 'free-elective' || category === 'disciplinary-elective') return { kind: category }
  if (areas.includes(category)) return { kind: 'common-core', area: category, microcredential: Number(read(form, 'credits')) === 3 }
}
function TimetableTerms() {
  return <datalist id="term-options">{starterTerms.map((term) => <option key={term} value={term}>{termLabel(term)}</option>)}</datalist>
}
function GradeInput({ defaultValue, projected = false }: { defaultValue?: string; projected?: boolean }) {
  return <label>{projected ? 'Projected grade' : 'Recorded grade'}<select name="grade" defaultValue={defaultValue ?? ''}>
    <option value="">{projected ? 'No assumption' : 'In progress'}</option>
    {grades.map((grade) => <option key={grade}>{grade}</option>)}
    <option value="pass">Pass</option><option value="fail">Fail (pass/fail)</option>
  </select></label>
}

export function CoursesPage({ data, update }: { data: PlannerData; update: UpdatePlanner }) {
  const [editing, setEditing] = useState<CourseRecord>()
  const [term, setTerm] = useState(data.activeTerm)
  const [archived, setArchived] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const terms = [...new Set([...starterTerms, ...data.courses.map((course) => course.termId), term])].sort()
  const courses = data.courses.filter((course) => (term === 'all' || course.termId === term) && (archived || !course.archived))

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const source = event.currentTarget
    const form = new FormData(source)
    const award = editing?.result.kind === 'transfer-credit' || editing?.result.kind === 'advanced-standing' ? editing.result : undefined
    try {
      const next: CourseRecord = {
        id: editing?.id ?? crypto.randomUUID(),
        courseCode: courseCode(read(form, 'code')),
        title: read(form, 'title'), instructor: read(form, 'instructor'), credits: creditsOf(form),
        termId: read(form, 'term'), result: award ?? resultOf(read(form, 'grade')), degreeCategory: courseCategory(form),
        archived: editing?.archived ?? false,
      }
      update(verifyPlanner({ ...data, courses: editing
        ? data.courses.map((course) => course.id === editing.id ? next : course) : [...data.courses, next] }))
      setTerm(next.termId)
      setEditing(undefined)
      source.reset()
      setMessage(`${next.courseCode} saved.`)
      setError('')
    } catch (problem) { setError(problem instanceof Error ? problem.message : 'Could not save the course.') }
  }

  return <div className="two-panel">
    <section className="panel">
      <div className="section-bar"><h2>Academic record</h2>
        <label>History filter<select value={term} onChange={(event) => setTerm(event.target.value)}>
          <option value="all">All semesters</option>{terms.filter((item) => item !== 'all').map((item) => <option key={item} value={item}>{termLabel(item)}</option>)}
        </select></label>
      </div>
      <label className="inline-control"><input type="checkbox" checked={archived} onChange={(event) => setArchived(event.target.checked)} /> Show archived courses</label>
      <p className="muted" role="status">{message}</p>
      {courses.length ? <ul className="record-list">{courses.map((course) => <li key={course.id}>
        <details><summary><strong>{course.courseCode}</strong> {course.title} <span className="muted">{course.credits} cr · {gradeLabel(course.result)}{course.archived ? ' · Archived' : ''}</span></summary>
          <p>{termLabel(course.termId)}{course.instructor ? ` · ${course.instructor}` : ''}</p>
          <p className="muted">{course.degreeCategory?.kind === 'common-core' ? `Common Core · ${course.degreeCategory.area}` : course.degreeCategory?.kind.replace('-', ' ') ?? 'Programme rules determine credit allocation.'}</p>
          <div className="actions">
            <button className="secondary" onClick={() => setEditing(course)}>Edit {course.courseCode}</button>
            <button className="secondary" onClick={() => {
              update({ ...data, courses: data.courses.map((entry) => entry.id === course.id ? { ...entry, archived: !entry.archived } : entry) })
              setMessage(course.archived ? 'Course restored.' : 'Course archived. Its grade still counts in history.')
            }}>{course.archived ? 'Restore' : 'Archive'}</button>
            <button className="secondary" onClick={() => {
              if (!window.confirm(`Delete the ${course.courseCode} attempt?`)) return
              update({ ...data, courses: data.courses.filter((entry) => entry.id !== course.id) })
              if (editing?.id === course.id) setEditing(undefined)
              setMessage('Course removed from the record.')
            }}>Delete</button>
          </div>
        </details>
      </li>)}</ul> : <p className="muted">No courses in this view. Add a course or choose another semester.</p>}
    </section>
    <section className="panel">
      <h2>{editing ? 'Edit course' : 'Add course'}</h2>
      <form key={editing?.id ?? data.activeTerm} className="form-grid" onSubmit={submit}>
        <TimetableTerms />
        <label>Course code<input name="code" required maxLength={24} defaultValue={editing?.courseCode} placeholder="COMP2119" /></label>
        <label>Course title<input name="title" maxLength={120} defaultValue={editing?.title} /></label>
        <label>Semester<input name="term" list="term-options" required pattern="[0-9]{4}-[0-9]{2}-(s1|s2|summer)" defaultValue={editing?.termId ?? data.activeTerm} /></label>
        <label>Credits<input name="credits" type="number" min="0" max="240" step="0.001" required defaultValue={editing?.credits ?? 6} /></label>
        <label>Instructor<input name="instructor" maxLength={120} defaultValue={editing?.instructor} /></label>
        {editing?.result.kind === 'transfer-credit' || editing?.result.kind === 'advanced-standing' ?
          <p className="muted">{gradeLabel(editing.result)} · recorded award</p> :
          <GradeInput defaultValue={editing ? resultValue(editing.result) : undefined} />}
        <label className="full-row">Confirmed elective classification<select name="category" defaultValue={editing?.degreeCategory?.kind === 'common-core' ? editing.degreeCategory.area : editing?.degreeCategory?.kind ?? ''}>
          <option value="">Use programme rules</option><option value="free-elective">Free elective</option><option value="disciplinary-elective">Disciplinary elective</option>
          {areas.map((area) => <option key={area} value={area}>Common Core · {area}</option>)}
        </select></label>
        {error && <p className="error full-row" role="alert">{error}</p>}
        <div className="actions full-row"><button className="button" type="submit">Save course</button>
          {editing && <button className="secondary" type="button" onClick={() => { setEditing(undefined); setError('') }}>Cancel</button>}
        </div>
      </form>
    </section>
  </div>
}

function gpaNumber(value: number | null) { return value === null ? '—' : value.toFixed(2) }

function PlanColumn({ scenario, data, replace, duplicate }: { scenario: Scenario; data: PlannerData; replace: (scenario: Scenario) => void; duplicate: () => void }) {
  const [error, setError] = useState('')
  const courses = checkHkuPlannedCourses(data.courses, scenario.courses)
  const byTerm = [...new Set(scenario.courses.map((course) => course.termId))].sort()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    try {
      const code = courseCode(read(form, 'code'))
      const grade = resultOf(read(form, 'grade'))
      const item: PlannedCourse = { courseCode: code, termId: read(form, 'term'),
        credits: creditsOf(form, Object.hasOwn(catalogue, code) ? catalogue[code] : undefined),
        expectedResult: grade.kind === 'in-progress' ? undefined : grade }
      replace({ ...scenario, courses: [...scenario.courses, item] })
      event.currentTarget.reset()
      setError('')
    } catch (problem) { setError(problem instanceof Error ? problem.message : 'Could not update the plan.') }
  }
  return <section className="panel">
    <div className="section-bar"><h2>{scenario.name}</h2><button className="secondary" onClick={duplicate}>Duplicate plan</button></div>
    {!byTerm.length && <p className="muted">Add a course to see the effect on this plan.</p>}
    <ol className="term-timeline">{byTerm.map((term) => <li key={term}><h3>{termLabel(term)}</h3>
      <ul className="record-list">{courses.filter((course) => course.termId === term).map((course) => <li key={course.courseCode}>
        <details><summary>{course.courseCode} <span className="muted">{course.checks.some((rule) => rule.status === 'not-met') ? 'Conflict' :
          course.checks.some((rule) => rule.status === 'needs-confirmation') ? 'Needs confirmation' : 'Checks satisfied'}</span></summary>
          <ul>{course.checks.map((rule) => <li key={`${rule.kind}-${rule.evidence?.locator ?? ''}-${rule.courseCodes.join()}`}>
            {rule.reason} {rule.evidence && <a href={hkuSources[rule.evidence.sourceId].url}>{rule.evidence.locator}</a>}
          </li>)}</ul>
        </details>
        <button className="secondary" onClick={() => replace({ ...scenario, courses: scenario.courses.filter((item) => item.courseCode !== course.courseCode || item.termId !== term) })}>Remove {course.courseCode}</button>
      </li>)}</ul>
    </li>)}</ol>
    <form className="form-grid" onSubmit={submit}>
      <label>Planned course code<input name="code" required maxLength={24} placeholder="COMP3234" /></label>
      <label>Planned semester<input name="term" required pattern="[0-9]{4}-[0-9]{2}-(s1|s2|summer)" defaultValue={data.activeTerm} /></label>
      <label>Planned credits<input name="credits" type="number" min="0" max="240" step="0.001" placeholder="Optional for known courses" /></label>
      <GradeInput projected />
      {error && <p className="error full-row" role="alert">{error}</p>}
      <button className="button" type="submit">Add to plan</button>
    </form>
  </section>
}

export function PlanPage({ data, update }: { data: PlannerData; update: UpdatePlanner }) {
  const [leftId, setLeftId] = useState(data.plans[0]?.id ?? '')
  const [rightId, setRightId] = useState(data.plans[1]?.id ?? '')
  const [changesOnly, setChangesOnly] = useState(false)
  const left = data.plans.find((item) => item.id === leftId) ?? data.plans[0]
  const right = data.plans.find((item) => item.id === rightId && item.id !== left?.id) ?? data.plans.find((item) => item.id !== left?.id)
  if (!left) return <p>No semester plans yet.</p>

  const leftDegree = evaluateHkuDegree(data.courses, { plan: left.courses }).projected
  const rightDegree = right ? evaluateHkuDegree(data.courses, { plan: right.courses }).projected : null
  const leftGpa = calculateHkuGpa(data.courses, left.courses).projected?.cumulative.gpa ?? null
  const rightGpa = right ? calculateHkuGpa(data.courses, right.courses).projected?.cumulative.gpa ?? null : null
  const replace = (scenario: Scenario) => update(verifyPlanner({ ...data, plans: data.plans.map((entry) => entry.id === scenario.id ? scenario : entry) }))
  const duplicate = (scenario: Scenario) => {
    const copy = { ...scenario, id: crypto.randomUUID(), name: `${scenario.name} copy`, courses: scenario.courses.map((course) => ({ ...course })) }
    update({ ...data, plans: [...data.plans, copy] })
    setRightId(copy.id)
  }

  return <div className="stack">
    <div className="compare-picker">
      <label>Current plan<select value={left.id} onChange={(event) => setLeftId(event.target.value)}>{data.plans.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
      {right && <label>Alternative plan<select value={right.id} onChange={(event) => setRightId(event.target.value)}>{data.plans.filter((item) => item.id !== left.id).map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>}
    </div>
    <div className="overview-grid flat"><PlanColumn key={left.id} scenario={left} data={data} replace={replace} duplicate={() => duplicate(left)} />
      {right && <PlanColumn key={right.id} scenario={right} data={data} replace={replace} duplicate={() => duplicate(right)} />}</div>
    <section className="panel">
      <div className="section-bar"><h2>Requirement comparison</h2>{right && <label className="inline-control"><input type="checkbox" checked={changesOnly} onChange={(event) => setChangesOnly(event.target.checked)} />Changes only</label>}</div>
      <div className="comparison-row"><strong>Projected cumulative GPA</strong><span>{left.name} · {gpaNumber(leftGpa)}</span>{right && <span>{right.name} · {gpaNumber(rightGpa)}</span>}</div>
      {leftDegree?.requirements.map((first) => {
        const second = rightDegree?.requirements.find((item) => item.requirementId === first.requirementId)
        const summarize = (row: typeof first) => `${row.appliedCredits}/${row.targetCredits} cr · ${row.allocations.map((item) => item.courseCode).join(', ') || row.status.replace('-', ' ')}`
        if (changesOnly && second && summarize(first) === summarize(second)) return null
        return <details key={first.requirementId} className="comparison-item">
          <summary className="comparison-row"><strong className="capitalize">{first.requirementId.replaceAll('-', ' ')}</strong>
            <span>{left.name} · {summarize(first)}</span>{second && right && <span>{right.name} · {summarize(second)}</span>}
          </summary>
          <p>HKU BEng(CompSc), 2025–26 entry. {first.reason} {second?.reason !== first.reason && second?.reason}
            {' '}<a href={hkuSources[first.evidence.sourceId].url}>{first.evidence.locator}</a></p>
        </details>
      })}
    </section>
  </div>
}

export function GradesPage({ data }: { data: PlannerData }) {
  const [selected, setSelected] = useState('')
  const scenario = data.plans.find((item) => item.id === selected)
  const result = calculateHkuGpa(data.courses, scenario?.courses)
  return <section className="panel">
    <h2>GPA summary</h2>
    <div className="comparison-row"><strong>Cumulative GPA</strong><span>Recorded · {gpaNumber(result.recorded.cumulative.gpa)}</span>
      {result.projected && <span>Projected · {gpaNumber(result.projected.cumulative.gpa)} ({result.projected.cumulative.missingGradeCredits} credits without grades)</span>}</div>
    <label>Compare with a plan<select value={selected} onChange={(event) => setSelected(event.target.value)}><option value="">Recorded grades only</option>
      {data.plans.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    {!data.courses.length && <p className="muted">Add recorded grades to calculate GPA.</p>}
    {result.recorded.semesters.map((term) => <div className="comparison-row" key={term.termId}><strong>{termLabel(term.termId)}</strong><span>{gpaNumber(term.gpa)} · {term.includedCredits} GPA credits</span></div>)}
    {!!data.courses.length && <details><summary>Included and excluded grades</summary><ul>{result.recorded.contributions.map((entry) =>
      <li key={entry.id}>{entry.courseCode} · {termLabel(entry.termId)} · {entry.reason.replaceAll('-', ' ')}</li>)}</ul></details>}
    <a href={hkuSources.assessment.url}>HKU assessment policy</a>
  </section>
}
