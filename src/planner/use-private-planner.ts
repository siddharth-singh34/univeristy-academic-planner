import { useEffect, useRef, useState } from 'react'
import { accountProvider, accountsEnabled, plannerClient } from './supabase.ts'
import { emptyPlanner } from './model.ts'
import type { PlannerData } from './model.ts'

type Snapshot = { owner: string; version: number; data: PlannerData }
type Draft = Snapshot & { requestId: string }

export function usePrivatePlanner() {
  const [owner, setOwner] = useState<string | null>(null)
  const [snapshot, setSnapshot] = useState<Snapshot>()
  const [draft, setDraft] = useState<Draft>()
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [reload, setReload] = useState(0)
  const [authLoading, setAuthLoading] = useState(accountsEnabled)
  const currentOwner = useRef<string | null>(null)
  const savingRef = useRef(false)
  const appliedVersion = useRef(0)

  useEffect(() => {
    if (!accountsEnabled) return
    let active = true
    let unsubscribe: (() => void) | undefined
    void plannerClient().then((client) => {
      if (!active) return
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        const next = session?.user.id ?? null
        if (next !== currentOwner.current) {
          currentOwner.current = next
          appliedVersion.current = 0
          setSnapshot(undefined)
          setDraft(undefined)
          setMessage('')
        }
        setOwner(next)
        setAuthLoading(false)
      })
      unsubscribe = () => data.subscription.unsubscribe()
    }).catch(() => {
      if (active) { setAuthLoading(false); setMessage('Could not open private accounts.') }
    })
    return () => { active = false; unsubscribe?.() }
  }, [])

  useEffect(() => {
    if (!owner) return
    let active = true
    let request = 0
    async function load() {
      if (!owner) return
      const sequence = ++request
      try {
        const client = await plannerClient()
        const { data, error } = await client.rpc('load_planner')
        if (error) throw error
        const { parseSnapshot } = await import('./private-data.ts')
        const saved = parseSnapshot(data)
        if (!active || currentOwner.current !== owner || request !== sequence ||
          (saved?.version ?? 0) < appliedVersion.current) return
        setSnapshot((previous) => {
          if (previous?.owner === owner && previous.version === (saved?.version ?? 0)) return previous
          return { owner, ...(saved ?? { version: 0, data: emptyPlanner() }) }
        })
      } catch {
        if (active && currentOwner.current === owner && request === sequence) {
          setMessage('The saved plan could not be reached. Reconnect and try loading the saved copy again.')
        }
      }
    }
    void load()
    window.addEventListener('focus', load)
    return () => { active = false; window.removeEventListener('focus', load) }
  }, [owner, reload])

  const saved = snapshot?.owner === owner ? snapshot : undefined
  const pending = draft?.owner === owner ? draft : undefined
  const stale = !!(saved && pending && saved.version !== pending.version)

  function update(data: PlannerData) {
    if (!saved) return
    setDraft({ owner: saved.owner, version: pending?.version ?? saved.version, data, requestId: crypto.randomUUID() })
    setMessage('')
  }

  async function save() {
    if (!pending || stale || savingRef.current) return
    savingRef.current = true
    setSaving(true)
    setMessage('')
    try {
      const { parsePlanner } = await import('./private-data.ts')
      const payload = parsePlanner(pending.data)
      const client = await plannerClient()
      const { data, error } = await client.rpc('save_planner', {
        expected_version: pending.version, mutation_id: pending.requestId, payload,
      })
      if (currentOwner.current !== pending.owner) return
      if (error) {
        if (error.code === '40001') {
          setReload((count) => count + 1)
          setMessage('Another device saved changes. Your draft is still here.')
        } else {
          setMessage('Saving failed. Your draft is still here and can be retried.')
        }
        return
      }
      if (!Number.isInteger(data) || data <= pending.version) throw new Error('Invalid saved revision.')
      appliedVersion.current = data
      setSnapshot((current) => current?.owner === pending.owner && current.version > data ? current :
        { owner: pending.owner, version: data, data: payload })
      setDraft((current) => current?.requestId === pending.requestId ? undefined :
        current?.owner === pending.owner ? { ...current, version: data } : current)
      setMessage('Saved to your private account.')
    } catch {
      if (currentOwner.current === pending.owner) setMessage('Saving failed. Check the entries and connection, then retry.')
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  async function signIn() {
    try {
      const client = await plannerClient()
      const { error } = await client.auth.signInWithOAuth({
        provider: accountProvider, options: { redirectTo: `${window.location.origin}/` },
      })
      if (error) throw error
    } catch { setMessage('Could not start sign-in. Try again in a moment.') }
  }

  async function signOut() {
    try {
      const client = await plannerClient()
      const { error } = await client.auth.signOut({ scope: 'local' })
      if (error) throw error
    } catch { setMessage('Could not sign out. Please try again.') }
  }

  return {
    owner, authLoading, ready: !!saved, draft: !!pending, stale, saving,
    data: pending?.data ?? saved?.data, update, save, message, signIn, signOut,
    reloadSaved() { setDraft(undefined); setReload((count) => count + 1); setMessage('') },
  }
}
