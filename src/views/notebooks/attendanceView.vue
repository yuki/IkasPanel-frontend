<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AttendanceTable from '@/components/notebooks/AttendanceTable.vue'
import { generatedApi } from '@/services/api'
import { loadStudentAttendance, type StudentAttendanceSnapshot } from '@/services/attendanceService'
import { useLanguage } from '@/services/language'
import { useNotebookStore } from '@/stores/notebook'
import type { NotebookListItem } from '@/types/api'

const props = defineProps<{
  evaluacion: string
  apartado: string
}>()

const route = useRoute()
const notebooks = useNotebookStore()
const { t } = useLanguage()
const notebook = ref<NotebookListItem | null>(null)
const students = ref<{ id: string; name: string; isRepeater: boolean; attendance: StudentAttendanceSnapshot }[]>([])
const loading = ref(true)
const loadError = ref(false)
let request = 0

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const sessions = computed(() => {
  const settings = notebook.value?.settings
  if (!isRecord(settings) || !isRecord(settings.classSessions)) return null
  const value = settings.classSessions[props.evaluacion.toUpperCase()]
  if (!Array.isArray(value)) return null
  const dates = new Set<string>()
  const result: { data: string; duration: number }[] = []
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
})

async function loadAttendance() {
  const currentRequest = ++request
  const id = route.params.id
  loading.value = true
  loadError.value = false
  notebook.value = null
  students.value = []
  if (typeof id !== 'string' || !id) {
    loadError.value = true
    loading.value = false
    return
  }
  try {
    const evaluation = props.evaluacion
    const [data, response] = await Promise.all([
      notebooks.loadNotebook(id),
      generatedApi.api.listNotebookStudents(id),
    ])
    if (currentRequest !== request) return
    const loadedStudents = await Promise.all(response.data.map(async (student) => {
      const surnames = [student.apellido1, student.apellido2].filter(Boolean).join(' ')
      return {
        id: student.id,
        name: surnames ? `${surnames}, ${student.nombre}` : student.nombre,
        isRepeater: student.group_course_id !== student.course_id,
        attendance: await loadStudentAttendance(id, student.id, evaluation),
      }
    }))
    if (currentRequest !== request) return
    notebook.value = data
    students.value = loadedStudents
  } catch {
    if (currentRequest === request) loadError.value = true
  } finally {
    if (currentRequest === request) loading.value = false
  }
}

watch([() => route.params.id, () => props.evaluacion], () => { void loadAttendance() }, { immediate: true })
onUnmounted(() => { request++ })
</script>

<template>
  <p v-if="loading" role="status">{{ t('notebookAttendanceLoading') }}</p>
  <div v-else-if="loadError" class="alert alert-danger" role="alert">
    {{ t('notebookAttendanceLoadError') }}
    <button type="button" class="btn btn-link" @click="loadAttendance">{{ t('retry') }}</button>
  </div>
  <p v-else-if="!sessions" class="alert alert-danger" role="alert">{{ t('notebookSettingsInvalid') }}</p>
  <AttendanceTable
    v-else
    :key="`${notebook?.id}:${evaluacion}`"
    :evaluation-id="evaluacion"
    :notebook-id="notebook!.id"
    :students="students"
    :sessions="sessions"
    :total-course-hours="notebook!.module.horas"
  />
</template>
