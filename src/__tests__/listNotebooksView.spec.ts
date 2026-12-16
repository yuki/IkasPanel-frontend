import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import ListNotebooksView from '@/views/notebooks/listNotebooksView.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { useAuthStore } from '@/stores/auth'
import { useYearStore } from '@/stores/year'
import type { NotebookListItem, Pagination, Year } from '@/types/api'

function response<T>(items: T[], currentPage = 1, lastPage = 1): AxiosResponse<Pagination & { data: T[] }> {
  const path = '/api/items'
  return {
    data: {
      data: items, current_page: currentPage, last_page: lastPage, per_page: 100, total: items.length,
      from: items.length ? 1 : null, to: items.length || null, path,
      first_page_url: `${path}?page=1`, last_page_url: `${path}?page=${lastPage}`,
      next_page_url: currentPage < lastPage ? `${path}?page=${currentPage + 1}` : null,
      prev_page_url: currentPage > 1 ? `${path}?page=${currentPage - 1}` : null,
      links: [
        { url: null, label: 'Previous', page: null, active: false },
        { url: `${path}?page=1`, label: '1', page: 1, active: currentPage === 1 },
        { url: `${path}?page=2`, label: '2', page: 2, active: currentPage === 2 },
        { url: currentPage < lastPage ? `${path}?page=2` : null, label: 'Next', page: currentPage < lastPage ? 2 : null, active: false },
      ],
    },
    status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() },
  }
}

const notebook: NotebookListItem = {
  id: 'notebook-1', group_id: 'group-1', module_id: 'module-1', user_id: 7, year_id: 2026,
  group: { id: 'group-1', nombre: 'DAW 1' },
  module: { id: 'module-1', nombre: 'Bases de datos', nombre_eus: 'Datu-baseak', horas: 100 },
}

async function mountView(path = '/notebooks', authenticated = true) {
  const pinia = createPinia()
  setActivePinia(pinia)
  if (authenticated) useAuthStore().user = { id: 7, name: 'Test', roles: ['Admin'], permissions: [] }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/notebooks', name: 'notebooks', component: ListNotebooksView },
      { path: '/notebooks/create', name: 'createNotebook', component: { template: '<div />' } },
      { path: '/notebooks/show/:id', name: 'showNotebook', component: { template: '<div />' } },
    ],
  })
  await router.push(path)
  await router.isReady()
  return { router, wrapper: mount(ListNotebooksView, { global: { plugins: [pinia, router] } }) }
}

describe('listado de cuadernos', () => {
  beforeEach(() => {
    sessionStorage.clear()
    useLanguage().setLanguage('es')
  })

  afterEach(() => {
    useLanguage().setLanguage('es')
    vi.restoreAllMocks()
    sessionStorage.clear()
  })

  it('consulta el año activo del servidor y el usuario, no el año de sesión, y pagina las tarjetas', async () => {
    sessionStorage.setItem('selectedYear', '2025')
    const years = vi.spyOn(generatedApi.api, 'listYears')
      .mockImplementation(async (query) => query?.page === 2
        ? response<Year>([{ id: 2026, activo: true }], 2, 2)
        : response<Year>([{ id: 2025, activo: false }], 1, 2))
    const list = vi.spyOn(generatedApi.api, 'listNotebooks')
      .mockResolvedValueOnce(response([notebook], 1, 2))
      .mockResolvedValueOnce(response([{ ...notebook, id: 'notebook-2' }], 2, 2))
    const { router, wrapper } = await mountView()
    await flushPromises()

    expect(useYearStore().selectedYear).toBe(2025)
    expect(years).toHaveBeenCalledWith({ per_page: 100, page: 2 })
    expect(list).toHaveBeenCalledWith({ page: 1, per_page: 50, user_id: 7, year_id: 2026 })
    expect(wrapper.get('.card-title').text()).toBe('DAW 1')
    expect(wrapper.get('.card').text()).toContain('Bases de datos')
    expect(wrapper.get('.card').text()).toContain('2026')
    expect(wrapper.find('table').exists()).toBe(false)
    const add = wrapper.findAll('button').find((button) => button.text() === 'Añadir')
    expect(add).toBeDefined()
    expect(add!.attributes('disabled')).toBeUndefined()
    await wrapper.findAll('a.page-link').find((link) => link.text() === 'Siguiente')!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query.page).toBe('2')
    expect(list).toHaveBeenLastCalledWith({ page: 2, per_page: 50, user_id: 7, year_id: 2026 })
    expect(wrapper.get('.card a').attributes('href')).toBe('/notebooks/show/notebook-2')
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('h1').text()).toBe('Koadernoak')
    wrapper.unmount()
  })

  it('abre el formulario de creación desde Añadir', async () => {
    vi.spyOn(generatedApi.api, 'listYears').mockResolvedValue(response<Year>([{ id: 2026, activo: true }]))
    vi.spyOn(generatedApi.api, 'listNotebooks').mockResolvedValue(response<NotebookListItem>([]))
    const { router, wrapper } = await mountView()
    await flushPromises()
    await wrapper.findAll('button').find((button) => button.text() === 'Añadir')!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('createNotebook')
    wrapper.unmount()
  })

  it('abre el cuaderno correspondiente desde cada tarjeta', async () => {
    vi.spyOn(generatedApi.api, 'listYears').mockResolvedValue(response<Year>([{ id: 2026, activo: true }]))
    vi.spyOn(generatedApi.api, 'listNotebooks')
      .mockResolvedValue(response([notebook, { ...notebook, id: 'notebook-2' }]))
    const { router, wrapper } = await mountView()
    await flushPromises()
    const links = wrapper.findAll('.card a')
    expect(links.map((link) => link.attributes('href'))).toEqual([
      '/notebooks/show/notebook-1', '/notebooks/show/notebook-2',
    ])
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(links[1]!.text()).toBe('Koadernoa ikusi')
    await links[1]!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('showNotebook')
    expect(router.currentRoute.value.params.id).toBe('notebook-2')
    wrapper.unmount()
  })

  it('no consulta cuadernos sin año activo ni utiliza el año de sesión', async () => {
    sessionStorage.setItem('selectedYear', '2025')
    vi.spyOn(generatedApi.api, 'listYears').mockResolvedValue(response<Year>([{ id: 2025, activo: false }]))
    const list = vi.spyOn(generatedApi.api, 'listNotebooks')
    const { wrapper } = await mountView()
    await flushPromises()
    expect(list).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toContain('No hay ningún año activo.')
    wrapper.unmount()
  })

  it('muestra errores, permite reintentar y muestra el estado vacío', async () => {
    vi.spyOn(generatedApi.api, 'listYears')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(response<Year>([{ id: 2026, activo: true }]))
    const list = vi.spyOn(generatedApi.api, 'listNotebooks')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(response<NotebookListItem>([]))
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar los años.')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar los cuadernos.')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(list).toHaveBeenCalledTimes(2)
    expect(wrapper.text()).toContain('No hay cuadernos para el año activo.')
    wrapper.unmount()
  })

  it('descarta consultas anteriores cuando cambia la página', async () => {
    let finishYears!: (value: AxiosResponse<Pagination & { data: Year[] }>) => void
    vi.spyOn(generatedApi.api, 'listYears')
      .mockImplementationOnce(() => new Promise((resolve) => { finishYears = resolve }))
      .mockResolvedValue(response<Year>([{ id: 2026, activo: true }]))
    const list = vi.spyOn(generatedApi.api, 'listNotebooks')
      .mockResolvedValue(response([{ ...notebook, id: 'notebook-2' }], 2, 2))
    const { router, wrapper } = await mountView()
    await router.push('/notebooks?page=2')
    await flushPromises()
    finishYears(response<Year>([{ id: 2025, activo: true }]))
    await flushPromises()
    expect(list).toHaveBeenCalledExactlyOnceWith({ page: 2, per_page: 50, user_id: 7, year_id: 2026 })
    expect(wrapper.get('.card a').attributes('href')).toBe('/notebooks/show/notebook-2')
    wrapper.unmount()
  })

  it('no consulta el servidor si falta el usuario o los parámetros son inválidos', async () => {
    const years = vi.spyOn(generatedApi.api, 'listYears')
    const { wrapper } = await mountView('/notebooks', false)
    expect(wrapper.get('[role="alert"]').text()).toContain('No se ha podido identificar al usuario.')
    expect(years).not.toHaveBeenCalled()
    wrapper.unmount()
    const invalid = await mountView('/notebooks?page=0')
    expect(invalid.wrapper.get('[role="alert"]').text()).toContain('El número de página no es válido.')
    expect(years).not.toHaveBeenCalled()
    invalid.wrapper.unmount()
  })
})
