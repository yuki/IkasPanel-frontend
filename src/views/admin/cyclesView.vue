<script setup lang="ts">
import TitlePagination from '@/components/tables/titlePagination.vue'
import GeneralTable from '@/components/tables/generalTable.vue'
import SortableHeader from '@/components/tables/sortableHeader.vue'
import TablePagination from '@/components/tables/tablePagination.vue'
import { usePaginatedTable } from '@/composables/usePaginatedTable'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import type { Cycle } from '@/types/api'

type CyclesQuery = NonNullable<Parameters<typeof generatedApi.api.listCycles>[0]>
type CycleSortField = NonNullable<CyclesQuery['sort_by']>
const sortableFields = ['nombre'] as const satisfies readonly CycleSortField[]

const { t } = useLanguage()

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
    <TitlePagination :title="t('cycles')" :page-size="pageSize" @update:page-size="changePageSize" />

    <p v-if="loading" role="status">{{ t('cyclesLoading') }}</p>
    <div v-else-if="error" class="alert alert-danger" role="alert">
      {{ t(invalidPageSize ? 'invalidPageSize' : invalidPage ? 'invalidPage' : invalidSort ? 'invalidSort' : 'cyclesLoadError') }}
      <RouterLink v-if="invalidPage || invalidPageSize || invalidSort" :to="{ name: 'adminCycles' }" class="alert-link">{{ t('firstPage') }}</RouterLink>
      <button v-else type="button" class="btn btn-link" @click="refresh">{{ t('retry') }}</button>
    </div>

    <template v-else-if="cyclesPage">
      <p v-if="!cyclesPage.data.length">{{ t('cyclesEmpty') }}</p>
      <div v-else class="table-responsive border rounded-3 overflow-auto my-4">
        <GeneralTable>
          <template #thead>
            <tr>
              <th scope="col">{{ t('moduleCode') }}</th>
              <SortableHeader :label="t('firstName')" :direction="sortBy === 'nombre' ? sortDirection : null" @sort="changeSort('nombre', $event)" />
              <th scope="col">{{ t('professionalFamilies') }}</th>
              <th scope="col">{{ t('level') }}</th>
            </tr>
          </template>
          <template #tbody>
            <tr v-for="cycle in cyclesPage.data" :key="cycle.id">
              <td>{{ cycle.codigo }}</td>
              <td>{{ cycle.nombre }}</td>
              <td>{{ cycle.family?.nombre ?? '—' }}</td>
              <td>{{ cycle.level.nombre }}</td>
            </tr>
          </template>
        </GeneralTable>
      </div>
      <TablePagination :pagination="cyclesPage" />
    </template>
  </section>
</template>
