<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { format } from 'date-fns'
import { es, eu } from 'date-fns/locale'
import { VueDatePicker } from '@vuepic/vue-datepicker'
import '@vuepic/vue-datepicker/dist/main.css'
import { generatedApi } from '@/services/api'
import { useLanguage, type MessageKey } from '@/services/language'
import type { Level } from '@/types/api'

interface LevelDates {
  level_id: string
  fechas: string[]
}

const props = defineProps<{
  levels: Level[]
  calendarId: number
  calendarLevels: unknown
  disabled?: boolean
}>()
const emit = defineEmits<{
  saved: [levels: LevelDates[]]
  'saving-change': [saving: boolean]
}>()

const { t, language } = useLanguage()
const fields: readonly (readonly MessageKey[])[] = [
  ['levelDateStart'],
  ['levelFirstEvaluation', 'levelDateEnd'],
  ['levelFirstEvaluation', 'levelEvaluation'],
  ['levelSecondEvaluation', 'levelDateEnd'],
  ['levelSecondEvaluation', 'levelEvaluation'],
  ['levelFirstFinal'],
  ['levelFirstFinal', 'levelEvaluation'],
  ['levelSecondFinal'],
  ['levelSecondFinal', 'levelEvaluation'],
]
const rows = ref<Record<string, string[]>>({})
const otherLevels = ref<LevelDates[]>([])
const sourceSnapshot = ref('')
const saving = ref(false)
const saved = ref(false)
const error = ref<MessageKey | null>(null)
const conflict = ref(false)
let active = true
let initialized = false
let sourceValue = ''

const pickerFormats = { month: 'LLLL', weekDay: 'EEEEEE', input: 'yyyy/MM/dd', preview: 'yyyy/MM/dd' }


function parseDate(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Invalid level date')
  const [year, month, day] = value.split('-').map(Number)
  if (year === undefined || month === undefined || day === undefined) throw new Error('Invalid level date')
  const date = new Date(year, month - 1, day)
  if (format(date, 'yyyy-MM-dd') !== value) throw new Error('Invalid level date')
  return date
}

function readEntries(value: unknown): LevelDates[] {
  if (value === null || value === undefined) return []
  if (!Array.isArray(value)) throw new Error('Invalid calendar levels')
  const ids = new Set<string>()
  return value.map((entry: unknown) => {
    if (!entry || typeof entry !== 'object' ||
        !('level_id' in entry) || typeof entry.level_id !== 'string' || !entry.level_id ||
        !('fechas' in entry) || !Array.isArray(entry.fechas) || entry.fechas.length !== fields.length ||
        Object.keys(entry).some((key) => key !== 'level_id' && key !== 'fechas') ||
        ids.has(entry.level_id)) {
      throw new Error('Invalid calendar level')
    }
    const dates = entry.fechas.map((date: unknown) => {
      if (date === null) return ''
      if (typeof date !== 'string') throw new Error('Invalid level date')
      if (date) parseDate(date)
      return date
    })
    ids.add(entry.level_id)
    return { level_id: entry.level_id, fechas: dates }
  })
}

const payload = computed<LevelDates[]>(() => [
  ...props.levels.map((level) => ({
    level_id: level.id,
    fechas: [...(rows.value[level.id] ?? Array(fields.length).fill(''))],
  })),
  ...otherLevels.value,
])
const dirty = computed(() => JSON.stringify(payload.value) !== sourceSnapshot.value)
const canSave = computed(() => props.levels.length > 0 && dirty.value && !saving.value &&
  !props.disabled && !conflict.value &&
  error.value !== 'levelDatesLoadError' && error.value !== 'levelDatesInvalid')

function loadDates(value: unknown) {
  try {
    const entries = readEntries(value)
    const byId = new Map(entries.map((entry) => [entry.level_id, entry.fechas]))
    rows.value = Object.fromEntries(props.levels.map((level) => [
      level.id, [...(byId.get(level.id) ?? Array(fields.length).fill(''))],
    ]))
    const ids = new Set(props.levels.map((level) => level.id))
    otherLevels.value = entries.filter((entry) => !ids.has(entry.level_id))
    sourceSnapshot.value = JSON.stringify(entries)
    sourceValue = JSON.stringify(entries)
    initialized = true
    error.value = null
    conflict.value = false
    saved.value = false
  } catch {
    error.value = 'levelDatesLoadError'
  }
}

watch(() => props.calendarLevels, (value) => {
  let entries: LevelDates[]
  try {
    entries = readEntries(value)
  } catch {
    error.value = 'levelDatesLoadError'
    return
  }
  if (initialized && JSON.stringify(entries) === sourceValue) {
    if (error.value === 'levelDatesLoadError') {
      error.value = conflict.value ? 'levelDatesConflict' : null
    }
    return
  }
  if (initialized && dirty.value) {
    conflict.value = true
    error.value = 'levelDatesConflict'
    return
  }
  loadDates(entries)
}, { immediate: true })

function updateDate(levelId: string, index: number, value: unknown) {
  if (value !== null && (!(value instanceof Date) || Number.isNaN(value.getTime()))) {
    error.value = 'levelDatesInvalid'
    return
  }
  const dates = rows.value[levelId]
  if (!dates) {
    error.value = 'levelDatesLoadError'
    return
  }
  dates[index] = value === null ? '' : format(value, 'yyyy-MM-dd')
  error.value = null
  saved.value = false
}

async function saveDates() {
  if (!canSave.value) return
  const submitted = payload.value
  saving.value = true
  emit('saving-change', true)
  error.value = null
  saved.value = false
  try {
    const { data } = await generatedApi.api.updateCalendar(props.calendarId, { levels: submitted })
    if (!active) return
    if (data.id !== props.calendarId || !Array.isArray(data.levels)) throw new Error('Invalid calendar response')
    const entries = readEntries(data.levels)
    if (entries.length !== submitted.length || submitted.some((item) => {
      const received = entries.find((entry) => entry.level_id === item.level_id)
      return !received || received.fechas.some((date, index) => date !== item.fechas[index])
    })) throw new Error('Calendar levels were not saved')
    loadDates(entries)
    emit('saved', entries)
    saved.value = true
  } catch {
    if (active) error.value = 'levelDatesSaveError'
  } finally {
    if (active) {
      saving.value = false
      emit('saving-change', false)
    }
  }
}

onUnmounted(() => { active = false })
</script>

<template>
  <div class="levelsContainer py-5">
    <h2>{{ t('level') }}</h2>
    <div v-if="error" class="alert alert-danger" role="alert">
      {{ t(error) }}
      <button v-if="conflict" type="button" class="btn btn-link" @click="loadDates(calendarLevels)">
        {{ t('levelDatesReload') }}
      </button>
    </div>
    <p v-if="saved" class="alert alert-success" role="status">{{ t('levelDatesSaved') }}</p>
    <p v-if="!levels.length">{{ t('levelsEmpty') }}</p>
    <template v-else-if="error !== 'levelDatesLoadError'">
      <div class="table-responsive border rounded-3 overflow-auto">
        <table class="table table-bordered table-sm table-striped table-hover align-middle text-center mb-0">
          <thead>
            <tr>
              <th rowspan="2" scope="col">{{ t('level') }}</th>
              <th rowspan="2" scope="col">{{ t('levelDateStart') }}</th>
              <th colspan="2" scope="colgroup">{{ t('levelFirstEvaluation') }}</th>
              <th colspan="2" scope="colgroup">{{ t('levelSecondEvaluation') }}</th>
              <th colspan="4" scope="colgroup">{{ t('levelFinals') }}</th>
            </tr>
            <tr>
              <th scope="col">{{ t('levelDateEnd') }}</th>
              <th scope="col">{{ t('levelEvaluation') }}</th>
              <th scope="col">{{ t('levelDateEnd') }}</th>
              <th scope="col">{{ t('levelEvaluation') }}</th>
              <th scope="col">{{ t('levelFirstFinal') }}</th>
              <th scope="col">{{ t('levelEvaluation') }}</th>
              <th scope="col">{{ t('levelSecondFinal') }}</th>
              <th scope="col">{{ t('levelEvaluation') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="level in levels" :key="level.id">
              <th scope="row" class="text-start text-nowrap">{{ level.nombre }}</th>
              <td v-for="(field, index) in fields" :key="index">
                <label :for="`level-${level.id}-${index}`" class="visually-hidden">
                  {{ level.nombre }} - {{ field.map((key) => t(key)).join(' - ') }}
                </label>
                <VueDatePicker
                  :model-value="rows[level.id]?.[index] ? parseDate(rows[level.id]![index]!) : null"
                  :input-attrs="{ id: `level-${level.id}-${index}` }"
                  :time-config="{ enableTimePicker: false }"
                  :formats="pickerFormats"
                  :locale="language === 'eu' ? eu : es"
                  :disabled="saving || disabled || conflict"
                  auto-apply
                  text-input
                  teleport
                  @update:model-value="updateDate(level.id, index, $event)"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <button type="button" class="btn btn-primary mt-3" :disabled="!canSave" @click="saveDates">
        {{ saving ? t('saving') : t('save') }}
      </button>
    </template>

  </div>
</template>
