<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { format } from 'date-fns'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { fetchAllPages } from '@/services/pagination'
import { useAuthStore } from '@/stores/auth'
import { ABSENCE_HOURS } from '@/types/absenceHours'
import type { Absence, AbsenceListItem, CoverInput } from '@/types/api'
import CreateEditAbsence from './CreateEditAbsence.vue'

const emit = defineEmits<{ saved: []; busy: [value: boolean] }>()
const { t } = useLanguage()
const auth = useAuthStore()
const date = format(new Date(), 'yyyy-MM-dd')
const hour = ref('')
const type = ref<number | null>(null)
const observations = ref('')
const absences = ref<AbsenceListItem[]>([])
const absenceId = ref('')
const loading = ref(false)
const loadError = ref(false)
const saving = ref(false)
const childSaving = ref(false)
const saveError = ref(false)
const createdAbsence = ref<Absence | null>(null)
const coverId = ref<string | null>(null)
const completed = ref(false)
let request = 0

const busy = computed(() => saving.value || childSaving.value)
const partial = computed(() => createdAbsence.value !== null || coverId.value !== null)
const locked = computed(() => busy.value || partial.value || completed.value)
const validHour = computed(() => ABSENCE_HOURS.some((column) => column.some((slot) => slot === hour.value)))
const canSave = computed(() =>
  !busy.value && !completed.value && auth.user !== null && validHour.value &&
  (partial.value ||
    type.value === 0 ||
    (type.value === 1 && !loading.value && !loadError.value && absences.value.some((item) => item.id === absenceId.value)) ||
    (type.value === 3 && observations.value.trim().length > 0)),
)

watch(busy, (value) => emit('busy', value), { flush: 'sync' })
watch(type, (value) => {
  if (value === 1) void loadAbsences()
  else {
    request++
    loading.value = false
    loadError.value = false
  }
})

async function loadAbsences() {
  const current = ++request
  loading.value = true
  loadError.value = false
  absenceId.value = ''
  try {
    const result = await fetchAllPages(async (page) =>
      (await generatedApi.api.listAbsences({ page, per_page: 200, fecha: date })).data,
    )
    if (current === request) {
      absences.value = result.filter((absence) => absence.fecha === date && absence.covers.length === 0)
    }
  } catch {
    if (current === request) loadError.value = true
  } finally {
    if (current === request) loading.value = false
  }
}

async function saveCover() {
  if (!canSave.value || !auth.user) return
  saving.value = true
  saveError.value = false
  try {
    if (!coverId.value) {
      const payload: CoverInput = {
        user_id: auth.user.id,
        fecha: createdAbsence.value?.fecha ?? date,
        hora: hour.value,
      }
      if (type.value === 3) payload.observaciones = observations.value.trim()
      coverId.value = (await generatedApi.api.createCover(payload)).data.id
    }
    const targetAbsence = createdAbsence.value?.id ?? (type.value === 1 ? absenceId.value : null)
    if (targetAbsence) await generatedApi.api.attachCoverToAbsence(targetAbsence, coverId.value)
    completed.value = true
    emit('saved')
  } catch {
    saveError.value = true
  } finally {
    saving.value = false
  }
}

function handleAbsenceSaved(absence: Absence) {
  createdAbsence.value = absence
  void saveCover()
}

onUnmounted(() => { request++ })
</script>

<template>
  <section>
    <p v-if="completed" class="alert alert-success" role="status">{{ t('coverCreated') }}</p>
    <template v-else>
      <p v-if="saveError" class="alert alert-danger" role="alert">{{ t(partial ? 'coverPartialError' : 'coverSaveError') }}</p>
      <p v-if="!auth.user" class="alert alert-danger" role="alert">{{ t('notebooksUserMissing') }}</p>
      <fieldset :disabled="locked">
        <div class="mb-3">
          <label for="cover-hour" class="form-label">{{ t('absenceHours') }}</label>
          <select id="cover-hour" v-model="hour" class="form-select" required>
            <option value="" disabled>{{ t('selectOption') }}</option>
            <option v-for="slot in ABSENCE_HOURS.flat()" :key="slot" :value="slot">{{ slot }}</option>
          </select>
        </div>
        <div class="mb-3">
          <label for="cover-type" class="form-label">{{ t('coverType') }}</label>
          <select id="cover-type" v-model="type" class="form-select" required>
            <option :value="null" disabled>{{ t('selectOption') }}</option>
            <option :value="0">{{ t('coverNone') }}</option>
            <option :value="1">{{ t('coverPlanned') }}</option>
            <option :value="2">{{ t('coverUnplanned') }}</option>
            <option :value="3">{{ t('coverOther') }}</option>
          </select>
        </div>
        <template v-if="type === 1">
          <p v-if="loading" role="status">{{ t('coverAbsencesLoading') }}</p>
          <div v-else-if="loadError" class="alert alert-danger" role="alert">
            {{ t('coverAbsencesError') }}
            <button type="button" class="btn btn-link" @click="loadAbsences">{{ t('retry') }}</button>
          </div>
          <p v-else-if="!absences.length" role="status">{{ t('coverAbsencesEmpty') }}</p>
          <div v-else class="mb-3">
            <label for="cover-absence" class="form-label">{{ t('coverAbsence') }}</label>
            <select id="cover-absence" v-model="absenceId" class="form-select" required>
              <option value="" disabled>{{ t('selectOption') }}</option>
              <option v-for="absence in absences" :key="absence.id" :value="absence.id">
                {{ absence.fecha }} — {{ absence.horas }} — {{ absence.absent_user?.name ?? t('absenceUnknownTeacher') }} — {{ absence.group.nombre }} — {{ absence.aula }} — {{ absence.tarea }}
              </option>
            </select>
          </div>
        </template>
        <div v-if="type === 3" class="mb-3">
          <label for="cover-observations" class="form-label">{{ t('coverObservations') }}</label>
          <textarea id="cover-observations" v-model="observations" class="form-control" required></textarea>
        </div>
      </fieldset>
      <CreateEditAbsence
        v-if="type === 2 && validHour && !partial"
        modal
        :fixed-hour="hour"
        allow-unknown-teacher
        @saving="childSaving = $event"
        @saved="handleAbsenceSaved"
      />
      <form v-else @submit.prevent="saveCover">
        <button type="submit" class="btn btn-primary" :disabled="!canSave">{{ t(saving ? 'saving' : 'create') }}</button>
      </form>
    </template>
  </section>
</template>
