<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { generatedApi } from '@/services/api'
import { useLanguage, type MessageKey } from '@/services/language'
import { fetchAllYears } from '@/services/years'
import type { Year } from '@/types/api'

type UploadResult = Awaited<ReturnType<typeof generatedApi.api.uploadMatriculas>>['data']

const { t } = useLanguage()
const years = ref<Year[]>([])
const selectedYear = ref<number | null>(null)
const file = ref<File | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const loading = ref(true)
const uploading = ref(false)
const error = ref<MessageKey | null>(null)
const result = ref<UploadResult | null>(null)
const canUpload = computed(() => selectedYear.value !== null && file.value !== null && !uploading.value)

const sheets = computed(() => {
  if (!result.value) return []
  const { alumnos, tutores, matriculas } = result.value
  return [
    { key: 'uploadStudentsSheet', data: alumnos },
    { key: 'uploadGuardiansSheet', data: tutores },
    { key: 'uploadEnrollmentsSheet', data: matriculas },
  ] as const
})

function errorRow(item: object): number | null {
  const row = (item as { row?: unknown }).row
  return typeof row === 'number' ? row : null
}

function errorDetails(item: object): string {
  const details = 'errors' in item ? item.errors : item
  return JSON.stringify(details, null, 2)
}

async function loadYears() {
  loading.value = true
  error.value = null
  try {
    years.value = await fetchAllYears()
    selectedYear.value = years.value.find((year) => year.activo)?.id ?? null
  } catch {
    error.value = 'yearsLoadError'
  } finally {
    loading.value = false
  }
}

function onFileChange(event: Event) {
  file.value = (event.target as HTMLInputElement).files?.[0] ?? null
  result.value = null
  error.value = null
}

async function upload() {
  if (!canUpload.value || selectedYear.value === null || file.value === null) return
  uploading.value = true
  error.value = null
  result.value = null
  try {
    const { data } = await generatedApi.api.uploadMatriculas({ file: file.value, year: selectedYear.value })
    result.value = data
    file.value = null
    if (fileInput.value) fileInput.value.value = ''
  } catch {
    error.value = 'uploadError'
  } finally {
    uploading.value = false
  }
}

onMounted(loadYears)
</script>

<template>
  <div>
    <p>{{ t('settingsUploadMatriculationsDescription') }}</p>
    <p v-if="loading" role="status">{{ t('yearsLoading') }}</p>
    <div v-if="error" class="alert alert-danger" role="alert">
      {{ t(error) }}
      <button v-if="error === 'yearsLoadError'" type="button" class="btn btn-link" @click="loadYears">{{ t('retry') }}</button>
    </div>
    <p v-if="!loading && !years.length && error !== 'yearsLoadError'">{{ t('yearsEmpty') }}</p>
    <form v-if="years.length" @submit.prevent="upload">
      <div class="mb-3">
        <label for="upload-year" class="form-label">{{ t('academicYear') }}</label>
        <select id="upload-year" v-model="selectedYear" class="form-select" :disabled="uploading">
          <option :value="null" disabled>{{ t('selectYear') }}</option>
          <option v-for="year in years" :key="year.id" :value="year.id">{{ year.id }}</option>
        </select>
      </div>
      <div class="mb-3">
        <label for="upload-file" class="form-label">{{ t('uploadFile') }}</label>
        <input id="upload-file" ref="fileInput" type="file" class="form-control" accept=".xlsm,.xlsx"
               :disabled="uploading" @change="onFileChange">
      </div>
      <button type="submit" class="btn btn-primary" :disabled="!canUpload">{{ uploading ? t('uploading') : t('upload') }}</button>
    </form>

    <div v-if="result" class="mt-4" role="status">
      <p class="alert alert-success">{{ t('uploadCompleted') }}</p>
      <template v-for="sheet in sheets" :key="sheet.key">
        <section v-if="sheet.data" class="mb-3">
          <h3 class="h6">{{ t(sheet.key) }}</h3>
          <ul class="mb-1">
            <li>{{ t('uploadTotalRows') }}: {{ sheet.data.total_rows ?? 0 }}</li>
            <li>{{ t('uploadTime') }}: {{ sheet.data.tiempo ?? 0 }}</li>
            <li>{{ t('uploadCreated') }}: {{ sheet.data.created ?? 0 }}</li>
            <li>{{ t('uploadUpdated') }}: {{ sheet.data.updated ?? 0 }}</li>
            <li>{{ t('uploadFailed') }}: {{ sheet.data.failed ?? 0 }}</li>
          </ul>
          <p v-if="sheet.data.failed" class="text-danger mb-2">{{ t('uploadFailedRows') }}</p>
          <div v-if="sheet.data.errors?.length" class="accordion" :id="`upload-errors-${sheet.key}`">
            <div class="accordion-item">
              <h4 class="accordion-header">
                <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse"
                        :data-bs-target="`#upload-errors-body-${sheet.key}`" aria-expanded="false"
                        :aria-controls="`upload-errors-body-${sheet.key}`">
                  {{ t('uploadErrorDetails') }} ({{ sheet.data.errors.length }})
                </button>
              </h4>
              <div :id="`upload-errors-body-${sheet.key}`" class="accordion-collapse collapse">
                <div class="accordion-body">
                  <div v-for="(item, index) in sheet.data.errors" :key="index" class="mb-3">
                    <strong v-if="errorRow(item) !== null">{{ t('uploadRow') }} {{ errorRow(item) }}</strong>
                    <pre class="mb-0 text-break" style="white-space: pre-wrap">{{ errorDetails(item) }}</pre>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </template>
    </div>
  </div>
</template>