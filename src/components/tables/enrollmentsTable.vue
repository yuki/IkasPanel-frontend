<script setup lang="ts">
import { useLanguage } from '@/services/language'
import type { generatedApi } from '@/services/api'
import { useTheme } from '@/services/theme'
import SortableHeader from '@/components/tables/sortableHeader.vue'
import type { Enrollment } from '@/types/api'

type EnrollmentSortField = NonNullable<NonNullable<Parameters<typeof generatedApi.api.listEnrollments>[0]>['sort_by']>
const { resolvedTheme } = useTheme()
defineProps<{
  enrollments: Enrollment[]
  sortBy: EnrollmentSortField | null
  sortDirection: 'asc' | 'desc'
}>()
const emit = defineEmits<{ sort: [field: EnrollmentSortField, direction: 'asc' | 'desc'] }>()
const { t } = useLanguage()

function display(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

function studentName(enrollment: Enrollment): string {
  const student = enrollment.student
  if (!student) return '—'
  return [student.nombre, student.apellido1, student.apellido2].filter(Boolean).join(' ')
}

function cycleName(enrollment: Enrollment): string {
  const name = enrollment.cycle?.nombre
  if (!name) return display(name)
  const characters = Array.from(name)
  if (characters.length <= 50) return name
  return `${characters.slice(0, 50).join('')}...`
}

function enrollmentShift(value: Enrollment['turno']): string {
  if (value === 'Matutino') return t('morning')
  if (value === 'Vespertino') return t('afternoon')
  return display(value)
}
</script>

<template>
  <div class="table-responsive border rounded-3 overflow-auto my-4">
    <table class="table table-striped table-hover mb-0">
      <thead :class="`${resolvedTheme === 'light' ? 'table-dark' : 'table-light'}`">
        <tr>
          <SortableHeader class="student-column" :label="t('student')" :direction="sortBy === 'student.apellido1' ? sortDirection : null" @sort="emit('sort', 'student.apellido1', $event)" />
          <SortableHeader :label="t('academicYear')" :direction="sortBy === 'year' ? sortDirection : null" @sort="emit('sort', 'year', $event)" />
          <SortableHeader class="cycle-column" :label="t('cycles')" :direction="sortBy === 'cycle.nombre' ? sortDirection : null" @sort="emit('sort', 'cycle.nombre', $event)" />
          <SortableHeader :label="t('level')" :direction="sortBy === 'level.nombre' ? sortDirection : null" @sort="emit('sort', 'level.nombre', $event)" />

          <SortableHeader :label="t('shift')" :direction="sortBy === 'turno' ? sortDirection : null" @sort="emit('sort', 'turno', $event)" />
        </tr>
      </thead>
      <tbody class="table-group-divider">
        <tr v-for="enrollment in enrollments" :key="enrollment.id" class="position-relative">
          <td class="student-column">
            <RouterLink :to="{ name: 'adminStudentInfo', params: { id: enrollment.student_id } }">{{ studentName(enrollment) }}</RouterLink>
          </td>
          <td>
            <RouterLink :to="{ name: 'adminEnrollmentInfo', params: { id: enrollment.id } }"
                        :aria-label="`${t('enrollmentDetails')}: ${studentName(enrollment)}, ${enrollment.year_id}`">
              {{ enrollment.year_id }}
            </RouterLink>
          </td>
          <td class="cycle-column text-nowrap" :title="enrollment.cycle?.nombre ?? undefined">{{ cycleName(enrollment) }}</td>
          <td class="text-nowrap">{{ display(enrollment.cycle?.level?.nombre) }}</td>
          <td>{{ enrollmentShift(enrollment.turno) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
/* .student-column {
  min-width: 4rem;
}

.cycle-column {
  max-width: 25rem;
} */
</style>
