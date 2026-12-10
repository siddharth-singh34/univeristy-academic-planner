import assert from 'node:assert/strict'
import { test } from 'node:test'
import { accountDeletionHandler } from '../supabase/functions/delete-planner-account/handler.ts'
import { plannerExport } from '../src/planner/export.ts'

test('export includes records and plans without session or auth data', () => {
  const data = { activeTerm: '2026-27-s1', courses: [], plans: [], events: [], unexpectedSession: 'SECRET' }
  const result = JSON.parse(plannerExport(data, 'sample', new Date('2026-12-11T00:00:00Z')))
  assert.equal(result.version, 1)
  assert.equal(result.source, 'sample')
  assert.deepEqual(Object.keys(result.academicRecord), ['activeTerm','courses','plans','events'])
  assert.ok(!JSON.stringify(result).includes('SECRET'))
})

test('deletion requires an allowed origin, confirmed intent and a fresh verified session', async () => {
  const origin = 'https://planner.example'
  const removed = []
  const handler = accountDeletionHandler({
    origins: new Set([origin]),
    authenticate: async (token) => ['fresh','old'].includes(token) ? 'authenticated-owner' : null,
    isRecent: async (token) => token === 'fresh',
    remove: async (id) => { removed.push(id) },
  })
  const post = (token, originHeader = origin, body = '{"confirmation":"DELETE"}') => new Request(origin, {
    method: 'POST', headers: { origin: originHeader, authorization: `Bearer ${token}` }, body,
  })
  assert.equal((await handler(post('fresh', 'https://other.example'))).status, 403)
  assert.equal((await handler(post('fresh', origin, '{"confirmation":"DELETE","owner":"other"}'))).status, 400)
  assert.equal((await handler(post('fake'))).status, 401)
  assert.equal((await handler(post('old'))).status, 403)
  assert.deepEqual(removed, [])
  assert.equal((await handler(post('fresh'))).status, 204)
  assert.deepEqual(removed, ['authenticated-owner'])
})
