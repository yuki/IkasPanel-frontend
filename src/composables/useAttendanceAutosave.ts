import { reactive } from 'vue'
import type { StudentAttendancePayload } from '@/services/attendanceService'

export type SaveStatus = 'saved' | 'pending' | 'saving' | 'error'

interface AutosaveOptions {
  delay?: number
  save: (
    studentId: number,
    payload: StudentAttendancePayload
  ) => Promise<void>
  getPayload: (studentId: number) => StudentAttendancePayload
}

export function useAttendanceAutosave(options: AutosaveOptions) {
  const delay = options.delay ?? 5000

  const status = reactive<Record<number, SaveStatus>>({})

  const timers = new Map<number, ReturnType<typeof setTimeout>>()
  const versions = new Map<number, number>()
  const dirty = new Set<number>()
  const saving = new Set<number>()
  const flushAfterSave = new Set<number>()

  function clearTimer(studentId: number) {
    const timer = timers.get(studentId)

    if (timer) {
      clearTimeout(timer)
      timers.delete(studentId)
    }
  }

  function scheduleSave(studentId: number) {
    dirty.add(studentId)

    versions.set(
      studentId,
      (versions.get(studentId) ?? 0) + 1
    )

    status[studentId] = 'pending'

    clearTimer(studentId)

    timers.set(
      studentId,
      setTimeout(() => {
        timers.delete(studentId)
        void flush(studentId)
      }, delay)
    )
  }

  async function flush(studentId: number) {
    if (!dirty.has(studentId)) return

    if (saving.has(studentId)) {
      flushAfterSave.add(studentId)
      return
    }

    clearTimer(studentId)
    saving.add(studentId)

    const version = versions.get(studentId) ?? 0
    const payload = structuredClone(options.getPayload(studentId))

    status[studentId] = 'saving'

    try {
      await options.save(studentId, payload)

      // Solo marcamos como guardado si no ha habido
      // modificaciones durante la petición.
      if (versions.get(studentId) === version) {
        dirty.delete(studentId)
        status[studentId] = 'saved'
      }
    } catch (error) {
      status[studentId] = 'error'
      console.error('Error guardando asistencia:', error)
    } finally {
      saving.delete(studentId)

      if (dirty.has(studentId) && flushAfterSave.has(studentId)) {
        flushAfterSave.delete(studentId)
        void flush(studentId)
      }
    }
  }

  function retrySave(studentId: number) {
    if (!dirty.has(studentId)) return

    flushAfterSave.delete(studentId)
    scheduleSave(studentId)
  }

  function dispose() {
    timers.forEach(timer => clearTimeout(timer))
    timers.clear()
  }

  return {
    status,
    scheduleSave,
    retrySave,
    dispose
  }
}