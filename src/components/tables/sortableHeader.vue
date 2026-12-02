<script setup lang="ts">
import { computed } from 'vue'
import { useLanguage } from '@/services/language'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faSort, faSortUp, faSortDown } from '@fortawesome/free-solid-svg-icons'

const props = defineProps<{
  label: string
  direction: 'asc' | 'desc' | null
}>()
const emit = defineEmits<{ sort: [direction: 'asc' | 'desc'] }>()
const { t } = useLanguage()
const nextDirection = computed(() => props.direction === 'asc' ? 'desc' : 'asc')
</script>

<template>
  <th scope="col" :aria-sort="direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : undefined">
    <button type="button" class="btn btn-link text-reset text-decoration-none p-0 fw-bold"
            :aria-label="`${t(nextDirection === 'asc' ? 'sortAscending' : 'sortDescending')}: ${label}`"
            @click="emit('sort', nextDirection)">
      {{ label }} <FontAwesomeIcon :icon="direction === 'asc' ? faSortUp : direction === 'desc' ? faSortDown : faSort" />
    </button>
  </th>
</template>
