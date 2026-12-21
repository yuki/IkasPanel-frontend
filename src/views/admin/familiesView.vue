<script setup lang="ts">
import TitlePagination from '@/components/tables/titlePagination.vue'
import GeneralTable from '@/components/tables/generalTable.vue'
import SortableHeader from '@/components/tables/sortableHeader.vue'
import TablePagination from '@/components/tables/tablePagination.vue'
import { usePaginatedTable } from '@/composables/usePaginatedTable'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import type { Family } from '@/types/api'

type FamiliesQuery = NonNullable<Parameters<typeof generatedApi.api.listFamilies>[0]>
type FamilySortField = NonNullable<FamiliesQuery['sort_by']>
const sortableFields = ['nombre', 'nombre_corto'] as const satisfies readonly FamilySortField[]

const { t } = useLanguage()
const {
  pageData: familiesPage, loading, error, invalidPage, invalidPageSize, invalidSort,
  pageSize, sortBy, sortDirection, changePageSize, changeSort, refresh,
} = usePaginatedTable<Family, FamilySortField>(
  'adminFamilies',
  sortableFields,
  async (query) => (await generatedApi.api.listFamilies(query)).data,
)
</script>

<template>
  <section>
    <TitlePagination :title="t('professionalFamilies')" :page-size="pageSize" @update:page-size="changePageSize" />

    <p v-if="loading" role="status">{{ t('familiesLoading') }}</p>
    <div v-else-if="error" class="alert alert-danger" role="alert">
      {{ t(invalidPageSize ? 'invalidPageSize' : invalidPage ? 'invalidPage' : invalidSort ? 'invalidSort' : 'familiesLoadError') }}
      <RouterLink v-if="invalidPage || invalidPageSize || invalidSort" :to="{ name: 'adminFamilies' }" class="alert-link">{{ t('firstPage') }}</RouterLink>
      <button v-else type="button" class="btn btn-link" @click="refresh">{{ t('retry') }}</button>
    </div>

    <template v-else-if="familiesPage">
      <p v-if="!familiesPage.data.length">{{ t('familiesEmpty') }}</p>
      <div v-else class="table-responsive border rounded-3 overflow-auto my-4">
        <GeneralTable>
          <template #thead>
            <tr>
              <SortableHeader :label="t('firstName')" :direction="sortBy === 'nombre' ? sortDirection : null" @sort="changeSort('nombre', $event)" />
              <SortableHeader :label="t('shortName')" :direction="sortBy === 'nombre_corto' ? sortDirection : null" @sort="changeSort('nombre_corto', $event)" />
            </tr>
          </template>
          <template #tbody>
            <tr v-for="family in familiesPage.data" :key="family.id">
              <td>{{ family.nombre }}</td>
              <td>{{ family.nombre_corto }}</td>
            </tr>
          </template>
        </GeneralTable>
      </div>
      <TablePagination :pagination="familiesPage" />
    </template>
  </section>
</template>
