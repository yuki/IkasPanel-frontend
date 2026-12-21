<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { VueDatePicker } from '@vuepic/vue-datepicker'
import '@vuepic/vue-datepicker/dist/main.css'
import { format } from 'date-fns'
import { es, eu } from 'date-fns/locale'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { fetchAllPages } from '@/services/pagination'
import { useAuthStore } from '@/stores/auth'
import { ABSENCE_HOURS } from '@/types/absenceHours'
import type { Absence, AccessUser, GroupListItem } from '@/types/api'

const props = withDefaults(defineProps<{ modal?: boolean; fixedHour?: string; allowUnknownTeacher?: boolean }>(), { modal: false })
const emit = defineEmits<{ saved: [absence: Absence]; saving: [value: boolean] }>()

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const { t, language } = useLanguage()
const pickerFormats = { month: 'LLLL', weekDay: 'EEEEEE', input: 'yyyy/MM/dd', preview: 'yyyy/MM/dd' }
const users = ref<AccessUser[]>([])
const groups = ref<GroupListItem[]>([])
const absentUser = ref<number | null>(null)
const date = ref<string | null>(format(new Date(), 'yyyy-MM-dd'))
const hours = ref<string[]>([])
const groupId = ref('')
const classroom = ref('')
const task = ref(t('absenceDefault'))
const loading = ref(true)
const loadError = ref(false)
const saving = ref(false)
const saveError = ref(false)
const partialSave = ref(false)
const saved = ref(false)
const navigationError = ref(false)
let optionsRequest = 0
let unmounted = false

const selectedHours = computed(() => props.fixedHour ? [props.fixedHour] : hours.value)
const canSave = computed(() =>
  !loading.value && !loadError.value && !saving.value && !saved.value && auth.user !== null &&
  ((props.allowUnknownTeacher && absentUser.value === null) || users.value.some((user) => user.id === absentUser.value)) &&
  groups.value.some((group) => group.id === groupId.value) &&
  date.value !== null && /^\d{4}-\d{2}-\d{2}$/.test(date.value) &&
  selectedHours.value.length > 0 &&
  selectedHours.value.every((hour) => ABSENCE_HOURS.some((column) => column.some((slot) => slot === hour))) &&
  classroom.value.trim().length > 0 && task.value.trim().length > 0,
)

async function loadOptions() {
  const request = ++optionsRequest
  loading.value = true
  loadError.value = false
  try {
    const [allUsers, allGroups] = await Promise.all([
      fetchAllPages(async (page) => {
        // The generated user query omits Laravel's page parameter.
        const query = { page, per_page: 200 }
        return (await generatedApi.api.listUsers(query)).data
      }),
      fetchAllPages(async (page) => (await generatedApi.api.listGroups({ page, per_page: 200 })).data),
    ])
    if (request !== optionsRequest) return
    users.value = allUsers
    groups.value = allGroups
    const currentId = auth.user?.id
    absentUser.value = !props.allowUnknownTeacher && currentId !== undefined && allUsers.some((user) => user.id === currentId) ? currentId : null
  } catch {
    if (request === optionsRequest) loadError.value = true
  } finally {
    if (request === optionsRequest) loading.value = false
  }
}

async function saveAbsence() {
  if (!canSave.value || !auth.user || date.value === null) return
  saving.value = true
  emit('saving', true)
  saveError.value = false
  partialSave.value = false
  let lastAbsence: Absence | undefined
  try {
    for (const hour of selectedHours.value) {
      const response = await generatedApi.api.createAbsence({
        user_ausente: absentUser.value,
        created_by: auth.user.id,
        fecha: date.value,
        horas: hour,
        group_id: groupId.value,
        aula: classroom.value.trim(),
        tarea: task.value.trim(),
      })
      lastAbsence = response.data
      if (unmounted) return
      partialSave.value = true
      hours.value = hours.value.filter((selected) => selected !== hour)
    }
    if (unmounted) return
    saved.value = true
  } catch {
    if (!unmounted) saveError.value = true
  } finally {
    saving.value = false
    emit('saving', false)
  }
  if (saved.value && lastAbsence) {
    if (props.modal) {
      emit('saved', lastAbsence)
      return
    }
    try {
      navigationError.value = !!(await router.push({ name: 'absences', query: route.query }))
    } catch {
      navigationError.value = true
    }
  }
}

onMounted(loadOptions)
onUnmounted(() => { unmounted = true; optionsRequest++ })
</script>

<template>
  <section>
    <p v-if="loading" role="status">{{ t('absenceOptionsLoading') }}</p>
    <div v-else-if="loadError" class="alert alert-danger" role="alert">
      {{ t('absenceOptionsLoadError') }}
      <button type="button" class="btn btn-link" @click="loadOptions">{{ t('retry') }}</button>
    </div>
    <template v-else>
      <p v-if="saved" class="alert alert-success" role="status">{{ t('absenceCreated') }}</p>
      <div v-if="navigationError" class="alert alert-warning" role="alert">
        {{ t('absenceNavigationError') }}
        <RouterLink :to="{ name: 'absences', query: route.query }" class="alert-link">{{ t('absences') }}</RouterLink>
      </div>
      <template v-if="!saved">
        <p v-if="saveError" class="alert alert-danger" role="alert">{{ t(partialSave ? 'absencePartialSaveError' : 'absenceSaveError') }}</p>
        <p v-if="!auth.user" class="alert alert-danger" role="alert">{{ t('notebooksUserMissing') }}</p>
        <p v-else-if="!allowUnknownTeacher && users.length && !users.some((user) => user.id === auth.user?.id)" class="alert alert-warning" role="alert">{{ t('absenceCurrentUserMissing') }}</p>
        <p v-if="!users.length" role="status">{{ t('absenceUsersEmpty') }}</p>
        <p v-if="!groups.length" role="status">{{ t('groupsEmpty') }}</p>
        <form @submit.prevent="saveAbsence">
          <fieldset :disabled="saving">
            <div class="mb-3">
              <label for="absence-user" class="form-label">{{ t('absentTeacher') }}</label>
              <select id="absence-user" v-model="absentUser" class="form-select" :required="!allowUnknownTeacher">
                <option :value="null" :disabled="!allowUnknownTeacher">{{ t(allowUnknownTeacher ? 'absenceUnknownTeacher' : 'selectOption') }}</option>
                <option v-for="user in users" :key="user.id" :value="user.id">{{ user.name }}</option>
              </select>
            </div>
            <div class="mb-3">
              <label for="absence-date" class="form-label">{{ t('absenceDate') }}</label>
              <VueDatePicker
                v-model="date"
                :input-attrs="{ id: 'absence-date', required: true }"
                :time-config="{ enableTimePicker: false }"
                :formats="pickerFormats"
                :locale="language === 'eu' ? eu : es"
                :disabled="saving"
                model-type="yyyy-MM-dd"
                auto-apply
                text-input
              />
            </div>
            <fieldset v-if="!fixedHour" id="absence-hours" class="mb-3">
              <legend class="col-form-label pt-0">{{ t('absenceHours') }}</legend>
              <div class="row">
                <div v-for="(column, columnIndex) in ABSENCE_HOURS" :key="columnIndex" class="col-6">
                  <div v-for="(slot, slotIndex) in column" :key="slot" class="form-check">
                    <input :id="`absence-hours-${columnIndex}-${slotIndex}`" v-model="hours" class="form-check-input" type="checkbox" :value="slot" />
                    <label :for="`absence-hours-${columnIndex}-${slotIndex}`" class="form-check-label">{{ slot }}</label>
                  </div>
                </div>
              </div>
            </fieldset>
            <p v-else>{{ t('absenceHours') }}: {{ fixedHour }}</p>
            <div class="mb-3">
              <label for="absence-group" class="form-label">{{ t('groups') }}</label>
              <select id="absence-group" v-model="groupId" class="form-select" required>
                <option value="" disabled>{{ t('selectOption') }}</option>
                <option v-for="group in groups" :key="group.id" :value="group.id">{{ group.nombre }}</option>
              </select>
            </div>
            <div class="mb-3">
              <label for="absence-classroom" class="form-label">{{ t('absenceClassroom') }}</label>
              <input id="absence-classroom" v-model="classroom" class="form-control" required default="Aula" />
            </div>
            <div class="mb-3">
              <label for="absence-task" class="form-label">{{ t('absenceTask') }}</label>
              <textarea id="absence-task" v-model="task" class="form-control" required></textarea>
            </div>
            <button type="submit" class="btn btn-primary" :disabled="!canSave">{{ t(saving ? 'saving' : 'create') }}</button>
          </fieldset>
        </form>
      </template>
    </template>
  </section>
</template>