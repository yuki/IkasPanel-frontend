export interface NotebookSession {
  data: string
  duration: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function getNotebookSessions(settings: unknown, evaluation: string): NotebookSession[] | null {
  if (!isRecord(settings) || !isRecord(settings.classSessions)) return null
  const value = settings.classSessions[evaluation.toUpperCase()]
  if (!Array.isArray(value)) return null
  const dates = new Set<string>()
  const result: NotebookSession[] = []
  for (const session of value) {
    if (!isRecord(session) || typeof session.data !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(session.data) ||
        typeof session.duration !== 'number' || !Number.isFinite(session.duration) || session.duration <= 0 ||
        dates.has(session.data)) return null
    const date = new Date(`${session.data}T00:00:00Z`)
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== session.data) return null
    dates.add(session.data)
    result.push({ data: session.data, duration: session.duration })
  }
  return result
}
