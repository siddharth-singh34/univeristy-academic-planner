import type { PlannerData } from './model.ts'

export function plannerExport(data: PlannerData, source: 'sample' | 'session' | 'private', now = new Date()) {
  return JSON.stringify({
    format: 'university-academic-planner',
    version: 1,
    exportedAt: now.toISOString(),
    source,
    academicRecord: { activeTerm: data.activeTerm, courses: data.courses, plans: data.plans, events: data.events },
  }, null, 2)
}

export function downloadPlannerExport(data: PlannerData, source: 'sample' | 'session' | 'private') {
  const file = new Blob([plannerExport(data, source)], { type: 'application/json' })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = 'academic-planner-backup.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
