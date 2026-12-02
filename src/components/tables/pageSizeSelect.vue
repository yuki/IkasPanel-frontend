<script setup lang="ts">
import { useId } from 'vue'
import { useLanguage } from '@/services/language'

const pageSize = defineModel<number>({ required: true })
const id = useId()
const { t } = useLanguage()
</script>

<template>
  <div class="d-flex align-items-center gap-2">
    <label :for="id" class="form-label mb-0">{{ t('resultsPerPage') }}</label>
    <select :id="id" v-model.number="pageSize" class="form-select w-auto">
      <option :value="15">15</option>
      <option :value="30">30</option>
      <option :value="50">50</option>
      <option :value="100">100</option>
    </select>
  </div>
</template>
