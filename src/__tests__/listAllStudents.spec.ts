import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createMemoryHistory, createRouter } from 'vue-router'
import { defineComponent, ref } from 'vue'
import ListAllStudents from '@/views/admin/studentsView.vue'
import PageSizeSelect from '@/components/tables/pageSizeSelect.vue'
import TablePagination from '@/components/tables/tablePagination.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import type { Pagination, Student } from '@/types/api'

function student(id: number, nombre: string): Student {
  return {
    id: String(id), nombre, apellido1: 'García', apellido2: null,
    cod_alumno: id, fecha_nacimiento: '2000-01-01', sexo: 'mujer',
  }
}

function page(currentPage: number, students: Student[], lastPage = 2, perPage = 50): AxiosResponse<Pagination & { data: Student[] }> {
  const path = '/api/students'
  const data = {
    data: students,
    current_page: currentPage,
    per_page: perPage,
    total: lastPage === 1 ? students.length : 16,
    last_page: lastPage,
    from: students.length ? 1 : null,
    to: students.length || null,
    path,
    first_page_url: `${path}?page=1`,
    last_page_url: `${path}?page=${lastPage}`,
    next_page_url: currentPage < lastPage ? `${path}?page=${currentPage + 1}` : null,
    prev_page_url: currentPage > 1 ? `${path}?page=${currentPage - 1}` : null,
    links: [
      { url: currentPage > 1 ? `${path}?page=1` : null, label: '&laquo; Previous', page: currentPage > 1 ? 1 : null, active: false },
      { url: `${path}?page=1`, label: '1', page: 1, active: currentPage === 1 },
      { url: null, label: '...', page: null, active: false },
      { url: `${path}?page=2`, label: '2', page: 2, active: currentPage === 2 },
      { url: currentPage < lastPage ? `${path}?page=2` : null, label: 'Next &raquo;', page: currentPage < lastPage ? 2 : null, active: false },
    ],
  }
  return { data, status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() } }
}

async function mountStudents(path = '/admin/students') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/admin/students', name: 'adminStudents', component: ListAllStudents },
      { path: '/admin/students/:id', name: 'adminStudentInfo', component: { template: '<div />' } },
    ],
  })
  await router.push(path)
  await router.isReady()
  return { router, wrapper: mount(ListAllStudents, { global: { plugins: [router] } }) }
}

describe('listado de alumnos', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', { setItem: vi.fn() })
    useLanguage().setLanguage('es')
  })

  afterEach(() => {
    useLanguage().setLanguage('es')
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('muestra la tabla y navega con los enlaces recibidos, también al volver atrás', async () => {
    const list = vi.spyOn(generatedApi.api, 'listStudents')
      .mockResolvedValueOnce(page(1, [student(1, 'Ane')]))
      .mockResolvedValueOnce(page(2, [student(2, 'Iker')]))
      .mockResolvedValueOnce(page(1, [student(1, 'Ane')]))
    const { router, wrapper } = await mountStudents()
    await flushPromises()

    expect(list).toHaveBeenNthCalledWith(1, { page: 1, per_page: 50 })
    expect(wrapper.get('table').classes()).toContain('table-striped')
    expect(wrapper.get('tbody').text()).toContain('Ane')
    expect(wrapper.get('[aria-current="page"]').text()).toBe('1')
    expect(wrapper.findAll('.page-item.disabled').map((item) => item.text())).toEqual(['Anterior', '...'])
    expect(wrapper.get('nav').text()).not.toContain('&laquo;')
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('thead').text()).toContain('Lehen abizena')
    expect(wrapper.get('nav').text()).toContain('Hurrengoa')
    useLanguage().setLanguage('es')
    await wrapper.vm.$nextTick()
    await wrapper.findAll('a.page-link').find((link) => link.text() === 'Siguiente')!.trigger('click')
    await flushPromises()
    expect(list).toHaveBeenNthCalledWith(2, { page: 2, per_page: 50 })
    expect(router.currentRoute.value.query.page).toBe('2')
    expect(wrapper.get('tbody').text()).toContain('Iker')
    expect(wrapper.get('[aria-current="page"]').text()).toBe('2')
    expect(wrapper.findAll('.page-item.disabled').map((item) => item.text())).toEqual(['...', 'Siguiente'])

    router.back()
    await flushPromises()
    expect(wrapper.get('tbody').text()).toContain('Ane')
    expect(list).toHaveBeenNthCalledWith(3, { page: 1, per_page: 50 })
    wrapper.unmount()
  })

  it('reutiliza la paginación en otra ruta conservando sus parámetros', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/groups/:id', name: 'group', component: TablePagination }],
    })
    await router.push('/groups/42?per_page=100&sort_by=nombre')
    await router.isReady()
    const wrapper = mount(TablePagination, {
      props: { pagination: page(1, [], 2, 100).data },
      global: { plugins: [router] },
    })
    await wrapper.findAll('a.page-link').find((link) => link.text() === 'Siguiente')!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/groups/42')
    expect(router.currentRoute.value.query).toEqual({ per_page: '100', sort_by: 'nombre', page: '2' })
    wrapper.unmount()
  })

  it('muestra el estado vacío y traduce los textos', async () => {
    vi.spyOn(generatedApi.api, 'listStudents').mockResolvedValue(page(1, [], 1))
    const { wrapper } = await mountStudents()
    await flushPromises()
    expect(wrapper.text()).toContain('No hay alumnos disponibles.')
    expect(wrapper.find('table').exists()).toBe(false)
    expect(wrapper.find('nav').exists()).toBe(false)
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Ez dago ikaslerik eskuragarri.')
    wrapper.unmount()
  })

  it('muestra errores y permite reintentar la página solicitada', async () => {
    const list = vi.spyOn(generatedApi.api, 'listStudents')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(page(2, [student(2, 'Iker')]))
    const { wrapper } = await mountStudents('/admin/students?page=2')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar los alumnos.')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(list).toHaveBeenCalledTimes(2)
    expect(list).toHaveBeenLastCalledWith({ page: 2, per_page: 50 })
    expect(wrapper.get('tbody').text()).toContain('Iker')
    wrapper.unmount()
  })

  it('descarta respuestas antiguas cuando cambia la página', async () => {
    let finishFirst!: (value: AxiosResponse<Pagination & { data: Student[] }>) => void
    vi.spyOn(generatedApi.api, 'listStudents')
      .mockImplementationOnce(() => new Promise((resolve) => { finishFirst = resolve }))
      .mockResolvedValueOnce(page(2, [student(2, 'Iker')]))
    const { router, wrapper } = await mountStudents()
    await router.push('/admin/students?page=2')
    await flushPromises()
    finishFirst(page(1, [student(1, 'Ane')]))
    await flushPromises()
    expect(wrapper.get('tbody').text()).toContain('Iker')
    expect(wrapper.get('tbody').text()).not.toContain('Ane')
    wrapper.unmount()
  })

  it('rechaza una página no válida sin llamar a la API', async () => {
    const list = vi.spyOn(generatedApi.api, 'listStudents')
    const { wrapper } = await mountStudents('/admin/students?page=0')
    await flushPromises()
    expect(list).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toContain('El número de página no es válido.')
    wrapper.unmount()
  })

  it.each([100, 200])('cambia a %i resultados, vuelve a la primera página y conserva el tamaño al navegar', async (size) => {
    const list = vi.spyOn(generatedApi.api, 'listStudents')
      .mockResolvedValueOnce(page(2, [student(1, 'Ane')]))
      .mockResolvedValueOnce(page(1, [student(2, 'Iker')], 2, size))
      .mockResolvedValueOnce(page(2, [student(3, 'Maite')], 2, size))
      .mockResolvedValueOnce(page(1, [student(2, 'Iker')], 2, size))
      .mockResolvedValueOnce(page(2, [student(1, 'Ane')]))
    const { router, wrapper } = await mountStudents('/admin/students?page=2')
    await flushPromises()
    const select = wrapper.get('select')
    expect((select.element as HTMLSelectElement).value).toBe('50')
    expect(select.findAll('option').map((option) => option.text())).toEqual(['50', '100', '200'])
    await select.setValue(String(size))
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ per_page: String(size) })
    expect(list).toHaveBeenNthCalledWith(2, { page: 1, per_page: size })
    expect(wrapper.get('tbody').text()).toContain('Iker')
    await wrapper.findAll('a.page-link').find((link) => link.text() === 'Siguiente')!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ page: '2', per_page: String(size) })
    expect(list).toHaveBeenNthCalledWith(3, { page: 2, per_page: size })
    router.back()
    await flushPromises()
    router.back()
    await flushPromises()
    expect(list).toHaveBeenNthCalledWith(5, { page: 2, per_page: 50 })
    expect((wrapper.get('select').element as HTMLSelectElement).value).toBe('50')
    wrapper.unmount()
  })

  it('conserva el tamaño al reintentar y muestra el selector aunque no haya resultados', async () => {
    const list = vi.spyOn(generatedApi.api, 'listStudents')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(page(1, [], 1, 100))
    const { wrapper } = await mountStudents('/admin/students?per_page=100')
    await flushPromises()
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(list).toHaveBeenLastCalledWith({ page: 1, per_page: 100 })
    expect((wrapper.get('select').element as HTMLSelectElement).value).toBe('100')
    expect(wrapper.text()).toContain('No hay alumnos disponibles.')
    wrapper.unmount()
  })

  it('descarta una respuesta anterior si se cambia el tamaño durante la carga', async () => {
    let finishFirst!: (value: AxiosResponse<Pagination & { data: Student[] }>) => void
    vi.spyOn(generatedApi.api, 'listStudents')
      .mockImplementationOnce(() => new Promise((resolve) => { finishFirst = resolve }))
      .mockResolvedValueOnce(page(1, [student(2, 'Iker')], 1, 100))
    const { wrapper } = await mountStudents()
    await wrapper.get('select').setValue('100')
    await flushPromises()
    finishFirst(page(1, [student(1, 'Ane')], 1))
    await flushPromises()
    expect(wrapper.get('tbody').text()).toContain('Iker')
    expect(wrapper.get('tbody').text()).not.toContain('Ane')
    wrapper.unmount()
  })

  it('rechaza un tamaño de página no válido sin llamar a la API', async () => {
    const list = vi.spyOn(generatedApi.api, 'listStudents')
    const { wrapper } = await mountStudents('/admin/students?per_page=999')
    await flushPromises()
    expect(list).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toContain('El número de resultados por página no es válido.')
    expect(wrapper.get('h1').text()).toBe('Alumnos')
    expect(wrapper.find('select').exists()).toBe(false)
    wrapper.unmount()
  })

  it('permite reutilizar el selector con controles independientes y etiquetas accesibles', async () => {
    const wrapper = mount(defineComponent({
      components: { PageSizeSelect },
      setup: () => ({ first: ref(50), second: ref(100) }),
      template: '<PageSizeSelect v-model="first" /><PageSizeSelect v-model="second" />',
    }))
    const selects = wrapper.findAll('select')
    const labels = wrapper.findAll('label')
    expect(labels[0]!.attributes('for')).toBe(selects[0]!.attributes('id'))
    expect(labels[1]!.attributes('for')).toBe(selects[1]!.attributes('id'))
    expect(selects[0]!.attributes('id')).not.toBe(selects[1]!.attributes('id'))
    await selects[0]!.setValue('200')
    expect((selects[1]!.element as HTMLSelectElement).value).toBe('100')
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(labels[0]!.text()).toBe('Emaitzak orrialdeko')
    wrapper.unmount()
  })

  it.each([
    ['Código', 'cod_alumno'],
    ['Nombre', 'nombre'],
    ['Primer apellido', 'apellido1'],
    ['Correo electrónico', 'email'],
  ])('ordena por %s mediante la API', async (label, field) => {
    const list = vi.spyOn(generatedApi.api, 'listStudents')
      .mockResolvedValueOnce(page(2, [student(1, 'Ane')], 2, 100))
      .mockResolvedValueOnce(page(1, [student(2, 'Iker')], 2, 100))
    const { router, wrapper } = await mountStudents('/admin/students?page=2&per_page=100')
    await flushPromises()
    const header = wrapper.findAll('th').find((item) => item.text().includes(label))!
    await header.get('button').trigger('click')
    await flushPromises()
    expect(list).toHaveBeenLastCalledWith({
      page: 1, per_page: 100, sort_by: field, sort_direction: 'asc',
    })
    expect(router.currentRoute.value.query).toEqual({ per_page: '100', sort_by: field, sort_direction: 'asc' })
    const sortedHeader = wrapper.findAll('th').find((item) => item.text().includes(label))!
    expect(sortedHeader.attributes('aria-sort')).toBe('ascending')
    expect(sortedHeader.get('button').attributes('aria-label')).toContain('Ordenar descendente')
    expect(wrapper.findAll('th').find((item) => item.text() === 'Segundo apellido')!.find('button').exists()).toBe(false)
    wrapper.unmount()
  })

  it('alterna el sentido y conserva la ordenación al paginar y volver atrás', async () => {
    const list = vi.spyOn(generatedApi.api, 'listStudents')
      .mockResolvedValueOnce(page(1, [student(1, 'Ane')]))
      .mockResolvedValueOnce(page(1, [student(2, 'Iker')]))
      .mockResolvedValueOnce(page(2, [student(3, 'Maite')]))
      .mockResolvedValueOnce(page(1, [student(2, 'Iker')]))
      .mockResolvedValueOnce(page(1, [student(1, 'Ane')]))
    const { router, wrapper } = await mountStudents('/admin/students?sort_by=nombre&sort_direction=asc')
    await flushPromises()
    expect(wrapper.get('th[aria-sort="ascending"]').text()).toContain('Nombre')
    await wrapper.get('th[aria-sort="ascending"] button').trigger('click')
    await flushPromises()
    expect(list).toHaveBeenNthCalledWith(2, { page: 1, per_page: 50, sort_by: 'nombre', sort_direction: 'desc' })
    expect(wrapper.get('th[aria-sort="descending"]').text()).toContain('Nombre')
    await wrapper.findAll('a.page-link').find((link) => link.text() === 'Siguiente')!.trigger('click')
    await flushPromises()
    expect(list).toHaveBeenNthCalledWith(3, { page: 2, per_page: 50, sort_by: 'nombre', sort_direction: 'desc' })
    router.back()
    await flushPromises()
    expect(list).toHaveBeenNthCalledWith(4, { page: 1, per_page: 50, sort_by: 'nombre', sort_direction: 'desc' })
    expect(wrapper.get('th[aria-sort="descending"]').text()).toContain('Nombre')
    await wrapper.findAll('th').find((item) => item.text().includes('Código'))!.get('button').trigger('click')
    await flushPromises()
    expect(list).toHaveBeenNthCalledWith(5, { page: 1, per_page: 50, sort_by: 'cod_alumno', sort_direction: 'asc' })
    expect(wrapper.get('th[aria-sort="ascending"]').text()).toContain('Código')
    expect(wrapper.findAll('th[aria-sort]')).toHaveLength(1)
    wrapper.unmount()
  })

  it('restaura la ordenación ascendente por defecto desde la URL', async () => {
    const list = vi.spyOn(generatedApi.api, 'listStudents').mockResolvedValue(page(1, [student(1, 'Ane')]))
    const { wrapper } = await mountStudents('/admin/students?sort_by=apellido1')
    await flushPromises()
    expect(list).toHaveBeenCalledExactlyOnceWith({ page: 1, per_page: 50, sort_by: 'apellido1', sort_direction: 'asc' })
    expect(wrapper.get('th[aria-sort="ascending"]').text()).toContain('Primer apellido')
    wrapper.unmount()
  })

  it('conserva la ordenación al cambiar el tamaño y al reintentar', async () => {
    const list = vi.spyOn(generatedApi.api, 'listStudents')
      .mockResolvedValueOnce(page(2, [student(1, 'Ane')]))
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(page(1, [student(2, 'Iker')], 2, 100))
    const { wrapper } = await mountStudents('/admin/students?page=2&sort_by=email&sort_direction=desc')
    await flushPromises()
    await wrapper.get('select').setValue('100')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar los alumnos.')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(list).toHaveBeenLastCalledWith({ page: 1, per_page: 100, sort_by: 'email', sort_direction: 'desc' })
    expect(wrapper.get('th[aria-sort="descending"]').text()).toContain('Correo electrónico')
    wrapper.unmount()
  })

  it.each([
    '/admin/students?sort_by=apellido2',
    '/admin/students?sort_by=nombre&sort_direction=other',
    '/admin/students?sort_direction=desc',
  ])('rechaza parámetros de ordenación inválidos: %s', async (path) => {
    const list = vi.spyOn(generatedApi.api, 'listStudents')
    const { wrapper } = await mountStudents(path)
    await flushPromises()
    expect(list).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toContain('La ordenación solicitada no es válida.')
    wrapper.unmount()
  })

  it('descarta respuestas antiguas cuando cambia la ordenación', async () => {
    let finishFirst!: (value: AxiosResponse<Pagination & { data: Student[] }>) => void
    const list = vi.spyOn(generatedApi.api, 'listStudents')
      .mockImplementationOnce(() => new Promise((resolve) => { finishFirst = resolve }))
      .mockResolvedValueOnce(page(1, [student(2, 'Iker')]))
    const { router, wrapper } = await mountStudents('/admin/students?sort_by=nombre&sort_direction=asc')
    await router.push('/admin/students?sort_by=nombre&sort_direction=desc')
    await flushPromises()
    finishFirst(page(1, [student(1, 'Ane')]))
    await flushPromises()
    expect(list).toHaveBeenLastCalledWith({ page: 1, per_page: 50, sort_by: 'nombre', sort_direction: 'desc' })
    expect(wrapper.get('tbody').text()).toContain('Iker')
    expect(wrapper.get('tbody').text()).not.toContain('Ane')
    wrapper.unmount()
  })
})
