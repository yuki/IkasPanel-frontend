<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import BackToLink from '@/components/backToLink.vue'
import { generatedApi } from '@/services/api'
import { useLanguage, type MessageKey } from '@/services/language'
import { fetchAllPages } from '@/services/pagination'
import { fetchAllYears } from '@/services/years'
import { useAuthStore } from '@/stores/auth'
import type { GroupListItem, Module } from '@/types/api'

const router = useRouter()
const auth = useAuthStore()
const { t } = useLanguage()
const groups = ref<GroupListItem[]>([])
const modules = ref<Module[]>([])
const groupId = ref('')
const moduleId = ref('')
const activeYear = ref<number | null>(null)
const loading = ref(true)
const loadError = ref<MessageKey | null>(null)
const modulesLoading = ref(false)
const modulesError = ref(false)
const saving = ref(false)
const saved = ref(false)
const saveError = ref<MessageKey | null>(null)
const navigationError = ref(false)
let optionsRequest = 0
let modulesRequest = 0
let unmounted = false

const canSave = computed(() =>
  !loading.value && !loadError.value && !modulesLoading.value && !modulesError.value &&
  !saving.value && !saved.value && activeYear.value !== null && auth.user !== null &&
  groups.value.some((group) => group.id === groupId.value) &&
  modules.value.some((module) => module.id === moduleId.value),
)

async function loadOptions() {
  const request = ++optionsRequest
  modulesRequest++
  groupId.value = ''
  moduleId.value = ''
  modules.value = []
  activeYear.value = null
  loading.value = true
  loadError.value = null
  try {
    const [years, result] = await Promise.all([
      fetchAllYears(),
      fetchAllPages(async (page) => (await generatedApi.api.listGroups({ page, per_page: 200 })).data),
    ])
    if (request !== optionsRequest) return
    activeYear.value = years.find((year) => year.activo)?.id ?? null
    groups.value = result
    if (activeYear.value === null) loadError.value = 'notebooksNoActiveYear'
  } catch {
    if (request === optionsRequest) loadError.value = 'notebookOptionsLoadError'
  } finally {
    if (request === optionsRequest) loading.value = false
  }
}

async function loadModules() {
  const request = ++modulesRequest
  const group = groupId.value
  const year = activeYear.value
  moduleId.value = ''
  modules.value = []
  modulesError.value = false
  modulesLoading.value = !!group && year !== null
  if (!group || year === null) return
  try {
    const result = await fetchAllPages(async (page) =>
      (await generatedApi.api.listGroupModules(group, { year_id: year, page, per_page: 200 })).data,
    )
    if (request === modulesRequest) modules.value = result
  } catch {
    if (request === modulesRequest) modulesError.value = true
  } finally {
    if (request === modulesRequest) modulesLoading.value = false
  }
}

watch(groupId, () => { void loadModules() }, { flush: 'sync' })

async function saveNotebook() {
  if (!canSave.value || activeYear.value === null || !auth.user) return
  const year = activeYear.value
  const user = auth.user.id
  const group = groupId.value
  const module = moduleId.value
  saving.value = true
  saveError.value = null
  let errorKey: MessageKey = 'yearsLoadError'
  try {
    const years = await fetchAllYears()
    if (unmounted) return
    const currentYear = years.find((item) => item.activo)?.id ?? null
    if (currentYear !== year) {
      activeYear.value = currentYear
      modulesRequest++
      moduleId.value = ''
      modules.value = []
      if (currentYear === null) {
        loadError.value = 'notebooksNoActiveYear'
      } else {
        saveError.value = 'notebookYearChanged'
        void loadModules()
      }
      return
    }
    if (auth.user?.id !== user) {
      saveError.value = 'notebooksUserMissing'
      return
    }
    errorKey = 'notebookSaveError'
    await generatedApi.api.createNotebook({ group_id: group, module_id: module, year_id: year, user_id: user })
    if (unmounted) return
    saved.value = true
  } catch {
    saveError.value = errorKey
  } finally {
    saving.value = false
  }
  if (saved.value) {
    try {
      navigationError.value = !!(await router.push({ name: 'notebooks' }))
    } catch {
      navigationError.value = true
    }
  }
}

onMounted(loadOptions)
onUnmounted(() => { unmounted = true; optionsRequest++; modulesRequest++ })
</script>

<template>
  <section>
    <BackToLink :link="{ name: 'notebooks' }" :name="t('backToNotebooks')" />
    <h1>{{ t('notebookCreate') }}</h1>
    <p v-if="loading" role="status">{{ t('notebookOptionsLoading') }}</p>
    <div v-else-if="loadError" class="alert alert-danger" role="alert">
      {{ t(loadError) }}
      <button type="button" class="btn btn-link" @click="loadOptions">{{ t('retry') }}</button>
    </div>
    <template v-else>
      <p v-if="saved" class="alert alert-success" role="status">{{ t('notebookCreated') }}</p>
      <div v-if="navigationError" class="alert alert-warning" role="alert">
        {{ t('notebookNavigationError') }}
        <RouterLink :to="{ name: 'notebooks' }" class="alert-link">{{ t('notebooks') }}</RouterLink>
      </div>
      <template v-if="!saved">
        <p v-if="saveError" class="alert alert-danger" role="alert">{{ t(saveError) }}</p>
        <p v-if="!auth.user" class="alert alert-danger" role="alert">{{ t('notebooksUserMissing') }}</p>
        <p v-if="!groups.length" role="status">{{ t('groupsEmpty') }}</p>
        <form @submit.prevent="saveNotebook">
          <fieldset :disabled="saving">
            <div class="mb-3">
              <label for="notebook-group" class="form-label">{{ t('notebookGroup') }}</label>
              <select id="notebook-group" v-model="groupId" class="form-select" required>
                <option value="" disabled>{{ t('selectOption') }}</option>
                <option v-for="group in groups" :key="group.id" :value="group.id">{{ group.nombre }}</option>
              </select>
            </div>
            <div class="mb-3">
              <label for="notebook-module" class="form-label">{{ t('notebookModule') }}</label>
              <select id="notebook-module" v-model="moduleId" class="form-select" required
                      :disabled="!groupId || modulesLoading || modulesError || !modules.length">
                <option value="" disabled>{{ t('selectOption') }}</option>
                <option v-for="module in modules" :key="module.id" :value="module.id">{{ module.nombre }}</option>
              </select>
              <p v-if="modulesLoading" role="status">{{ t('modulesLoading') }}</p>
              <div v-else-if="modulesError" class="text-danger" role="alert">
                {{ t('modulesLoadError') }}
                <button type="button" class="btn btn-link" @click="loadModules">{{ t('retry') }}</button>
              </div>
              <p v-else-if="groupId && !modules.length">{{ t('groupModulesEmpty') }}</p>
            </div>
            <button type="submit" class="btn btn-primary" :disabled="!canSave">{{ t(saving ? 'saving' : 'create') }}</button>
          </fieldset>
        </form>
      </template>
    </template>
    
  </section>
</template>
