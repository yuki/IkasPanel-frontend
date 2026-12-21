<script setup lang="ts">
import GeneralTable from '@/components/tables/generalTable.vue'
import { useLanguage } from '@/services/language'
import type { AbsenceListItem } from '@/types/api'

defineProps<{
  absences: AbsenceListItem[]
  mode: 'pending' | 'covered' | 'upcoming'
}>()
const emit = defineEmits<{ cover: [absence: AbsenceListItem] }>()

const { t } = useLanguage()
</script>

<template>
  <div class="table-responsive border rounded-3 overflow-auto my-4">
    <GeneralTable>
      <template #thead>
        <tr>
          <th scope="col">{{ t('absenceDate') }}</th>
          <th scope="col">{{ t('absenceHours') }}</th>
          <th scope="col">{{ t('absentTeacher') }}</th>
          <th scope="col">{{ t('absenceGroup') }}</th>
          <th scope="col">{{ t('absenceClassroom') }}</th>
          <th scope="col">{{ t('absenceTask') }}</th>
          <th v-if="mode === 'covered'" scope="col">{{ t('absenceCoveredBy') }}</th>
          <th v-else-if="mode === 'pending'" scope="col"></th>
        </tr>
      </template>
      <template #tbody>
        <tr v-for="absence in absences" :key="absence.id">
          <td><time :datetime="absence.fecha">{{ absence.fecha }}</time></td>
          <td>{{ absence.horas }}</td>
          <td>{{ absence.absent_user?.name ?? t('absenceUnknownTeacher') }}</td>
          <td>{{ absence.group.nombre }}</td>
          <td>{{ absence.aula }}</td>
          <td>{{ absence.tarea }}</td>
          <td v-if="mode === 'covered'">{{ absence.covers.map((cover) => cover.user.name).join(', ') }}</td>
          <td v-else-if="mode === 'pending'" class="text-center">
            <button type="button" class="btn btn-secondary" @click="emit('cover', absence)">{{ t('coverAbsenceAction') }}</button>
          </td>
        </tr>
      </template>
    </GeneralTable>
  </div>
</template>
