import { CoursesPage, GradesPage, PlanPage } from './academic-pages.tsx'
import { emptyPlanner, samplePlanner, starterTerms, termLabel } from './model.ts'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, BookOpen, CalendarDays, ChartNoAxesColumn, ChevronDown, GraduationCap, LayoutGrid, Map, Settings2 } from 'lucide-react'

const pages = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'plan', label: 'Plan', icon: Map },
  { id: 'courses', label: 'Courses', icon: BookOpen },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'grades', label: 'Grades', icon: ChartNoAxesColumn },
  { id: 'settings', label: 'Settings', icon: Settings2 },
] as const

type PageId = (typeof pages)[number]['id']
type Theme = 'system' | 'light' | 'dark'

function currentPage(): PageId {
  return pages.find(({ id }) => window.location.hash === `#/${id}`)?.id ?? 'overview'
}

function savedTheme(): Theme {
  try {
    const setting = window.localStorage.getItem('planner-theme')
    return setting === 'dark' || setting === 'light' ? setting : 'system'
  } catch { return 'system' }
}

export function App() {
  const [page, setPage] = useState(currentPage)
  const [theme, setTheme] = useState(savedTheme)
  const [sample, setSample] = useState(false)
  const [personalData, setPersonalData] = useState(emptyPlanner)
  const [sampleData, setSampleData] = useState(samplePlanner)
  const data = sample ? sampleData : personalData
  const setData = sample ? setSampleData : setPersonalData
  const main = useRef<HTMLElement>(null)
  useEffect(() => {
    function change() {
      setPage(currentPage())
      main.current?.focus()
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { window.localStorage.setItem('planner-theme', theme) } catch { /* Theme remains usable for this session. */ }
  }, [theme])
  const current = pages.find(({ id }) => id === page)
  useEffect(() => { document.title = `${current?.label ?? 'Overview'} · University Academic Planner` }, [current])

  function openSample() {
    setSample(true)
    window.location.hash = '/plan'
  }
  const navLink = ({ id, label, icon: Icon }: (typeof pages)[number]) => (
    <a key={id} className="nav-link" href={`#/${id}`} aria-current={page === id ? 'page' : undefined}>
      <Icon size={18} aria-hidden="true" /><span>{label}</span>
    </a>
  )

  return <div className="app-shell">
    <a className="skip-link" href="#main" onClick={(event) => { event.preventDefault(); main.current?.focus() }}>Skip to content</a>
    <aside className="side">
      <a href="#/overview" className="brand"><span className="brand-mark"><GraduationCap size={23} aria-hidden="true" /></span><span>Academic<br />Planner</span></a>
      <nav className="desktop-nav" aria-label="Main navigation">{pages.map(navLink)}</nav>
      <div className="side-footer">Independent HKU planner</div>
    </aside>
    <div className="workspace">
      <header className="topbar">
        <span>HKU <span className="separator">/</span> BEng Computer Science</span>
        <span className="mode">{sample ? 'Sample plan' : 'Session only'}</span>
      </header>
      <main id="main" className="content" ref={main} tabIndex={-1}>
        {page === 'overview' ? <>
          <div className="page-heading"><h1>Overview</h1></div>
          <section className="welcome" aria-labelledby="welcome-title">
            <div><h2 id="welcome-title">Plan your next semester</h2>
            <p>Compare course choices, check degree requirements and see how your projected GPA changes.</p>
            <div className="actions"><button className="button" onClick={openSample}>Try a sample plan <ArrowRight size={17} aria-hidden="true" /></button>
            <a className="button" href="#/courses">Open my course record</a></div></div>
            <div className="welcome-art" aria-hidden="true"><Map size={80} strokeWidth={0.85} /></div>
          </section>
          <div className="overview-grid">
            <section className="panel"><h2>This week</h2><p className="muted">Upcoming commitments will appear here when you add them.</p><a href="#/calendar">Open calendar</a></section>
            <section className="panel"><h2>Degree progress</h2><p className="muted">Add course records to track completed requirements.</p><a href="#/courses">Open course records</a></section>
          </div>
        </> : <div className="page-heading"><h1>{current?.label}</h1></div>}
        {page === 'settings' && <section className="panel narrow"><h2>Appearance</h2>
          <label>Theme <select value={theme} onChange={(event) => setTheme(event.target.value as Theme)}>
            <option value="system">Follow system</option><option value="light">Light</option><option value="dark">Dark</option>
          </select></label>
        </section>}
        {page === 'settings' && <section className="panel narrow"><h2>Academic semester</h2>
          <label>Active semester<select value={data.activeTerm} onChange={(event) => setData({ ...data, activeTerm: event.target.value })}>
            {starterTerms.map((term) => <option key={term} value={term}>{termLabel(term)}</option>)}
          </select></label>
          {sample && <button className="secondary" onClick={() => { setSample(false) }}>Exit sample plan</button>}
        </section>}
        {page === 'plan' && <PlanPage key={sample ? 'sample' : 'personal'} data={data} update={setData} />}
        {page === 'courses' && <CoursesPage data={data} update={setData} />}
        {page === 'grades' && <GradesPage data={data} />}
        {page === 'calendar' && <section className="panel"><p className="muted">There are no entries to display yet.</p></section>}
      </main>
    </div>
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {pages.filter(({ id }) => id === 'overview' || id === 'plan' || id === 'calendar').map(navLink)}
      <details key={page} className="mobile-more"><summary><ChevronDown size={18} aria-hidden="true" />More</summary>
        <div>{pages.filter(({ id }) => id === 'courses' || id === 'grades' || id === 'settings').map(navLink)}</div>
      </details>
    </nav>
  </div>
}
