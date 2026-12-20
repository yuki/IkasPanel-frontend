import { computed, reactive } from 'vue'
import { AttendanceConflictError, type StudentAttendancePayload } from '@/services/attendanceService'

export type SaveStatus = 'saved' | 'pending' | 'saving' | 'error' | 'invalid' | 'conflict'

const navigationGuards = new Set<() => boolean>()

export function registerAttendanceNavigationGuard(guard: () => boolean) {
  navigationGuards.add(guard)
  return () => { navigationGuards.delete(guard) }
}

export function confirmAttendanceNavigation() {
  return [...navigationGuards].every((guard) => guard())
}

interface AutosaveOptions<T> {
  delay?: number
  save: (
    studentId: string,
    payload: T
  ) => Promise<void>
  getPayload: (studentId: string) => T
  isConflict?: (error: unknown) => boolean
  errorMessage?: string
}

export function useAttendanceAutosave<T = StudentAttendancePayload>(options: AutosaveOptions<T>) {
  const delay = options.delay ?? 1500

  const status = reactive<Record<string, SaveStatus>>({})

  const timers = new Map<string, ReturnType<typeof setTimeout>>()
  const versions = new Map<string, number>()
  const dirty = reactive(new Set<string>())
  const invalid = new Set<string>()
  const conflicts = new Set<string>()
  const saving = new Set<string>()
  const flushAfterSave = new Set<string>()
  const hasUnsavedChanges = computed(() => dirty.size > 0)
  let disposed = false

  function clearTimer(studentId: string) {
    const timer = timers.get(studentId)

    if (timer) {
      clearTimeout(timer)
      timers.delete(studentId)
    }
  }

  function scheduleSave(studentId: string) {
    invalid.delete(studentId)
    dirty.add(studentId)

    versions.set(
      studentId,
      (versions.get(studentId) ?? 0) + 1
    )

    clearTimer(studentId)
    flushAfterSave.delete(studentId)
    if (conflicts.has(studentId)) {
      status[studentId] = 'conflict'
      return
    }
    status[studentId] = 'pending'

    timers.set(
      studentId,
      setTimeout(() => {
        timers.delete(studentId)
        void flush(studentId)
      }, delay)
    )
  }

  function markInvalid(studentId: string) {
    dirty.add(studentId)
    invalid.add(studentId)
    versions.set(studentId, (versions.get(studentId) ?? 0) + 1)
    clearTimer(studentId)
    flushAfterSave.delete(studentId)
    status[studentId] = conflicts.has(studentId) ? 'conflict' : 'invalid'
  }

  async function flush(studentId: string) {
    if (!dirty.has(studentId) || invalid.has(studentId) || conflicts.has(studentId)) return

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
      if (options.isConflict ? options.isConflict(error) : error instanceof AttendanceConflictError) {
        conflicts.add(studentId)
        clearTimer(studentId)
        flushAfterSave.delete(studentId)
        status[studentId] = 'conflict'
      } else if (versions.get(studentId) === version) status[studentId] = 'error'
      console.error(options.errorMessage ?? 'Error guardando asistencia:', error)
    } finally {
      saving.delete(studentId)

      if (!disposed && dirty.has(studentId) && !invalid.has(studentId) &&
          !conflicts.has(studentId) && flushAfterSave.has(studentId)) {
        flushAfterSave.delete(studentId)
        void flush(studentId)
      }
    }
  }

  function retrySave(studentId: string) {
    if (!dirty.has(studentId) || conflicts.has(studentId)) return

    flushAfterSave.delete(studentId)
    scheduleSave(studentId)
  }

  function discard(studentId: string) {
    clearTimer(studentId)
    flushAfterSave.delete(studentId)
    conflicts.delete(studentId)
    invalid.delete(studentId)
    dirty.delete(studentId)
    delete status[studentId]
  }

  function dispose() {
    disposed = true
    timers.forEach(timer => clearTimeout(timer))
    timers.clear()
    flushAfterSave.clear()
  }

  return {
    status,
    hasUnsavedChanges,
    isDirty: (studentId: string) => dirty.has(studentId),
    markInvalid,
    scheduleSave,
    retrySave,
    discard,
    dispose
  }
}