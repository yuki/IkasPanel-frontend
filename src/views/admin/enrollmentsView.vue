<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import EnrollmentsTable from '@/components/tables/enrollmentsTable.vue'
import PageSizeSelect from '@/components/tables/pageSizeSelect.vue'
import TablePagination from '@/components/tables/tablePagination.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { useYearStore } from '@/stores/year'
import type { Enrollment, Pagination } from '@/types/api'

type EnrollmentsQuery = NonNullable<Parameters<typeof generatedApi.api.listEnrollments>[0]>
type EnrollmentSortField = NonNullable<EnrollmentsQuery['sort_by']>
const sortableFields = [
  'student.apellido1', 'year', 'cycle.nombre', 'level.nombre', 'turno', 'modelo_linguistico',
] as const satisfies readonly EnrollmentSortField[]

function isSortableField(value: unknown): value is typeof sortableFields[number] {
  return typeof value === 'string' && sortableFields.some((field) => field === value)
}

const route = useRoute()
const router = useRouter()
const { t } = useLanguage()
const yearStore = useYearStore()
const enrollmentsPage = ref<(Pagination & { data: Enrollment[] }) | null>(null)
const loading = ref(false)
const error = ref(false)
const invalidPage = ref(false)
const invalidPageSize = ref(false)
const invalidSort = ref(false)
const pageSize = computed(() => {
  const value = route.query.per_page
  if (value === undefined || value === '15') return 15
  if (value === '30') return 30
  if (value === '50') return 50
  if (value === '100') return 100
  return null
})
let requestId = 0

const sortBy = computed(() => isSortableField(route.query.sort_by) ? route.query.sort_by : null)
const sortDirection = computed(() => route.query.sort_direction === 'desc' ? 'desc' : 'asc')
const hasInvalidSort = computed(() =>
  (route.query.sort_by !== undefined && sortBy.value === null) ||
  (route.query.sort_direction !== undefined &&
    (sortBy.value === null || (route.query.sort_direction !== 'asc' && route.query.sort_direction !== 'desc'))),
)

async function loadEnrollments(page: number, perPage: number) {
  const currentRequest = ++requestId
  loading.value = true
  error.value = false
  invalidPage.value = false
  invalidPageSize.value = false
  invalidSort.value = false
  enrollmentsPage.value = null
  try {
    const query: EnrollmentsQuery = { page, per_page: perPage }
    if (yearStore.selectedYear !== null) query.year = yearStore.selectedYear
    if (sortBy.value !== null) {
      query.sort_by = sortBy.value
      query.sort_direction = sortDirection.value
    }
    const { data } = await generatedApi.api.listEnrollments(query)
    if (currentRequest === requestId) enrollmentsPage.value = data
  } catch {
    if (currentRequest === requestId) error.value = true
  } finally {
    if (currentRequest === requestId) loading.value = false
  }
}

function routePage(): number | null {
  const value = route.query.page
  if (value === undefined) return 1
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return null
  const page = Number(value)
  return Number.isSafeInteger(page) ? page : null
}

function refresh() {
  const page = routePage()
  if (page !== null && pageSize.value !== null && !hasInvalidSort.value) {
    void loadEnrollments(page, pageSize.value)
  } else {
    requestId++
    enrollmentsPage.value = null
    loading.value = false
    error.value = true
    invalidPage.value = page === null
    invalidPageSize.value = pageSize.value === null
    invalidSort.value = hasInvalidSort.value
  }
}

function retry() {
  refresh()
}

function changePageSize(value: number) {
  return router.push({
    name: 'adminEnrollments',
    query: { ...route.query, page: undefined, per_page: value },
  })
}

function changeSort(field: EnrollmentSortField, direction: 'asc' | 'desc') {
  return router.push({
    name: 'adminEnrollments',
    query: { ...route.query, page: undefined, sort_by: field, sort_direction: direction },
  })
}

watch([
  () => route.query.page, () => route.query.per_page, () => route.query.sort_by, () => route.query.sort_direction,
], refresh, { immediate: true })

// Al cambiar el año de sesión se recarga la tabla; si había una página distinta de la primera, se reinicia.
watch(() => yearStore.selectedYear, () => {
  if (route.query.page !== undefined) {
    void router.push({ name: 'adminEnrollments', query: { ...route.query, page: undefined } })
  } else {
    refresh()
  }
})

onUnmounted(() => { requestId++ })
</script>

<template>
  <section>
    <h1>{{ t('enrollments') }}</h1>

    <PageSizeSelect v-if="pageSize !== null" class="mb-3" :model-value="pageSize" @update:model-value="changePageSize" />

    <p v-if="loading" role="status">{{ t('enrollmentsListLoading') }}</p>

    <div v-else-if="error" class="alert alert-danger" role="alert">
      {{ t(invalidPageSize ? 'invalidPageSize' : invalidPage ? 'invalidPage' : invalidSort ? 'invalidSort' : 'enrollmentsListLoadError') }}
      <RouterLink v-if="invalidPage || invalidPageSize || invalidSort" :to="{ name: 'adminEnrollments' }" class="alert-link">{{ t('firstPage') }}</RouterLink>
      <button v-else type="button" class="btn btn-link" @click="retry">{{ t('retry') }}</button>
    </div>

    <template v-else-if="enrollmentsPage">
      <p v-if="!enrollmentsPage.data.length">{{ t('enrollmentsListEmpty') }}</p>

      <EnrollmentsTable v-else :enrollments="enrollmentsPage.data" :sort-by="sortBy" :sort-direction="sortDirection" @sort="changeSort" />

      <TablePagination :pagination="enrollmentsPage" />
    </template>
  </section>
</template>
