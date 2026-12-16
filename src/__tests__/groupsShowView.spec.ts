import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import GroupsShowView from '@/views/admin/groups/groupsShowView.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { useYearStore } from '@/stores/year'
import type { Course, Cycle, Group, Module, Pagination } from '@/types/api'

function response<T>(data: T): AxiosResponse<T> {
  return { data, status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() } }
}

const group: Group = { id: 'group-1', nombre: 'DAW 1', cycle_id: 'cycle-1', course_id: 'course-1', modelo_linguistico: 3 }
const cycle: Cycle = {
  id: 'cycle-1', codigo: 1, nombre: 'Desarrollo web', family_id: null, level_id: 'level-1', family: null,
  level: { id: 'level-1', codigo: 1, nombre: 'Superior' },
}
const course: Course = { id: 'course-1', nombre: 'Primero' }
const module: Module = {
  id: 'module-1', codigo: 48, nombre: 'Programación', nombre_eus: 'Programazioa',
  cycle_id: 'cycle-1', cycle: null,
}

function page(modules: Module[], currentPage = 1, lastPage = 1): AxiosResponse<Pagination & { data: Module[] }> {
  return response({
    data: modules, current_page: currentPage, last_page: lastPage, per_page: 200, total: modules.length,
    from: modules.length ? 1 : null, to: modules.length || null, path: '/api',
    first_page_url: '/api?page=1', last_page_url: `/api?page=${lastPage}`,
    next_page_url: null, prev_page_url: null, links: [],
  })
}

async function setup(year: number | null = null) {
  const pinia = createPinia()
  setActivePinia(pinia)
  useYearStore().selectYear(year)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/admin/groups', name: 'adminGroups', component: { template: '<div />' } },
      { path: '/admin/groups/:id', name: 'adminGroupsInfo', component: GroupsShowView },
      { path: '/admin/groups/:id/edit', name: 'adminGroupsEdit', component: { template: '<div />' } },
    ],
  })
  await router.push('/admin/groups/group-1')
  await router.isReady()
  return { wrapper: mount(GroupsShowView, { global: { plugins: [router, pinia] } }), router }
}

describe('detalle de grupo', () => {
  beforeEach(() => { useLanguage().setLanguage('es'); sessionStorage.clear() })
  afterEach(() => { useLanguage().setLanguage('es'); sessionStorage.clear(); vi.restoreAllMocks() })

  it('carga los datos, los nombres relacionados y enlaza a edición', async () => {
    const show = vi.spyOn(generatedApi.api, 'showGroup').mockResolvedValue(response(group))
    vi.spyOn(generatedApi.api, 'showCycle').mockResolvedValue(response(cycle))
    vi.spyOn(generatedApi.api, 'showCourse').mockResolvedValue(response(course))
    const { wrapper } = await setup()
    await flushPromises()
    expect(show).toHaveBeenCalledExactlyOnceWith('group-1')
    expect(wrapper.findAll('dd').map((item) => item.text())).toEqual(['DAW 1', 'Desarrollo web', 'Primero', '3'])
    expect(wrapper.get('a[href="/admin/groups"] svg').attributes('data-icon')).toBe('chevron-left')
    expect(wrapper.get('a.btn-primary').attributes('href')).toBe('/admin/groups/group-1/edit')
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('h1').text()).toBe('Taldearen datuak')
    wrapper.unmount()
  })

  it('permite reintentar si falla la carga de las relaciones', async () => {
    vi.spyOn(generatedApi.api, 'showGroup').mockResolvedValue(response(group))
    vi.spyOn(generatedApi.api, 'showCycle').mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(response(cycle))
    vi.spyOn(generatedApi.api, 'showCourse').mockResolvedValue(response(course))
    const { wrapper } = await setup()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo cargar el grupo.')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Desarrollo web')
    wrapper.unmount()
  })

  it('muestra todas las páginas de módulos del año seleccionado y cambia de idioma', async () => {
    vi.spyOn(generatedApi.api, 'showGroup').mockResolvedValue(response(group))
    vi.spyOn(generatedApi.api, 'showCycle').mockResolvedValue(response(cycle))
    vi.spyOn(generatedApi.api, 'showCourse').mockResolvedValue(response(course))
    const list = vi.spyOn(generatedApi.api, 'listGroupModules')
      .mockResolvedValueOnce(page([module], 1, 2))
      .mockResolvedValueOnce(page([{ ...module, id: 'module-2', codigo: 49, nombre: 'Bases de datos' }], 2, 2))
    const { wrapper } = await setup(2025)
    await flushPromises()
    expect(list).toHaveBeenNthCalledWith(1, 'group-1', { year_id: 2025, page: 1, per_page: 200 })
    expect(list).toHaveBeenNthCalledWith(2, 'group-1', { year_id: 2025, page: 2, per_page: 200 })
    expect(wrapper.get('h2').text()).toContain('2025')
    expect(wrapper.findAll('tbody tr').map((row) => row.text())).toEqual(['48Programación', '49Bases de datos'])
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('tbody tr')[0]!.text()).toBe('48Programazioa')
    wrapper.unmount()
  })

  it('recarga al cambiar de año y descarta la respuesta anterior', async () => {
    vi.spyOn(generatedApi.api, 'showGroup').mockResolvedValue(response(group))
    vi.spyOn(generatedApi.api, 'showCycle').mockResolvedValue(response(cycle))
    vi.spyOn(generatedApi.api, 'showCourse').mockResolvedValue(response(course))
    let resolveOld!: (value: AxiosResponse<Pagination & { data: Module[] }>) => void
    const list = vi.spyOn(generatedApi.api, 'listGroupModules')
      .mockImplementationOnce(() => new Promise((resolve) => { resolveOld = resolve }))
      .mockResolvedValueOnce(page([]))
    const { wrapper } = await setup(2025)
    await flushPromises()
    expect(wrapper.get('[role="status"]').text()).toContain('Cargando módulos')
    useYearStore().selectYear(2026)
    await flushPromises()
    resolveOld(page([module]))
    await flushPromises()
    expect(list).toHaveBeenLastCalledWith('group-1', { year_id: 2026, page: 1, per_page: 200 })
    expect(wrapper.text()).toContain('No hay módulos asignados al grupo para este año.')
    expect(wrapper.text()).not.toContain('Programación')
    wrapper.unmount()
  })

  it('permite reintentar un error de módulos sin ocultar el grupo', async () => {
    vi.spyOn(generatedApi.api, 'showGroup').mockResolvedValue(response(group))
    vi.spyOn(generatedApi.api, 'showCycle').mockResolvedValue(response(cycle))
    vi.spyOn(generatedApi.api, 'showCourse').mockResolvedValue(response(course))
    vi.spyOn(generatedApi.api, 'listGroupModules').mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(page([module]))
    const { wrapper } = await setup(2025)
    await flushPromises()
    expect(wrapper.text()).toContain('DAW 1')
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar los módulos.')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Programación')
    wrapper.unmount()
  })

  it('solicita un año cuando no hay ninguno seleccionado', async () => {
    vi.spyOn(generatedApi.api, 'showGroup').mockResolvedValue(response(group))
    vi.spyOn(generatedApi.api, 'showCycle').mockResolvedValue(response(cycle))
    vi.spyOn(generatedApi.api, 'showCourse').mockResolvedValue(response(course))
    const list = vi.spyOn(generatedApi.api, 'listGroupModules')
    const { wrapper } = await setup()
    await flushPromises()
    expect(list).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Selecciona un año académico para ver los módulos.')
    wrapper.unmount()
  })
})
