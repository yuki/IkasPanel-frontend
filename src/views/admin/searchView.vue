<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import TitlePagination from '@/components/tables/titlePagination.vue'
import StudentsTable from '@/components/tables/studentsTable.vue'
import TablePagination from '@/components/tables/tablePagination.vue'
import { usePaginatedTable } from '@/composables/usePaginatedTable'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import type { Student } from '@/types/api'

type SearchQuery = Parameters<typeof generatedApi.api.searchStudents>[0]
type StudentSortField = NonNullable<SearchQuery['sort_by']>
const sortableFields = ['cod_alumno', 'nombre', 'apellido1', 'email'] as const satisfies readonly StudentSortField[]
const route = useRoute()
const { t } = useLanguage()
const searchText = computed(() => typeof route.query.q === 'string' ? route.query.q.trim() : '')
const validSearch = computed(() => searchText.value.length >= 5 && searchText.value.length <= 255)
const {
  pageData: studentsPage, loading, error, invalidPage, invalidPageSize, invalidSort,
  pageSize, sortBy, sortDirection, changePageSize, changeSort, refresh,
} = usePaginatedTable<Student, StudentSortField>(
  'adminSearch',
  sortableFields,
  async (query) => {
    if (!validSearch.value) throw new Error('Invalid search')
    return (await generatedApi.api.searchStudents({ ...query, q: searchText.value })).data
  },
  () => route.query.q,
)
</script>

<template>
  <section>
    <TitlePagination :title="t('searchResults')" :page-size="pageSize" @update:page-size="changePageSize" />
    <p v-if="!validSearch" role="alert">{{ t('searchMinimum') }}</p>
    <p v-else-if="loading" role="status">{{ t('studentsLoading') }}</p>
    <div v-else-if="error" class="alert alert-danger" role="alert">
      {{ t(invalidPageSize ? 'invalidPageSize' : invalidPage ? 'invalidPage' : invalidSort ? 'invalidSort' : 'studentsLoadError') }}
      <RouterLink v-if="invalidPage || invalidPageSize || invalidSort" :to="{ name: 'adminSearch', query: { q: searchText } }" class="alert-link">{{ t('firstPage') }}</RouterLink>
      <button v-else type="button" class="btn btn-link" @click="refresh">{{ t('retry') }}</button>
    </div>
    <template v-else-if="studentsPage">
      <p v-if="!studentsPage.data.length">{{ t('searchStudentsEmpty') }}</p>
      <StudentsTable v-else :students="studentsPage.data" :sort-by="sortBy" :sort-direction="sortDirection" @sort="changeSort" />
      <TablePagination :pagination="studentsPage" />
    </template>
  </section>
</template>