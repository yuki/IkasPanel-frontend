import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import CreateNotebookView from '@/views/notebooks/createNotebookView.vue'
import appRouter from '@/router'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { useAuthStore } from '@/stores/auth'
import type { GroupListItem, Module, Notebook, Pagination, Year } from '@/types/api'

function response<T>(data: T): AxiosResponse<T> {
  return { data, status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() } }
}

function page<T>(items: T[], currentPage = 1, lastPage = 1): AxiosResponse<Pagination & { data: T[] }> {
  return response({
    data: items, current_page: currentPage, last_page: lastPage, per_page: 200, total: items.length,
    from: items.length ? 1 : null, to: items.length || null, path: '/api',
    first_page_url: '/api?page=1', last_page_url: `/api?page=${lastPage}`,
    next_page_url: null, prev_page_url: null, links: [],
  })
}

const group: GroupListItem = {
  id: 'group-1', nombre: 'DAW 1', cycle_id: 'cycle-1', course_id: 'course-1', modelo_linguistico: 3,
  cycle: { id: 'cycle-1', nombre: 'DAW' }, course: { id: 'course-1', nombre: '1' },
}
const secondGroup = { ...group, id: 'group-2', nombre: 'DAW 2' }
const module: Module = {
  id: 'module-1', codigo: 1, nombre: 'Bases de datos', nombre_eus: 'Datu-baseak',
  cycle_id: 'cycle-1', cycle: null,
}
const secondModule = { ...module, id: 'module-2', nombre: 'Programación' }
const year: Year = { id: 2026, activo: true }
const notebook: Notebook = { id: 'notebook-1', group_id: group.id, module_id: module.id, user_id: 7, year_id: 2026 }

async function mountView() {
  const pinia = createPinia()
  setActivePinia(pinia)
  useAuthStore().user = { id: 7, name: 'Test', roles: ['Profesor'], permissions: [] }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/notebooks', name: 'notebooks', component: { template: '<div />' } },
      { path: '/notebooks/create', name: 'createNotebook', component: CreateNotebookView },
    ],
  })
  await router.push('/notebooks/create')
  await router.isReady()
  return { router, wrapper: mount(CreateNotebookView, { global: { plugins: [pinia, router] } }) }
}

function mockOptions() {
  vi.spyOn(generatedApi.api, 'listYears').mockResolvedValue(page([year]))
  vi.spyOn(generatedApi.api, 'listGroups')
    .mockResolvedValueOnce(page([group], 1, 2))
    .mockResolvedValueOnce(page([secondGroup], 2, 2))
}

describe('creación de cuadernos', () => {
  beforeEach(() => {
    sessionStorage.clear()
    sessionStorage.setItem('selectedYear', '2025')
    useLanguage().setLanguage('es')
  })
  afterEach(() => {
    sessionStorage.clear()
    useLanguage().setLanguage('es')
    vi.restoreAllMocks()
  })

  it('carga grupos y módulos paginados y crea con el usuario y el año activo del servidor', async () => {
    mockOptions()
    const assigned = vi.spyOn(generatedApi.api, 'listGroupModules')
      .mockResolvedValueOnce(page([module], 1, 2))
      .mockResolvedValueOnce(page([secondModule], 2, 2))
    const create = vi.spyOn(generatedApi.api, 'createNotebook').mockResolvedValue(response(notebook))
    const { wrapper, router } = await mountView()
    await flushPromises()
    expect(wrapper.get('a[href="/notebooks"] svg').attributes('data-icon')).toBe('chevron-left')
    expect(wrapper.findAll('form select')).toHaveLength(2)
    expect(wrapper.get('#notebook-group').findAll('option').map((option) => option.text())).toEqual([
      'Selecciona una opción', 'DAW 1', 'DAW 2',
    ])
    expect(assigned).not.toHaveBeenCalled()
    expect(wrapper.get('#notebook-module').attributes('disabled')).toBeDefined()
    await wrapper.get('#notebook-group').setValue('group-1')
    await flushPromises()
    expect(assigned).toHaveBeenNthCalledWith(2, 'group-1', { year_id: 2026, page: 2, per_page: 200 })
    expect(wrapper.get('#notebook-module').findAll('option').map((option) => option.text())).toEqual([
      'Selecciona una opción', 'Bases de datos', 'Programación',
    ])
    await wrapper.get('#notebook-module').setValue('module-1')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(create).toHaveBeenCalledExactlyOnceWith({
      group_id: 'group-1', module_id: 'module-1', year_id: 2026, user_id: 7,
    })
    expect(router.currentRoute.value.name).toBe('notebooks')
    wrapper.unmount()
  })

  it('descarta respuestas antiguas y limpia la selección al cambiar de grupo', async () => {
    mockOptions()
    let finish!: (value: AxiosResponse<Pagination & { data: Module[] }>) => void
    vi.spyOn(generatedApi.api, 'listGroupModules')
      .mockImplementationOnce(() => new Promise((resolve) => { finish = resolve }))
      .mockResolvedValueOnce(page([secondModule]))
    const { wrapper } = await mountView()
    await flushPromises()
    await wrapper.get('#notebook-group').setValue('group-1')
    await wrapper.get('#notebook-group').setValue('group-2')
    await flushPromises()
    finish(page([module]))
    await flushPromises()
    expect(wrapper.get('#notebook-module').text()).toContain('Programación')
    expect(wrapper.get('#notebook-module').text()).not.toContain('Bases de datos')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    wrapper.unmount()
  })

  it('si cambia el año activo antes de guardar, recarga módulos y no crea con el año anterior', async () => {
    mockOptions()
    vi.mocked(generatedApi.api.listYears)
      .mockResolvedValueOnce(page([year]))
      .mockResolvedValueOnce(page([{ id: 2027, activo: true }]))
      .mockResolvedValue(page([{ id: 2027, activo: true }]))
    const assigned = vi.spyOn(generatedApi.api, 'listGroupModules')
      .mockResolvedValueOnce(page([module]))
      .mockResolvedValueOnce(page([secondModule]))
    const create = vi.spyOn(generatedApi.api, 'createNotebook').mockResolvedValue(response(notebook))
    const { wrapper } = await mountView()
    await flushPromises()
    await wrapper.get('#notebook-group').setValue('group-1')
    await flushPromises()
    await wrapper.get('#notebook-module').setValue('module-1')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(create).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toContain('El año activo ha cambiado')
    expect(assigned).toHaveBeenLastCalledWith('group-1', { year_id: 2027, page: 1, per_page: 200 })
    expect(wrapper.get('#notebook-module').text()).toContain('Programación')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    wrapper.unmount()
  })

  it('muestra errores y permite reintentar la carga de módulos y la creación', async () => {
    mockOptions()
    const assigned = vi.spyOn(generatedApi.api, 'listGroupModules')
      .mockRejectedValueOnce(new Error('offline')).mockResolvedValue(page([module]))
    const create = vi.spyOn(generatedApi.api, 'createNotebook')
      .mockRejectedValueOnce(new Error('offline')).mockResolvedValue(response(notebook))
    const { wrapper, router } = await mountView()
    await flushPromises()
    await wrapper.get('#notebook-group').setValue('group-1')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar los módulos.')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(assigned).toHaveBeenCalledTimes(2)
    await wrapper.get('#notebook-module').setValue('module-1')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo crear el cuaderno.')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(create).toHaveBeenCalledTimes(2)
    expect(router.currentRoute.value.name).toBe('notebooks')
    wrapper.unmount()
  })

  it('no permite crear cuando no hay año activo', async () => {
    vi.spyOn(generatedApi.api, 'listYears').mockResolvedValue(page([{ ...year, activo: false }]))
    vi.spyOn(generatedApi.api, 'listGroups').mockResolvedValue(page([group]))
    const create = vi.spyOn(generatedApi.api, 'createNotebook')
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No hay ningún año activo.')
    expect(wrapper.find('form').exists()).toBe(false)
    expect(create).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('permite reintentar la carga inicial y avisa si el grupo no tiene módulos', async () => {
    vi.spyOn(generatedApi.api, 'listYears').mockResolvedValue(page([year]))
    vi.spyOn(generatedApi.api, 'listGroups')
      .mockRejectedValueOnce(new Error('offline')).mockResolvedValue(page([group]))
    vi.spyOn(generatedApi.api, 'listGroupModules').mockResolvedValue(page<Module>([]))
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar los grupos y el año activo.')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    await wrapper.get('#notebook-group').setValue('group-1')
    await flushPromises()
    expect(wrapper.text()).toContain('No hay módulos asignados al grupo para este año.')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    wrapper.unmount()
  })

  it('no crea el cuaderno si cambia el usuario durante la comprobación del año', async () => {
    mockOptions()
    let finish!: (value: AxiosResponse<Pagination & { data: Year[] }>) => void
    vi.mocked(generatedApi.api.listYears)
      .mockResolvedValueOnce(page([year]))
      .mockImplementationOnce(() => new Promise((resolve) => { finish = resolve }))
    vi.spyOn(generatedApi.api, 'listGroupModules').mockResolvedValue(page([module]))
    const create = vi.spyOn(generatedApi.api, 'createNotebook')
    const { wrapper } = await mountView()
    await flushPromises()
    await wrapper.get('#notebook-group').setValue('group-1')
    await flushPromises()
    await wrapper.get('#notebook-module').setValue('module-1')
    await wrapper.get('form').trigger('submit')
    useAuthStore().user = { id: 8, name: 'Otro', roles: [], permissions: [] }
    finish(page([year]))
    await flushPromises()
    expect(create).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se ha podido identificar al usuario.')
    wrapper.unmount()
  })

  it('registra la ruta de creación para usuarios autenticados fuera del listado', () => {
    const route = appRouter.resolve({ name: 'createNotebook' })
    expect(route.path).toBe('/notebooks/create')
    expect(route.matched).toHaveLength(1)
    expect(route.meta.requiresAuth).toBe(true)
    expect(route.meta.requiresAdmin).not.toBe(true)
  })
})
