import { onUnmounted, ref, shallowRef } from 'vue'
import { useTableNavigation } from '@/composables/useTableNavigation'
import type { Pagination } from '@/types/api'

interface TableQuery<SortField extends string> {
  page: number
  per_page: number
  sort_by?: SortField
  sort_direction?: 'asc' | 'desc'
}

export function usePaginatedTable<Item, SortField extends string>(
  name: string,
  sortableFields: readonly SortField[],
  fetchPage: (query: TableQuery<SortField>) => Promise<Pagination & { data: Item[] }>,
  extraQuery?: () => unknown,
) {
  const navigation = useTableNavigation(name, sortableFields)
  const { pageSize, sortBy, sortDirection, hasInvalidSort, routePage, watchQuery } = navigation
  const pageData = shallowRef<(Pagination & { data: Item[] }) | null>(null)
  const loading = ref(false)
  const error = ref(false)
  const invalidPage = ref(false)
  const invalidPageSize = ref(false)
  const invalidSort = ref(false)
  let requestId = 0

  async function loadPage(page: number, perPage: number) {
    const currentRequest = ++requestId
    loading.value = true
    error.value = false
    invalidPage.value = false
    invalidPageSize.value = false
    invalidSort.value = false
    pageData.value = null
    try {
      const query: TableQuery<SortField> = { page, per_page: perPage }
      if (sortBy.value !== null) {
        query.sort_by = sortBy.value
        query.sort_direction = sortDirection.value
      }
      const data = await fetchPage(query)
      if (currentRequest === requestId) pageData.value = data
    } catch {
      if (currentRequest === requestId) error.value = true
    } finally {
      if (currentRequest === requestId) loading.value = false
    }
  }

  function refresh() {
    const page = routePage()
    if (page !== null && pageSize.value !== null && !hasInvalidSort.value) {
      void loadPage(page, pageSize.value)
    } else {
      requestId++
      pageData.value = null
      loading.value = false
      error.value = true
      invalidPage.value = page === null
      invalidPageSize.value = pageSize.value === null
      invalidSort.value = hasInvalidSort.value
    }
  }

  watchQuery(refresh, extraQuery)
  onUnmounted(() => { requestId++ })

  return { ...navigation, pageData, loading, error, invalidPage, invalidPageSize, invalidSort, refresh }
}
