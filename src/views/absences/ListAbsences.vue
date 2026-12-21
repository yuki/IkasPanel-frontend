<script setup lang="ts">
import TitlePagination from '@/components/tables/titlePagination.vue'
import TablePagination from '@/components/tables/tablePagination.vue'
import { usePaginatedTable } from '@/composables/usePaginatedTable'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { useTheme } from '@/services/theme'
import type { AbsenceListItem } from '@/types/api'

const { t } = useLanguage()
const { resolvedTheme } = useTheme()
const {
  pageData: absencesPage, loading, error, invalidPage, invalidPageSize, invalidSort,
  pageSize, changePageSize, refresh,
} = usePaginatedTable<AbsenceListItem, string>(
  'absences',
  [],
  async ({ page, per_page }) => (await generatedApi.api.listAbsences({ page, per_page })).data,
)
</script>

<template>
  <section>
    <TitlePagination :title="t('absences')" :page-size="pageSize" @update:page-size="changePageSize" />
    <RouterLink :to="{ name: 'createAbsence', query: $route.query }" class="btn btn-primary mb-3">{{ t('create') }}</RouterLink>

    <p v-if="loading" role="status">{{ t('absencesLoading') }}</p>
    <div v-else-if="error" class="alert alert-danger" role="alert">
      {{ t(invalidPageSize ? 'invalidPageSize' : invalidPage ? 'invalidPage' : invalidSort ? 'invalidSort' : 'absencesLoadError') }}
      <RouterLink v-if="invalidPage || invalidPageSize || invalidSort" :to="{ name: 'absences' }" class="alert-link">{{ t('firstPage') }}</RouterLink>
      <button v-else type="button" class="btn btn-link" @click="refresh">{{ t('retry') }}</button>
    </div>
    <template v-else-if="absencesPage">
      <p v-if="!absencesPage.data.length">{{ t('absencesEmpty') }}</p>
      <div v-else class="table-responsive border rounded-3 overflow-auto my-4">
        <table class="table table-striped table-hover mb-0">
          <thead :class="resolvedTheme === 'light' ? 'table-dark' : 'table-light'">
            <tr>
              <th scope="col">{{ t('absenceDate') }}</th>
              <th scope="col">{{ t('absenceHours') }}</th>
              <th scope="col">{{ t('absentTeacher') }}</th>
              <th scope="col">{{ t('absenceGroup') }}</th>
              <th scope="col">{{ t('absenceClassroom') }}</th>
              <th scope="col">{{ t('absenceTask') }}</th>
              <th scope="col"></th>
            </tr>
          </thead>
          <tbody class="table-group-divider">
            <tr v-for="absence in absencesPage.data" :key="absence.id">
              <td><time :datetime="absence.fecha">{{ absence.fecha }}</time></td>
              <td>{{ absence.horas }}</td>
              <td>{{ absence.absent_user.name }}</td>
              <td>{{ absence.group.nombre }}</td>
              <td>{{ absence.aula }}</td>
              <td>{{ absence.tarea }}</td>
              <td><button class="btn btn-secondary">Registrar Guardia</button></td>
            </tr>
          </tbody>
        </table>
      </div>
      <TablePagination :pagination="absencesPage" />
    </template>
  </section>
</template>