<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageSizeSelect from '@/components/tables/pageSizeSelect.vue'
import StudentsTable from '@/components/tables/studentsTable.vue'
import TablePagination from '@/components/tables/tablePagination.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import type { Pagination, Student } from '@/types/api'

type StudentsQuery = NonNullable<Parameters<typeof generatedApi.api.listStudents>[0]>
type StudentSortField = NonNullable<StudentsQuery['sort_by']>
const sortableFields = ['cod_alumno', 'nombre', 'apellido1', 'email'] as const satisfies readonly StudentSortField[]

function isSortableField(value: unknown): value is typeof sortableFields[number] {
  return typeof value === 'string' && sortableFields.some((field) => field === value)
}

const route = useRoute()
const router = useRouter()
const { t } = useLanguage()
const studentsPage = ref<(Pagination & { data: Student[] }) | null>(null)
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

async function loadStudents(page: number, perPage: number) {
  const currentRequest = ++requestId
  loading.value = true
  error.value = false
  invalidPage.value = false
  invalidPageSize.value = false
  invalidSort.value = false
  studentsPage.value = null
  try {
    const query: StudentsQuery = { page, per_page: perPage }
    if (sortBy.value !== null) {
      query.sort_by = sortBy.value
      query.sort_direction = sortDirection.value
    }
    const { data } = await generatedApi.api.listStudents(query)
    if (currentRequest === requestId) studentsPage.value = data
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

function retry() {
  const page = routePage()
  if (page !== null && pageSize.value !== null && !hasInvalidSort.value) void loadStudents(page, pageSize.value)
}

function changePageSize(value: number) {
  return router.push({
    name: 'adminStudents',
    query: { ...route.query, page: undefined, per_page: value },
  })
}

function changeSort(field: StudentSortField, direction: 'asc' | 'desc') {
  return router.push({
    name: 'adminStudents',
    query: { ...route.query, page: undefined, sort_by: field, sort_direction: direction },
  })
}

watch([() => route.query.page, () => route.query.per_page, () => route.query.sort_by, () => route.query.sort_direction], () => {
  const page = routePage()
  if (page !== null && pageSize.value !== null && !hasInvalidSort.value) {
    void loadStudents(page, pageSize.value)
  } else {
    requestId++
    studentsPage.value = null
    loading.value = false
    error.value = true
    invalidPage.value = page === null
    invalidPageSize.value = pageSize.value === null
    invalidSort.value = hasInvalidSort.value
  }
}, { immediate: true })

onUnmounted(() => { requestId++ })
</script>

<template>
  <section>
    <h1>{{ t('students') }}</h1>
    
    <PageSizeSelect v-if="pageSize !== null" class="mb-3" :model-value="pageSize" @update:model-value="changePageSize" />
    
    <p v-if="loading" role="status">{{ t('studentsLoading') }}</p>

    <div v-else-if="error" class="alert alert-danger" role="alert">
      {{ t(invalidPageSize ? 'invalidPageSize' : invalidPage ? 'invalidPage' : invalidSort ? 'invalidSort' : 'studentsLoadError') }}
      <RouterLink v-if="invalidPage || invalidPageSize || invalidSort" :to="{ name: 'adminStudents' }" class="alert-link">{{ t('firstPage') }}</RouterLink>
      <button v-else type="button" class="btn btn-link" @click="retry">{{ t('retry') }}</button>
    </div>
    
    <template v-else-if="studentsPage">
      <p v-if="!studentsPage.data.length">{{ t('studentsEmpty') }}</p>

      <StudentsTable v-else :students="studentsPage.data" :sort-by="sortBy" :sort-direction="sortDirection" @sort="changeSort" />
      
      <TablePagination :pagination="studentsPage" />
    </template>
  </section>
</template>