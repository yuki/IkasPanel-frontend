<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { generatedApi } from '@/services/api'
import { useLanguage, type MessageKey } from '@/services/language'
import { useNotebookStore } from '@/stores/notebook'

interface Student {
  id: string
  name: string
  x: number | null
  y: number | null
}

interface Position {
  student_id: string
  x: number | null
  y: number | null
}

interface ClassroomLayout {
  columns: number
  rows: number
  positions: Position[]
}

const route = useRoute()
const notebooks = useNotebookStore()
const { t } = useLanguage()
const columns = ref(8)
const rows = ref(6)
const students = ref<Student[]>([])
const loading = ref(true)
const loadError = ref<MessageKey | null>(null)
const saving = ref(false)
const saveError = ref(false)
const saved = ref(false)
let request = 0

const draggedStudent = ref<string | null>(null)
const hoveredCell = ref<string | null>(null)

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseLayout(value: unknown): ClassroomLayout | null {
  if (!isRecord(value) || typeof value.columns !== 'number' || !Number.isSafeInteger(value.columns) ||
      value.columns < 1 || typeof value.rows !== 'number' || !Number.isSafeInteger(value.rows) ||
      value.rows < 1 || !Array.isArray(value.positions)) return null
  const positions: Position[] = []
  const ids = new Set<string>()
  const cells = new Set<string>()
  for (const position of value.positions) {
    if (!isRecord(position) || typeof position.student_id !== 'string' || !position.student_id ||
        ids.has(position.student_id)) return null
    const { x, y } = position
    if (x !== null || y !== null) {
      if (typeof x !== 'number' || typeof y !== 'number' || !Number.isSafeInteger(x) ||
          !Number.isSafeInteger(y) || x < 0 || y < 0 || x >= value.columns || y >= value.rows ||
          cells.has(`${x}-${y}`)) return null
      cells.add(`${x}-${y}`)
    }
    ids.add(position.student_id)
    positions.push({ student_id: position.student_id, x, y })
  }
  return { columns: value.columns, rows: value.rows, positions }
}

async function loadClassroom(force = false) {
  const currentRequest = ++request
  const id = route.params.id
  loading.value = true
  loadError.value = null
  saving.value = false
  saveError.value = false
  saved.value = false
  students.value = []
  dragEnd()
  if (typeof id !== 'string' || !id) {
    loadError.value = 'notebookClassroomLoadError'
    loading.value = false
    return
  }
  try {
    const [notebook, response] = await Promise.all([
      notebooks.loadNotebook(id, force),
      generatedApi.api.listNotebookStudents(id),
    ])
    if (currentRequest !== request) return
    const settings = notebook.settings ?? {}
    if (!isRecord(settings)) {
      loadError.value = 'notebookSettingsInvalid'
      return
    }
    const layout = settings.classroom === undefined ? null : parseLayout(settings.classroom)
    if (settings.classroom !== undefined && !layout) {
      loadError.value = 'notebookSettingsInvalid'
      return
    }
    const ids = new Set(response.data.map((student) => student.id))
    if (ids.size !== response.data.length) throw new Error('Duplicate notebook students')
    const positions = new Map(layout?.positions.map((position) => [position.student_id, position]))
    columns.value = layout?.columns ?? 8
    rows.value = layout?.rows ?? 6
    students.value = response.data.map((student) => {
      const surnames = [student.apellido1, student.apellido2].filter(Boolean).join(' ')
      const position = positions.get(student.id)
      return {
        id: student.id,
        name: surnames ? `${surnames}, ${student.nombre}` : student.nombre,
        x: position?.x ?? null,
        y: position?.y ?? null,
      }
    })
  } catch {
    if (currentRequest === request) loadError.value = 'notebookClassroomLoadError'
  } finally {
    if (currentRequest === request) loading.value = false
  }
}

/*
 * Generar las celdas de la cuadrícula.
 */
const cells = computed(() => {
  return Array.from({ length: columns.value * rows.value }, (_, index) => ({
    x: index % columns.value,
    y: Math.floor(index / columns.value),
  }))
})

/*
 * Alumnos que todavía no tienen posición.
 */
const unassignedStudents = computed(() =>
  students.value.filter((student) => student.x === null || student.y === null),
)

/*
 * Alumnos posicionados, indexados por coordenadas.
 */
const occupiedCells = computed(() => {
  const positions = new Map<string, Student>()

  for (const student of students.value) {
    if (student.x !== null && student.y !== null) {
      positions.set(`${student.x}-${student.y}`, student)
    }
  }

  return positions
})

function getStudent(x: number, y: number) {
  return occupiedCells.value.get(`${x}-${y}`)
}

/*
 * Comenzar a arrastrar.
 */
function dragStart(event: DragEvent, student: Student) {
  if (saving.value) return
  draggedStudent.value = student.id

  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', String(student.id))
  }
}

function dragEnd() {
  draggedStudent.value = null
  hoveredCell.value = null
}

/*
 * Soltar un alumno en una celda.
 */
function dropStudent(x: number, y: number) {
  if (saving.value) return
  const student = students.value.find((student) => student.id === draggedStudent.value)

  if (!student) return

  const occupied = getStudent(x, y)

  // Intercambiar posiciones si la celda está ocupada.
  if (occupied && occupied.id !== student.id) {
    occupied.x = student.x
    occupied.y = student.y
  }

  student.x = x
  student.y = y
  saved.value = false

  dragEnd()
}

/*
 * Devolver un alumno al listado lateral.
 */
function unassignStudent() {
  if (saving.value) return
  const student = students.value.find((student) => student.id === draggedStudent.value)

  if (student) {
    student.x = null
    student.y = null
    saved.value = false
  }

  dragEnd()
}

/*
 * Eliminar todas las posiciones.
 */
function resetPositions() {
  students.value.forEach((student) => {
    student.x = null
    student.y = null
  })
  saved.value = false
}

function addColumn() {
  columns.value++
  saved.value = false
}

function addRow() {
  rows.value++
  saved.value = false
}

const canRemoveColumn = computed(
  () => columns.value > 1 && !students.value.some((student) => student.x === columns.value - 1),
)

const canRemoveRow = computed(
  () => rows.value > 1 && !students.value.some((student) => student.y === rows.value - 1),
)

function removeColumn() {
  if (canRemoveColumn.value) {
    columns.value--
    saved.value = false
  }
}

function removeRow() {
  if (canRemoveRow.value) {
    rows.value--
    saved.value = false
  }
}

const classroomLayout = computed(() => ({
  columns: columns.value,
  rows: rows.value,
  positions: students.value.map((student) => ({
    student_id: student.id,
    x: student.x,
    y: student.y,
  })),
}))

async function saveLayout() {
  const id = route.params.id
  if (loading.value || loadError.value || saving.value || typeof id !== 'string' || !id ||
      notebooks.notebook?.id !== id) return
  const settings = notebooks.notebook.settings ?? {}
  if (!isRecord(settings)) {
    saveError.value = true
    return
  }
  const currentRequest = request
  const updatedSettings = { ...settings, classroom: classroomLayout.value }
  saving.value = true
  saveError.value = false
  saved.value = false
  dragEnd()
  try {
    await generatedApi.api.updateNotebook(id, { settings: updatedSettings })
    if (currentRequest !== request) return
    notebooks.updateSettings(id, updatedSettings)
    saved.value = true
  } catch {
    if (currentRequest === request) saveError.value = true
  } finally {
    if (currentRequest === request) saving.value = false
  }
}

watch(() => route.params.id, () => { void loadClassroom() }, { immediate: true })
onUnmounted(() => { request++ })
</script>

<template>
  <section>
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h1 class="mb-0">{{ t('notebookClassRoomSettings') }}</h1>

      <div v-if="!loading && !loadError" class="d-flex gap-3">
        <button class="btn btn-outline-secondary" @click="resetPositions">
          {{ t('notebookClassroomClear') }}
        </button>

        <button class="btn btn-primary" @click="saveLayout">{{ t(saving ? 'saving' : 'save') }}</button>
      </div>
    </div>

    <p v-if="loading" role="status">{{ t('notebookClassroomLoading') }}</p>
    <div v-else-if="loadError" class="alert alert-danger" role="alert">
      {{ t(loadError) }}
      <button type="button" class="btn btn-link" @click="loadClassroom(true)">{{ t('retry') }}</button>
    </div>
    <fieldset v-else :disabled="saving">

    <p v-if="saved" class="alert alert-success" role="status">{{ t('notebookClassroomSaved') }}</p>
    <p v-if="saveError" class="alert alert-danger" role="alert">{{ t('notebookClassroomSaveError') }}</p>
    <div class="row g-3">
      <!-- Alumnos sin asignar -->
      <div class="col-12 col-xl-2">
        <div class="card h-100" @dragover.prevent @drop.prevent="unassignStudent">
          <div class="card-header text-center">
            {{ t('notebookClassroomUnassigned') }}
            <span class="badge text-bg-secondary">
              {{ unassignedStudents.length }}
            </span>
          </div>

          <div class="card-body d-flex flex-column gap-2">
            <div
              v-for="student in unassignedStudents"
              :key="student.id"
              class="card student-card"
              :draggable="!saving"
              @dragstart="dragStart($event, student)"
              @dragend="dragEnd"
            >
              <div class="card-body p-2 text-center small">
                {{ student.name }}
              </div>
            </div>

            <div
              v-if="unassignedStudents.length === 0"
              class="text-body-secondary text-center small py-3"
            >
              {{ t('notebookClassroomAllAssigned') }}
            </div>
          </div>
        </div>
      </div>

      <!-- Aula -->
      <div class="col-12 col-xl-10">
        <div class="card">
          <div class="card-body overflow-auto">
            <!-- Pizarra -->
            <div class="bg-body-secondary border rounded text-center p-2 mb-4">{{ t('notebookClassroomBoard') }}</div>

            <!-- Cuadrícula -->
            <div
              class="classroom-grid"
              :style="{
                gridTemplateColumns: `repeat(${columns}, minmax(100px, 1fr))`,
              }"
            >
              <div
                v-for="cell in cells"
                :key="`${cell.x}-${cell.y}`"
                class="classroom-cell rounded"
                :class="{
                  'bg-primary-subtle': hoveredCell === `${cell.x}-${cell.y}`,
                }"
                @dragover.prevent="hoveredCell = `${cell.x}-${cell.y}`"
                @dragleave="hoveredCell = null"
                @drop.prevent="dropStudent(cell.x, cell.y)"
              >
                <div
                  v-if="getStudent(cell.x, cell.y)"
                  class="card student-card shadow-sm h-100"
                  :draggable="!saving"
                  @dragstart="dragStart($event, getStudent(cell.x, cell.y)!)"
                  @dragend="dragEnd"
                >
                  <div
                    class="card-body p-2 d-flex align-items-center justify-content-center text-center small"
                  >
                    {{ getStudent(cell.x, cell.y)?.name }}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="card-footer text-body-secondary small">
            {{ t('notebookClassroomPlaced').replace('{placed}', String(students.length - unassignedStudents.length)).replace('{total}', String(students.length)) }}
          </div>
        </div>

        <div class="d-flex flex-wrap align-items-center gap-3 mt-3">
          <!-- Columnas -->
          <div class="input-group input-group-sm w-auto">
            <span class="input-group-text">{{ t('notebookClassroomColumns') }}</span>

            <button
              class="btn btn-outline-secondary"
              :disabled="!canRemoveColumn"
              @click="removeColumn"
            >
              −
            </button>

            <span class="input-group-text">
              {{ columns }}
            </span>

            <button class="btn btn-outline-secondary" @click="addColumn">+</button>
          </div>

          <!-- Filas -->
          <div class="input-group input-group-sm w-auto">
            <span class="input-group-text">{{ t('notebookClassroomRows') }}</span>

            <button class="btn btn-outline-secondary" :disabled="!canRemoveRow" @click="removeRow">
              −
            </button>

            <span class="input-group-text">
              {{ rows }}
            </span>

            <button class="btn btn-outline-secondary" @click="addRow">+</button>
          </div>
        </div>
      </div>
    </div>
    </fieldset>
  </section>
</template>
<style scoped>
.classroom-grid {
  display: grid;
  gap: 8px;
}

.classroom-cell {
  min-height: 85px;
  border: 1px dashed var(--bs-border-color);
  transition: background-color 0.15s;
}

.student-card {
  cursor: grab;
  user-select: none;
}

.student-card:active {
  cursor: grabbing;
}
</style>
