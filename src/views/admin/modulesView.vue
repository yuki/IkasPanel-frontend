<script setup lang="ts">
import TitlePagination from '@/components/tables/titlePagination.vue'
import SortableHeader from '@/components/tables/sortableHeader.vue'
import TablePagination from '@/components/tables/tablePagination.vue'
import { usePaginatedTable } from '@/composables/usePaginatedTable'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { useTheme } from '@/services/theme'
import type { Module } from '@/types/api'

type ModulesQuery = NonNullable<Parameters<typeof generatedApi.api.listModules>[0]>
type ModuleSortField = NonNullable<ModulesQuery['sort_by']>
const sortableFields = ['nombre', 'nombre_eus', 'cycle.nombre', 'cycle.level.nombre'] as const satisfies readonly ModuleSortField[]

const { t, language } = useLanguage()
const { resolvedTheme } = useTheme()
const {
  pageData: modulesPage, loading, error, invalidPage, invalidPageSize, invalidSort,
  pageSize, sortBy, sortDirection, changePageSize, changeSort, refresh,
} = usePaginatedTable<Module, ModuleSortField>(
  'adminModules',
  sortableFields,
  async (query) => (await generatedApi.api.listModules(query)).data,
)
</script>

<template>
  <section>
    <TitlePagination :title="t('modules')" :page-size="pageSize" @update:page-size="changePageSize" />

    <p v-if="loading" role="status">{{ t('modulesLoading') }}</p>
    <div v-else-if="error" class="alert alert-danger" role="alert">
      {{ t(invalidPageSize ? 'invalidPageSize' : invalidPage ? 'invalidPage' : invalidSort ? 'invalidSort' : 'modulesLoadError') }}
      <RouterLink v-if="invalidPage || invalidPageSize || invalidSort" :to="{ name: 'adminModules' }" class="alert-link">{{ t('firstPage') }}</RouterLink>
      <button v-else type="button" class="btn btn-link" @click="refresh">{{ t('retry') }}</button>
    </div>

    <template v-else-if="modulesPage">
      <p v-if="!modulesPage.data.length">{{ t('modulesEmpty') }}</p>
      <div v-else class="table-responsive border rounded-3 overflow-auto my-4">
        <table class="table table-striped table-hover mb-0">
          <thead :class="resolvedTheme === 'light' ? 'table-dark' : 'table-light'">
            <tr>
              <th scope="col">{{ t('moduleCode') }}</th>
              <SortableHeader
                :label="t('moduleName')"
                :direction="sortBy === (language === 'eu' ? 'nombre_eus' : 'nombre') ? sortDirection : null"
                @sort="changeSort(language === 'eu' ? 'nombre_eus' : 'nombre', $event)"
              />
              <SortableHeader :label="t('cycles')" :direction="sortBy === 'cycle.nombre' ? sortDirection : null" @sort="changeSort('cycle.nombre', $event)" />
              <SortableHeader :label="t('level')" :direction="sortBy === 'cycle.level.nombre' ? sortDirection : null" @sort="changeSort('cycle.level.nombre', $event)" />
            </tr>
          </thead>
          <tbody class="table-group-divider">
            <tr v-for="module in modulesPage.data" :key="module.id">
              <td>{{ module.codigo }}</td>
              <td>{{ language === 'eu' ? module.nombre_eus : module.nombre }}</td>
              <td>{{ module.cycle?.nombre ?? '—' }}</td>
              <td>{{ module.cycle?.level?.nombre ?? '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <TablePagination :pagination="modulesPage" />
    </template>
  </section>
</template>
