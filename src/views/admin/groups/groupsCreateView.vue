<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { fetchAllPages } from '@/services/pagination'
import { useYearStore } from '@/stores/year'
import type { Course, Cycle, GroupModuleInput, Module } from '@/types/api'

const route = useRoute()
const router = useRouter()
const { t } = useLanguage()
const yearStore = useYearStore()
const editId = computed(() => route.name === 'adminGroupsEdit' && typeof route.params.id === 'string' ? route.params.id : null)
const name = ref('')
const cycleId = ref('')
const courseId = ref('')
const languageModel = ref<number | null>(null)
const cycles = ref<Cycle[]>([])
const courses = ref<Course[]>([])
const modules = ref<Module[]>([])
const selectedModules = ref<string[]>([])
const modulesLoading = ref(false)
const modulesError = ref(false)
const loading = ref(true)
const loadError = ref(false)
const saving = ref(false)
const saveError = ref(false)
const attachError = ref(false)
const createdGroupId = ref<string | null>(null)
const pendingModules = ref<GroupModuleInput | null>(null)
const saved = ref(false)
const navigationError = ref(false)
let optionsRequestId = 0

const canSave = computed(() =>
  !loading.value && !loadError.value && !modulesLoading.value && !modulesError.value &&
  !saving.value && !saved.value && createdGroupId.value === null &&
  !yearStore.loading && yearStore.selectedYear !== null &&
  name.value.trim().length > 0 && name.value.length <= 30 &&
  cycles.value.some((cycle) => cycle.id === cycleId.value) &&
  courses.value.some((course) => course.id === courseId.value) &&
  languageModel.value !== null && [1, 2, 3].includes(languageModel.value),
)

async function loadOptions() {
  const requestId = ++optionsRequestId
  const id = editId.value
  loading.value = true
  loadError.value = false
  try {
    const [allCycles, allCourses, groupResponse] = await Promise.all([
      fetchAllPages(async (page) => (await generatedApi.api.listCycles({ page, per_page: 200, sort_by: 'nombre' })).data),
      fetchAllPages(async (page) => (await generatedApi.api.listCourses({ page, per_page: 200 })).data),
      id ? generatedApi.api.showGroup(id) : Promise.resolve(null),
    ])
    if (requestId !== optionsRequestId) return
    cycles.value = allCycles
    courses.value = allCourses
    if (groupResponse) {
      const group = groupResponse.data
      name.value = group.nombre
      courseId.value = group.course_id
      languageModel.value = group.modelo_linguistico
      cycleId.value = group.cycle_id
    }
  } catch {
    if (requestId === optionsRequestId) loadError.value = true
  } finally {
    if (requestId === optionsRequestId) loading.value = false
  }
}

let moduleRequestId = 0
async function loadModules(cycle: string) {
  const requestId = ++moduleRequestId
  const id = editId.value
  const year = yearStore.selectedYear
  modules.value = []
  selectedModules.value = []
  modulesError.value = false
  modulesLoading.value = !!cycle
  if (!cycle) return
  try {
    const [result, assigned] = await Promise.all([
      fetchAllPages(async (page) => {
        const query = { page, per_page: 200 }
        return (await generatedApi.api.listCycleModules(cycle, query)).data
      }),
      id && year !== null
        ? fetchAllPages(async (page) => (await generatedApi.api.listGroupModules(id, { year_id: year, page, per_page: 200 })).data)
        : Promise.resolve([]),
    ])
    if (requestId === moduleRequestId) {
      const available = new Set(result.map((module) => module.id))
      result.push(...assigned.filter((module) => !available.has(module.id)))
      const shown = new Set(result.map((module) => module.id))
      modules.value = result.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
      selectedModules.value = assigned.filter((module) => shown.has(module.id)).map((module) => module.id)
    }
  } catch {
    if (requestId === moduleRequestId) modulesError.value = true
  } finally {
    if (requestId === moduleRequestId) modulesLoading.value = false
  }
}

watch([cycleId, () => editId.value ? yearStore.selectedYear : null], ([cycle]) => {
  if (route.name === 'adminGroupsCreate' || route.name === 'adminGroupsEdit') void loadModules(cycle)
})

async function attachModules() {
  if (saving.value || createdGroupId.value === null || pendingModules.value === null) return
  saving.value = true
  attachError.value = false
  try {
    await generatedApi.api.attachGroupModule(createdGroupId.value, pendingModules.value)
    saved.value = true
  } catch {
    attachError.value = true
  } finally {
    saving.value = false
  }
  if (saved.value) {
    try {
      navigationError.value = !!(await router.push(editId.value
        ? { name: 'adminGroupsInfo', params: { id: editId.value } }
        : { name: 'adminGroups' }))
    } catch {
      navigationError.value = true
    }
  }
}

async function saveGroup() {
  if (!canSave.value || yearStore.selectedYear === null || languageModel.value === null) return
  const assignment: GroupModuleInput = { year_id: yearStore.selectedYear, modules: [...selectedModules.value] }
  saving.value = true
  saveError.value = false
  try {
    const input = {
      nombre: name.value.trim(),
      cycle_id: cycleId.value,
      course_id: courseId.value,
      modelo_linguistico: languageModel.value,
    }
    const { data } = editId.value
      ? await generatedApi.api.updateGroup(editId.value, input)
      : await generatedApi.api.createGroup(input)
    createdGroupId.value = data.id
    pendingModules.value = assignment
  } catch {
    saveError.value = true
  } finally {
    saving.value = false
  }
  if (createdGroupId.value !== null) await attachModules()
}

watch(() => [route.name, route.params.id], () => {
  optionsRequestId++
  moduleRequestId++
  if (route.name !== 'adminGroupsCreate' && route.name !== 'adminGroupsEdit') return
  name.value = ''
  cycleId.value = ''
  courseId.value = ''
  languageModel.value = null
  modules.value = []
  selectedModules.value = []
  modulesLoading.value = false
  modulesError.value = false
  createdGroupId.value = null
  pendingModules.value = null
  saveError.value = false
  attachError.value = false
  saved.value = false
  navigationError.value = false
  void loadOptions()
}, { immediate: true })

onUnmounted(() => { optionsRequestId++; moduleRequestId++ })
</script>

<template>
  <section>
    <h1>{{ t(editId ? 'editGroup' : 'createGroup') }}</h1>
    <p v-if="loading" role="status">{{ t('groupOptionsLoading') }}</p>
    <div v-else-if="loadError" class="alert alert-danger" role="alert">
      {{ t(editId ? 'groupLoadError' : 'groupOptionsLoadError') }}
      <button type="button" class="btn btn-link" @click="loadOptions">{{ t('retry') }}</button>
    </div>
    <template v-else>
      <p v-if="saved" class="alert alert-success" role="status">{{ t(editId ? 'groupUpdated' : 'groupSaved') }}</p>
      <div v-if="saved && navigationError" class="alert alert-warning" role="alert">
        {{ t('groupNavigationError') }}
        <RouterLink :to="{ name: 'adminGroups' }" class="alert-link">{{ t('groups') }}</RouterLink>
      </div>
      <template v-if="!saved">
        <div v-if="attachError" class="alert alert-danger" role="alert">
          {{ t(editId ? 'groupModulesUpdateError' : 'groupModulesAttachError') }}
          <button type="button" class="btn btn-link" :disabled="saving" @click="attachModules">{{ t('retry') }}</button>
        </div>
        <p v-if="!cycles.length" role="alert">{{ t('cyclesEmpty') }}</p>
        <p v-if="!courses.length" role="alert">{{ t('coursesEmpty') }}</p>
        <p v-if="yearStore.loading" role="status">{{ t('yearsLoading') }}</p>
        <div v-else-if="yearStore.error && yearStore.selectedYear === null" class="alert alert-danger" role="alert">
          {{ t('yearsLoadError') }}
          <button type="button" class="btn btn-link" @click="yearStore.loadYears()">{{ t('retry') }}</button>
        </div>
        <p v-else-if="yearStore.selectedYear === null" class="alert alert-warning" role="alert">{{ t('groupSelectYear') }}</p>
        <p v-else>{{ t('academicYear') }}: {{ yearStore.selectedYear }}</p>
        <p v-if="saveError" class="alert alert-danger" role="alert">{{ t(editId ? 'groupUpdateError' : 'groupSaveError') }}</p>

        <form @submit.prevent="saveGroup">
          <fieldset :disabled="saving || createdGroupId !== null">
          <div class="mb-3">
            <label for="group-name" class="form-label">{{ t('firstName') }}</label>
            <input id="group-name" v-model="name" class="form-control" maxlength="30" required :disabled="saving" />
          </div>
          <div class="mb-3">
            <label for="group-cycle" class="form-label">{{ t('cycles') }}</label>
            <select id="group-cycle" v-model="cycleId" class="form-select" required :disabled="saving">
              <option value="" disabled>{{ t('selectOption') }}</option>
              <option v-for="cycle in cycles" :key="cycle.id" :value="cycle.id">{{ cycle.nombre }}</option>
            </select>
          </div>
          <div class="mb-3">
            <label for="group-course" class="form-label">{{ t('course') }}</label>
            <select id="group-course" v-model="courseId" class="form-select" required :disabled="saving">
              <option value="" disabled>{{ t('selectOption') }}</option>
              <option v-for="course in courses" :key="course.id" :value="course.id">{{ course.nombre }}</option>
            </select>
          </div>
          <div class="mb-3">
            <label for="group-language-model" class="form-label">{{ t('languageModel') }}</label>
            <select id="group-language-model" v-model="languageModel" class="form-select" required :disabled="saving">
              <option :value="null" disabled>{{ t('selectOption') }}</option>
              <option v-for="model in [1, 2, 3]" :key="model" :value="model">{{ model }}</option>
            </select>
          </div>
          <fieldset v-if="cycleId" class="mb-3">
            <legend class="fs-5">{{ t('modules') }}</legend>
            <p v-if="modulesLoading" role="status">{{ t('modulesLoading') }}</p>
            <div v-else-if="modulesError" class="alert alert-danger" role="alert">
              {{ t('modulesLoadError') }}
              <button type="button" class="btn btn-link" @click="loadModules(cycleId)">{{ t('retry') }}</button>
            </div>
            <p v-else-if="!modules.length">{{ t('modulesEmpty') }}</p>
            <div v-for="module in modules" v-else :key="module.id" class="form-check">
              <input :id="`group-module-${module.id}`" v-model="selectedModules" class="form-check-input" type="checkbox" :value="module.id" />
              <label :for="`group-module-${module.id}`" class="form-check-label">
                {{ module.nombre }}<span v-if="module.cycle_id !== cycleId"> ({{ t('groupModuleOtherCycle') }})</span>
              </label>
            </div>
          </fieldset>
          <button type="submit" class="btn btn-primary" :disabled="!canSave">{{ saving ? t('saving') : t('save') }}</button>
          </fieldset>
        </form>
      </template>
    </template>
  </section>
</template>