<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { VueDatePicker } from '@vuepic/vue-datepicker'
import '@vuepic/vue-datepicker/dist/main.css'
import { es, eu } from 'date-fns/locale'
import AcademicCalendar from '@/components/calendar/academicCalendar.vue'
import { generatedApi } from '@/services/api'
import { useLanguage, type MessageKey } from '@/services/language'
import { useYearStore } from '@/stores/year'
import type { Calendar, CalendarUpdate, Level } from '@/types/api'
import LevelDatesTable from '@/components/calendar/levelDatesTable.vue'
const dateFields = [
  { key: 'festivos', label: 'calendarHolidays' },
  { key: 'puentes', label: 'calendarBridges' },
  { key: 'vacaciones', label: 'calendarVacations' },
  { key: 'carnaval', label: 'calendarCarnival' },
  { key: 'lectivos_sin_clase', label: 'calendarNoClassDays' },
  { key: 'fiestas_locales', label: 'calendarLocalHolidays' },
] as const satisfies readonly { key: keyof CalendarUpdate; label: MessageKey }[]
type DateField = (typeof dateFields)[number]['key']
type DateSelections = Record<DateField, Date[] | null>

const { t, language } = useLanguage()
const pickerFormats = { month: 'LLLL', weekDay: 'EEEEEE', input: 'yyyy/MM/dd', preview: 'yyyy/MM/dd' }
const yearStore = useYearStore()
const calendar = ref<Calendar | null>(null)
const dateRange = ref<Date[] | null>(null)
const dateSelections = ref<DateSelections>(emptySelections())
const noClassDays = ref<string[]>([])
const initialDates = ref<Record<DateField, string[]>>({
  festivos: [],
  puentes: [],
  vacaciones: [],
  carnaval: [],
  lectivos_sin_clase: [],
  fiestas_locales: [],
})
const loading = ref(false)
const saving = ref(false)
const saved = ref(false)
const error = ref<MessageKey | null>(null)
const levels = ref<Level[]>([])
const levelsLoading = ref(true)
const levelsError = ref(false)
const levelSaving = ref(false)
const isMobile = ref(false)
let requestId = 0
let levelsRequestId = 0

function updateViewport() {
  isMobile.value = window.innerWidth <= 768
}

function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function parseDate(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) throw new Error('Invalid calendar date')
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  if (dateKey(date) !== value) throw new Error('Invalid calendar date')
  return date
}

function emptySelections(): DateSelections {
  return {
    festivos: [],
    puentes: [],
    vacaciones: [],
    carnaval: [],
    lectivos_sin_clase: [],
    fiestas_locales: [],
  }
}

function parseDates(value: unknown, allowRanges: boolean): Date[] {
  if (value === null || value === undefined) return []
  if (!Array.isArray(value)) throw new Error('Invalid calendar dates')
  const dates = new Map<string, Date>()
  for (const item of value) {
    if (typeof item === 'string') {
      const date = parseDate(item)
      dates.set(dateKey(date), date)
    } else if (
      allowRanges &&
      item &&
      typeof item === 'object' &&
      Object.keys(item).every((key) => key === 'inicio' || key === 'fin') &&
      typeof item.inicio === 'string' &&
      typeof item.fin === 'string'
    ) {
      const start = parseDate(item.inicio)
      const end = parseDate(item.fin)
      if (start > end || end.getFullYear() - start.getFullYear() > 10)
        throw new Error('Invalid vacation range')
      for (const date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
        dates.set(dateKey(date), new Date(date))
      }
    } else {
      throw new Error('Invalid calendar date')
    }
  }
  return [...dates.values()].sort((a, b) => a.getTime() - b.getTime())
}

function selectionKeys(dates: Date[] | null): string[] | null {
  if (dates === null) return []
  if (
    !Array.isArray(dates) ||
    !dates.every((date) => date instanceof Date && !Number.isNaN(date.getTime()))
  )
    return null
  return [...new Set(dates.map(dateKey))].sort()
}

function readCalendar(data: Calendar) {
  const start = parseDate(data.inicio_curso_lectivo)
  const end = parseDate(data.fin_curso_lectivo)
  if (start > end) throw new Error('Invalid calendar range')
  const selections = emptySelections()
  const original: Record<DateField, string[]> = {
    festivos: [],
    carnaval: [],
    fiestas_locales: [],
    vacaciones: [],
    puentes: [],
    lectivos_sin_clase: [],
  }
  for (const field of dateFields) {
    const dates = parseDates(data[field.key], field.key === 'vacaciones')
    selections[field.key] = dates
    original[field.key] = dates.map(dateKey)
  }
  return {
    range: [start, end],
    selections,
    original,
    noClassDays: parseDates(data.lectivos_sin_clase, false).map(dateKey),
  }
}

const rangeKeys = computed(() => {
  const range = dateRange.value
  if (
    !range ||
    range.length !== 2 ||
    !range.every((date) => date instanceof Date && !Number.isNaN(date.getTime()))
  )
    return null
  const [start, end] = range
  if (!start || !end || start > end) return null
  return [dateKey(start), dateKey(end)] as [string, string]
})
const selectedKeys = computed(() => {
  const result = {} as Record<DateField, string[] | null>
  for (const field of dateFields) result[field.key] = selectionKeys(dateSelections.value[field.key])
  return result
})
const changedFields = computed(() =>
  dateFields.filter(
    ({ key }) =>
      JSON.stringify(selectedKeys.value[key]) !== JSON.stringify(initialDates.value[key]),
  ),
)
const canSave = computed(() => {
  const range = rangeKeys.value
  return (
    !!calendar.value &&
    !!range &&
    !saving.value &&
    !levelSaving.value &&
    dateFields.every(({ key }) => selectedKeys.value[key] !== null) &&
    (range[0] !== calendar.value.inicio_curso_lectivo ||
      range[1] !== calendar.value.fin_curso_lectivo ||
      changedFields.value.length > 0)
  )
})

async function loadCalendar(year: number | null) {
  const currentRequest = ++requestId
  calendar.value = null
  dateRange.value = null
  dateSelections.value = emptySelections()
  noClassDays.value = []
  error.value = null
  saved.value = false
  saving.value = false
  levelSaving.value = false
  loading.value = year !== null
  if (year === null) return

  try {
    const matches: Calendar[] = []
    let page = 1
    let lastPage: number
    do {
      const { data } = await generatedApi.api.listCalendars({ per_page: 100, page })
      if (
        !Array.isArray(data.data) ||
        data.current_page !== page ||
        !Number.isSafeInteger(data.last_page) ||
        data.last_page < 1
      ) {
        throw new Error('Invalid calendars pagination response')
      }
      matches.push(...data.data.filter((item) => item.year_id === year))
      lastPage = data.last_page
      page++
    } while (page <= lastPage)

    if (currentRequest !== requestId) return
    if (matches.length !== 1) {
      error.value = matches.length ? 'calendarMultiple' : 'calendarEmpty'
      return
    }
    const match = matches[0]
    if (!match) throw new Error('Calendar not found')
    const { data } = await generatedApi.api.showCalendar(match.id)
    if (currentRequest !== requestId) return
    if (data.year_id !== year || data.id !== match.id) throw new Error('Invalid calendar response')
    const parsed = readCalendar(data)
    calendar.value = data
    dateRange.value = parsed.range
    dateSelections.value = parsed.selections
    initialDates.value = parsed.original
    noClassDays.value = parsed.noClassDays
  } catch {
    if (currentRequest === requestId) error.value = 'calendarLoadError'
  } finally {
    if (currentRequest === requestId) loading.value = false
  }
}

async function loadLevels() {
  const currentRequest = ++levelsRequestId
  levelsLoading.value = true
  levelsError.value = false
  try {
    const result: Level[] = []
    let page = 1
    let lastPage: number
    do {
      const { data } = await generatedApi.api.listLevels({ per_page: 100, page, sort_by: 'nombre' })
      if (!Array.isArray(data.data) || data.current_page !== page ||
          !Number.isSafeInteger(data.last_page) || data.last_page < 1) {
        throw new Error('Invalid levels pagination response')
      }
      result.push(...data.data)
      lastPage = data.last_page
      page++
    } while (page <= lastPage)
    if (currentRequest === levelsRequestId) levels.value = result
  } catch {
    if (currentRequest === levelsRequestId) levelsError.value = true
  } finally {
    if (currentRequest === levelsRequestId) levelsLoading.value = false
  }
}

function updateCalendarLevels(value: { level_id: string; fechas: string[] }[]) {
  if (calendar.value) calendar.value = { ...calendar.value, levels: value }
}

async function saveCalendar() {
  const currentCalendar = calendar.value
  const range = rangeKeys.value
  if (!canSave.value || !currentCalendar || !range) return
  const currentRequest = requestId
  saving.value = true
  error.value = null
  saved.value = false
  try {
    const update: CalendarUpdate = {}
    if (
      range[0] !== currentCalendar.inicio_curso_lectivo ||
      range[1] !== currentCalendar.fin_curso_lectivo
    ) {
      update.inicio_curso_lectivo = range[0]
      update.fin_curso_lectivo = range[1]
    }
    for (const { key } of changedFields.value) {
      const dates = selectedKeys.value[key]
      if (dates === null) throw new Error('Invalid calendar dates')
      update[key] = dates
    }
    const { data } = await generatedApi.api.updateCalendar(currentCalendar.id, update)
    if (currentRequest !== requestId) return
    if (data.id !== currentCalendar.id || data.year_id !== currentCalendar.year_id) {
      throw new Error('Invalid calendar response')
    }
    const parsed = readCalendar(data)
    calendar.value = data
    dateRange.value = parsed.range
    dateSelections.value = parsed.selections
    initialDates.value = parsed.original
    noClassDays.value = parsed.noClassDays
    saved.value = true
  } catch {
    if (currentRequest === requestId) error.value = 'calendarSaveError'
  } finally {
    if (currentRequest === requestId) saving.value = false
  }
}

watch(
  () => yearStore.selectedYear,
  (year) => {
    void loadCalendar(year)
  },
  { immediate: true },
)
onMounted(() => {
  updateViewport()
  window.addEventListener('resize', updateViewport)
  void loadLevels()
})
onUnmounted(() => {
  requestId++
  levelsRequestId++
  window.removeEventListener('resize', updateViewport)
})
</script>

<template>
  <section class="mb-5">
    <h1>{{ t('calendar') }}</h1>
    <p v-if="loading" role="status">{{ t('calendarLoading') }}</p>
    <p v-else-if="yearStore.selectedYear === null">{{ t('selectYear') }}</p>
    <div v-if="error" class="alert alert-danger" role="alert">
      {{ t(error) }}
      <button
        v-if="error !== 'calendarSaveError'"
        type="button"
        class="btn btn-link"
        @click="loadCalendar(yearStore.selectedYear)"
      >
        {{ t('retry') }}
      </button>
    </div>
    <p v-if="saved" class="alert alert-success" role="status">{{ t('calendarSaved') }}</p>
    <form v-if="calendar && yearStore.selectedYear !== null" @submit.prevent="saveCalendar">
      <div class="calendarioContainer pt-5">
        <div>
          <label for="calendar-range" class="form-label fs-4">{{ t('calendarRange') }}</label>
          <VueDatePicker
            v-model="dateRange"
            :input-attrs="{ id: 'calendar-range', clearable: false }"
            :range="{ partialRange: false }"
            :multi-calendars="isMobile ? false : { solo: true }"
            :time-config="{ enableTimePicker: false }"
            :formats="pickerFormats"
            :disabled="saving || levelSaving"
            :locale="language === 'eu' ? eu : es"
            text-input
            @update:model-value="saved = false"
          />
          <div v-for="field in dateFields" :key="field.key" class="mt-4">
            <label :for="`calendar-${field.key}`" class="form-label fs-4">{{
              t(field.label)
            }}</label>
            <VueDatePicker
              v-model="dateSelections[field.key]"
              :input-attrs="{ id: `calendar-${field.key}` }"
              multi-dates
              :start-date="new Date(yearStore.selectedYear, 8, 1)"
              :time-config="{ enableTimePicker: false }"
              :formats="pickerFormats"
              :disabled="saving || levelSaving"
              :locale="language === 'eu' ? eu : es"
              text-input
              @update:model-value="saved = false"
            />
          </div>
          <button type="submit" class="btn btn-primary mt-3" :disabled="!canSave">
            {{ saving ? t('saving') : t('save') }}
          </button>
        </div>
        <AcademicCalendar
          :year="yearStore.selectedYear"
          :school-days="rangeKeys ?? []"
          :range="dateRange ?? []"
          :no-class-days="noClassDays"
          :holidays="selectedKeys.festivos ?? []"
          :bridges="selectedKeys.puentes ?? []"
          :vacations="selectedKeys.vacaciones ?? []"
          :carnival="selectedKeys.carnaval ?? []"
          :local-holidays="selectedKeys.fiestas_locales ?? []"
        />
      </div>

      <div v-if="levelsLoading" class="py-5">
        <h2>{{ t('level') }}</h2>
        <p role="status">{{ t('levelsLoading') }}</p>
      </div>
      <div v-else-if="levelsError" class="py-5">
        <h2>{{ t('level') }}</h2>
        <div class="alert alert-danger" role="alert">
          {{ t('levelsLoadError') }}
          <button type="button" class="btn btn-link" @click="loadLevels">{{ t('retry') }}</button>
        </div>
      </div>

      <LevelDatesTable
        v-else
        :key="calendar.id"
        :levels="levels"
        :calendar-id="calendar.id"
        :calendar-levels="calendar.levels"
        :disabled="saving"
        @saving-change="levelSaving = $event"
        @saved="updateCalendarLevels"
      />
    </form>
  </section>
</template>

<style scoped>
.calendarioContainer {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 3fr);
  gap: 1rem;
}

.calendarioContainer > * {
  min-width: 0;
}

@media (max-width: 1200px) {
  .calendarioContainer {
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  }
}

@media (max-width: 992px) {
  .calendarioContainer {
    grid-template-columns: 1fr;
  }
}
</style>
