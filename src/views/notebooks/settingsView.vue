<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { generatedApi } from '@/services/api'
import { useLanguage, type MessageKey } from '@/services/language'
import { useNotebookStore } from '@/stores/notebook'

const route = useRoute()
const notebooks = useNotebookStore()
const { t } = useLanguage()
const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'] as const
type Day = typeof days[number]
const dayLabels: Record<Day, MessageKey> = {
  monday: 'monday', tuesday: 'tuesday', wednesday: 'wednesday', thursday: 'thursday', friday: 'friday',
}
const hours = ref<Record<Day, number | ''>>({ monday: 0, tuesday: 0, wednesday: 0, thursday: 0, friday: 0 })
const settings = ref<Record<string, unknown>>({})
const weeklyHours = ref<Record<string, unknown>>({})
const loading = ref(true)
const loadError = ref<MessageKey | null>(null)
const saving = ref(false)
const saveError = ref(false)
const saved = ref(false)
let request = 0

const validHours = computed(() => days.every((day) => {
  const value = hours.value[day]
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 24
}))

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function calendarDate(value: unknown): number {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error('Invalid calendar date')
  }
  const date = new Date(`${value}T00:00:00Z`)
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error('Invalid calendar date')
  }
  return date.getTime()
}

function createClassSessions(
  calendar: Awaited<ReturnType<typeof generatedApi.api.showNotebookCalendar>>['data'],
  submittedHours: Record<Day, number | ''>,
) {
  if (!Array.isArray(calendar.level) || !Array.isArray(calendar.noclass) || calendar.level.length < 8) {
    throw new Error('Invalid notebook calendar')
  }
  const dates = calendar.level.slice(0, 8).map(calendarDate)
  const noClass = calendar.noclass.map((entry) => {
    const start = calendarDate(typeof entry === 'string' ? entry : entry?.inicio)
    const end = typeof entry === 'string' ? start : calendarDate(entry?.fin)
    if (start > end) throw new Error('Invalid no-class range')
    return { start, end }
  })

  function sessions(startIndex: number, endIndex: number): { data: string; duration: number }[] {
    const start = dates[startIndex]
    const end = dates[endIndex]
    if (start === undefined || end === undefined || start > end) throw new Error('Invalid evaluation range')
    const result: { data: string; duration: number }[] = []
    for (let timestamp = start; timestamp <= end; timestamp += 86_400_000) {
      const date = new Date(timestamp)
      const day = days[date.getUTCDay() - 1]
      if (day && typeof submittedHours[day] === 'number' && submittedHours[day] > 0 &&
          !noClass.some((range) => timestamp >= range.start && timestamp <= range.end)) {
        result.push({ data: date.toISOString().slice(0, 10), duration: submittedHours[day] })
      }
    }
    return result
  }

  return {
    E1: sessions(0, 1),
    E2: sessions(2, 3),
    E3: sessions(4, 5),
    F1: calendar.level[6],
    F2: calendar.level[7],
  }
}

async function loadSettings(force = false) {
  const currentRequest = ++request
  const id = route.params.id
  loading.value = true
  loadError.value = null
  saving.value = false
  saved.value = false
  saveError.value = false
  if (typeof id !== 'string' || !id) {
    loadError.value = 'notebookSettingsLoadError'
    loading.value = false
    return
  }
  try {
    const data = await notebooks.loadNotebook(id, force)
    if (currentRequest !== request) return
    const existing = data.settings ?? {}
    if (!isRecord(existing) || (existing.weeklyHours !== undefined && !isRecord(existing.weeklyHours))) {
      loadError.value = 'notebookSettingsInvalid'
      return
    }
    const existingHours = isRecord(existing.weeklyHours) ? existing.weeklyHours : {}
    if (days.some((day) => existingHours[day] !== undefined &&
      (typeof existingHours[day] !== 'number' || !Number.isFinite(existingHours[day]) ||
        existingHours[day] < 0 || existingHours[day] > 24))) {
      loadError.value = 'notebookSettingsInvalid'
      return
    }
    settings.value = existing
    weeklyHours.value = existingHours
    for (const day of days) {
      const value = existingHours[day]
      hours.value[day] = typeof value === 'number' ? value : 0
    }
  } catch {
    if (currentRequest === request) loadError.value = 'notebookSettingsLoadError'
  } finally {
    if (currentRequest === request) loading.value = false
  }
}

async function saveSettings() {
  const id = route.params.id
  if (loading.value || loadError.value || saving.value || !validHours.value || typeof id !== 'string' || !id) return
  const currentRequest = request
  const updatedHours = { ...weeklyHours.value, ...hours.value }
  const submittedHours = { ...hours.value }
  saving.value = true
  saved.value = false
  saveError.value = false
  try {
    const { data: calendar } = await generatedApi.api.showNotebookCalendar(id)
    if (currentRequest !== request) return
    const classSessions = createClassSessions(calendar, submittedHours)
    const updatedSettings = { ...settings.value, weeklyHours: updatedHours, classSessions }
    await generatedApi.api.updateNotebook(id, { settings: updatedSettings })
    if (currentRequest !== request) return
    settings.value = updatedSettings
    weeklyHours.value = updatedHours
    notebooks.updateSettings(id, updatedSettings)
    saved.value = true
  } catch {
    if (currentRequest === request) saveError.value = true
  } finally {
    if (currentRequest === request) saving.value = false
  }
}

watch(() => route.params.id, () => { void loadSettings() }, { immediate: true })
onUnmounted(() => { request++ })
</script>

<template>
  <section>
    <h1 class="pb-4">{{ t('notebookSettings') }}</h1>
    <p v-if="loading" role="status">{{ t('notebookSettingsLoading') }}</p>
    <div v-else-if="loadError" class="alert alert-danger" role="alert">
      {{ t(loadError) }}
      <button type="button" class="btn btn-link" @click="loadSettings(true)">{{ t('retry') }}</button>
    </div>
    <form v-else @submit.prevent="saveSettings">
      <p>{{ t('notebookWeeklyHours') }}</p>
      <p v-if="saved" class="alert alert-success" role="status">{{ t('notebookSettingsSaved') }}</p>
      <p v-if="saveError" class="alert alert-danger" role="alert">{{ t('notebookSettingsSaveError') }}</p>
      <fieldset :disabled="saving">
        <div class="table-responsive mb-3">
          <table class="table">
            <thead>
              <tr>
                <th v-for="day in days" :id="`notebook-day-${day}`" :key="day" scope="col">
                  {{ t(dayLabels[day]) }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td v-for="day in days" :key="day">
                  <input :id="`notebook-hours-${day}`" v-model.number="hours[day]" class="form-control"
                         :aria-labelledby="`notebook-day-${day}`" type="number" min="0" max="24"
                         step="any" required @input="saved = false" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <button type="submit" class="btn btn-primary" :disabled="!validHours">
          {{ t(saving ? 'saving' : 'save') }}
        </button>
      </fieldset>
    </form>
  </section>
</template>
