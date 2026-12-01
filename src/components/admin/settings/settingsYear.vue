<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { generatedApi } from '@/services/api'
import { useLanguage, type MessageKey } from '@/services/language'
import type { Year } from '@/types/api'

const { t } = useLanguage()
const years = ref<Year[]>([])
const selected = ref<number | null>(null)
const active = ref<number | null>(null)
const loading = ref(true)
const saving = ref(false)
const error = ref<MessageKey | null>(null)
const saved = ref(false)
const canSave = computed(() => selected.value !== null && selected.value !== active.value && !saving.value)

async function loadYears() {
  loading.value = true
  error.value = null
  try {
    const result: Year[] = []
    let page = 1
    let hasMore = true
    while (hasMore) {
      const { data } = await generatedApi.api.listYears({ per_page: 100, page })
      if (!Array.isArray(data.data) || data.current_page !== page ||
          !Number.isSafeInteger(data.last_page) || data.last_page < 1) {
        throw new Error('Invalid years pagination response')
      }
      result.push(...data.data)
      hasMore = page < data.last_page
      page++
    }
    years.value = result
    active.value = result.find((year) => year.activo)?.id ?? null
    selected.value = active.value
  } catch {
    error.value = 'yearsLoadError'
  } finally {
    loading.value = false
  }
}

async function saveYear() {
  if (!canSave.value || selected.value === null) return
  const year = selected.value
  saving.value = true
  error.value = null
  saved.value = false
  try {
    await generatedApi.api.activateYear(year)
    active.value = year
    saved.value = true
  } catch {
    error.value = 'saveYearError'
  } finally {
    saving.value = false
  }
}

onMounted(loadYears)
</script>
<template>
    <div>
        <p>{{ t('settingsYearDescription') }}</p>
        <p v-if="loading" role="status">{{ t('yearsLoading') }}</p>
        <div v-if="error" class="alert alert-danger" role="alert">
            {{ t(error) }}
            <button v-if="error === 'yearsLoadError'" type="button" class="btn btn-link" @click="loadYears">{{ t('retry') }}</button>
        </div>
        <p v-if="saved" class="alert alert-success" role="status">{{ t('yearSaved') }}</p>
        <p v-if="!loading && !error && !years.length">{{ t('yearsEmpty') }}</p>
        <form v-if="years.length" @submit.prevent="saveYear">
            <div class="mb-3">
                <label for="active-year" class="form-label">{{ t('academicYear') }}</label>
                <select id="active-year" v-model="selected" class="form-select" :disabled="saving" @change="saved = false">
                    <option :value="null" disabled>{{ t('selectYear') }}</option>
                    <option v-for="year in years" :key="year.id" :value="year.id">{{ year.id }}</option>
                </select>
            </div>
            <button type="submit" class="btn btn-primary" :disabled="!canSave">{{ saving ? t('saving') : t('save') }}</button>
        </form>
    </div>
</template>