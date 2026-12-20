import { ApiError, generatedApi } from '@/services/api'
import type { NotebookAttendanceEvaluation, NotebookStudentAttendance } from '@/types/api'

export interface StudentAttendancePayload {
  absences: Record<string, number>
  observations: Record<string, string>
  justified: number
}

export interface StudentAttendanceSnapshot extends StudentAttendancePayload {
  records: NotebookAttendanceEvaluation[]
  etag: string
  previousAbsences: number
}

export class AttendanceConflictError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function matchingEvaluation(record: unknown, evaluation: string): boolean {
  return isRecord(record) && typeof record.evaluation === 'string' &&
    record.evaluation.toLowerCase() === evaluation.toLowerCase()
}

function sameJson(left: unknown, right: unknown): boolean {
  if (left === right) return true
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((value, index) => sameJson(value, right[index]))
  }
  if (isRecord(left) && isRecord(right)) {
    const keys = Object.keys(left)
    return keys.length === Object.keys(right).length &&
      keys.every((key) => Object.prototype.hasOwnProperty.call(right, key) && sameJson(left[key], right[key]))
  }
  return false
}

function parseEvaluation(records: NotebookAttendanceEvaluation[], evaluation: string): StudentAttendancePayload {
  const matches = records.filter((record) => matchingEvaluation(record, evaluation))
  if (matches.length > 1) throw new Error('Duplicate attendance evaluation')
  const entry = matches[0]
  const absences: Record<string, number> = {}
  const observations: Record<string, string> = {}
  let justified = 0
  if (entry) {
    if (!isRecord(entry) || (entry.justified !== undefined &&
        (typeof entry.justified !== 'number' || !Number.isFinite(entry.justified) || entry.justified < 0)) ||
        (entry.absences !== undefined && !Array.isArray(entry.absences))) {
      throw new Error('Invalid attendance evaluation')
    }
    justified = entry.justified ?? 0
    for (const absence of entry.absences ?? []) {
      if (!isRecord(absence) || typeof absence.date !== 'string' ||
          !/^\d{4}-\d{2}-\d{2}$/.test(absence.date) ||
          typeof absence.hours !== 'number' || !Number.isFinite(absence.hours) || absence.hours < 0 ||
          (absence.observation !== undefined && typeof absence.observation !== 'string') ||
          Object.prototype.hasOwnProperty.call(absences, absence.date)) {
        throw new Error('Invalid attendance absence')
      }
      const date = new Date(`${absence.date}T00:00:00Z`)
      if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== absence.date) {
        throw new Error('Invalid attendance date')
      }
      absences[absence.date] = absence.hours
      if (absence.observation) observations[absence.date] = absence.observation
    }
  }
  return { absences, observations, justified }
}

function parseAttendance(data: NotebookStudentAttendance, etag: unknown, evaluation: string): StudentAttendanceSnapshot {
  if (!isRecord(data) || !Array.isArray(data.attendance) || typeof etag !== 'string' ||
      !/^"[\x21\x23-\x7e\x80-\xff]*"$/.test(etag)) {
    throw new Error('Invalid attendance response or ETag')
  }
  const records = data.attendance
  const evaluations = ['e1', 'e2', 'e3']
  const index = evaluations.indexOf(evaluation.toLowerCase())
  const previousAbsences = evaluations.slice(0, Math.max(0, index)).reduce((total, previous) => {
    const parsed = parseEvaluation(records, previous)
    return total + Object.values(parsed.absences).reduce((sum, hours) => sum + hours, 0)
  }, 0)
  return { records, etag, previousAbsences, ...parseEvaluation(records, evaluation) }
}

export async function loadStudentAttendance(
  notebookId: string,
  studentId: string,
  evaluation: string,
): Promise<StudentAttendanceSnapshot> {
  const response = await generatedApi.api.showNotebookStudentAttendance(notebookId, studentId)
  return parseAttendance(response.data, response.headers['etag'], evaluation)
}

export async function loadNotebookStudentsAttendance(
  notebookId: string,
  evaluation: string,
): Promise<Map<string, StudentAttendanceSnapshot>> {
  const response = await generatedApi.api.listNotebookStudentsAttendance(notebookId)
  if (!Array.isArray(response.data)) throw new Error('Invalid attendance list')
  const result = new Map<string, StudentAttendanceSnapshot>()
  for (const item of response.data) {
    if (!isRecord(item) || typeof item.student_id !== 'string' || !item.student_id ||
        result.has(item.student_id)) {
      throw new Error('Invalid or duplicate attendance student')
    }
    result.set(item.student_id, parseAttendance(item, item.etag, evaluation))
  }
  return result
}

export async function saveStudentAttendance(
  notebookId: string,
  studentId: string,
  evaluation: string,
  snapshot: StudentAttendanceSnapshot,
  payload: StudentAttendancePayload,
): Promise<StudentAttendanceSnapshot> {
  const current = snapshot.records.find((record) => matchingEvaluation(record, evaluation))
  const dates = new Set([...Object.keys(payload.absences), ...Object.keys(payload.observations)])
  const absences = [...dates].map((date) => {
    const original = current?.absences?.find((absence) => absence.date === date)
    const absence = { ...original, date, hours: payload.absences[date] ?? 0 }
    const observation = payload.observations[date]
    if (observation) absence.observation = observation
    else delete absence.observation
    return absence
  })
  const updated = { ...current, evaluation, justified: payload.justified, absences }
  const records = current
    ? snapshot.records.map((record) => record === current ? updated : record)
    : [...snapshot.records, updated]
  try {
    const response = await generatedApi.api.updateNotebookStudentAttendance(
      notebookId, studentId, { attendance: records }, { headers: { 'If-Match': snapshot.etag } },
    )
    try {
      const saved = parseAttendance(response.data, response.headers['etag'], evaluation)
      if (!sameJson(saved.records, records)) throw new Error('Unexpected saved attendance')
      return saved
    } catch {
      throw new AttendanceConflictError('Attendance was saved but its new version could not be verified')
    }
  } catch (error) {
    if (error instanceof ApiError && error.status === 412) {
      throw new AttendanceConflictError('Attendance has changed on the server')
    }
    throw error
  }
}
