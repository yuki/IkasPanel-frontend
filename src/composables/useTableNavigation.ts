import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

export function useTableNavigation<SortField extends string>(name: string, sortableFields: readonly SortField[]) {
  const route = useRoute()
  const router = useRouter()

  const pageSize = computed(() => {
    const value = route.query.per_page
    if (value === undefined || value === '50') return 50
    if (value === '100') return 100
    if (value === '200') return 200
    return null
  })
  const sortBy = computed(() => {
    const value = route.query.sort_by
    return typeof value === 'string' ? sortableFields.find((field) => field === value) ?? null : null
  })
  const sortDirection = computed(() => route.query.sort_direction === 'desc' ? 'desc' : 'asc')
  const hasInvalidSort = computed(() =>
    (route.query.sort_by !== undefined && sortBy.value === null) ||
    (route.query.sort_direction !== undefined &&
      (sortBy.value === null || (route.query.sort_direction !== 'asc' && route.query.sort_direction !== 'desc'))),
  )

  function routePage(): number | null {
    const value = route.query.page
    if (value === undefined) return 1
    if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return null
    const page = Number(value)
    return Number.isSafeInteger(page) ? page : null
  }

  function changePageSize(value: number) {
    return router.push({
      name,
      query: { ...route.query, page: undefined, per_page: value },
    })
  }

  function changeSort(field: SortField, direction: 'asc' | 'desc') {
    return router.push({
      name,
      query: { ...route.query, page: undefined, sort_by: field, sort_direction: direction },
    })
  }

  function watchQuery(refresh: () => void, extraQuery?: () => unknown) {
    return watch(
      [() => route.query.page, () => route.query.per_page, () => route.query.sort_by, () => route.query.sort_direction, ...(extraQuery ? [extraQuery] : [])],
      refresh,
      { immediate: true },
    )
  }

  return { pageSize, sortBy, sortDirection, hasInvalidSort, routePage, changePageSize, changeSort, watchQuery }
}
