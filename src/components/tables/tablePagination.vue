<script setup lang="ts">
import { useRoute } from 'vue-router'
import { useLanguage } from '@/services/language'
import type { Pagination } from '@/types/api'

defineProps<{ pagination: Pick<Pagination, 'last_page' | 'links'> }>()
const route = useRoute()
const { t } = useLanguage()
</script>

<template>
  <nav v-if="pagination.last_page > 1" :aria-label="t('pagination')" class="d-flex justify-content-center">
    <ul class="pagination flex-wrap">
      <li v-for="(link, index) in pagination.links" :key="index" class="page-item"
          :class="{ active: link.active, disabled: link.url === null || !link.page }">
        <RouterLink v-if="link.url !== null && link.page && !link.active" custom
                    :to="{ query: { ...route.query, page: link.page } }"
                    v-slot="{ href, navigate }">
          <a class="page-link" :href="href" @click="navigate">
            {{ index === 0 ? t('previous') : index === pagination.links.length - 1 ? t('next') : link.label }}
          </a>
        </RouterLink>
        <span v-else class="page-link" :aria-current="link.active ? 'page' : undefined">
          {{ index === 0 ? t('previous') : index === pagination.links.length - 1 ? t('next') : link.label }}
        </span>
      </li>
    </ul>
  </nav>
</template>
