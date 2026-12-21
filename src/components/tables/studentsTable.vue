<script setup lang="ts">
import { useLanguage } from '@/services/language'
import type { generatedApi } from '@/services/api'
import type { Student } from '@/types/api'
import SortableHeader from '@/components/tables/sortableHeader.vue'
import GeneralTable from '@/components/tables/generalTable.vue'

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
    <GeneralTable>
      <template #thead>
        <tr>
          <SortableHeader :label="t('studentCode')" :direction="sortBy === 'cod_alumno' ? sortDirection : null" @sort="emit('sort', 'cod_alumno', $event)" />
          <SortableHeader :label="t('firstName')" :direction="sortBy === 'nombre' ? sortDirection : null" @sort="emit('sort', 'nombre', $event)" />
          <SortableHeader :label="t('firstSurname')" :direction="sortBy === 'apellido1' ? sortDirection : null" @sort="emit('sort', 'apellido1', $event)" />
          <th scope="col">{{ t('secondSurname') }}</th>
          <SortableHeader :label="t('email')" :direction="sortBy === 'email' ? sortDirection : null" @sort="emit('sort', 'email', $event)" />
        </tr>
      </template>
      <template #tbody>
        <tr v-for="student in students" :key="student.id" class="position-relative">
          <td>{{ student.cod_alumno }}</td>
          <td><RouterLink class="stretched-link" :to="{ name: 'adminStudentInfo', params: { id: student.id }, query: $route.query }">{{ student.nombre }}</RouterLink></td>
          <td>{{ student.apellido1 }}</td>
          <td>{{ student.apellido2 }}</td>
          <td>{{ student.email }}</td>
        </tr>
      </template>
    </GeneralTable>
  </div>
</template>