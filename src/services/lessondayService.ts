import { ApiError, generatedApi } from '@/services/api'
import type { NotebookLessonday } from '@/types/api'

export type LessonEvaluation = 'e1' | 'e2' | 'e3'

export interface LessonFields {
  block: string
  unit: string
  name: string
  plannedActivities: string
  completedActivities: string
  observations: string
}

export interface LessonSnapshot {
  fields: LessonFields
  data: Record<string, unknown>
  etag: string
}

export class LessonConflictError extends Error {}

const fieldNames: (keyof LessonFields)[] = [
  'block', 'unit', 'name', 'plannedActivities', 'completedActivities', 'observations',
]

export function emptyLessonFields(): LessonFields {
  return { block: '', unit: '', name: '', plannedActivities: '', completedActivities: '', observations: '' }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseLesson(item: NotebookLessonday, notebook: string, evaluation: LessonEvaluation): LessonSnapshot {
  const value: unknown = item?.lessonday
  if (!item || item.notebook_id !== notebook || item.evaluation !== evaluation ||
      typeof item.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item.date) ||
      typeof item.etag !== 'string' || !/^"[\x21\x23-\x7e\x80-\xff]*"$/.test(item.etag) ||
      (value !== null && !isRecord(value))) {
    throw new Error('Invalid lesson response or ETag')
  }
  const date = new Date(`${item.date}T00:00:00Z`)
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== item.date) {
    throw new Error('Invalid lesson date')
  }
  const data = value ?? {}
  const fields = emptyLessonFields()
  for (const key of fieldNames) {
    if (data[key] !== undefined && typeof data[key] !== 'string') throw new Error('Invalid lesson field')
    if (typeof data[key] === 'string') fields[key] = data[key]
  }
  return { data, fields, etag: item.etag }
}

export async function loadLessons(notebook: string, evaluation: LessonEvaluation) {
  const response = await generatedApi.api.listNotebookLessondays(notebook, { evaluation })
  if (!Array.isArray(response.data)) throw new Error('Invalid lesson list')
  const snapshots = new Map<string, LessonSnapshot>()
  for (const item of response.data) {
    const snapshot = parseLesson(item, notebook, evaluation)
    if (snapshots.has(item.date)) throw new Error('Duplicate lesson date')
    snapshots.set(item.date, snapshot)
  }
  return snapshots
}

export async function saveLesson(
  notebook: string,
  evaluation: LessonEvaluation,
  date: string,
  snapshot: LessonSnapshot | undefined,
  fields: LessonFields,
): Promise<LessonSnapshot> {
  const lessonday = { ...snapshot?.data, ...fields }
  try {
    const response = await generatedApi.api.putNotebookLessonday(
      notebook, evaluation, date, { lessonday },
      { headers: snapshot ? { 'If-Match': snapshot.etag } : { 'If-None-Match': '*' } },
    )
    try {
      const saved = parseLesson(response.data, notebook, evaluation)
      if (response.data.date !== date || fieldNames.some((key) => saved.fields[key] !== fields[key]) ||
          (response.headers['etag'] && response.headers['etag'] !== saved.etag)) {
        throw new Error('Unexpected saved lesson')
      }
      return saved
    } catch {
      throw new LessonConflictError('Lesson was saved but its new version could not be verified')
    }
  } catch (error) {
    if (error instanceof ApiError && error.status === 412) {
      throw new LessonConflictError('Lesson has changed on the server')
    }
    throw error
  }
}
