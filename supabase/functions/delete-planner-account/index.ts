import { createClient } from 'npm:@supabase/supabase-js@2.120.0'
import { accountDeletionHandler } from './handler.ts'

const url = Deno.env.get('SUPABASE_URL')
const publicKey = Deno.env.get('SUPABASE_ANON_KEY')
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
if (!url || !publicKey || !serviceKey) throw new Error('Supabase project configuration is missing.')
const origins = new Set((Deno.env.get('PLANNER_ALLOWED_ORIGINS') ?? '').split(',').map((value) => value.trim()).filter(Boolean))
const auth = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
const admin = createClient(url, serviceKey, { auth })

Deno.serve(accountDeletionHandler({
  origins,
  async authenticate(token) {
    const { data, error } = await admin.auth.getUser(token)
    return error ? null : data.user.id
  },
  async isRecent(token) {
    const client = createClient(url, publicKey, { auth, global: { headers: { Authorization: `Bearer ${token}` } } })
    const { data, error } = await client.rpc('planner_recent_session')
    if (error) throw new Error('Could not verify session recency.')
    return data === true
  },
  async remove(owner) {
    const { error } = await admin.auth.admin.deleteUser(owner)
    if (error) throw new Error('Could not delete account.')
  },
}))
