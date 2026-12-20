<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AttendanceTable from '@/components/notebooks/AttendanceTable.vue'
import { generatedApi } from '@/services/api'
import { loadNotebookStudentsAttendance, type StudentAttendanceSnapshot } from '@/services/attendanceService'
import { getNotebookEvaluationKey } from '@/services/notebookEvaluation'
import { getNotebookSessions } from '@/services/notebookSessions'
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

const evaluationKey = computed(() => getNotebookEvaluationKey(props.evaluacion))

const sessions = computed(() => getNotebookSessions(notebook.value?.settings, props.evaluacion))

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
    const [data, response, attendance] = await Promise.all([
      notebooks.loadNotebook(id),
      generatedApi.api.listNotebookStudents(id),
      loadNotebookStudentsAttendance(id, evaluation),
    ])
    if (currentRequest !== request) return
    const ids = new Set(response.data.map((student) => student.id))
    if (ids.size !== response.data.length || attendance.size !== ids.size ||
        [...ids].some((studentId) => !attendance.has(studentId))) {
      throw new Error('Attendance does not match notebook students')
    }
    const loadedStudents = response.data.map((student) => {
      const snapshot = attendance.get(student.id)
      if (!snapshot) throw new Error('Missing student attendance')
      const surnames = [student.apellido1, student.apellido2].filter(Boolean).join(' ')
      return {
        id: student.id,
        name: surnames ? `${surnames}, ${student.nombre}` : student.nombre,
        isRepeater: student.group_course_id !== student.course_id,
        attendance: snapshot,
      }
    })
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
  <section>

    <h1 class="pb-4">{{ t('notebookAttendance') }}<template v-if="evaluationKey"> · {{ t(evaluationKey) }}</template></h1>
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
  </section>
</template>
