<script setup lang="ts">
import TitlePagination from '@/components/tables/titlePagination.vue'
import SortableHeader from '@/components/tables/sortableHeader.vue'
import TablePagination from '@/components/tables/tablePagination.vue'
import { usePaginatedTable } from '@/composables/usePaginatedTable'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { useTheme } from '@/services/theme'
import type { GroupListItem } from '@/types/api'

const sortableFields = ['nombre', 'cycle.nombre'] as const
type GroupSortField = typeof sortableFields[number]

const { t } = useLanguage()
const { resolvedTheme } = useTheme()
const {
  pageData: groupsPage, loading, error, invalidPage, invalidPageSize, invalidSort,
  pageSize, sortBy, sortDirection, changePageSize, changeSort, refresh,
} = usePaginatedTable<GroupListItem, GroupSortField>(
  'adminGroups',
  sortableFields,
  async (query) => (await generatedApi.api.listGroups(query)).data,
)
</script>

<template>
  <section>
    <TitlePagination :title="t('groups')" :page-size="pageSize" @update:page-size="changePageSize" />
    <RouterLink :to="{ name: 'adminGroupsCreate' }" class="btn btn-primary mb-3">{{ t('create') }}</RouterLink>

    <p v-if="loading" role="status">{{ t('groupsLoading') }}</p>
    <div v-else-if="error" class="alert alert-danger" role="alert">
      {{ t(invalidPageSize ? 'invalidPageSize' : invalidPage ? 'invalidPage' : invalidSort ? 'invalidSort' : 'groupsLoadError') }}
      <RouterLink v-if="invalidPage || invalidPageSize || invalidSort" :to="{ name: 'adminGroups' }" class="alert-link">{{ t('firstPage') }}</RouterLink>
      <button v-else type="button" class="btn btn-link" @click="refresh">{{ t('retry') }}</button>
    </div>

    <template v-else-if="groupsPage">
      <p v-if="!groupsPage.data.length">{{ t('groupsEmpty') }}</p>
      <div v-else class="table-responsive border rounded-3 overflow-auto my-4">
        <table class="table table-striped table-hover mb-0">
          <thead :class="resolvedTheme === 'light' ? 'table-dark' : 'table-light'">
            <tr>
              <SortableHeader :label="t('firstName')" :direction="sortBy === 'nombre' ? sortDirection : null" @sort="changeSort('nombre', $event)" />
              <SortableHeader :label="t('cycles')" :direction="sortBy === 'cycle.nombre' ? sortDirection : null" @sort="changeSort('cycle.nombre', $event)" />
              <th scope="col">{{ t('course') }}</th>
              <th scope="col">{{ t('languageModel') }}</th>
            </tr>
          </thead>
          <tbody class="table-group-divider">
            <tr v-for="group in groupsPage.data" :key="group.id">
              <td><RouterLink :to="{ name: 'adminGroupsInfo', params: { id: group.id } }">{{ group.nombre }}</RouterLink></td>
              <td>{{ group.cycle.nombre }}</td>
              <td>{{ group.course.nombre }}</td>
              <td>{{ group.modelo_linguistico }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <TablePagination :pagination="groupsPage" />
    </template>
  </section>
</template>