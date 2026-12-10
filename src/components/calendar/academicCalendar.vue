<script setup lang="ts">
import { computed } from 'vue'
import { format } from 'date-fns'
import { es, eu } from 'date-fns/locale'
import { useLanguage, type MessageKey } from '@/services/language'

const props = defineProps({
  year: {
    type: Number,
    default: new Date().getFullYear()
  },
  schoolDays: {
    type: Array,
    default: () => []
  },
  noClassDays: {
    type: Array,
    default: () => []
  },
  range: {
    type: Array,
    default: () => []
  },
  holidays: {
    type: Array,
    default: () => []
  },
  carnival: {
    type: Array,
    default: () => []
  },
  localHolidays: {
    type: Array,
    default: () => []
  },
  vacations: {
    type: Array,
    default: () => []
  },
  bridges: {
    type: Array,
    default: () => []
  }
})

const { language, t } = useLanguage()
const locale = computed(() => language.value === 'eu' ? eu : es)
const weekdays = computed(() => Array.from({ length: 7 }, (_, index) =>
  format(new Date(2024, 0, index + 1), 'EEEEEE', { locale: locale.value }),
))

const categories = [
  { key: 'holiday', label: 'calendarHolidays', color: '#842029' },
  { key: 'bridge', label: 'calendarBridges', color: '#854d0e' },
  { key: 'vacation', label: 'calendarVacations', color: '#ed80c1' },
  { key: 'carnival', label: 'calendarCarnival', color: '#6b21a8' },
  { key: 'local-holiday', label: 'calendarLocalHolidays', color: '#9a3412' },
  { key: 'no-class', label: 'calendarNoClassDays', color: '#cecc40' },
] as const satisfies readonly { key: string, label: MessageKey, color: string }[]

// Convertir una fecha a YYYY-MM-DD (hora local)
function dateKey(date: Date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')

  return `${y}-${m}-${d}`
}

const holidaySet = computed(() => new Set(props.holidays))
const bridgeSet = computed(() => new Set(props.bridges))
const vacationSet = computed(() => new Set(props.vacations))
const carnivalSet = computed(() => new Set(props.carnival))
const localHolidaySet = computed(() => new Set(props.localHolidays))
const noClassSet = computed(() => new Set(props.noClassDays))

const months = computed(() => {
  const [start, end] = props.range
  const [schoolDaysStart, schoolDayEnd] = props.schoolDays

  if (!(start instanceof Date) || !(end instanceof Date)) {
    return []
  }

  const result = []
  const sets = {
    holiday: holidaySet.value,
    bridge: bridgeSet.value,
    vacation: vacationSet.value,
    carnival: carnivalSet.value,
    'local-holiday': localHolidaySet.value,
    'no-class': noClassSet.value,
  }

  const cursor = new Date(props.year,8,1)
  const last = new Date(props.year+1,7,1)

  while (cursor <= last) {
    const year = cursor.getFullYear()
    const month = cursor.getMonth()

    const offset = (new Date(year, month, 1).getDay() + 6) % 7
    const totalDays = new Date(year, month + 1, 0).getDate()

    const days = [
      ...Array(offset).fill(null),
      ...Array.from({ length: totalDays }, (_, i) => {
        const date = new Date(year, month, i + 1)
        const key = dateKey(date)

        let type = ''

        if (typeof schoolDaysStart === 'string' && typeof schoolDayEnd === 'string' &&
            key >= schoolDaysStart && key <= schoolDayEnd) {
          type = 'school-day'
        }

        if (date.getDay() === 0 || date.getDay() === 6) {
          type = 'weekend'
        }

        const matches = categories.filter((category) => sets[category.key].has(key))
        if (matches.length) type = matches[0]!.key

        return {
          key,
          number: i + 1,
          type,
          description: matches.map((category) => t(category.label)).join(', '),
          color: matches[0]?.color,
          background: matches.length > 1
            ? `linear-gradient(90deg, ${matches.map((category, index) =>
              `${category.color} ${index * 100 / matches.length}% ${(index + 1) * 100 / matches.length}%`).join(', ')})`
            : undefined,
        }
      })
    ]

    result.push({
      key: `${year}-${month}`,
      title: format(cursor, 'LLLL yyyy', { locale: locale.value }),
      days
    })

    cursor.setMonth(cursor.getMonth() + 1)
  }

  return result
})
</script>

<template>
  <section>
    <div v-if="months.length" class="academic-calendar">

      <div v-for="month in months" :key="month.key" class="card">

        <div class="card-header text-center fw-bold text-capitalize">
          {{ month.title }}
        </div>

        <div class="card-body p-2">

          <div class="month-grid">
            <div v-for="day in weekdays" :key="day" class="weekday">
              {{ day }}
            </div>

            <div v-for="(day, index) in month.days" :key="day?.key ?? `empty-${index}`" class="day"
              :class="[day?.type === 'school-day' ? 'schoolday' : day?.type, { presentationDay: day && day.key === props.schoolDays[0] }]"
              :style="{ backgroundColor: day?.color, backgroundImage: day?.background }"
              :title="day?.description || undefined"
              :aria-label="day?.description ? `${day.number}: ${day.description}` : undefined">

              {{ day?.number ?? '' }}

            </div>
          </div>

        </div>
      </div>

    </div>

    <div v-else class="text-muted">
      {{ t('calendarSelectRange') }}
    </div>

    <div v-if="months.length" class="mt-3 d-flex flex-wrap gap-3">
      <span>
        <span class="legend presentationDay"></span>
        {{ t('calendarPresentation') }}
      </span>
      <span>
        <span class="legend schoolday"></span>
        {{ t('calendarSchoolDay') }}
      </span>
      <span>
        <span class="legend weekend"></span>
        {{ t('calendarWeekend') }}
      </span>
      <span v-for="category in categories" :key="category.key">
        <span class="legend" :style="{ backgroundColor: category.color }"></span>
        {{ t(category.label) }}
      </span>
    </div>
  </section>

</template>

<style scoped>
.academic-calendar {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, max(230px, calc((100% - 3rem) / 4))), 1fr));
  gap: 1rem;
}

@media (max-width: 768px) {
  .academic-calendar {
    grid-template-columns: 1fr;
  }
}

.month-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 3px;
}

.weekday {
  text-align: center;
  font-size: 0.8rem;
  font-weight: bold;
  color: var(--bs-secondary-color);
}

.day {
  text-align: center;
  padding: 5px 0;
  border-radius: 4px;
  font-size: 0.85rem;
}

.weekend {
  background-color: #666;
  color: #ffffff;
}

.schoolday {
  background-color: #d1e7dd;
  color: #0f5132;
}

.holiday,
.bridge,
.vacation,
.carnival,
.local-holiday,
.presentationDay,
.no-class {
  color: #fff;
}

.presentationDay {
  background-color: #4ece40;
}

.legend {
  display: inline-block;
  width: 12px;
  height: 12px;
  border-radius: 3px;
  vertical-align: middle;
  margin-right: 4px;
}
</style>
