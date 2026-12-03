<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faUser } from '@fortawesome/free-solid-svg-icons'
import { generatedApi } from '@/services/api'
import { useLanguage, type MessageKey } from '@/services/language'
import type { GuardianWithRelation, Pagination, Student, StudentAdditionalData, StudentEnrollment } from '@/types/api'

const route = useRoute()
const { t } = useLanguage()
const student = ref<Student | null>(null)
const loading = ref(false)
const error = ref(false)
const guardians = ref<GuardianWithRelation[] | null>(null)
const guardiansLoading = ref(false)
const guardiansError = ref(false)
const enrollments = ref<(Pagination & { data: StudentEnrollment[] }) | null>(null)
const enrollmentsLoading = ref(false)
const enrollmentsError = ref(false)
const enrollmentPage = ref(1)
let requestId = 0
let enrollmentRequestId = 0

const additionalLabels: Record<keyof StudentAdditionalData, MessageKey> = {
  nacimiento_pais: 'birthCountry',
  nacimiento_provincia: 'birthProvince',
  nacimiento_municipio: 'birthMunicipality',
  residencia_pais: 'residenceCountry',
  residencia_provincia: 'residenceProvince',
  residencia_municipio: 'residenceMunicipality',
  residencia_localidad: 'residenceLocality',
  residencia_calle: 'residenceStreet',
  residencia_escalera: 'residenceStaircase',
  residencia_piso: 'residenceFloor',
  residencia_mano: 'residenceSide',
  residencia_puerta: 'residenceDoor',
  residencia_direccion: 'residenceAddress',
  residencia_cp: 'postalCode',
  nacionalidad: 'nationality',
  idioma_correspondencia: 'correspondenceLanguage',
  familia_separada: 'separatedFamily',
  imagen_autoriza: 'imageConsent',
  codseccion: 'sectionCode',
}

const fullName = computed(() => student.value
  ? [student.value.nombre, student.value.apellido1, student.value.apellido2].filter(Boolean).join(' ')
  : '')

function display(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return t(value ? 'yes' : 'no')
  return String(value)
}

function enrollmentStatus(value: StudentEnrollment['estado']): string {
  if (value === 'Matriculado') return t('enrolled')
  if (value === 'Pendiente de homologar') return t('pendingRecognition')
  return display(value)
}

function enrollmentShift(value: StudentEnrollment['turno']): string {
  if (value === 'Matutino') return t('morning')
  if (value === 'Vespertino') return t('afternoon')
  return display(value)
}

function additionalLabel(key: string): string {
  return Object.prototype.hasOwnProperty.call(additionalLabels, key) ? t(additionalLabels[key as keyof StudentAdditionalData]) : key
}

async function loadStudent(id: string) {
  const currentRequest = ++requestId
  student.value = null
  guardians.value = null
  enrollments.value = null
  enrollmentPage.value = 1
  error.value = false
  loading.value = true
  void loadGuardians(id, currentRequest)
  void loadEnrollments(id, 1, currentRequest)
  try {
    const { data } = await generatedApi.api.showStudent(id)
    if (currentRequest === requestId) student.value = data
  } catch {
    if (currentRequest === requestId) error.value = true
  } finally {
    if (currentRequest === requestId) loading.value = false
  }
}

async function loadGuardians(id: string, currentRequest = requestId) {
  guardiansLoading.value = true
  guardiansError.value = false
  guardians.value = null
  try {
    const { data } = await generatedApi.api.listStudentGuardians(id)
    if (currentRequest === requestId) guardians.value = data
  } catch {
    if (currentRequest === requestId) guardiansError.value = true
  } finally {
    if (currentRequest === requestId) guardiansLoading.value = false
  }
}

async function loadEnrollments(id: string, page: number, currentRequest = requestId) {
  const currentEnrollmentRequest = ++enrollmentRequestId
  enrollmentPage.value = page
  enrollmentsLoading.value = true
  enrollmentsError.value = false
  enrollments.value = null
  try {
    const { data } = await generatedApi.api.listStudentEnrollments(id, { page })
    if (currentRequest === requestId && currentEnrollmentRequest === enrollmentRequestId) enrollments.value = data
  } catch {
    if (currentRequest === requestId && currentEnrollmentRequest === enrollmentRequestId) enrollmentsError.value = true
  } finally {
    if (currentRequest === requestId && currentEnrollmentRequest === enrollmentRequestId) enrollmentsLoading.value = false
  }
}

watch(() => route.params.id, (id) => {
  if (typeof id === 'string' && id) {
    void loadStudent(id)
  } else {
    requestId++
    student.value = null
    loading.value = false
    error.value = true
  }
}, { immediate: true })

onUnmounted(() => { requestId++ })
</script>

<template>
  <section>
    <RouterLink :to="{ name: 'adminStudents', query: route.query }" class="d-inline-block mb-3">
      &larr; {{ t('backToStudents') }}
    </RouterLink>
    <p v-if="loading" role="status">{{ t('studentLoading') }}</p>
    <div v-else-if="error" class="alert alert-danger" role="alert">
      {{ t('studentLoadError') }}
      <button v-if="typeof route.params.id === 'string' && route.params.id" type="button" class="btn btn-link" @click="loadStudent(route.params.id)">{{ t('retry') }}</button>
    </div>
    <template v-else-if="student">
      <div class="d-flex align-items-center gap-3 mb-4">
        <div class="student-photo rounded-circle bg-body-secondary d-flex align-items-center justify-content-center" aria-hidden="true">
          <FontAwesomeIcon :icon="faUser" size="2x" />
        </div>
        <div>
          <h1 class="mb-1">{{ fullName }}</h1>
          <p class="text-body-secondary mb-0">{{ t('studentCode') }}: {{ student.cod_alumno }}</p>
        </div>
      </div>

      <div class="row g-4">
        <section class="col-12 col-xl-6">
          <div class="card h-100"><div class="card-body">
            <h2 class="h5">{{ t('personalInformation') }}</h2>
            <dl class="row mb-0">
              
              <dt class="col-sm-5">{{ t('firstName') }}</dt><dd class="col-sm-7">{{ student.nombre }}</dd>
              <dt class="col-sm-5">{{ t('firstSurname') }}</dt><dd class="col-sm-7">{{ student.apellido1 }}</dd>
              <dt class="col-sm-5">{{ t('secondSurname') }}</dt><dd class="col-sm-7">{{ display(student.apellido2) }}</dd>
              <dt class="col-sm-5">{{ t('birthDate') }}</dt><dd class="col-sm-7">{{ student.fecha_nacimiento }}</dd>
              <dt class="col-sm-5">{{ t('sex') }}</dt><dd class="col-sm-7">{{ t(student.sexo === 'mujer' ? 'female' : 'male') }}</dd>
              <dt class="col-sm-5">{{ t('documentType') }}</dt><dd class="col-sm-7">{{ display(student.tipo_documento) }}</dd>
              <dt class="col-sm-5">{{ t('document') }}</dt><dd class="col-sm-7">{{ display(student.documento) }}</dd>
              <dt class="col-sm-5">{{ t('socialSecurityNumber') }}</dt><dd class="col-sm-7">{{ display(student.numero_ss) }}</dd>
              <dt class="col-sm-5">DIE</dt><dd class="col-sm-7">{{ display(student.die) }}</dd>
              <dt class="col-sm-5">{{ t('passport') }}</dt><dd class="col-sm-7">{{ display(student.pasaporte) }}</dd>
            </dl>
          </div></div>
        </section>
        <section class="col-12 col-xl-6">
          <div class="card h-100"><div class="card-body">
            <h2 class="h5">{{ t('contactInformation') }}</h2>
            <dl class="row mb-0">
              <dt class="col-sm-5">{{ t('email') }}</dt><dd class="col-sm-7 text-break">{{ display(student.email) }}</dd>
              <dt class="col-sm-5">{{ t('ikasguneaEmail') }}</dt><dd class="col-sm-7 text-break">{{ display(student.email_ikasgunea) }}</dd>
              <dt class="col-sm-5">{{ t('phone1') }}</dt><dd class="col-sm-7">{{ display(student.telefono1) }}</dd>
              <dt class="col-sm-5">{{ t('phone2') }}</dt><dd class="col-sm-7">{{ display(student.telefono2) }}</dd>
            </dl>
            <h2 class="h5 mt-4">{{ t('recordInformation') }}</h2>
            <dl class="row mb-0">
              <dt class="col-sm-5">{{ t('studentId') }}</dt><dd class="col-sm-7">{{ student.id }}</dd>
              <dt class="col-sm-5">{{ t('createdAt') }}</dt><dd class="col-sm-7">{{ display(student.created_at) }}</dd>
              <dt class="col-sm-5">{{ t('updatedAt') }}</dt><dd class="col-sm-7">{{ display(student.updated_at) }}</dd>
            </dl>
          </div></div>
        </section>

        <div class="accordion" id="studentInfoAccordion">
          <div class="accordion-item " v-if="student.datos_adicionales && Object.keys(student.datos_adicionales).length">
            <h2 class="accordion-header">
              <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#collapseInfo" aria-controls="collapseInfo">
                {{ t('additionalInformation') }}
              </button>
            </h2>
            <div id="collapseInfo" class="accordion-collapse collapse" data-bs-parent="#studentInfoAccordion">
              <div class="accordion-body">
                <dl class="row mb-0">
                  <template v-for="(value, key) in student.datos_adicionales" :key="key">
                    <dt class="col-sm-5 col-xl-3">{{ additionalLabel(key) }}</dt>
                    <dd class="col-sm-7 col-xl-9 text-break">{{ display(value) }}</dd>
                  </template>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div class="accordion" id="guardiansAccordion">
          <div class="accordion-item " v-if="student.datos_adicionales && Object.keys(student.datos_adicionales).length">
            <h2 class="accordion-header">
              <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#collapseGuardians" aria-controls="collapseGuardians">
                {{ t('legalGuardians') }}
              </button>
            </h2>
            <div id="collapseGuardians" class="accordion-collapse collapse" data-bs-parent="#guardiansAccordion">
              <div class="accordion-body">
                <p v-if="guardiansLoading" role="status">{{ t('guardiansLoading') }}</p>
                <div v-else-if="guardiansError" class="alert alert-danger" role="alert">
                  {{ t('guardiansLoadError') }}
                  <button type="button" class="btn btn-link" @click="loadGuardians(student.id)">{{ t('retry') }}</button>
                </div>
                <p v-else-if="guardians && !guardians.length">{{ t('guardiansEmpty') }}</p>
                <div v-else-if="guardians" class="row g-3">
                  <div v-for="guardian in guardians" :key="guardian.id" class="col-12 col-xl-5 mx-5">
                    <h3 class="h4 pb-3">{{ [guardian.nombre, guardian.apellido1, guardian.apellido2].filter(Boolean).join(' ') }}</h3>
                    <dl class="row mb-0">
                      <dt class="col-sm-5">{{ t('guardianRelationship') }}</dt><dd class="col-sm-7">{{ display(guardian.pivot.relacion) }}</dd>
                      <dt class="col-sm-5">{{ t('birthDate') }}</dt><dd class="col-sm-7">{{ display(guardian.fecha_nacimiento) }}</dd>
                      <dt class="col-sm-5">{{ t('sex') }}</dt><dd class="col-sm-7">{{ guardian.sexo ? t(guardian.sexo === 'mujer' ? 'female' : 'male') : '—' }}</dd>
                      <dt class="col-sm-5">{{ t('documentType') }}</dt><dd class="col-sm-7">{{ display(guardian.tipo_documento) }}</dd>
                      <dt class="col-sm-5">{{ t('document') }}</dt><dd class="col-sm-7">{{ display(guardian.documento) }}</dd>
                      <dt class="col-sm-5">DIE</dt><dd class="col-sm-7">{{ display(guardian.die) }}</dd>
                      <dt class="col-sm-5">{{ t('passport') }}</dt><dd class="col-sm-7">{{ display(guardian.pasaporte) }}</dd>
                      <dt class="col-sm-5">{{ t('email') }}</dt><dd class="col-sm-7 text-break">{{ display(guardian.email) }}</dd>
                      <dt class="col-sm-5">{{ t('ikasguneaEmail') }}</dt><dd class="col-sm-7 text-break">{{ display(guardian.email_ikasgunea) }}</dd>
                      <dt class="col-sm-5">{{ t('phone1') }}</dt><dd class="col-sm-7">{{ display(guardian.telefono1) }}</dd>
                      <dt class="col-sm-5">{{ t('phone2') }}</dt><dd class="col-sm-7">{{ display(guardian.telefono2) }}</dd>
                    </dl>
                  </div>
                </div>
                
              </div>
            </div>
          </div>
        </div>

        <section class="col-12">
          <div class="card"><div class="card-body">
            <h2 class="h5">{{ t('enrollments') }}</h2>
            <p v-if="enrollmentsLoading" role="status">{{ t('enrollmentsLoading') }}</p>
            <div v-else-if="enrollmentsError" class="alert alert-danger" role="alert">
              {{ t('enrollmentsLoadError') }}
              <button type="button" class="btn btn-link" @click="loadEnrollments(student.id, enrollmentPage)">{{ t('retry') }}</button>
            </div>
            <template v-else-if="enrollments">
              <p v-if="!enrollments.data.length">{{ t('enrollmentsEmpty') }}</p>
              <div v-else class="table-responsive">
                <table class="table">
                  <thead><tr>
                    <th scope="col">{{ t('academicYear') }}</th>
                    <th scope="col">{{ t('cycles') }}</th>
                    <th scope="col">{{ t('level') }}</th>
                    <th scope="col">{{ t('applicationIndex') }}</th>
                    <th scope="col">{{ t('applicationNumber') }}</th>
                    <th scope="col">{{ t('applicationDate') }}</th>
                    <th scope="col">{{ t('enrollmentStatus') }}</th>
                    <th scope="col">{{ t('teachingMode') }}</th>
                    <th scope="col">{{ t('shift') }}</th>
                    <th scope="col">{{ t('languageModel') }}</th>
                  </tr></thead>
                  <tbody>
                    <tr v-for="enrollment in enrollments.data" :key="enrollment.id">
                      <td>
                        <RouterLink class="stretched-link" :to="{ name: 'adminEnrollmentInfo', params: { id: enrollment.id } }"
                                    :aria-label="`${t('enrollmentDetails')}: ${enrollment.year_id}, ${t('applicationIndex')} ${enrollment.indice_solicitud_matricula}`">
                          {{ enrollment.year_id }}
                        </RouterLink>
                      </td>
                      <td>
                        <template v-if="enrollment.cycles.length">
                          <div v-for="cycle in enrollment.cycles" :key="cycle.id" class="text-nowrap">{{ cycle.nombre }}</div>
                        </template>
                        <template v-else>—</template>
                      </td>
                      <td>
                        <template v-if="enrollment.cycles.length">
                          <div v-for="cycle in enrollment.cycles" :key="cycle.id" class="text-nowrap">{{ cycle.level.nombre }}</div>
                        </template>
                        <template v-else>—</template>
                      </td>
                      <td>{{ enrollment.indice_solicitud_matricula }}</td>
                      <td>{{ display(enrollment.numero_solicitud_matricula) }}</td>
                      <td>{{ display(enrollment.fecha_solicitud_matricula) }}</td>
                      <td>{{ enrollmentStatus(enrollment.estado) }}</td>
                      <td>{{ display(enrollment.teaching_mode?.nombre) }}</td>
                      <td>{{ enrollmentShift(enrollment.turno) }}</td>
                      <td>{{ display(enrollment.modelo_linguistico) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <nav v-if="enrollments.last_page > 1" :aria-label="t('pagination')">
                <div class="d-flex align-items-center gap-2">
                  <button type="button" class="btn btn-outline-secondary" :disabled="enrollments.current_page <= 1" @click="loadEnrollments(student.id, enrollments.current_page - 1)">{{ t('previous') }}</button>
                  <span>{{ enrollments.current_page }} / {{ enrollments.last_page }}</span>
                  <button type="button" class="btn btn-outline-secondary" :disabled="enrollments.current_page >= enrollments.last_page" @click="loadEnrollments(student.id, enrollments.current_page + 1)">{{ t('next') }}</button>
                </div>
              </nav>
            </template>
          </div></div>
        </section>
      </div>
    </template>
  </section>
</template>

<style scoped>
.student-photo {
  width: 5rem;
  height: 5rem;
  flex: none;
}
</style>