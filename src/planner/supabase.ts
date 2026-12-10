import type { SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
const provider = import.meta.env.VITE_SUPABASE_PROVIDER
export const accountsEnabled = typeof url === 'string' && /^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url) &&
  typeof key === 'string' && key.startsWith('sb_publishable_')
export const accountProvider = provider === 'github' ? 'github' : 'google'
let promisedClient: Promise<SupabaseClient> | undefined

export function plannerClient() {
  if (!accountsEnabled) throw new Error('Private accounts are unavailable in this deployment.')
  promisedClient ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url, key, { auth: { flowType: 'pkce' } }))
  return promisedClient
}
