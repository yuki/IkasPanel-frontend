<script setup lang="ts">
import { computed, onBeforeUnmount, onUnmounted, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { format } from 'date-fns'
import { es, eu } from 'date-fns/locale'
import { registerAttendanceNavigationGuard as registerNavigationGuard, useAttendanceAutosave } from '@/composables/useAttendanceAutosave'
import { useLanguage } from '@/services/language'
import { emptyLessonFields, LessonConflictError, loadLessons, saveLesson, type LessonEvaluation, type LessonFields } from '@/services/lessondayService'
import { getNotebookEvaluationKey } from '@/services/notebookEvaluation'
import { getNotebookSessions, type NotebookSession } from '@/services/notebookSessions'
import { useNotebookStore } from '@/stores/notebook'
import { useTheme } from '@/services/theme'

const { resolvedTheme } = useTheme()

const props = defineProps<{ evaluacion: string; apartado: string }>()
const route = useRoute()
const notebooks = useNotebookStore()
const { language, t } = useLanguage()
const evaluationKey = computed(() => getNotebookEvaluationKey(props.evaluacion))

interface LessonRow extends NotebookSession, LessonFields {}

const rows = ref<LessonRow[]>([])
const autosave = shallowRef<ReturnType<typeof useAttendanceAutosave<LessonFields>> | null>(null)
const loading = ref(true)
const loadError = ref(false)
const invalidSettings = ref(false)
const reloading = ref<Record<string, boolean>>({})
const reloadErrors = ref<Record<string, boolean>>({})
let request = 0

const hasChanges = computed(() => autosave.value?.hasUnsavedChanges.value ?? false)

function lessonEvaluation(value: string): LessonEvaluation | undefined {
  const evaluation = value.toLowerCase()
  return evaluation === 'e1' || evaluation === 'e2' || evaluation === 'e3' ? evaluation : undefined
}

async function loadSessions() {
  const currentRequest = ++request
  const id = route.params.id
  const evaluation = lessonEvaluation(props.evaluacion)
  autosave.value?.dispose()
  autosave.value = null
  loading.value = true
  loadError.value = false
  invalidSettings.value = false
  rows.value = []
  reloading.value = {}
  reloadErrors.value = {}
  if (typeof id !== 'string' || !id || !evaluation) {
    loadError.value = true
    loading.value = false
    return
  }
  try {
    const [notebook, snapshots] = await Promise.all([
      notebooks.loadNotebook(id),
      loadLessons(id, evaluation),
    ])
    if (currentRequest !== request) return
    const sessions = getNotebookSessions(notebook.settings, evaluation)
    if (!sessions) {
      invalidSettings.value = true
      return
    }
    rows.value = sessions.map((session) => ({
      ...session, ...(snapshots.get(session.data)?.fields ?? emptyLessonFields()),
    }))
    const loadedRows = rows.value
    autosave.value = useAttendanceAutosave<LessonFields>({
      getPayload: (date) => {
        const row = loadedRows.find((item) => item.data === date)
        if (!row) throw new Error('Missing lesson row')
        return {
          block: row.block, unit: row.unit, name: row.name,
          plannedActivities: row.plannedActivities, completedActivities: row.completedActivities,
          observations: row.observations,
        }
      },
      save: async (date, fields) => {
        snapshots.set(date, await saveLesson(id, evaluation, date, snapshots.get(date), fields))
      },
      isConflict: (error) => error instanceof LessonConflictError,
      errorMessage: 'Error guardando la sesión:',
    })
    lessonSnapshots = snapshots
  } catch (error) {
    if (currentRequest === request) {
      loadError.value = true
      console.error('Error cargando sesiones:', error)
    }
  } finally {
    if (currentRequest === request) loading.value = false
  }
}

let lessonSnapshots: Awaited<ReturnType<typeof loadLessons>> | undefined

async function reloadLesson(date: string) {
  if (!window.confirm(t('notebookLessonReloadConfirm'))) return
  const id = route.params.id
  const evaluation = lessonEvaluation(props.evaluacion)
  const currentRequest = request
  const currentAutosave = autosave.value
  if (typeof id !== 'string' || !evaluation || !currentAutosave || !lessonSnapshots) return
  reloading.value[date] = true
  reloadErrors.value[date] = false
  try {
    const snapshots = await loadLessons(id, evaluation)
    if (currentRequest !== request) return
    const row = rows.value.find((item) => item.data === date)
    if (!row) throw new Error('Missing lesson row')
    const snapshot = snapshots.get(date)
    if (snapshot) lessonSnapshots.set(date, snapshot)
    else lessonSnapshots.delete(date)
    Object.assign(row, snapshot?.fields ?? emptyLessonFields())
    currentAutosave.discard(date)
  } catch (error) {
    if (currentRequest === request) reloadErrors.value[date] = true
    console.error('Error recargando la sesión:', error)
  } finally {
    if (currentRequest === request) reloading.value[date] = false
  }
}

function formatDate(value: string) {
  const [year, month, day] = value.split('-').map(Number)
  return format(new Date(year!, month! - 1, day), 'P', { locale: language.value === 'eu' ? eu : es })
}

const removeNavigationGuard = registerNavigationGuard(() =>
  !hasChanges.value || window.confirm(t('notebookLessonUnsaved')),
)

function warnBeforeUnload(event: BeforeUnloadEvent) {
  if (!hasChanges.value) return
  event.preventDefault()
  event.returnValue = ''
}

window.addEventListener('beforeunload', warnBeforeUnload)
watch([() => route.params.id, () => props.evaluacion], () => { void loadSessions() }, { immediate: true })
onBeforeUnmount(() => {
  removeNavigationGuard()
  window.removeEventListener('beforeunload', warnBeforeUnload)
  autosave.value?.dispose()
})
onUnmounted(() => { request++ })
</script>

<template>
  <section>
    <h1 class="pb-4">{{ t('notebookClassSession') }}<template v-if="evaluationKey"> · {{ t(evaluationKey) }}</template></h1>
    <p v-if="loading" role="status">{{ t('notebookLessonLoading') }}</p>
    <div v-else-if="loadError" class="alert alert-danger" role="alert">
      {{ t('notebookLoadError') }}
      <button type="button" class="btn btn-link" @click="loadSessions">{{ t('retry') }}</button>
    </div>
    <p v-else-if="invalidSettings" class="alert alert-danger" role="alert">{{ t('notebookSettingsInvalid') }}</p>
    <template v-else>
      <div class="table-responsive border rounded-3 overflow-auto my-4">
        <table class="table table-sm table-bordered table-hover align-middle mb-0 attendance-table">
          <thead :class="`${resolvedTheme === 'light' ? 'table-dark' : 'table-light'}`">
            <tr>
              <th rowspan="2" scope="col" class="text-center">{{ t('notebookLessonDate') }}</th>
              <th rowspan="2" scope="col" class="text-center">{{ t('notebookLessonHours') }}</th>
              <th colspan="3" scope="colgroup" class="text-center">{{ t('notebookLessonUnits') }}</th>
              <th rowspan="2" scope="col" class="text-center">{{ t('notebookLessonPlanned') }}</th>
              <th rowspan="2" scope="col" class="text-center">{{ t('notebookLessonCompleted') }}</th>
              <th rowspan="2" scope="col" class="text-center">{{ t('notebookLessonObservations') }}</th>
            </tr>
            <tr>
              <th scope="col" class="text-center">{{ t('notebookLessonBlock') }}</th>
              <th scope="col" class="text-center">{{ t('notebookLessonUnit') }}</th>
              <th scope="col" class="text-center">{{ t('notebookLessonName') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.data">
              <th scope="row">
                <time :datetime="row.data">{{ formatDate(row.data) }}</time>
                <div aria-live="polite">
                  <small v-if="autosave?.status[row.data] === 'conflict'" class="text-danger">
                    {{ t('notebookLessonConflict') }}
                    <button type="button" class="btn btn-link btn-sm p-0" :disabled="reloading[row.data]"
                      @click="reloadLesson(row.data)">{{ t('notebookLessonReload') }}</button>
                    <span v-if="reloadErrors[row.data]">{{ t('notebookLessonReloadError') }}</span>
                  </small>
                  <small v-else-if="autosave?.status[row.data] === 'pending'" class="text-warning">{{ t('notebookAttendancePending') }}</small>
                  <small v-else-if="autosave?.status[row.data] === 'saving'" class="text-primary">{{ t('saving') }}</small>
                  <small v-else-if="autosave?.status[row.data] === 'error'" class="text-danger">
                    {{ t('notebookAttendanceSaveError') }}
                    <button type="button" class="btn btn-link btn-sm p-0" @click="autosave?.retrySave(row.data)">{{ t('retry') }}</button>
                  </small>
                  <small v-else-if="autosave?.status[row.data] === 'saved'" class="text-success">{{ t('notebookAttendanceSaved') }}</small>
                </div>
              </th>
              <td class="text-center">{{ row.duration }} {{ t('notebookAttendanceHourAbbreviation') }}</td>
              <td><input v-model="row.block" class="form-control form-control-sm lesson-short" :disabled="reloading[row.data]" @input="autosave?.scheduleSave(row.data)"
                :aria-label="`${t('notebookLessonBlock')} - ${formatDate(row.data)}`" /></td>
              <td><input v-model="row.unit" class="form-control form-control-sm lesson-short" :disabled="reloading[row.data]" @input="autosave?.scheduleSave(row.data)"
                :aria-label="`${t('notebookLessonUnit')} - ${formatDate(row.data)}`" /></td>
              <td><input v-model="row.name" class="form-control form-control-sm lesson-text" :disabled="reloading[row.data]" @input="autosave?.scheduleSave(row.data)"
                :aria-label="`${t('notebookLessonName')} - ${formatDate(row.data)}`" /></td>
              <td><textarea v-model="row.plannedActivities" class="form-control form-control-sm lesson-text" rows="2" :disabled="reloading[row.data]" @input="autosave?.scheduleSave(row.data)"
                :aria-label="`${t('notebookLessonPlanned')} - ${formatDate(row.data)}`"></textarea></td>
              <td><textarea v-model="row.completedActivities" class="form-control form-control-sm lesson-text" rows="2" :disabled="reloading[row.data]" @input="autosave?.scheduleSave(row.data)"
                :aria-label="`${t('notebookLessonCompleted')} - ${formatDate(row.data)}`"></textarea></td>
              <td><textarea v-model="row.observations" class="form-control form-control-sm lesson-text" rows="2" :disabled="reloading[row.data]" @input="autosave?.scheduleSave(row.data)"
                :aria-label="`${t('notebookLessonObservations')} - ${formatDate(row.data)}`"></textarea></td>
            </tr>
            <tr v-if="rows.length === 0">
              <td colspan="8" class="text-center text-muted">{{ t('notebookLessonEmpty') }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </section>
</template>

<style scoped>
.lesson-short {
  min-width: 5rem;
}

.lesson-text {
  min-width: 10rem;
}
</style>