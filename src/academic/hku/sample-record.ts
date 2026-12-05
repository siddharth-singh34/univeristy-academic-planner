import type { StudentAttempt } from '../schema'

export const sampleRecord = {
  synthetic: true,
  curriculumId: 'hku-beng-compsc-2025-26',
  attempts: [
    { id: 'sample-1', termId: '2025-26-s1', courseCode: 'COMP1117', credits: 6, result: { kind: 'letter-grade', grade: 'A-' } },
    { id: 'sample-2', termId: '2025-26-s1', courseCode: 'MATH1013', credits: 6, result: { kind: 'letter-grade', grade: 'F' } },
    { id: 'sample-3', termId: '2025-26-s2', courseCode: 'MATH1013', credits: 6, result: { kind: 'letter-grade', grade: 'B' } },
    { id: 'sample-4', termId: '2025-26-s2', courseCode: 'CAES1001', credits: 0, result: { kind: 'pass-fail', passed: true } },
    { id: 'sample-5', termId: '2026-27-s1', courseCode: 'COMP2119', credits: 6, result: { kind: 'in-progress' } },
  ] satisfies readonly StudentAttempt[],
  plans: [
    { name: 'Systems option', courses: [{ termId: '2026-27-s2', courseCode: 'COMP3234' }] },
    { name: 'Database option', courses: [{ termId: '2026-27-s2', courseCode: 'COMP3278' }] },
  ],
} as const
