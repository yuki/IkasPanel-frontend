<script setup lang="ts">
import { watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import EnrollmentsTable from '@/components/tables/enrollmentsTable.vue'
import PageSizeSelect from '@/components/tables/pageSizeSelect.vue'
import TablePagination from '@/components/tables/tablePagination.vue'
import { usePaginatedTable } from '@/composables/usePaginatedTable'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { useYearStore } from '@/stores/year'
import type { Enrollment } from '@/types/api'

type EnrollmentsQuery = NonNullable<Parameters<typeof generatedApi.api.listEnrollments>[0]>
type EnrollmentSortField = NonNullable<EnrollmentsQuery['sort_by']>
const sortableFields = [
  'student.apellido1', 'year', 'cycle.nombre', 'level.nombre', 'turno', 'modelo_linguistico',
] as const satisfies readonly EnrollmentSortField[]

const route = useRoute()
const router = useRouter()
const { t } = useLanguage()
const yearStore = useYearStore()
const {
  pageData: enrollmentsPage, loading, error, invalidPage, invalidPageSize, invalidSort,
  pageSize, sortBy, sortDirection, changePageSize, changeSort, refresh,
} = usePaginatedTable<Enrollment, EnrollmentSortField>(
  'adminEnrollments',
  sortableFields,
  async (query) => {
    const request: EnrollmentsQuery = { ...query }
    if (yearStore.selectedYear !== null) request.year = yearStore.selectedYear
    return (await generatedApi.api.listEnrollments(request)).data
  },
)

// Al cambiar el año de sesión se recarga la tabla; si había una página distinta de la primera, se reinicia.
watch(() => yearStore.selectedYear, () => {
  if (route.query.page !== undefined) {
    void router.push({ name: 'adminEnrollments', query: { ...route.query, page: undefined } })
  } else {
    refresh()
  }
})

</script>

<template>
  <section>
    <h1>{{ t('enrollments') }}</h1>

    <PageSizeSelect v-if="pageSize !== null" class="mb-3" :model-value="pageSize" @update:model-value="changePageSize" />

    <p v-if="loading" role="status">{{ t('enrollmentsListLoading') }}</p>

    <div v-else-if="error" class="alert alert-danger" role="alert">
      {{ t(invalidPageSize ? 'invalidPageSize' : invalidPage ? 'invalidPage' : invalidSort ? 'invalidSort' : 'enrollmentsListLoadError') }}
      <RouterLink v-if="invalidPage || invalidPageSize || invalidSort" :to="{ name: 'adminEnrollments' }" class="alert-link">{{ t('firstPage') }}</RouterLink>
      <button v-else type="button" class="btn btn-link" @click="refresh">{{ t('retry') }}</button>
    </div>

    <template v-else-if="enrollmentsPage">
      <p v-if="!enrollmentsPage.data.length">{{ t('enrollmentsListEmpty') }}</p>

      <EnrollmentsTable v-else :enrollments="enrollmentsPage.data" :sort-by="sortBy" :sort-direction="sortDirection" @sort="changeSort" />

      <TablePagination :pagination="enrollmentsPage" />
    </template>
  </section>
</template>
