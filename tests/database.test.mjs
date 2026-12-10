import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'

export const alice = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
export const bob = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const emptyAccount = 'ffffffff-ffff-4fff-8fff-ffffffffffff'
export const planId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
export const request = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
export const nextRequest = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'

async function createDatabase() {
  const database = new PGlite()
  await database.exec(`
    create role anon;
    create role authenticated;
    create role planner_migrator createrole;
    alter schema public owner to planner_migrator;
    grant create on database postgres to planner_migrator;
    create schema auth;
    create table auth.users (id uuid primary key);
    create table auth.sessions (id uuid primary key, user_id uuid references auth.users on delete cascade, created_at timestamptz not null);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    create function auth.jwt() returns jsonb language sql stable as $$
      select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb)
    $$;
    grant usage on schema auth to authenticated, anon, planner_migrator;
    grant references, trigger on auth.users to planner_migrator;
    grant select on auth.sessions to planner_migrator;
    grant execute on function auth.uid(), auth.jwt() to authenticated, anon;
    insert into auth.users values ('${alice}'), ('${bob}'), ('${emptyAccount}');
  `)
  await database.exec('set role planner_migrator')
  await database.exec(await readFile(new URL('../supabase/migrations/202612110001_planner.sql', import.meta.url), 'utf8'))
  await database.exec(await readFile(new URL('../supabase/migrations/202612110002_account_deletion.sql', import.meta.url), 'utf8'))
  const { rows: [grants] } = await database.query(`
    select pg_has_role(current_user, 'planner_writer', 'set') as can_assume_writer,
      has_schema_privilege('planner_writer', 'auth', 'usage') as can_reach_auth,
      has_schema_privilege('planner_writer', 'public', 'create') as can_create_public
  `)
  assert.deepEqual(grants, { can_assume_writer: false, can_reach_auth: false, can_create_public: false })
  await database.exec('reset role')
  return database
}

async function who(database, role, id = '') {
  await database.exec(`reset role; set role ${role};`)
  await database.query("select set_config('request.jwt.claim.sub', $1, false)", [id])
}

function payload(name) {
  return {
    activeTerm: '2026-27-s2',
    courses: [{ id: '11111111-1111-4111-8111-111111111111', courseCode: 'COMP2119',
      title: 'Synthetic course', instructor: '', archived: false, termId: '2026-27-s1', credits: 6,
      result: { kind: 'letter-grade', grade: 'B' } }],
    plans: [{ id: planId, name, courses: [{ courseCode: 'COMP3278', termId: '2026-27-s2' }] }],
    events: [{ id: '22222222-2222-4222-8222-222222222222', title: 'Synthetic due date', kind: 'assignment',
      date: '2027-01-18', start: '', end: '', weeklyUntil: '', done: false }],
  }
}

const save = async (db, version, id, data) => (await db.query(
  'select public.save_planner($1,$2,$3) as version', [version, id, JSON.stringify(data)])).rows[0].version
const load = async (db) => (await db.query('select public.load_planner() as planner')).rows[0].planner

test('planner mutations enforce owner isolation, atomicity, version and retry semantics', async () => {
  const db = await createDatabase()
  try {
    await who(db, 'anon')
    await assert.rejects(() => load(db), /permission denied/)
    await assert.rejects(() => save(db, 0, request, payload('Anonymous')), /permission denied/)
    await who(db, 'authenticated', alice)
    const first = payload('A plan')
    assert.equal(await save(db, 0, request, first), 1)
    assert.deepEqual(await load(db), { version: 1, data: first })
    assert.equal(await save(db, 0, request, first), 1)
    await assert.rejects(() => save(db, 0, request, payload('Other request body')), /already used/)
    await assert.rejects(() => save(db, 0, nextRequest, payload('Stale revision')), /version conflict/)
    await assert.rejects(() => db.query('update public.plans set name = $1', ['Direct write']), /permission denied/)

    const invalid = payload('Broken payload')
    invalid.events[0].date = '2027-02-31'
    await assert.rejects(() => save(db, 1, nextRequest, invalid), /date/)
    assert.deepEqual(await load(db), { version: 1, data: first })

    await who(db, 'authenticated', bob)
    assert.equal(await load(db), null)
    assert.equal((await db.query('select * from public.course_attempts')).rows.length, 0)
    assert.equal(await save(db, 0, request, payload('B plan')), 1)
    assert.equal((await load(db)).data.plans[0].name, 'B plan')
    await who(db, 'authenticated', alice)
    assert.equal((await load(db)).data.plans[0].name, 'A plan')

    await db.exec('reset role')
    await assert.rejects(() => db.query(
      "insert into public.plan_items (owner_id, plan_id, position, course_code, term_id, details) values ($1,$2,1,'COMP1117','2026-27-s1','{}')",
      [bob, '12345678-1234-4234-8234-123456789abc']), /foreign key/)
  } finally { await db.close() }
})

test('recent authentication, cascade deletion and restored records respect the deletion ledger', async () => {
  const db = await createDatabase()
  let restored
  try {
    await db.query("insert into auth.sessions values ($1,$2,clock_timestamp()), ($3,$2,clock_timestamp() - interval '1 hour')", [request, alice, nextRequest])
    await who(db, 'authenticated', alice)
    await save(db, 0, request, payload('Private A'))
    const session = async (id) => {
      await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ session_id: id })])
      return (await db.query('select public.planner_recent_session() as fresh')).rows[0].fresh
    }
    assert.equal(await session(request), true)
    assert.equal(await session(nextRequest), false)
    await who(db, 'authenticated', bob)
    assert.equal(await session(request), false)
    await save(db, 0, request, payload('Private B'))
    await db.exec('reset role')
    const snapshot = await db.dumpDataDir('gzip')
    await db.query('delete from auth.users where id = $1', [alice])
    await db.query('delete from auth.users where id = $1', [emptyAccount])
    const ledger = (await db.query('select owner_id from planner_private.account_deletions order by owner_id')).rows
    assert.deepEqual(ledger, [{ owner_id: alice }, { owner_id: emptyAccount }])
    assert.equal((await db.query('select count(*)::int as count from public.plans where owner_id = $1', [alice])).rows[0].count, 0)
    await who(db, 'authenticated', alice)
    assert.equal(await load(db), null)
    assert.equal(await session(request), false)
    await assert.rejects(() => save(db, 0, nextRequest, payload('Stale session')), /foreign key/)

    restored = new PGlite({ loadDataDir: snapshot })
    for (const row of ledger) await restored.query('delete from auth.users where id = $1', [row.owner_id])
    assert.equal((await restored.query('select count(*)::int as count from auth.users where id = $1', [emptyAccount])).rows[0].count, 0)
    assert.equal((await restored.query('select count(*)::int as count from auth.sessions where user_id = $1', [alice])).rows[0].count, 0)
    await who(restored, 'authenticated', alice)
    assert.equal(await load(restored), null)
    await who(restored, 'authenticated', bob)
    assert.equal((await load(restored)).data.plans[0].name, 'Private B')
  } finally { await restored?.close(); await db.close() }
})
