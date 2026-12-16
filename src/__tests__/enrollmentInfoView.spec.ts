import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { defineComponent } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import EnrollmentInfoView from '@/views/admin/enrollmentInfoView.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import type { Enrollment } from '@/types/api'

function response<T>(data: T): AxiosResponse<T> {
  return { data, status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() } }
}

const enrollment: Enrollment = {
  id: 'enrollment-1', student_id: 'student-1', year_id: 2025, indice_solicitud_matricula: 42,
  numero_solicitud_matricula: 'SOL-42', estado: 'Matriculado', turno: 'Matutino', modelo_linguistico: 1,
  teaching_mode: { id: 'mode-1', codigo: 1, nombre: 'Presencial' },
  cycle: {
    id: 'cycle-1', codigo: 1, nombre: 'Informática', family_id: null, level_id: 'level-1',
    family: null, level: { id: 'level-1', codigo: 1, nombre: 'Grado superior' },
  },
  student: {
    id: 'student-1', cod_alumno: 123, nombre: 'Ane', apellido1: 'García', apellido2: null,
    fecha_nacimiento: '2000-01-02', sexo: 'mujer', email: 'ane@example.com',
  },
  modules: [
    { id: 'm1', codigo: 10, nombre: 'Programación', pivot: { convalidada: true, exento: false } },
    { id: 'm2', codigo: 11, nombre: 'Bases de datos' },
  ],
}

async function setup(path = '/admin/enrollments/enrollment-1') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/admin/enrollments', name: 'adminEnrollments', component: { template: '<div />' } },
      { path: '/admin/students/:id', name: 'adminStudentInfo', component: { template: '<div />' } },
      { path: '/admin/enrollments/:id', name: 'adminEnrollmentInfo', component: EnrollmentInfoView },
    ],
  })
  await router.push(path)
  await router.isReady()
  const wrapper = mount(defineComponent({ template: '<RouterView />' }), { global: { plugins: [router] } })
  return { router, wrapper }
}

describe('ficha de matrícula', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', { setItem: vi.fn() })
    useLanguage().setLanguage('es')
  })

  afterEach(() => {
    useLanguage().setLanguage('es')
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('muestra matrícula, datos básicos del alumno y módulos', async () => {
    const show = vi.spyOn(generatedApi.api, 'showEnrollment').mockResolvedValue(response(enrollment))
    const { wrapper } = await setup()
    await flushPromises()

    expect(show).toHaveBeenCalledExactlyOnceWith('enrollment-1')
    const text = wrapper.text()
    for (const value of ['2025', 'SOL-42', 'Matriculado', 'Matutino', 'Presencial', 'Informática', 'Grado superior',
      '123', 'Ane', 'García', 'ane@example.com', 'Programación', 'Bases de datos']) {
      expect(text).toContain(value)
    }
    const rows = wrapper.findAll('tbody tr')
    expect(rows).toHaveLength(2)
    expect(rows[0]!.findAll('td').map((td) => td.text())).toEqual(['10', 'Programación', 'Sí', 'No'])
    expect(rows[1]!.findAll('td')[2]!.text()).toBe('—')
    expect(wrapper.get('a').attributes('href')).toBe('/admin/students/student-1')
    expect(wrapper.get('a svg').attributes('data-icon')).toBe('chevron-left')
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Matrikularen datuak')
    wrapper.unmount()
  })

  it('muestra el estado vacío de módulos y permite reintentar tras un error', async () => {
    const show = vi.spyOn(generatedApi.api, 'showEnrollment')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(response({ ...enrollment, modules: [] }))
    const { wrapper } = await setup()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo cargar la matrícula.')
    expect(wrapper.get('a').attributes('href')).toBe('/admin/enrollments')
    expect(wrapper.get('a svg').attributes('data-icon')).toBe('chevron-left')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(show).toHaveBeenCalledTimes(2)
    expect(wrapper.text()).toContain('Esta matrícula no tiene módulos.')
    wrapper.unmount()
  })
})
