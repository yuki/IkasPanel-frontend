<script setup lang="ts">
import PageSizeSelect from '@/components/tables/pageSizeSelect.vue'
import StudentsTable from '@/components/tables/studentsTable.vue'
import TablePagination from '@/components/tables/tablePagination.vue'
import { usePaginatedTable } from '@/composables/usePaginatedTable'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import type { Student } from '@/types/api'

type StudentsQuery = NonNullable<Parameters<typeof generatedApi.api.listStudents>[0]>
type StudentSortField = NonNullable<StudentsQuery['sort_by']>
const sortableFields = ['cod_alumno', 'nombre', 'apellido1', 'email'] as const satisfies readonly StudentSortField[]

const { t } = useLanguage()
const {
  pageData: studentsPage, loading, error, invalidPage, invalidPageSize, invalidSort,
  pageSize, sortBy, sortDirection, changePageSize, changeSort, refresh,
} = usePaginatedTable<Student, StudentSortField>(
  'adminStudents',
  sortableFields,
  async (query) => (await generatedApi.api.listStudents(query)).data,
)
</script>

<template>
  <section>
    <h1>{{ t('students') }}</h1>
    
    <PageSizeSelect v-if="pageSize !== null" class="mb-3" :model-value="pageSize" @update:model-value="changePageSize" />
    
    <p v-if="loading" role="status">{{ t('studentsLoading') }}</p>

    <div v-else-if="error" class="alert alert-danger" role="alert">
      {{ t(invalidPageSize ? 'invalidPageSize' : invalidPage ? 'invalidPage' : invalidSort ? 'invalidSort' : 'studentsLoadError') }}
      <RouterLink v-if="invalidPage || invalidPageSize || invalidSort" :to="{ name: 'adminStudents' }" class="alert-link">{{ t('firstPage') }}</RouterLink>
      <button v-else type="button" class="btn btn-link" @click="refresh">{{ t('retry') }}</button>
    </div>
    
    <template v-else-if="studentsPage">
      <p v-if="!studentsPage.data.length">{{ t('studentsEmpty') }}</p>

      <StudentsTable v-else :students="studentsPage.data" :sort-by="sortBy" :sort-direction="sortDirection" @sort="changeSort" />
      
      <TablePagination :pagination="studentsPage" />
    </template>
  </section>
</template>