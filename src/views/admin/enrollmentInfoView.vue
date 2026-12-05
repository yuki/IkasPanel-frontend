<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import type { Enrollment } from '@/types/api'

const route = useRoute()
const { t } = useLanguage()
const enrollment = ref<Enrollment | null>(null)
const loading = ref(false)
const error = ref(false)
let requestId = 0

function display(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return t(value ? 'yes' : 'no')
  return String(value)
}

function status(value: Enrollment['estado']): string {
  if (value === 'Matriculado') return t('enrolled')
  if (value === 'Pendiente de homologar') return t('pendingRecognition')
  return display(value)
}

function shift(value: Enrollment['turno']): string {
  if (value === 'Matutino') return t('morning')
  if (value === 'Vespertino') return t('afternoon')
  return display(value)
}

async function load(id: string) {
  const currentRequest = ++requestId
  enrollment.value = null
  error.value = false
  loading.value = true
  try {
    const { data } = await generatedApi.api.showEnrollment(id)
    if (currentRequest === requestId) enrollment.value = data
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
    enrollment.value = null
    loading.value = false
    error.value = true
  }
}, { immediate: true })

onUnmounted(() => { requestId++ })
</script>

<template>
  <section>
    <RouterLink v-if="enrollment?.student" :to="{ name: 'adminStudentInfo', params: { id: enrollment.student.id } }" class="d-inline-block mb-3">
      &larr; {{ t('backToStudent') }}
    </RouterLink>
    <RouterLink v-else :to="{ name: 'adminEnrollments' }" class="d-inline-block mb-3">
      &larr; {{ t('backToEnrollments') }}
    </RouterLink>

    <p v-if="loading" role="status">{{ t('enrollmentLoading') }}</p>
    <div v-else-if="error" class="alert alert-danger" role="alert">
      {{ t('enrollmentLoadError') }}
      <button v-if="typeof route.params.id === 'string' && route.params.id" type="button" class="btn btn-link" @click="load(route.params.id)">{{ t('retry') }}</button>
    </div>
    <template v-else-if="enrollment">
      <h1 class="mb-4">{{ t('enrollmentDetails') }}</h1>
      <div class="row g-4">
        <section class="col-12 col-xl-6">
          <div class="card h-100"><div class="card-body">
            <h2 class="h5">{{ t('enrollmentData') }}</h2>
            <dl class="row mb-0">
              <dt class="col-sm-5">{{ t('academicYear') }}</dt><dd class="col-sm-7">{{ enrollment.year_id }}</dd>
              <dt class="col-sm-5">{{ t('cycles') }}</dt><dd class="col-sm-7">{{ display(enrollment.cycle?.nombre) }}</dd>
              <dt class="col-sm-5">{{ t('level') }}</dt><dd class="col-sm-7">{{ display(enrollment.cycle?.level?.nombre) }}</dd>
              <dt class="col-sm-5">{{ t('applicationIndex') }}</dt><dd class="col-sm-7">{{ enrollment.indice_solicitud_matricula }}</dd>
              <dt class="col-sm-5">{{ t('applicationNumber') }}</dt><dd class="col-sm-7">{{ display(enrollment.numero_solicitud_matricula) }}</dd>
              <dt class="col-sm-5">{{ t('applicationDate') }}</dt><dd class="col-sm-7">{{ display(enrollment.fecha_solicitud_matricula) }}</dd>
              <dt class="col-sm-5">{{ t('enrollmentStatus') }}</dt><dd class="col-sm-7">{{ status(enrollment.estado) }}</dd>
              <dt class="col-sm-5">{{ t('teachingMode') }}</dt><dd class="col-sm-7">{{ display(enrollment.teaching_mode?.nombre) }}</dd>
              <dt class="col-sm-5">{{ t('shift') }}</dt><dd class="col-sm-7">{{ shift(enrollment.turno) }}</dd>
              <dt class="col-sm-5">{{ t('languageModel') }}</dt><dd class="col-sm-7">{{ display(enrollment.modelo_linguistico) }}</dd>
            </dl>
          </div></div>
        </section>

        <section class="col-12 col-xl-6">
          <div class="card h-100"><div class="card-body">
            <h2 class="h5">{{ t('studentData') }}</h2>
            <dl v-if="enrollment.student" class="row mb-0">
              <dt class="col-sm-5">{{ t('studentCode') }}</dt><dd class="col-sm-7">{{ enrollment.student.cod_alumno }}</dd>
              <dt class="col-sm-5">{{ t('firstName') }}</dt><dd class="col-sm-7">{{ enrollment.student.nombre }}</dd>
              <dt class="col-sm-5">{{ t('firstSurname') }}</dt><dd class="col-sm-7">{{ enrollment.student.apellido1 }}</dd>
              <dt class="col-sm-5">{{ t('secondSurname') }}</dt><dd class="col-sm-7">{{ display(enrollment.student.apellido2) }}</dd>
              <dt class="col-sm-5">{{ t('document') }}</dt><dd class="col-sm-7">{{ display(enrollment.student.documento) }}</dd>
              <dt class="col-sm-5">{{ t('email') }}</dt><dd class="col-sm-7 text-break">{{ display(enrollment.student.email) }}</dd>
              <dt class="col-sm-5">{{ t('phone1') }}</dt><dd class="col-sm-7">{{ display(enrollment.student.telefono1) }}</dd>
            </dl>
            <p v-else class="mb-0">—</p>
          </div></div>
        </section>

        <section class="col-12">
          <div class="card"><div class="card-body">
            <h2 class="h5">{{ t('modules') }}</h2>
            <p v-if="!enrollment.modules?.length" class="mb-0">{{ t('enrollmentModulesEmpty') }}</p>
            <div v-else class="table-responsive">
              <table class="table mb-0">
                <thead><tr>
                  <th scope="col">{{ t('moduleCode') }}</th>
                  <th scope="col">{{ t('moduleName') }}</th>
                  <th scope="col">{{ t('validated') }}</th>
                  <th scope="col">{{ t('exempt') }}</th>
                </tr></thead>
                <tbody>
                  <tr v-for="(module, index) in enrollment.modules" :key="module.id ?? index">
                    <td>{{ display(module.codigo) }}</td>
                    <td>{{ display(module.nombre) }}</td>
                    <td>{{ display(module.pivot?.convalidada) }}</td>
                    <td>{{ display(module.pivot?.exento) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div></div>
        </section>
      </div>
    </template>
  </section>
</template>
