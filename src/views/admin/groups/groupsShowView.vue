<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import BackToLink from '@/components/backToLink.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { fetchAllPages } from '@/services/pagination'
import { useYearStore } from '@/stores/year'
import type { Course, Cycle, Group, Module } from '@/types/api'

const route = useRoute()
const { t, language } = useLanguage()
const yearStore = useYearStore()
const group = ref<Group | null>(null)
const cycle = ref<Cycle | null>(null)
const course = ref<Course | null>(null)
const loading = ref(false)
const error = ref(false)
const modules = ref<Module[]>([])
const modulesLoading = ref(false)
const modulesError = ref(false)
let requestId = 0
let modulesRequestId = 0

async function loadModules(id: string, year: number) {
  const currentRequest = ++modulesRequestId
  modules.value = []
  modulesError.value = false
  modulesLoading.value = true
  try {
    const result = await fetchAllPages(async (page) =>
      (await generatedApi.api.listGroupModules(id, { year_id: year, page, per_page: 200 })).data,
    )
    if (currentRequest === modulesRequestId) modules.value = result
  } catch {
    if (currentRequest === modulesRequestId) modulesError.value = true
  } finally {
    if (currentRequest === modulesRequestId) modulesLoading.value = false
  }
}

async function load(id: string) {
  const currentRequest = ++requestId
  group.value = null
  cycle.value = null
  course.value = null
  error.value = false
  loading.value = true
  try {
    const { data } = await generatedApi.api.showGroup(id)
    const [cycleResponse, courseResponse] = await Promise.all([
      generatedApi.api.showCycle(data.cycle_id),
      generatedApi.api.showCourse(data.course_id),
    ])
    if (currentRequest === requestId) {
      group.value = data
      cycle.value = cycleResponse.data
      course.value = courseResponse.data
    }
  } catch {
    if (currentRequest === requestId) error.value = true
  } finally {
    if (currentRequest === requestId) loading.value = false
  }
}

watch(() => route.params.id, (id) => {
  if (typeof id === 'string' && id) {
    void load(id)
  } else {
    requestId++
    group.value = null
    loading.value = false
    error.value = true
  }
}, { immediate: true })

watch([() => group.value?.id, () => yearStore.selectedYear, () => yearStore.loading], ([id, year, yearLoading]) => {
  modulesRequestId++
  modules.value = []
  modulesError.value = false
  modulesLoading.value = false
  if (id && year !== null && !yearLoading) void loadModules(id, year)
}, { immediate: true })

onUnmounted(() => { requestId++; modulesRequestId++ })
</script>

<template>
  <section>
    <BackToLink :link="{ name: 'adminGroups' }" :name="t('backToGroups')" />
    <p v-if="loading" role="status">{{ t('groupLoading') }}</p>
    <div v-else-if="error" class="alert alert-danger" role="alert">
      {{ t('groupLoadError') }}
      <button v-if="typeof route.params.id === 'string' && route.params.id" type="button" class="btn btn-link" @click="load(route.params.id)">{{ t('retry') }}</button>
    </div>
    <template v-else-if="group">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <h1 class="mb-0">{{ t('groupDetails') }}</h1>
        <RouterLink :to="{ name: 'adminGroupsEdit', params: { id: group.id } }" class="btn btn-primary">{{ t('edit') }}</RouterLink>
      </div>
      <div class="card"><div class="card-body">
        <dl class="row mb-0">
          <dt class="col-sm-5">{{ t('firstName') }}</dt><dd class="col-sm-7">{{ group.nombre }}</dd>
          <dt class="col-sm-5">{{ t('cycles') }}</dt><dd class="col-sm-7">{{ cycle?.nombre }}</dd>
          <dt class="col-sm-5">{{ t('course') }}</dt><dd class="col-sm-7">{{ course?.nombre }}</dd>
          <dt class="col-sm-5">{{ t('languageModel') }}</dt><dd class="col-sm-7">{{ group.modelo_linguistico }}</dd>
        </dl>
      </div></div>
      <section class="card mt-4">
        <div class="card-body">
          <h2 class="h5">{{ t('modules') }}<template v-if="yearStore.selectedYear !== null"> ({{ yearStore.selectedYear }})</template></h2>
          <p v-if="yearStore.loading" role="status">{{ t('yearsLoading') }}</p>
          <div v-else-if="yearStore.error && yearStore.selectedYear === null" class="alert alert-danger" role="alert">
            {{ t('yearsLoadError') }}
            <button type="button" class="btn btn-link" @click="yearStore.loadYears()">{{ t('retry') }}</button>
          </div>
          <p v-else-if="yearStore.selectedYear === null">{{ t('groupModulesSelectYear') }}</p>
          <p v-else-if="modulesLoading" role="status">{{ t('modulesLoading') }}</p>
          <div v-else-if="modulesError" class="alert alert-danger" role="alert">
            {{ t('modulesLoadError') }}
            <button type="button" class="btn btn-link" @click="loadModules(group.id, yearStore.selectedYear)">{{ t('retry') }}</button>
          </div>
          <p v-else-if="!modules.length" class="mb-0">{{ t('groupModulesEmpty') }}</p>
          <div v-else class="table-responsive">
            <table class="table mb-0">
              <thead><tr>
                <th scope="col">{{ t('moduleCode') }}</th>
                <th scope="col">{{ t('moduleName') }}</th>
              </tr></thead>
              <tbody>
                <tr v-for="module in modules" :key="module.id">
                  <td>{{ module.codigo }}</td>
                  <td>{{ language === 'eu' ? module.nombre_eus : module.nombre }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </template>
  </section>
</template>