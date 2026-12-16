<script setup lang="ts">
import { onUnmounted, ref, shallowRef, watch } from 'vue'
import TitlePagination from '@/components/tables/titlePagination.vue'
import TablePagination from '@/components/tables/tablePagination.vue'
import { useTableNavigation } from '@/composables/useTableNavigation'
import { generatedApi } from '@/services/api'
import { useLanguage, type MessageKey } from '@/services/language'
import { fetchAllYears } from '@/services/years'
import { useAuthStore } from '@/stores/auth'
import type { NotebookListItem, Pagination } from '@/types/api'

const { t } = useLanguage()
const auth = useAuthStore()
const { pageSize, hasInvalidSort, routePage, changePageSize, watchQuery } =
  useTableNavigation('notebooks', [] as const)
const pageData = shallowRef<(Pagination & { data: NotebookListItem[] }) | null>(null)
const loading = ref(false)
const error = ref<MessageKey | null>(null)
const invalidQuery = ref(false)
let requestId = 0

async function refresh() {
  const currentRequest = ++requestId
  const page = routePage()
  const perPage = pageSize.value
  const userId = auth.user?.id
  pageData.value = null
  error.value = null
  invalidQuery.value = false

  if (page === null || perPage === null || hasInvalidSort.value) {
    loading.value = false
    invalidQuery.value = true
    error.value = perPage === null ? 'invalidPageSize' : page === null ? 'invalidPage' : 'invalidSort'
    return
  }
  if (userId === undefined) {
    loading.value = false
    error.value = 'notebooksUserMissing'
    return
  }

  loading.value = true
  let loadError: MessageKey = 'yearsLoadError'
  try {
    const years = await fetchAllYears()
    if (currentRequest !== requestId) return
    const activeYear = years.find((year) => year.activo)
    if (!activeYear) {
      error.value = 'notebooksNoActiveYear'
      return
    }

    loadError = 'notebooksLoadError'
    const { data } = await generatedApi.api.listNotebooks({
      page, per_page: perPage, user_id: userId, year_id: activeYear.id,
    })
    if (currentRequest === requestId) pageData.value = data
  } catch {
    if (currentRequest === requestId) error.value = loadError
  } finally {
    if (currentRequest === requestId) loading.value = false
  }
}

watchQuery(refresh)
watch(() => auth.user?.id, refresh)
onUnmounted(() => { requestId++ })
</script>

<template>
  <section>
    <TitlePagination :title="t('notebooks')" :page-size="pageSize" @update:page-size="changePageSize" />

    <button type="button" class="btn btn-primary mb-3" @click="() => $router.push({ name: 'createNotebook' })">
      {{ t('add') }}
    </button>

    <p v-if="loading" role="status">{{ t('notebooksLoading') }}</p>
    <div v-else-if="error" class="alert alert-danger" role="alert">
      {{ t(error) }}
      <RouterLink v-if="invalidQuery" :to="{ name: 'notebooks' }" class="alert-link">{{ t('firstPage') }}</RouterLink>
      <button v-else type="button" class="btn btn-link" @click="refresh">{{ t('retry') }}</button>
    </div>
    <template v-else-if="pageData">
      <p v-if="!pageData.data.length">{{ t('notebooksEmpty') }}</p>
      <div v-else class="row row-cols-1 row-cols-md-2 row-cols-xl-4 g-3 mb-4">
        <div v-for="notebook in pageData.data" :key="notebook.id" class="col">
          <article class="card h-100">
            <div class="card-body">
              <h2 class="card-title fs-5">{{ t('notebook') }}: {{ notebook.group.nombre }}</h2>
              <p class="card-text mb-1">{{ t('notebookModule') }}: {{ notebook.module.nombre }}</p>
              <p class="card-text mb-0">{{ t('academicYear') }}: {{ notebook.year_id }}</p>
              <RouterLink :to="{ name: 'showNotebook', params: { id: notebook.id } }" class="btn btn-primary mt-3">
                {{ t('notebookView') }}
              </RouterLink>
            </div>
          </article>
        </div>
      </div>
      <TablePagination :pagination="pageData" />
    </template>
  </section>
</template>
