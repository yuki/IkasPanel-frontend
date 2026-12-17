<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, watch } from 'vue'
import { saveStudentAttendance } from '@/services/attendanceService.ts'
import { useAttendanceAutosave } from '@/composables/useAttendanceAutosave.ts'



interface Student {
  id: number
  name: string
  absences?: Record<string, number>
  justified?: number
}

interface StudentAttendance {
  absences: Record<string, number>
  justified: number
}

interface Props {
  evaluationId: number
  students: Student[]
  startDate: string
  endDate: string
  totalEvaluationHours: number
  totalCourseHours: number

  // Faltas acumuladas en evaluaciones anteriores.
  previousAbsences?: Record<number, number>
}

const props = withDefaults(defineProps<Props>(), {
  previousAbsences: () => ({})
})

/*
 * Fechas lectivas entre dos fechas, excluyendo sábados y domingos.
 */
function generateDates(start: string, end: string): string[] {
  const dates: string[] = []

  const [startYear, startMonth, startDay] = start.split('-').map(Number)
  const [endYear, endMonth, endDay] = end.split('-').map(Number)

  const current = new Date(startYear!, startMonth! - 1, startDay)
  const last = new Date(endYear!, endMonth! - 1, endDay)

  while (current <= last) {
    const day = current.getDay()

    if (day !== 0 && day !== 6) {
      dates.push(
        [
          current.getFullYear(),
          String(current.getMonth() + 1).padStart(2, '0'),
          String(current.getDate()).padStart(2, '0')
        ].join('-')
      )
    }

    current.setDate(current.getDate() + 1)
  }

  return dates
}

const dates = computed(() =>
  generateDates(props.startDate, props.endDate)
)

/*
 * Datos editables de cada alumno.
 */
const attendance = reactive<Record<number, StudentAttendance>>({})

watch(
  () => props.students,
  students => {
    for (const student of students) {
      attendance[student.id] = {
        absences: { ...student.absences },
        justified: student.justified ?? 0
      }
    }
  },
  { immediate: true }
)

/*
 * Datos calculados de cada fila.
 */
const rows = computed(() => {
  return props.students.map(student => {
    const data = attendance[student.id]

    const total = dates.value.reduce((sum, date) => {
      return sum + (Number(data?.absences[date]) || 0)
    }, 0)

    const justified = Number(data?.justified) || 0
    const unjustified = Math.max(0, total - justified)

    const percentage = (value: number, hours: number) => {
      return hours > 0 ? (value / hours) * 100 : 0
    }

    const courseTotal =
      (props.previousAbsences[student.id] ?? 0) + total

    return {
      id: student.id,
      name: student.name,
      total,
      totalPercentage: percentage(total, props.totalEvaluationHours),
      justified,
      justifiedPercentage: percentage(
        justified,
        props.totalEvaluationHours
      ),
      unjustified,
      unjustifiedPercentage: percentage(
        unjustified,
        props.totalEvaluationHours
      ),
      coursePercentage: percentage(
        courseTotal,
        props.totalCourseHours
      )
    }
  })
})

/*
 * Servicio de autoguardado.
 */
const autosave = useAttendanceAutosave({
  delay: 5000,

  save: (studentId, payload) => {
    return saveStudentAttendance(
      props.evaluationId,
      studentId,
      payload
    )
  },

  getPayload: studentId => {
    const data = attendance[studentId]

    return {
      absences: { ...data!.absences },
      justified: data!.justified
    }
  }
})

function updateAbsence(
  studentId: number,
  date: string,
  event: Event
) {
  const input = event.target as HTMLInputElement
  const value = input.value === '' ? 0 : Number(input.value)

  attendance[studentId]!.absences[date] = value
  autosave.scheduleSave(studentId)
}

function updateJustified(
  studentId: number,
  event: Event
) {
  const input = event.target as HTMLInputElement
  const value = input.value === '' ? 0 : Number(input.value)

  attendance[studentId]!.justified = value
  autosave.scheduleSave(studentId)
}

/*
 * Anchos de las ocho columnas fijas.
 */
const stickyWidths = [180, 75, 65, 75, 65, 75, 65, 85]

function stickyLeft(index: number): string {
  const offset = stickyWidths
    .slice(0, index)
    .reduce((sum, width) => sum + width, 0)

  return `${offset}px`
}

function formatDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number)

  return new Intl.DateTimeFormat('es-ES', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit'
  }).format(new Date(year!, month! - 1, day))
}

function formatPercentage(value: number): string {
  return `${value.toFixed(1)}%`
}

onBeforeUnmount(() => {
  autosave.dispose()
})
</script>

<template>
  <div class="attendance-container">

    <div class="table-responsive attendance-scroll">
      <table class="table table-bordered table-sm table-hover align-middle mb-0 attendance-table">

        <colgroup>
          <col
            v-for="(width, index) in stickyWidths"
            :key="index"
            :style="{ width: `${width}px` }"
          />

          <col
            v-for="date in dates"
            :key="date"
            style="width: 85px"
          />
        </colgroup>

        <thead class="table-light">
            <!-- Primera fila: encabezados agrupados -->
            <tr>
                <th
                rowspan="2"
                class="sticky-cell student-column text-start"
                :style="{ left: stickyLeft(0) }"
                >
                Alumno
                </th>

                <th
                colspan="2"
                class="sticky-cell text-center"
                :style="{ left: stickyLeft(1) }"
                >
                Total
                </th>

                <th
                colspan="2"
                class="sticky-cell text-center"
                :style="{ left: stickyLeft(3) }"
                >
                Justificadas
                </th>

                <th
                colspan="2"
                class="sticky-cell text-center"
                :style="{ left: stickyLeft(5) }"
                >
                Sin justificar
                </th>

                <th
                rowspan="2"
                class="sticky-cell text-center"
                :style="{ left: stickyLeft(7) }"
                >
                % curso
                </th>

                <th
                v-for="date in dates"
                :key="date"
                rowspan="2"
                class="text-center text-nowrap"
                >
                {{ formatDate(date) }}
                </th>
            </tr>

            <!-- Segunda fila: subtítulos -->
            <tr>
                <th
                v-for="(column, index) in [
                    'N.º', '%',
                    'N.º', '%',
                    'N.º', '%'
                ]"
                :key="index"
                class="sticky-cell text-center"
                :style="{
                    left: stickyLeft(index + 1)
                }"
                >
                {{ column }}
                </th>
            </tr>
        </thead>

        <tbody>
          <tr
            v-for="row in rows"
            :key="row.id"
          >
            <!-- Alumno -->
            <td
              class="sticky-cell student-column"
              :style="{ left: stickyLeft(0) }"
            >
              <div class="d-flex flex-column">
                <span class="fw-semibold">
                  {{ row.name }}
                </span>

                <small
                  v-if="autosave.status[row.id] === 'pending'"
                  class="text-warning"
                >
                  Pendiente de guardar
                </small>

                <small
                  v-else-if="autosave.status[row.id] === 'saving'"
                  class="text-primary"
                >
                  Guardando...
                </small>

                <small
                  v-else-if="autosave.status[row.id] === 'error'"
                  class="text-danger"
                >
                  Error al guardar

                  <button
                    type="button"
                    class="btn btn-link btn-sm p-0"
                    @click="autosave.retrySave(row.id)"
                  >
                    Reintentar
                  </button>
                </small>

                <small
                  v-else
                  class="text-success"
                >
                  Guardado
                </small>
              </div>
            </td>

            <!-- Total -->
            <td
              class="sticky-cell text-center"
              :style="{ left: stickyLeft(1) }"
            >
              {{ row.total }}
            </td>

            <td
              class="sticky-cell text-center"
              :style="{ left: stickyLeft(2) }"
            >
              {{ formatPercentage(row.totalPercentage) }}
            </td>

            <!-- Justificadas -->
            <td
              class="sticky-cell p-1"
              :style="{ left: stickyLeft(3) }"
            >
              <input
                type="number"
                min="0"
                step="any"
                class="form-control form-control-sm text-center"
                :value="row.justified"
                :max="row.total"
                @input="updateJustified(row.id, $event)"
              >
            </td>

            <td
              class="sticky-cell text-center"
              :style="{ left: stickyLeft(4) }"
            >
              {{ formatPercentage(row.justifiedPercentage) }}
            </td>

            <!-- Sin justificar -->
            <td
              class="sticky-cell text-center"
              :style="{ left: stickyLeft(5) }"
            >
              {{ row.unjustified }}
            </td>

            <td
              class="sticky-cell text-center"
              :style="{ left: stickyLeft(6) }"
            >
              {{ formatPercentage(row.unjustifiedPercentage) }}
            </td>

            <!-- Porcentaje curso -->
            <td
              class="sticky-cell text-center"
              :style="{ left: stickyLeft(7) }"
            >
              {{ formatPercentage(row.coursePercentage) }}
            </td>

            <!-- Fechas -->
            <td
              v-for="date in dates"
              :key="date"
              class="p-1"
            >
              <input
                type="number"
                min="0"
                step="any"
                class="form-control form-control-sm text-center"
                :value="attendance[row.id]?.absences[date] ?? ''"
                @input="updateAbsence(row.id, date, $event)"
              >
            </td>
          </tr>

          <tr v-if="rows.length === 0">
            <td
              :colspan="8 + dates.length"
              class="text-center text-muted py-4"
            >
              No hay alumnos para mostrar.
            </td>
          </tr>
        </tbody>

      </table>
    </div>

  </div>
</template>

<style scoped>
.attendance-scroll {
  overflow-x: auto;
  max-width: 100%;
}

/* Tabla */
.attendance-table {
  width: max-content;
  min-width: 100%;
  table-layout: fixed;
}

/* Celdas */
/* .attendance-table th,
.attendance-table td {
  white-space: nowrap;
  height: 42px;
} */

/* Cabecera fija verticalmente */
/* .attendance-table thead th {
  position: sticky;
  top: 0;
  z-index: 3;
  background-color: var(--bs-tertiary-bg);
} */

/* Columnas fijas */
.attendance-table .sticky-cell {
  position: sticky;
  /* background-color: var(--bs-body-bg); */
}

/* Cabecera de las columnas fijas */
.attendance-table thead .sticky-cell {
  z-index: 5;
  background-color: var(--bs-tertiary-bg);
}

/* Columna del alumno */
.attendance-table .student-column {
  min-width: 180px;
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Columnas de resumen */
.attendance-table th:not(.student-column),
.attendance-table td:not(.student-column) {
  min-width: 65px;
}

/* Inputs */
.attendance-table input {
  min-width: 0;
  width: 100%;
  padding-left: 2px;
  padding-right: 2px;
}


/* .attendance-scroll {
  overflow-x: auto;
  max-width: 100%;
  position: relative;
}

.attendance-table {
  width: max-content;
  min-width: 100%;
  table-layout: fixed;
}

.attendance-table th,
.attendance-table td {
  white-space: nowrap;
  height: 42px;
}

.attendance-table thead th {
  position: sticky;
  top: 0;
  z-index: 3;
  background-color: var(--bs-tertiary-bg);
}

.attendance-table .sticky-cell {
  position: sticky;
  background-color: var(--bs-body-bg);
}

.attendance-table thead .sticky-cell {
  z-index: 5;
  background-color: var(--bs-tertiary-bg);
}

.attendance-table .student-column {
  text-align: left;
  min-width: 180px;
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.attendance-table .summary-column {
  min-width: 65px;
  max-width: 85px;
}

.attendance-table .date-column,
.attendance-table .date-cell {
  min-width: 85px;
  max-width: 85px;
}

.attendance-table input {
  min-width: 0;
  width: 100%;
  padding-left: 2px;
  padding-right: 2px;
}

.save-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-right: 4px;
} */
</style>