<script setup lang="ts">
import PageSizeSelect from '@/components/tables/pageSizeSelect.vue'

defineProps<{
  title: string
  pageSize: number | null
}>()
const emit = defineEmits<{ 'update:pageSize': [value: number] }>()
</script>

<template>
  <div class="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3">
    <h1>{{ title }}</h1>
    <PageSizeSelect v-if="pageSize !== null" class="mb-3" :model-value="pageSize" @update:model-value="emit('update:pageSize', $event)" />
  </div>
</template>
