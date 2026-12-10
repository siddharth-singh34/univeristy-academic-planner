import assert from 'node:assert/strict'
import test from 'node:test'
import { build } from 'vite'

test('Workers embeds the staging backend only on the designated preview branch', async (t) => {
  const variables = {
    WORKERS_CI: '1',
    WORKERS_CI_BRANCH: 'feat/planner-mvp',
    PLANNER_STAGING_BRANCH: 'feat/planner-mvp',
    PLANNER_STAGING_SUPABASE_URL: 'https://plannerfixture.supabase.co',
    PLANNER_STAGING_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_stage_fixture',
    VITE_SUPABASE_URL: 'https://otherfixture.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_other_fixture',
  }
  for (const [name, value] of Object.entries(variables)) {
    const previous = process.env[name]
    t.after(() => {
      if (previous === undefined) delete process.env[name]
      else process.env[name] = previous
    })
    process.env[name] = value
  }

  const compiledApp = async () => {
    const result = await build({ build: { write: false }, envFile: false, logLevel: 'silent' })
    return result.output.filter((item) => item.type === 'chunk').map((item) => item.code).join('\n')
  }
  const staging = await compiledApp()
  assert.match(staging, /plannerfixture\.supabase\.co/)
  assert.match(staging, /sb_publishable_stage_fixture/)

  process.env.WORKERS_CI_BRANCH = 'feat/other-preview'
  const otherPreview = await compiledApp()
  process.env.WORKERS_CI_BRANCH = 'feat/planner-mvp'
  process.env.PLANNER_STAGING_SUPABASE_PUBLISHABLE_KEY = 'sb_secret_fixture'
  await assert.rejects(compiledApp, /requires a Supabase project URL, publishable key/)
  process.env.PLANNER_STAGING_SUPABASE_PUBLISHABLE_KEY = variables.PLANNER_STAGING_SUPABASE_PUBLISHABLE_KEY
  process.env.WORKERS_CI_BRANCH = 'main'
  process.env.PLANNER_STAGING_BRANCH = 'main'
  const production = await compiledApp()
  for (const bundle of [otherPreview, production]) {
    assert.doesNotMatch(bundle, /plannerfixture\.supabase\.co|sb_publishable_stage_fixture/)
  }
  for (const bundle of [staging, otherPreview, production]) {
    assert.doesNotMatch(bundle, /otherfixture\.supabase\.co|sb_publishable_other_fixture/)
  }
})
