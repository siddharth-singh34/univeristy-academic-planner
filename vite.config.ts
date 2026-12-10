import { env } from 'node:process'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const isWorkersBuild = env.WORKERS_CI === '1'
const isStagingBuild =
  isWorkersBuild && Boolean(env.WORKERS_CI_BRANCH) &&
  env.WORKERS_CI_BRANCH !== 'main' && env.WORKERS_CI_BRANCH === env.PLANNER_STAGING_BRANCH
const stageUrl = isStagingBuild ? env.PLANNER_STAGING_SUPABASE_URL ?? '' : ''
const stageKey = isStagingBuild ? env.PLANNER_STAGING_SUPABASE_PUBLISHABLE_KEY ?? '' : ''
const stageProvider = isStagingBuild ? env.PLANNER_STAGING_SUPABASE_PROVIDER ?? 'google' : ''

if (
  (stageUrl || stageKey) &&
  (!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(stageUrl) ||
    !/^sb_publishable_[A-Za-z0-9_-]+$/.test(stageKey) ||
    !['google', 'github'].includes(stageProvider))
) {
  throw new Error('Workers staging requires a Supabase project URL, publishable key, and supported OAuth provider.')
}

export default defineConfig({
  plugins: [react()],
  // Workers build variables are shared by production and previews.
  envPrefix: isWorkersBuild ? [] : undefined,
  define: isWorkersBuild ? {
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(stageUrl),
    'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(stageKey),
    'import.meta.env.VITE_SUPABASE_PROVIDER': JSON.stringify(stageProvider),
  } : undefined,
})
