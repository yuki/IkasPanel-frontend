import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createMemoryHistory, createRouter } from 'vue-router'
import { defineComponent } from 'vue'
import StudentInfo from '@/components/studentInfo.vue'
import StudentsTable from '@/components/tables/studentsTable.vue'
import EnrollmentInfoView from '@/views/admin/enrollmentInfoView.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import type { GuardianWithRelation, Pagination, Student, StudentEnrollment } from '@/types/api'

const student: Student = {
  id: 'student-1', cod_alumno: 123, nombre: 'Ane', apellido1: 'García',
  apellido2: null, fecha_nacimiento: '2000-01-02', sexo: 'mujer',
  documento: '12345678A', email: 'ane@example.com', telefono1: '123456789',
  datos_adicionales: { residencia_municipio: 'Bilbao', imagen_autoriza: false },
  created_at: '2024-01-01T10:00:00Z',
}

function response<T>(data: T): AxiosResponse<T> {
  return { data, status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() } }
}

function enrollmentResult(data: StudentEnrollment[], page = 1, lastPage = 1): Pagination & { data: StudentEnrollment[] } {
  return {
    data, current_page: page, per_page: 15, total: data.length, last_page: lastPage,
    from: null, to: null, path: '', first_page_url: '', last_page_url: '',
    next_page_url: null, prev_page_url: null, links: [],
  }
}

const guardian: GuardianWithRelation = {
  id: 'guardian-1', nombre: 'Miren', apellido1: 'García',
  email: 'miren@example.com', pivot: { relacion: 'madre' },
}

const enrollment: StudentEnrollment = {
  id: 'enrollment-1', student_id: 'student-1', year_id: 2025,
  indice_solicitud_matricula: 42, numero_solicitud_matricula: 'SOL-42',
  estado: 'Matriculado', turno: 'Matutino', teaching_mode: { codigo: 1, id: 'mode-1', nombre: 'Presencial' },
  cycle_id: 'cycle-1',
  cycle: { id: 'cycle-1', codigo: 1, nombre: 'Informática', family_id: null, level_id: 'level-1', family: null, level: { id: 'level-1', codigo: 1, nombre: 'Grado superior' } },
}

async function setup(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/admin/students', name: 'adminStudents', component: defineComponent({
        components: { StudentsTable },
        setup: () => ({ students: [student] }),
        template: '<StudentsTable :students="students" :sort-by="null" sort-direction="asc" />',
      }) },
      { path: '/admin/students/:id', name: 'adminStudentInfo', component: StudentInfo },
      { path: '/admin/search', name: 'adminSearch', component: { template: '<div />' } },
      { path: '/admin/enrollments', name: 'adminEnrollments', component: { template: '<div />' } },
      { path: '/admin/enrollments/:id', name: 'adminEnrollmentInfo', component: EnrollmentInfoView },
    ],
  })
  await router.push(path)
  await router.isReady()
  const wrapper = mount(defineComponent({ template: '<RouterView />' }), { global: { plugins: [router] } })
  return { router, wrapper }
}

beforeEach(() => {
  vi.stubGlobal('localStorage', { setItem: vi.fn() })
  useLanguage().setLanguage('es')
  vi.spyOn(generatedApi.api, 'listStudentGuardians').mockResolvedValue(response([]))
  vi.spyOn(generatedApi.api, 'listStudentEnrollments').mockResolvedValue(response(enrollmentResult([])))
})

afterEach(() => {
  useLanguage().setLanguage('es')
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('ficha del alumno', () => {
  it('vuelve a los resultados de búsqueda conservando sus parámetros', async () => {
    vi.spyOn(generatedApi.api, 'showStudent').mockResolvedValue(response(student))
    const { router, wrapper } = await setup('/admin/students/student-1?q=garcia&page=2')
    await flushPromises()
    await wrapper.get('a').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('adminSearch')
    expect(router.currentRoute.value.query).toEqual({ q: 'garcia', page: '2' })
    wrapper.unmount()
  })

  it('abre la ficha desde la tabla y conserva la consulta al volver', async () => {
    const show = vi.spyOn(generatedApi.api, 'showStudent').mockResolvedValue(response(student))
    const { router, wrapper } = await setup('/admin/students?page=2&sort_by=nombre')
    await wrapper.get('tbody a').trigger('click')
    await flushPromises()
    expect(show).toHaveBeenCalledWith('student-1')
    expect(router.currentRoute.value.name).toBe('adminStudentInfo')
    expect(wrapper.get('a svg').attributes('data-icon')).toBe('chevron-left')
    expect(wrapper.get('h1').text()).toBe('Ane García')
    expect(wrapper.text()).toContain('12345678A')
    expect(wrapper.text()).toContain('ane@example.com')
    expect(wrapper.text()).toContain('Bilbao')
    expect(wrapper.text()).toContain('Autorización de imagen')
    expect(wrapper.text()).toContain('No')
    expect(wrapper.text()).toContain('—')
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Datu osagarriak')
    expect(wrapper.text()).toContain('Ez')
    await wrapper.get('a').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('adminStudents')
    expect(router.currentRoute.value.query).toEqual({ page: '2', sort_by: 'nombre' })
    wrapper.unmount()
  })

  it('muestra errores y permite reintentar', async () => {
    const show = vi.spyOn(generatedApi.api, 'showStudent')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(response(student))
    const { wrapper } = await setup('/admin/students/student-1')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo cargar el alumno.')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(show).toHaveBeenCalledTimes(2)
    expect(wrapper.get('h1').text()).toBe('Ane García')
    wrapper.unmount()
  })

  it('descarta respuestas antiguas cuando cambia el identificador', async () => {
    let finishFirst!: (value: AxiosResponse<Student>) => void
    vi.spyOn(generatedApi.api, 'showStudent')
      .mockImplementationOnce(() => new Promise((resolve) => { finishFirst = resolve }))
      .mockResolvedValueOnce(response({ ...student, id: 'student-2', nombre: 'Iker' }))
    const { router, wrapper } = await setup('/admin/students/student-1')
    await router.push('/admin/students/student-2')
    await flushPromises()
    finishFirst(response(student))
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('Iker García')
    wrapper.unmount()
  })

  it('muestra tutores y matrículas y pagina sin alterar la consulta de alumnos', async () => {
    vi.spyOn(generatedApi.api, 'showStudent').mockResolvedValue(response(student))
    vi.mocked(generatedApi.api.listStudentGuardians).mockResolvedValue(response([guardian]))
    const listEnrollments = vi.mocked(generatedApi.api.listStudentEnrollments)
      .mockResolvedValueOnce(response(enrollmentResult([enrollment], 1, 2)))
      .mockResolvedValueOnce(response(enrollmentResult([{ ...enrollment, id: 'enrollment-2', year_id: 2024 }], 2, 2)))
    const { router, wrapper } = await setup('/admin/students/student-1?page=3')
    await flushPromises()
    expect(generatedApi.api.listStudentGuardians).toHaveBeenCalledWith('student-1')
    expect(listEnrollments).toHaveBeenCalledWith('student-1', { page: 1 })
    expect(wrapper.text()).toContain('Miren García')
    expect(wrapper.text()).toContain('madre')
    expect(wrapper.text()).toContain('miren@example.com')
    const cells = wrapper.get('tbody tr').findAll('td')
    expect(cells[1]!.text()).toBe('Informática')
    expect(cells[2]!.text()).toBe('Grado superior')
    expect(cells[3]!.text()).toBe('Matriculado')
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Legezko tutoreak')
    expect(wrapper.text()).toContain('Matrikulatuta')
    const next = wrapper.findAll('button').find((button) => button.text() === 'Hurrengoa')
    expect(next).toBeDefined()
    await next!.trigger('click')
    await flushPromises()
    expect(listEnrollments).toHaveBeenCalledWith('student-1', { page: 2 })
    expect(wrapper.text()).toContain('2024')
    expect(router.currentRoute.value.query.page).toBe('3')
    wrapper.unmount()
  })

  it('muestra errores independientes y permite reintentar cada sección', async () => {
    vi.spyOn(generatedApi.api, 'showStudent').mockResolvedValue(response(student))
    vi.mocked(generatedApi.api.listStudentGuardians)
      .mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(response([guardian]))
    vi.mocked(generatedApi.api.listStudentEnrollments)
      .mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(response(enrollmentResult([])))
    const { wrapper } = await setup('/admin/students/student-1')
    await flushPromises()
    const alerts = wrapper.findAll('[role="alert"]')
    expect(alerts).toHaveLength(2)
    expect(alerts[0]!.text()).toContain('No se pudieron cargar los tutores legales.')
    expect(alerts[1]!.text()).toContain('No se pudieron cargar las matriculaciones.')
    await alerts[0]!.get('button').trigger('click')
    await alerts[1]!.get('button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Miren García')
    expect(wrapper.text()).toContain('No hay matriculaciones para este alumno.')
    wrapper.unmount()
  })

  it('no muestra relaciones de un alumno anterior al cambiar de ficha', async () => {
    let finishGuardians!: (value: AxiosResponse<GuardianWithRelation[]>) => void
    let finishEnrollments!: (value: AxiosResponse<Pagination & { data: StudentEnrollment[] }>) => void
    vi.spyOn(generatedApi.api, 'showStudent')
      .mockResolvedValueOnce(response(student))
      .mockResolvedValueOnce(response({ ...student, id: 'student-2', nombre: 'Iker' }))
    vi.mocked(generatedApi.api.listStudentGuardians)
      .mockImplementationOnce(() => new Promise((resolve) => { finishGuardians = resolve }))
      .mockResolvedValueOnce(response([]))
    vi.mocked(generatedApi.api.listStudentEnrollments)
      .mockImplementationOnce(() => new Promise((resolve) => { finishEnrollments = resolve }))
      .mockResolvedValueOnce(response(enrollmentResult([])))
    const { router, wrapper } = await setup('/admin/students/student-1')
    await router.push('/admin/students/student-2')
    await flushPromises()
    finishGuardians(response([guardian]))
    finishEnrollments(response(enrollmentResult([enrollment])))
    await flushPromises()
    expect(wrapper.text()).toContain('Iker García')
    expect(wrapper.text()).toContain('No hay tutores legales para este alumno.')
    expect(wrapper.text()).toContain('No hay matriculaciones para este alumno.')
    expect(wrapper.text()).not.toContain('Miren García')
    expect(wrapper.text()).not.toContain('SOL-42')
    wrapper.unmount()
  })

  it('enlaza cada matrícula a su ficha y muestra ciclos vacíos sin confundirlos con el índice', async () => {
    vi.spyOn(generatedApi.api, 'showStudent').mockResolvedValue(response(student))
    vi.mocked(generatedApi.api.listStudentEnrollments).mockResolvedValue(response(enrollmentResult([
      enrollment, { ...enrollment, id: 'enrollment-2', year_id: 2024, indice_solicitud_matricula: 7, cycle_id: null, cycle: null },
    ])))
    const { router, wrapper } = await setup('/admin/students/student-1')
    await flushPromises()
    const rows = wrapper.findAll('tbody tr')
    const emptyCells = rows[1]!.findAll('td')
    expect(emptyCells[1]!.text()).toBe('—')
    expect(emptyCells[2]!.text()).toBe('—')
    expect(emptyCells[3]!.text()).toBe('Matriculado')
    const link = rows[1]!.get('a')
    expect(link.attributes('href')).toBe('/admin/enrollments/enrollment-2')
    expect(link.attributes('aria-label')).toContain('7')
    await link.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('adminEnrollmentInfo')
    expect(router.currentRoute.value.params.id).toBe('enrollment-2')
    wrapper.unmount()
  })
})
