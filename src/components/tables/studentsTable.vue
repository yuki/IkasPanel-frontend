<script setup lang="ts">
import { useLanguage } from '@/services/language'
import type { generatedApi } from '@/services/api'
import type { Student } from '@/types/api'
import { useTheme } from '@/services/theme'
import SortableHeader from '@/components/tables/sortableHeader.vue'
const { resolvedTheme } = useTheme()

type StudentSortField = NonNullable<NonNullable<Parameters<typeof generatedApi.api.listStudents>[0]>['sort_by']>
defineProps<{
  students: Student[]
  sortBy: StudentSortField | null
  sortDirection: 'asc' | 'desc'
}>()
const emit = defineEmits<{ sort: [field: StudentSortField, direction: 'asc' | 'desc'] }>()
const { t } = useLanguage()
</script>

<template>
  <div class="table-responsive border rounded-3 overflow-auto my-4">
    <table class="table table-striped table-hover mb-0">
      <thead :class="`${resolvedTheme === 'light' ? 'table-dark' : 'table-light'}`">
        <tr>
          <SortableHeader :label="t('studentCode')" :direction="sortBy === 'cod_alumno' ? sortDirection : null" @sort="emit('sort', 'cod_alumno', $event)" />
          <SortableHeader :label="t('firstName')" :direction="sortBy === 'nombre' ? sortDirection : null" @sort="emit('sort', 'nombre', $event)" />
          <SortableHeader :label="t('firstSurname')" :direction="sortBy === 'apellido1' ? sortDirection : null" @sort="emit('sort', 'apellido1', $event)" />
          <th scope="col">{{ t('secondSurname') }}</th>
          <SortableHeader :label="t('email')" :direction="sortBy === 'email' ? sortDirection : null" @sort="emit('sort', 'email', $event)" />
        </tr>
      </thead>
      <tbody class="table-group-divider">
        <tr v-for="student in students" :key="student.id" class="position-relative">
          <td>{{ student.cod_alumno }}</td>
          <td><RouterLink class="stretched-link" :to="{ name: 'adminStudentInfo', params: { id: student.id }, query: $route.query }">{{ student.nombre }}</RouterLink></td>
          <td>{{ student.apellido1 }}</td>
          <td>{{ student.apellido2 }}</td>
          <td>{{ student.email }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>