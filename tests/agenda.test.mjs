import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addDays, agenda, mondayOf, todayInHongKong, validateEvent } from '../src/planner/calendar.ts'

const event = { id: 'demo', kind: 'class', title: 'Sample class', date: '2027-01-18', start: '10:00', end: '11:00', weeklyUntil: '2027-02-01', done: false }

test('weekly events retain boundaries and adjacent classes do not clash', () => {
  const week = agenda([event, { ...event, id: 'near', title: 'Adjacent', start: '11:00', end: '12:00' },
    { ...event, id: 'overlap', title: 'Overlap', start: '10:30', end: '11:00' }], '2027-02-01')
  assert.equal(week[0].personal.length, 3)
  assert.deepEqual(week[0].conflicts, [['Sample class', 'Overlap']])
  assert.equal(agenda([event], '2027-02-08')[0].personal.length, 0)
  assert.ok(week[0].official.some((item) => item.title === 'Add/drop' && item.advisory))
})

test('Hong Kong date conversion and form validation handle boundaries', () => {
  assert.equal(todayInHongKong(new Date('2026-12-31T16:30:00Z')), '2027-01-01')
  assert.equal(mondayOf('2027-01-01'), '2026-12-28')
  assert.equal(addDays('2028-02-28', 1), '2028-02-29')
  assert.throws(() => validateEvent({ ...event, end: '09:50' }), /later end/)
  assert.throws(() => validateEvent({ ...event, date: '2027-02-29' }), /valid date/)
  assert.throws(() => validateEvent({ ...event, weeklyUntil: '2027-01-17' }), /end date/)
})
