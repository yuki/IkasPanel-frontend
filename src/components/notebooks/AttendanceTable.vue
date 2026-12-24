<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { format } from 'date-fns'
import { es, eu } from 'date-fns/locale'
import { loadStudentAttendance, saveStudentAttendance, type StudentAttendanceSnapshot } from '@/services/attendanceService'
import {
  registerAttendanceNavigationGuard,
  useAttendanceAutosave,
} from '@/composables/useAttendanceAutosave'
import { useLanguage } from '@/services/language'
import { useTheme } from '@/services/theme'
import GeneralTable from '@/components/tables/generalTable.vue'

const { resolvedTheme } = useTheme()
const { language, t } = useLanguage()

interface Student {
  id: string
  name: string
  isRepeater: boolean
  attendance: StudentAttendanceSnapshot
}

interface StudentAttendance {
  absences: Record<string, number>
  observations: Record<string, string>
  justified: number
  previousAbsences: number
}

interface AttendanceDialog {
  studentId: string
  studentName: string
  date: string
  duration: number
  initialHours: number
  initialObservation: string
}

interface Props {
  notebookId: string
  evaluationId: string
  students: Student[]
  sessions: { data: string; duration: number }[]
  totalCourseHours?: number | null
}

const props = defineProps<Props>()
const dates = computed(() => props.sessions.map((session) => session.data))
const totalEvaluationHours = computed(() =>
  props.sessions.reduce((sum, session) => sum + session.duration, 0),
)
const validCourseHours = computed(() =>
  typeof props.totalCourseHours === 'number' && Number.isFinite(props.totalCourseHours) && props.totalCourseHours > 0,
)

const attendance = reactive<Record<string, StudentAttendance>>({})
const snapshots = new Map<string, StudentAttendanceSnapshot>()
const reloading = reactive<Record<string, boolean>>({})
const reloadErrors = reactive<Record<string, boolean>>({})
const dialog = ref<HTMLDialogElement | null>(null)
const dialogHoursInput = ref<HTMLInputElement | null>(null)
const selectedCell = ref<AttendanceDialog | null>(null)
const dialogHours = ref<number | ''>(0)
const dialogObservation = ref('')
let dialogTrigger: HTMLButtonElement | null = null

function validAbsence(value: number, duration: number): boolean {
  return Number.isFinite(value) && value >= 0 && value <= duration
}

function validJustified(data: StudentAttendance): boolean {
  const total = dates.value.reduce((sum, date) => sum + (data.absences[date] ?? 0), 0)
  const tolerance = Number.EPSILON * Math.max(1, Math.abs(total), Math.abs(data.justified)) * 8
  return (
    Number.isFinite(data.justified) && data.justified >= 0 && data.justified <= total + tolerance
  )
}

function validAttendance(data: StudentAttendance): boolean {
  return (
    props.sessions.every((session) =>
      validAbsence(data.absences[session.data] ?? 0, session.duration),
    ) && validJustified(data)
  )
}

const rows = computed(() => {
  return props.students.map((student) => {
    const data = attendance[student.id]

    const total = dates.value.reduce((sum, date) => {
      return sum + (data?.absences[date] ?? 0)
    }, 0)

    const justified = data?.justified ?? 0
    const valid = !!data && validAttendance(data)
    const unjustified = Math.max(0, total - justified)

    const percentage = (value: number, hours: number) => {
      return Number.isFinite(value) && Number.isFinite(hours) && hours > 0
        ? (value / hours) * 100
        : null
    }

    const currentAbsences = Object.values(data?.absences ?? {}).reduce((sum, hours) => sum + hours, 0)
    const coursePercentage =
      data && props.totalCourseHours != null
        ? percentage(data.previousAbsences + currentAbsences, props.totalCourseHours)
        : null

    return {
      id: student.id,
      name: student.name,
      isRepeater: student.isRepeater,
      valid,
      total,
      totalPercentage: percentage(total, totalEvaluationHours.value),
      justified,
      justifiedPercentage: percentage(justified, totalEvaluationHours.value),
      unjustified,
      unjustifiedPercentage: percentage(unjustified, totalEvaluationHours.value),
      coursePercentage,
    }
  })
})

const autosave = useAttendanceAutosave({
  save: async (studentId, payload) => {
    const snapshot = snapshots.get(studentId)
    if (!snapshot) throw new Error('Missing attendance snapshot')
    const updated = await saveStudentAttendance(props.notebookId, studentId, props.evaluationId, snapshot, payload)
    snapshots.set(studentId, updated)
  },

  getPayload: (studentId) => {
    const data = attendance[studentId]

    return {
      absences: { ...data!.absences },
      observations: { ...data!.observations },
      justified: data!.justified,
    }
  },
})

watch(
  () => props.students,
  (students) => {
    for (const student of students) {
      if (autosave.isDirty(student.id)) continue
      snapshots.set(student.id, student.attendance)
      attendance[student.id] = {
        absences: { ...student.attendance.absences },
        observations: { ...student.attendance.observations },
        justified: student.attendance.justified,
        previousAbsences: student.attendance.previousAbsences,
      }
    }
  },
  { immediate: true },
)

function updateAttendance(studentId: string) {
  const data = attendance[studentId]
  if (!data) return
  if (validAttendance(data)) autosave.scheduleSave(studentId)
  else autosave.markInvalid(studentId)
}

function inputValue(input: HTMLInputElement): number {
  return input.validity.badInput ? Number.NaN : input.value === '' ? 0 : input.valueAsNumber
}

function updateAbsence(studentId: string, date: string, event: Event) {
  const input = event.target as HTMLInputElement
  attendance[studentId]!.absences[date] = inputValue(input)
  updateAttendance(studentId)
}

function updateJustified(studentId: string, event: Event) {
  const input = event.target as HTMLInputElement
  attendance[studentId]!.justified = inputValue(input)
  updateAttendance(studentId)
}

const dialogHasChanges = computed(() => selectedCell.value !== null &&
  (!Object.is(dialogHours.value, selectedCell.value.initialHours) ||
    dialogObservation.value !== selectedCell.value.initialObservation))
const hasUnsavedChanges = computed(() =>
  autosave.hasUnsavedChanges.value || dialogHasChanges.value,
)
const validDialog = computed(() => {
  const selected = selectedCell.value
  if (!selected || typeof dialogHours.value !== 'number' ||
      !validAbsence(dialogHours.value, selected.duration)) return false
  const data = attendance[selected.studentId]
  return !!data && validJustified({
    ...data,
    absences: { ...data.absences, [selected.date]: dialogHours.value },
  })
})

async function openDialog(studentId: string, studentName: string, date: string, duration: number, event: Event) {
  const data = attendance[studentId]
  if (!data || !dialog.value || dialog.value.open) return
  const initialHours = data.absences[date] ?? 0
  const initialObservation = data.observations[date] ?? ''
  selectedCell.value = { studentId, studentName, date, duration, initialHours, initialObservation }
  dialogHours.value = initialHours
  dialogObservation.value = initialObservation
  dialogTrigger = event.currentTarget instanceof HTMLButtonElement ? event.currentTarget : null
  dialog.value.showModal()
  await nextTick()
  dialogHoursInput.value?.focus()
}

function closeDialog() {
  dialog.value?.close()
  onDialogClosed()
}

function onDialogClosed() {
  selectedCell.value = null
  dialogTrigger?.focus()
  dialogTrigger = null
}

function saveDialog() {
  const selected = selectedCell.value
  if (!selected || !validDialog.value || typeof dialogHours.value !== 'number') return
  const data = attendance[selected.studentId]
  if (!data) return
  const observation = dialogObservation.value.trim()
  if (observation) data.observations[selected.date] = observation
  else delete data.observations[selected.date]
  if (dialogHours.value !== selected.initialHours) {
    data.absences[selected.date] = dialogHours.value
  }
  if (dialogHours.value !== selected.initialHours || observation !== selected.initialObservation) {
    updateAttendance(selected.studentId)
  }
  closeDialog()
}

async function reloadStudent(studentId: string) {
  if (!window.confirm(t('notebookAttendanceReloadConfirm'))) return
  reloading[studentId] = true
  reloadErrors[studentId] = false
  try {
    const snapshot = await loadStudentAttendance(props.notebookId, studentId, props.evaluationId)
    snapshots.set(studentId, snapshot)
    attendance[studentId] = {
      absences: { ...snapshot.absences },
      observations: { ...snapshot.observations },
      justified: snapshot.justified,
      previousAbsences: snapshot.previousAbsences,
    }
    autosave.discard(studentId)
  } catch (error) {
    reloadErrors[studentId] = true
    console.error('Error recargando asistencia:', error)
  } finally {
    reloading[studentId] = false
  }
}

const columnWidths = [200, 50, 50, 50, 50, 50, 50, 50]

function formatDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number)

  const isBasque = language.value === 'eu'
  return format(new Date(year!, month! - 1, day), isBasque ? 'EEEEEE, dd/MM' : 'EEE, dd/MM', {
    locale: isBasque ? eu : es,
  })
}

function formatPercentage(value: number | null): string {
  return value === null ? '—' : `${value.toFixed(1)}%`
}

const removeNavigationGuard = registerAttendanceNavigationGuard(() => {
  return !hasUnsavedChanges.value || window.confirm(t('notebookAttendanceUnsaved'))
})

function warnBeforeUnload(event: BeforeUnloadEvent) {
  if (!hasUnsavedChanges.value) return
  event.preventDefault()
  event.returnValue = ''
}

window.addEventListener('beforeunload', warnBeforeUnload)
onBeforeUnmount(() => {
  removeNavigationGuard()
  window.removeEventListener('beforeunload', warnBeforeUnload)
  autosave.dispose()
})
</script>

<template>
  <div>
    <div class="table-responsive border rounded-3 overflow-auto my-4">
      <GeneralTable class="table-sm attendance-table" :column-widths="columnWidths">
        <template #colgroup>
          <colgroup>
          <col v-for="(width, index) in columnWidths" :key="index" :style="{ width: `${width}px` }" />

          <col v-for="date in dates" :key="date" style="width: 105px" />
        </colgroup>
        </template>

        <template #thead>
          <tr>
            <th rowspan="2" class="sticky-cell student-column text-center align-content-center ps-3" scope="col">
              {{ t('student') }}
            </th>

            <th colspan="2" class="text-center" scope="colgroup">
              {{ t('notebookAttendanceTotal') }}
            </th>

            <th colspan="2" class="text-center" scope="colgroup">
              {{ t('notebookAttendanceJustified') }}
            </th>

            <th colspan="2" class="text-center" scope="colgroup">
              {{ t('notebookAttendanceUnjustified') }}
            </th>

            <th rowspan="2" class="text-center" scope="col">
              {{ t('notebookAttendanceCoursePercentage') }}
            </th>

            <th v-for="session in sessions" :key="session.data" class="text-center" scope="col">
              {{ formatDate(session.data) }}
            </th>
          </tr>

          <tr>
            <th v-for="(column, index) in ['N.º', '%', 'N.º', '%', 'N.º', '%']" :key="index" class="text-center"
              scope="col">
              {{ column }}
            </th>
            <th v-for="session in sessions" :key="session.data" class="text-center" scope="col">
              {{ session.duration }} {{ t('notebookAttendanceHourAbbreviation') }}
            </th>
          </tr>
        </template>

        <template #tbody>
          <tr v-for="row in rows" :key="row.id">
            <th :class="'sticky-cell student-column ps-3 py-2 ' +
              `${resolvedTheme === 'light' ? 'table-dark' : 'table-light'}`
              " scope="row">
              <div class="d-flex flex-column">
                <span class="fw-semibold">
                  {{ row.name }}
                  <abbr v-if="row.isRepeater" class="text-danger text-decoration-none" :title="t('studentRepeater')"
                    :aria-label="t('studentRepeater')">(R)</abbr>
                </span>

                <span aria-live="polite">
                  <small v-if="autosave.status[row.id] === 'conflict'" class="text-danger">
                    {{ t('notebookAttendanceConflict') }}
                    <button type="button" class="btn btn-link btn-sm p-0" :disabled="reloading[row.id]"
                      @click="reloadStudent(row.id)">{{ t('notebookAttendanceReload') }}</button>
                    <span v-if="reloadErrors[row.id]">{{ t('notebookAttendanceReloadError') }}</span>
                  </small>
                  <small v-else-if="!row.valid" class="text-danger">{{
                    t('notebookAttendanceInvalid')
                    }}</small>
                  <small v-else-if="autosave.status[row.id] === 'pending'" class="text-warning">
                    {{ t('notebookAttendancePending') }}
                  </small>
                  <small v-else-if="autosave.status[row.id] === 'saving'" class="text-primary">
                    {{ t('saving') }}
                  </small>
                  <small v-else-if="autosave.status[row.id] === 'error'" class="text-danger">
                    {{ t('notebookAttendanceSaveError') }}
                    <button type="button" class="btn btn-link btn-sm p-0" @click="autosave.retrySave(row.id)">
                      {{ t('retry') }}
                    </button>
                  </small>
                  <small v-else-if="autosave.status[row.id] === 'saved'" class="text-success">
                    {{ t('notebookAttendanceSaved') }}
                  </small>
                </span>
              </div>
            </th>

            <td class="text-center">
              {{ row.valid ? row.total : '—' }}
            </td>

            <td class="text-center">
              {{ row.valid ? formatPercentage(row.totalPercentage) : '—' }}
            </td>

            <td class="p-1">
              <input type="number" min="0" step="any" class="form-control form-control-sm text-center"
                :disabled="reloading[row.id]"
                :aria-label="`${t('notebookAttendanceJustified')} - ${row.name}`"
                :aria-invalid="!validJustified(attendance[row.id]!)" :value="row.justified"
                :max="row.total + Number.EPSILON * Math.max(1, Math.abs(row.total)) * 8"
                @input="updateJustified(row.id, $event)" />
            </td>

            <td class="text-center">
              {{ row.valid ? formatPercentage(row.justifiedPercentage) : '—' }}
            </td>

            <td class="text-center">
              {{ row.valid ? row.unjustified : '—' }}
            </td>

            <td class="text-center">
              {{ row.valid ? formatPercentage(row.unjustifiedPercentage) : '—' }}
            </td>

            <td class="text-center"
              :class="{ 'text-danger': row.valid && row.coursePercentage !== null && row.coursePercentage > 20 }"
              :title="!validCourseHours ? t('notebookAttendanceCourseUnavailable') : undefined">
              {{
                !row.valid || row.coursePercentage === null
                  ? '—'
                  : formatPercentage(row.coursePercentage)
              }}
              <span v-if="row.valid && row.coursePercentage !== null && row.coursePercentage > 20"
                class="visually-hidden"> {{ t('notebookAttendanceCourseExceeded') }}</span>
            </td>

            <td v-for="session in sessions" :key="session.data" class="p-1 attendance-cell"
              :title="attendance[row.id]?.observations[session.data] || undefined">
              <div class="input-group input-group-sm">
                <input type="number" min="0" :max="session.duration" step="any"
                :disabled="reloading[row.id]"
                class="form-control form-control-sm text-center"
                :aria-label="`${t('notebookAttendanceAbsence')} - ${row.name} - ${formatDate(session.data)}`"
                :aria-invalid="!validAbsence(attendance[row.id]?.absences[session.data] ?? 0, session.duration)
                  " :value="attendance[row.id]?.absences[session.data] ?? ''"
                @input="updateAbsence(row.id, session.data, $event)" />
                <button type="button" class="btn btn-secondary"
                  :disabled="reloading[row.id]"
                  :aria-label="`${t('notebookAttendanceEdit')} - ${row.name} - ${formatDate(session.data)}`"
                  :title="attendance[row.id]?.observations[session.data] || undefined"
                  :aria-describedby="attendance[row.id]?.observations[session.data] ? `observation-${row.id}-${session.data}` : undefined"
                  @click="openDialog(row.id, row.name, session.data, session.duration, $event)">+</button>
              </div>
              <span v-if="attendance[row.id]?.observations[session.data]" class="observation-indicator" aria-hidden="true"></span>
              <span v-if="attendance[row.id]?.observations[session.data]" :id="`observation-${row.id}-${session.data}`"
                class="visually-hidden">{{ attendance[row.id]?.observations[session.data] }}</span>
            </td>
          </tr>

          <tr v-if="rows.length === 0">
            <td :colspan="8 + dates.length" class="text-center text-muted py-4">
              {{ t('studentsEmpty') }}
            </td>
          </tr>
        </template>
      </GeneralTable>
    </div>
    <dialog ref="dialog" class="attendance-dialog rounded border shadow" aria-labelledby="attendance-dialog-title"
      @close="onDialogClosed">
      <form v-if="selectedCell" @submit.prevent="saveDialog">
        <h2 id="attendance-dialog-title" class="h5">{{ t('notebookAttendanceEdit') }}</h2>
        <p>{{ selectedCell.studentName }} · {{ formatDate(selectedCell.date) }}</p>
        <div class="mb-3">
          <label for="attendance-dialog-hours" class="form-label">{{ t('notebookAttendanceAbsence') }}</label>
          <input id="attendance-dialog-hours" ref="dialogHoursInput" v-model.number="dialogHours" type="number"
            class="form-control" min="0" :max="selectedCell.duration" step="any" required
            :aria-invalid="!validDialog" />
        </div>
        <div class="mb-3">
          <label for="attendance-dialog-observation" class="form-label">{{ t('notebookAttendanceObservation') }}</label>
          <textarea id="attendance-dialog-observation" v-model="dialogObservation" class="form-control" rows="3"></textarea>
        </div>
        <p v-if="!validDialog" class="text-danger" role="alert">{{ t('notebookAttendanceInvalid') }}</p>
        <div class="d-flex justify-content-end gap-2">
          <button type="button" class="btn btn-secondary" @click="closeDialog">{{ t('close') }}</button>
          <button type="submit" class="btn btn-primary" :disabled="!validDialog">{{ t('save') }}</button>
        </div>
      </form>
    </dialog>
  </div>
</template>

<style scoped>
.attendance-table {
  width: max-content;
  min-width: 100%;
  table-layout: fixed;
}

.attendance-cell {
  position: relative;
}

.observation-indicator {
  position: absolute;
  top: 0;
  right: 0;
  border-top: 9px solid var(--bs-danger);
  border-left: 9px solid transparent;
  pointer-events: none;
}

.attendance-dialog {
  width: min(32rem, calc(100% - 2rem));
  background: var(--bs-body-bg);
  color: var(--bs-body-color);
}

.attendance-dialog::backdrop {
  background: rgb(0 0 0 / 50%);
}

.sticky-cell {
  position: sticky;
  left: 0;
  z-index: 10;
}

thead .sticky-cell {
  z-index: 10;
}
</style>
