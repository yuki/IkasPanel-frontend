import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import EnrollmentsView from '@/views/admin/enrollmentsView.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { useYearStore } from '@/stores/year'
import type { Enrollment, Pagination } from '@/types/api'

function enrollment(id: string, overrides: Partial<Enrollment> = {}): Enrollment {
  return {
    id, student_id: `student-${id}`, year_id: 2025, indice_solicitud_matricula: 1,
    estado: 'Matriculado', turno: 'Matutino',
    student: { id: `student-${id}`, nombre: 'Ane', apellido1: 'García', apellido2: null, cod_alumno: 1, fecha_nacimiento: '2000-01-01', sexo: 'mujer' },
    ...overrides,
  }
}

function page(enrollments: Enrollment[], currentPage = 1, lastPage = 1, perPage = 50): AxiosResponse<Pagination & { data: Enrollment[] }> {
  const path = '/api/enrollments'
  const data = {
    data: enrollments,
    current_page: currentPage,
    per_page: perPage,
    total: enrollments.length,
    last_page: lastPage,
    from: enrollments.length ? 1 : null,
    to: enrollments.length || null,
    path,
    first_page_url: `${path}?page=1`,
    last_page_url: `${path}?page=${lastPage}`,
    next_page_url: currentPage < lastPage ? `${path}?page=${currentPage + 1}` : null,
    prev_page_url: currentPage > 1 ? `${path}?page=${currentPage - 1}` : null,
    links: [
      { url: currentPage > 1 ? `${path}?page=${currentPage - 1}` : null, label: '&laquo; Previous', page: currentPage > 1 ? currentPage - 1 : null, active: false },
      { url: `${path}?page=1`, label: '1', page: 1, active: currentPage === 1 },
      ...(lastPage > 1 ? [{ url: `${path}?page=2`, label: '2', page: 2, active: currentPage === 2 }] : []),
      { url: currentPage < lastPage ? `${path}?page=${currentPage + 1}` : null, label: 'Next &raquo;', page: currentPage < lastPage ? currentPage + 1 : null, active: false },
    ],
  }
  return { data, status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() } }
}

async function mountView(path = '/admin/enrollments') {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/admin/enrollments', name: 'adminEnrollments', component: EnrollmentsView },
      { path: '/admin/students/:id', name: 'adminStudentInfo', component: { template: '<div />' } },
      { path: '/admin/enrollments/:id', name: 'adminEnrollmentInfo', component: { template: '<div />' } },
    ],
  })
  await router.push(path)
  await router.isReady()
  return { router, wrapper: mount(EnrollmentsView, { global: { plugins: [pinia, router] } }) }
}

describe('listado de matrículas', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.stubGlobal('localStorage', { setItem: vi.fn() })
    useLanguage().setLanguage('es')
  })

  afterEach(() => {
    useLanguage().setLanguage('es')
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('usa por defecto el año guardado en la sesión y muestra la tabla paginada', async () => {
    sessionStorage.setItem('selectedYear', '2026')
    const list = vi.spyOn(generatedApi.api, 'listEnrollments').mockResolvedValue(page([enrollment('enrollment-1')]))
    const { wrapper } = await mountView()
    await flushPromises()

    expect(list).toHaveBeenCalledExactlyOnceWith({ page: 1, per_page: 50, year: 2026 })
    expect(wrapper.get('tbody').text()).toContain('Ane García')
    expect(wrapper.get('tbody').text()).toContain('2025')
    wrapper.unmount()
  })

  it('prioriza el ancho del nombre del alumno y trunca el nombre largo del ciclo', async () => {
    sessionStorage.setItem('selectedYear', '2025')
    const cycleName = 'Ciclo formativo de grado superior en desarrollo de aplicaciones multiplataforma'
    vi.spyOn(generatedApi.api, 'listEnrollments').mockResolvedValue(page([
      enrollment('enrollment-1', {
        student: {
          id: 'student-1', nombre: 'Ane', apellido1: 'García', apellido2: 'Martínez',
          cod_alumno: 1, fecha_nacimiento: '2000-01-01', sexo: 'mujer',
        },
        cycle: {
          id: 'cycle-1', codigo: 1, nombre: cycleName, family_id: null, level_id: 'level-1',
          family: null, level: { id: 'level-1', codigo: 1, nombre: 'Grado superior' },
        },
      }),
    ]))
    const { wrapper } = await mountView()
    await flushPromises()

    const row = wrapper.get('tbody tr')
    expect(row.find('td.student-column').text()).toBe('Ane García Martínez')
    expect(row.find('td.student-column').classes()).toContain('student-column')
    expect(row.find('td.cycle-column').text()).toBe(`${Array.from(cycleName).slice(0, 50).join('')}...`)
    expect(row.find('td.cycle-column').attributes('title')).toBe(cycleName)
    wrapper.unmount()
  })

  it('actualiza la tabla con los datos del nuevo año al cambiarlo, reiniciando la página', async () => {
    sessionStorage.setItem('selectedYear', '2025')
    const list = vi.spyOn(generatedApi.api, 'listEnrollments')
      .mockResolvedValueOnce(page([enrollment('enrollment-1')], 2, 2))
      .mockResolvedValueOnce(page([enrollment('enrollment-2', { year_id: 2026 })]))
    const { router, wrapper } = await mountView('/admin/enrollments?page=2')
    await flushPromises()
    expect(list).toHaveBeenNthCalledWith(1, { page: 2, per_page: 50, year: 2025 })

    useYearStore().selectYear(2026)
    await flushPromises()

    expect(router.currentRoute.value.query.page).toBeUndefined()
    expect(list).toHaveBeenNthCalledWith(2, { page: 1, per_page: 50, year: 2026 })
    expect(wrapper.get('tbody').text()).toContain('2026')
    wrapper.unmount()
  })

  it('no navega de nuevo si ya estaba en la primera página al cambiar de año', async () => {
    sessionStorage.setItem('selectedYear', '2025')
    const list = vi.spyOn(generatedApi.api, 'listEnrollments')
      .mockResolvedValueOnce(page([enrollment('enrollment-1')]))
      .mockResolvedValueOnce(page([enrollment('enrollment-2', { year_id: 2027 })]))
    const { wrapper } = await mountView()
    await flushPromises()

    useYearStore().selectYear(2027)
    await flushPromises()

    expect(list).toHaveBeenNthCalledWith(2, { page: 1, per_page: 50, year: 2027 })
    expect(wrapper.get('tbody').text()).toContain('2027')
    wrapper.unmount()
  })

  it('pagina y cambia el tamaño de página reutilizando los controles compartidos', async () => {
    sessionStorage.setItem('selectedYear', '2025')
    const list = vi.spyOn(generatedApi.api, 'listEnrollments')
      .mockResolvedValueOnce(page([enrollment('enrollment-1')], 1, 2))
      .mockResolvedValueOnce(page([enrollment('enrollment-2')], 2, 2))
      .mockResolvedValueOnce(page([enrollment('enrollment-3')], 1, 1, 100))
    const { router, wrapper } = await mountView()
    await flushPromises()

    await wrapper.findAll('a.page-link').find((link) => link.text() === 'Siguiente')!.trigger('click')
    await flushPromises()
    expect(list).toHaveBeenNthCalledWith(2, { page: 2, per_page: 50, year: 2025 })
    expect(router.currentRoute.value.query.page).toBe('2')

    await wrapper.get('select').setValue('100')
    await flushPromises()
    expect(list).toHaveBeenNthCalledWith(3, { page: 1, per_page: 100, year: 2025 })
    expect(router.currentRoute.value.query.page).toBeUndefined()
    wrapper.unmount()
  })

  it('ordena por columna delegando en la API según el contrato', async () => {
    sessionStorage.setItem('selectedYear', '2025')
    const list = vi.spyOn(generatedApi.api, 'listEnrollments')
      .mockResolvedValueOnce(page([enrollment('enrollment-1')]))
      .mockResolvedValueOnce(page([enrollment('enrollment-2')]))
    const { router, wrapper } = await mountView()
    await flushPromises()

    const yearHeader = wrapper.findAll('th').find((th) => th.text().includes('Año académico'))!
    await yearHeader.get('button').trigger('click')
    await flushPromises()

    expect(list).toHaveBeenNthCalledWith(2, { page: 1, per_page: 50, year: 2025, sort_by: 'year', sort_direction: 'asc' })
    expect(router.currentRoute.value.query).toMatchObject({ sort_by: 'year', sort_direction: 'asc' })
    wrapper.unmount()
  })

  it('rechaza una ordenación no soportada por el contrato', async () => {
    sessionStorage.setItem('selectedYear', '2025')
    const list = vi.spyOn(generatedApi.api, 'listEnrollments')
    const { wrapper } = await mountView('/admin/enrollments?sort_by=estado')
    await flushPromises()
    expect(list).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toContain('La ordenación solicitada no es válida.')
    wrapper.unmount()
  })

  it('muestra el estado vacío y de error traducidos', async () => {
    sessionStorage.setItem('selectedYear', '2025')
    vi.spyOn(generatedApi.api, 'listEnrollments').mockResolvedValueOnce(page([]))
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.text()).toContain('No hay matrículas para el año seleccionado.')

    vi.spyOn(generatedApi.api, 'listEnrollments').mockRejectedValueOnce(new Error('offline'))
    await wrapper.get('select').setValue('100')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar las matrículas.')
    wrapper.unmount()
  })
})
