import { downloadPlannerExport } from './export.ts'
import { accountProvider, accountsEnabled, plannerClient } from './supabase.ts'
import { usePrivatePlanner } from './use-private-planner.ts'
import { CalendarPage, OverviewPage } from './calendar-pages.tsx'
import { CoursesPage, GradesPage, PlanPage } from './academic-pages.tsx'
import { emptyPlanner, samplePlanner, starterTerms, termLabel } from './model.ts'
import { useEffect, useRef, useState } from 'react'
import { BookOpen, CalendarDays, ChartNoAxesColumn, ChevronDown, GraduationCap, LayoutGrid, Map, Settings2 } from 'lucide-react'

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
  const [deleting, setDeleting] = useState(false)
  const [deletionMessage, setDeletionMessage] = useState('')
  const [personalData, setPersonalData] = useState(emptyPlanner)
  const [sampleData, setSampleData] = useState(samplePlanner)
  const privatePlanner = usePrivatePlanner()
  const privateMode = !sample && !!privatePlanner.owner
  const data = sample ? sampleData : privateMode ? privatePlanner.data ?? personalData : personalData
  const setData = sample ? setSampleData : privateMode ? privatePlanner.update : setPersonalData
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

  async function deleteAccount() {
    if (deleting || !privateMode || !window.confirm('Permanently delete your account and all saved planner data?')) return
    setDeleting(true)
    setDeletionMessage('')
    try {
      const client = await plannerClient()
      const { error } = await client.functions.invoke('delete-planner-account', { body: { confirmation: 'DELETE' } })
      if (error) {
        setDeletionMessage(error.context?.status === 403 ? 'Sign out and sign in again before deleting your account.' :
          'Account deletion could not be confirmed. Check the connection and try again.')
        return
      }
      await privatePlanner.signOut()
      setDeletionMessage('Account and saved planner records deleted.')
    } catch { setDeletionMessage('Account deletion could not be confirmed.') }
    finally { setDeleting(false) }
  }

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
        <span className="mode">{sample ? 'Sample plan' : privateMode ? 'Private account' : 'Session only'}</span>
      </header>
      <main id="main" className="content" ref={main} tabIndex={-1}>
        <div className="page-heading"><h1>{current?.label}</h1></div>
        {privateMode && <section className="panel account-banner">
          {privatePlanner.ready ? <div className="actions">
            <button className="button" disabled={!privatePlanner.draft || privatePlanner.saving || privatePlanner.stale}
              onClick={() => void privatePlanner.save()}>{privatePlanner.saving ? 'Saving…' : 'Save changes'}</button>
            {privatePlanner.stale && <button className="secondary" onClick={() => {
              if (window.confirm('Discard this draft and reload the saved plan?')) privatePlanner.reloadSaved()
            }}>Reload saved copy</button>}
          </div> : <div className="actions"><p>Loading private academic data.</p>
            <button className="secondary" onClick={privatePlanner.reloadSaved}>Retry load</button></div>}
          <p role="status">{privatePlanner.stale ? 'The saved plan changed on another device. Your local draft is available until you reload.' : privatePlanner.message || (privatePlanner.draft ? 'Unsaved changes' : '')}</p>
        </section>}
        {(!privateMode || privatePlanner.ready) && page === 'overview' && <OverviewPage data={data} sample={sample} openSample={openSample} />}
        {page === 'settings' && <section className="panel narrow"><h2>Appearance</h2>
          <label>Theme <select value={theme} onChange={(event) => setTheme(event.target.value as Theme)}>
            <option value="system">Follow system</option><option value="light">Light</option><option value="dark">Dark</option>
          </select></label>
        </section>}
        {page === 'settings' && <section className="panel narrow"><h2>Private account</h2>
          {privatePlanner.owner ? <button className="secondary" onClick={() => {
            if (!privatePlanner.draft || window.confirm('Sign out and discard your unsaved draft?')) void privatePlanner.signOut()
          }}>Sign out</button> : accountsEnabled ? <button className="button" disabled={privatePlanner.authLoading}
            onClick={() => void privatePlanner.signIn()}>Sign in with {accountProvider === 'github' ? 'GitHub' : 'Google'}</button> :
            <p className="muted">Private accounts are unavailable in this preview. Session edits clear on reload.</p>}
          {!privateMode && <p role="status">{privatePlanner.message}</p>}
        </section>}
        {page === 'settings' && <section className="panel narrow"><h2>Data and privacy</h2>
          <p className="muted">{privateMode
            ? 'Saved academic records belong to your account. An export includes the current workspace, including unsaved edits.'
            : 'Sample and session records stay in this tab and clear when you reload.'}</p>
          {(!privateMode || privatePlanner.ready) && <button className="secondary"
            onClick={() => downloadPlannerExport(data, sample ? 'sample' : privateMode ? 'private' : 'session')}>Export planner data</button>}
          {privateMode && <button className="secondary" disabled={deleting || privatePlanner.saving}
            onClick={() => void deleteAccount()}>{deleting ? 'Deleting…' : 'Delete account'}</button>}
          <p role="status">{deletionMessage}</p>
          <p className="muted">The planner is independent of HKU. Use your app sign-in to access saved records.</p>
        </section>}
        {(!privateMode || privatePlanner.ready) && page === 'settings' && <section className="panel narrow"><h2>Academic semester</h2>
          <label>Active semester<select value={data.activeTerm} onChange={(event) => setData({ ...data, activeTerm: event.target.value })}>
            {starterTerms.map((term) => <option key={term} value={term}>{termLabel(term)}</option>)}
          </select></label>
          {sample && <button className="secondary" onClick={() => { setSample(false) }}>Exit sample plan</button>}
        </section>}
        {(!privateMode || privatePlanner.ready) && page === 'plan' && <PlanPage key={sample ? 'sample' : 'personal'} data={data} update={setData} />}
        {(!privateMode || privatePlanner.ready) && page === 'courses' && <CoursesPage data={data} update={setData} />}
        {(!privateMode || privatePlanner.ready) && page === 'grades' && <GradesPage data={data} />}
        {(!privateMode || privatePlanner.ready) && page === 'calendar' && <CalendarPage key={sample ? 'sample' : 'personal'} data={data} sample={sample} update={setData} />}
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
