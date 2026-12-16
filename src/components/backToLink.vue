<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faChevronLeft } from '@fortawesome/free-solid-svg-icons'

defineProps<{ link: RouteLocationRaw; name: string }>()
</script>

<template>
  <RouterLink :to="link" class="d-inline-block mb-3">
    <FontAwesomeIcon :icon="faChevronLeft" class="me-2" aria-hidden="true" />{{ name }}
  </RouterLink>
</template>
