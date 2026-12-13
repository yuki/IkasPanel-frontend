<script setup lang="ts">
import PageSizeSelect from '@/components/tables/pageSizeSelect.vue'
import SortableHeader from '@/components/tables/sortableHeader.vue'
import TablePagination from '@/components/tables/tablePagination.vue'
import { usePaginatedTable } from '@/composables/usePaginatedTable'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { useTheme } from '@/services/theme'
import type { Cycle } from '@/types/api'

type CyclesQuery = NonNullable<Parameters<typeof generatedApi.api.listCycles>[0]>
type CycleSortField = NonNullable<CyclesQuery['sort_by']>
const sortableFields = ['nombre'] as const satisfies readonly CycleSortField[]

const { t } = useLanguage()
const { resolvedTheme } = useTheme()
const {
  pageData: cyclesPage, loading, error, invalidPage, invalidPageSize, invalidSort,
  pageSize, sortBy, sortDirection, changePageSize, changeSort, refresh,
} = usePaginatedTable<Cycle, CycleSortField>(
  'adminCycles',
  sortableFields,
  async (query) => (await generatedApi.api.listCycles(query)).data,
)
</script>

<template>
  <section>
    <h1>{{ t('cycles') }}</h1>

    <PageSizeSelect v-if="pageSize !== null" class="mb-3" :model-value="pageSize" @update:model-value="changePageSize" />

    <p v-if="loading" role="status">{{ t('cyclesLoading') }}</p>
    <div v-else-if="error" class="alert alert-danger" role="alert">
      {{ t(invalidPageSize ? 'invalidPageSize' : invalidPage ? 'invalidPage' : invalidSort ? 'invalidSort' : 'cyclesLoadError') }}
      <RouterLink v-if="invalidPage || invalidPageSize || invalidSort" :to="{ name: 'adminCycles' }" class="alert-link">{{ t('firstPage') }}</RouterLink>
      <button v-else type="button" class="btn btn-link" @click="refresh">{{ t('retry') }}</button>
    </div>

    <template v-else-if="cyclesPage">
      <p v-if="!cyclesPage.data.length">{{ t('cyclesEmpty') }}</p>
      <div v-else class="table-responsive border rounded-3 overflow-auto my-4">
        <table class="table table-striped table-hover mb-0">
          <thead :class="resolvedTheme === 'light' ? 'table-dark' : 'table-light'">
            <tr>
              <th scope="col">{{ t('moduleCode') }}</th>
              <SortableHeader :label="t('firstName')" :direction="sortBy === 'nombre' ? sortDirection : null" @sort="changeSort('nombre', $event)" />
              <th scope="col">{{ t('professionalFamilies') }}</th>
              <th scope="col">{{ t('level') }}</th>
            </tr>
          </thead>
          <tbody class="table-group-divider">
            <tr v-for="cycle in cyclesPage.data" :key="cycle.id">
              <td>{{ cycle.codigo }}</td>
              <td>{{ cycle.nombre }}</td>
              <td>{{ cycle.family?.nombre ?? '—' }}</td>
              <td>{{ cycle.level.nombre }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <TablePagination :pagination="cyclesPage" />
    </template>
  </section>
</template>
