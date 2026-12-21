<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { format } from 'date-fns'
import AbsencesTable from '@/components/tables/AbsencesTable.vue'
import TitlePagination from '@/components/tables/titlePagination.vue'
import TablePagination from '@/components/tables/tablePagination.vue'
import { usePaginatedTable } from '@/composables/usePaginatedTable'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { useAuthStore } from '@/stores/auth'
import type { AbsenceListItem } from '@/types/api'
import CreateEditAbsence from './CreateEditAbsence.vue'
import CreateCover from './createCover.vue'

const { t } = useLanguage()
const auth = useAuthStore()
const showCreateModal = ref(false)
const showCoverModal = ref(false)
const coverBusy = ref(false)
const successMessage = ref<'absenceCreated' | 'coverCreated' | null>(null)
const today = ref(format(new Date(), 'yyyy-MM-dd'))
const openSection = ref<'covered' | 'upcoming' | null>(null)
const selectedAbsence = ref<AbsenceListItem | null>(null)
const quickCoverSaving = ref(false)
const quickCoverError = ref(false)
const pendingCoverIds = reactive(new Map<string, string>())
const pendingCoverKey = computed(() =>
  selectedAbsence.value && auth.user ? `${auth.user.id}:${selectedAbsence.value.id}` : null,
)
const pendingCoverId = computed(() =>
  pendingCoverKey.value ? pendingCoverIds.get(pendingCoverKey.value) : undefined,
)

function openCreateModal() {
  successMessage.value = null
  showCreateModal.value = true
}

function closeCreateModal() {
  showCreateModal.value = false
}

function handleAbsenceCreated() {
  showCreateModal.value = false
  successMessage.value = 'absenceCreated'
  refresh()
}
function openCoverModal() {
  successMessage.value = null
  showCoverModal.value = true
}

function closeCoverModal() {
  if (!coverBusy.value) showCoverModal.value = false
}

function handleCoverCreated() {
  showCoverModal.value = false
  coverBusy.value = false
  successMessage.value = 'coverCreated'
  refresh()
}

function openAbsenceCover(absence: AbsenceListItem) {
  successMessage.value = null
  quickCoverError.value = false
  selectedAbsence.value = absence
}

function closeAbsenceCover() {
  if (!quickCoverSaving.value) selectedAbsence.value = null
}

async function coverAbsence() {
  const absence = selectedAbsence.value
  const user = auth.user
  const key = pendingCoverKey.value
  if (!absence || !user || !key || quickCoverSaving.value) return
  quickCoverSaving.value = true
  quickCoverError.value = false
  try {
    let coverId = pendingCoverIds.get(key)
    if (!coverId) {
      coverId = (await generatedApi.api.createCover({
        user_id: user.id, fecha: absence.fecha, hora: absence.horas,
      })).data.id
      pendingCoverIds.set(key, coverId)
    }
    await generatedApi.api.attachCoverToAbsence(absence.id, coverId)
    pendingCoverIds.delete(key)
    selectedAbsence.value = null
    successMessage.value = 'coverCreated'
    refresh()
  } catch {
    quickCoverError.value = true
  } finally {
    quickCoverSaving.value = false
  }
}
const {
  pageData: absencesPage, loading, error, invalidPage, invalidPageSize, invalidSort,
  pageSize, changePageSize, refresh,
} = usePaginatedTable<AbsenceListItem, string>(
  'absences',
  [],
  async ({ page, per_page }) => {
    today.value = format(new Date(), 'yyyy-MM-dd')
    return (await generatedApi.api.listAbsences({
      page, per_page, fecha: today.value, incluir_posteriores: true,
    })).data
  },
)
const pendingToday = computed(() => absencesPage.value?.data.filter((absence) =>
  absence.fecha === today.value && absence.covers.length === 0,
) ?? [])
const coveredToday = computed(() => absencesPage.value?.data.filter((absence) =>
  absence.fecha === today.value && absence.covers.length > 0,
) ?? [])
const upcoming = computed(() => absencesPage.value?.data.filter((absence) =>
  absence.fecha > today.value,
) ?? [])

function toggleSection(section: 'covered' | 'upcoming') {
  openSection.value = openSection.value === section ? null : section
}
</script>

<template>
  <section>
    <TitlePagination :title="t('absences')" :page-size="pageSize" @update:page-size="changePageSize" />

    <div class="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3">
      <button type="button" class="btn btn-primary" @click="openCreateModal">{{ t('absenceCreate') }}</button>
      <button type="button" class="btn btn-primary" @click="openCoverModal">{{ t('coverCreate') }}</button>
    </div>

    <div v-if="successMessage" class="alert alert-success d-flex justify-content-between align-items-center" role="status">
      {{ t(successMessage) }}
      <button type="button" class="btn-close" :aria-label="t('close')" @click="successMessage = null"></button>
    </div>
    <p v-if="loading" role="status">{{ t('absencesLoading') }}</p>
    <div v-else-if="error" class="alert alert-danger" role="alert">
      {{ t(invalidPageSize ? 'invalidPageSize' : invalidPage ? 'invalidPage' : invalidSort ? 'invalidSort' : 'absencesLoadError') }}
      <RouterLink v-if="invalidPage || invalidPageSize || invalidSort" :to="{ name: 'absences' }" class="alert-link">{{ t('firstPage') }}</RouterLink>
      <button v-else type="button" class="btn btn-link" @click="refresh">{{ t('retry') }}</button>
    </div>
    <template v-else-if="absencesPage">
      <p>{{ t('absencesPageNotice') }}</p>
      <p v-if="!pendingToday.length">{{ t('absencesTodayEmpty') }}</p>


      <AbsencesTable v-else :absences="pendingToday" mode="pending" @cover="openAbsenceCover" />


      <div class="accordion my-4">
        <div class="accordion-item">
          <h2 class="accordion-header">
            <button type="button" class="accordion-button" :class="{ collapsed: openSection !== 'covered' }"
              :aria-expanded="openSection === 'covered'" aria-controls="covered-absences"
              @click="toggleSection('covered')">{{ t('absencesCovered') }}</button>
          </h2>
          <div id="covered-absences" class="accordion-collapse collapse" :class="{ show: openSection === 'covered' }">
            <div class="accordion-body">
              <p v-if="!coveredToday.length">{{ t('absencesCoveredEmpty') }}</p>
              <AbsencesTable v-else :absences="coveredToday" mode="covered" />
            </div>
          </div>
        </div>
        <div class="accordion-item">
          <h2 class="accordion-header">
            <button type="button" class="accordion-button" :class="{ collapsed: openSection !== 'upcoming' }"
              :aria-expanded="openSection === 'upcoming'" aria-controls="upcoming-absences"
              @click="toggleSection('upcoming')">{{ t('absencesUpcoming') }}</button>
          </h2>
          <div id="upcoming-absences" class="accordion-collapse collapse" :class="{ show: openSection === 'upcoming' }">
            <div class="accordion-body">
              <p v-if="!upcoming.length">{{ t('absencesUpcomingEmpty') }}</p>
              <AbsencesTable v-else :absences="upcoming" mode="upcoming" />
            </div>
          </div>
        </div>
      </div>
      <TablePagination :pagination="absencesPage" />
    </template>
    <template v-if="selectedAbsence">
      <div
        class="modal fade show d-block"
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cover-absence-confirm-title"
        @click.self="closeAbsenceCover"
        @keydown.esc="closeAbsenceCover"
      >
        <div class="modal-dialog modal-dialog-scrollable">
          <div class="modal-content">
            <div class="modal-header">
              <h2 id="cover-absence-confirm-title" class="modal-title fs-5">{{ t('coverAbsenceConfirm') }}</h2>
              <button type="button" class="btn-close" :aria-label="t('close')" :disabled="quickCoverSaving" @click="closeAbsenceCover"></button>
            </div>
            <form @submit.prevent="coverAbsence">
              <div class="modal-body">
                <p v-if="quickCoverError || (pendingCoverId && !quickCoverSaving)" class="alert alert-danger" role="alert">
                  {{ t(pendingCoverId ? 'coverAbsencePartialError' : 'coverSaveError') }}
                </p>
                <p v-if="!auth.user" class="alert alert-danger" role="alert">{{ t('notebooksUserMissing') }}</p>
                <dl>
                  <dt>{{ t('absenceDate') }}</dt><dd>{{ selectedAbsence.fecha }}</dd>
                  <dt>{{ t('absenceHours') }}</dt><dd>{{ selectedAbsence.horas }}</dd>
                  <dt>{{ t('absentTeacher') }}</dt><dd>{{ selectedAbsence.absent_user?.name ?? t('absenceUnknownTeacher') }}</dd>
                  <dt>{{ t('absenceGroup') }}</dt><dd>{{ selectedAbsence.group.nombre }}</dd>
                  <dt>{{ t('absenceClassroom') }}</dt><dd>{{ selectedAbsence.aula }}</dd>
                  <dt>{{ t('absenceTask') }}</dt><dd>{{ selectedAbsence.tarea }}</dd>
                  <template v-if="auth.user">
                    <dt>{{ t('absenceCoveredBy') }}</dt><dd>{{ auth.user.name }}</dd>
                  </template>
                </dl>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary" :disabled="quickCoverSaving" @click="closeAbsenceCover">{{ t('cancel') }}</button>
                <button type="submit" class="btn btn-primary" :disabled="quickCoverSaving || !auth.user">{{ t(quickCoverSaving ? 'saving' : 'accept') }}</button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div class="modal-backdrop fade show"></div>
    </template>
    <template v-if="showCreateModal">
      <div
        class="modal fade show d-block"
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-absence-modal-title"
        @click.self="closeCreateModal"
        @keydown.esc="closeCreateModal"
      >
        <div class="modal-dialog modal-lg modal-dialog-scrollable">
          <div class="modal-content">
            <div class="modal-header">
              <h2 id="create-absence-modal-title" class="modal-title fs-5">{{ t('absenceCreate') }}</h2>
              <button type="button" class="btn-close" :aria-label="t('close')" @click="closeCreateModal"></button>
            </div>
            <div class="modal-body">
              <CreateEditAbsence modal @saved="handleAbsenceCreated" />
            </div>
          </div>
        </div>
      </div>
      <div class="modal-backdrop fade show"></div>
    </template>
    <template v-if="showCoverModal">
      <div
        class="modal fade show d-block"
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cover-create-title"
        @click.self="closeCoverModal"
        @keydown.esc="closeCoverModal"
      >
        <div class="modal-dialog modal-lg modal-dialog-scrollable">
          <div class="modal-content">
            <div class="modal-header justify-content-end">
              <h2 id="cover-create-title" class="fs-5">{{ t('coverCreate') }}</h2>
              <button type="button" class="btn-close" :aria-label="t('close')" :disabled="coverBusy" @click="closeCoverModal"></button>
            </div>
            <div class="modal-body">
              <CreateCover @saved="handleCoverCreated" @busy="coverBusy = $event" />
            </div>
          </div>
        </div>
      </div>
      <div class="modal-backdrop fade show"></div>
    </template>
  </section>
</template>