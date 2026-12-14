import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createMemoryHistory, createRouter } from 'vue-router'
import ModulesView from '@/views/admin/modulesView.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import type { Module, Pagination } from '@/types/api'

const programming: Module = {
  id: 'module-1', codigo: 48, nombre: 'Programación', nombre_eus: 'Programazioa',
  cycle_id: 'cycle-1',
  cycle: {
    id: 'cycle-1', codigo: 201, nombre: 'Desarrollo de aplicaciones', family_id: null,
    level_id: 'level-1', family: null,
    level: { id: 'level-1', codigo: 201, nombre: 'Grado superior' },
  },
}
const special: Module = { id: 'module-0', codigo: 0, nombre: 'Especial', nombre_eus: 'Berezia', cycle_id: null, cycle: null }

function page(modules: Module[], currentPage = 1, lastPage = 2): AxiosResponse<Pagination & { data: Module[] }> {
  const path = '/api/modules'
  return {
    data: {
      data: modules, current_page: currentPage, last_page: lastPage, per_page: 50, total: modules.length,
      from: modules.length ? 1 : null, to: modules.length || null, path,
      first_page_url: `${path}?page=1`, last_page_url: `${path}?page=${lastPage}`,
      next_page_url: currentPage < lastPage ? `${path}?page=2` : null,
      prev_page_url: currentPage > 1 ? `${path}?page=1` : null,
      links: [
        { url: currentPage > 1 ? `${path}?page=1` : null, label: 'Previous', page: currentPage > 1 ? 1 : null, active: false },
        { url: `${path}?page=1`, label: '1', page: 1, active: currentPage === 1 },
        { url: `${path}?page=2`, label: '2', page: 2, active: currentPage === 2 },
        { url: currentPage < lastPage ? `${path}?page=2` : null, label: 'Next', page: currentPage < lastPage ? 2 : null, active: false },
      ],
    },
    status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() },
  }
}

async function mountView(path = '/admin/modules') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/admin/modules', name: 'adminModules', component: ModulesView }],
  })
  await router.push(path)
  await router.isReady()
  return { router, wrapper: mount(ModulesView, { global: { plugins: [router] } }) }
}

describe('listado de módulos', () => {
  beforeEach(() => { useLanguage().setLanguage('es') })
  afterEach(() => { useLanguage().setLanguage('es'); vi.restoreAllMocks() })

  it('muestra las columnas, cambia el nombre con el idioma y pagina módulos sin ciclo', async () => {
    const list = vi.spyOn(generatedApi.api, 'listModules')
      .mockResolvedValueOnce(page([programming]))
      .mockResolvedValueOnce(page([special], 2))
    const { router, wrapper } = await mountView()
    await flushPromises()
    expect(list).toHaveBeenNthCalledWith(1, { page: 1, per_page: 50 })
    expect(wrapper.get('tbody tr').findAll('td').map((cell) => cell.text())).toEqual([
      '48', 'Programación', 'Desarrollo de aplicaciones', 'Grado superior',
    ])
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('tbody tr').findAll('td')[1]!.text()).toBe('Programazioa')
    expect(list).toHaveBeenCalledTimes(1)
    await wrapper.findAll('a.page-link').find((link) => link.text() === 'Hurrengoa')!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query.page).toBe('2')
    expect(list).toHaveBeenNthCalledWith(2, { page: 2, per_page: 50 })
    expect(wrapper.get('tbody tr').findAll('td').map((cell) => cell.text())).toEqual(['0', 'Berezia', '—', '—'])
    wrapper.unmount()
  })

  it('ordena por el nombre del idioma activo y por nivel, y conserva la ordenación al cambiar el tamaño', async () => {
    const list = vi.spyOn(generatedApi.api, 'listModules').mockResolvedValue(page([programming]))
    const { router, wrapper } = await mountView('/admin/modules?page=2')
    await flushPromises()
    await wrapper.get('[aria-label="Ordenar ascendente: Nombre"]').trigger('click')
    await flushPromises()
    expect(list).toHaveBeenLastCalledWith({ page: 1, per_page: 50, sort_by: 'nombre', sort_direction: 'asc' })
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('th[aria-sort]').exists()).toBe(false)
    await wrapper.get('[aria-label="Ordena gorakorrean ordenatu: Izena"]').trigger('click')
    await flushPromises()
    expect(list).toHaveBeenLastCalledWith({ page: 1, per_page: 50, sort_by: 'nombre_eus', sort_direction: 'asc' })
    await wrapper.get('[aria-label="Ordena gorakorrean ordenatu: Maila"]').trigger('click')
    await flushPromises()
    await wrapper.get('select').setValue('100')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ per_page: '100', sort_by: 'cycle.level.nombre', sort_direction: 'asc' })
    expect(list).toHaveBeenLastCalledWith({ page: 1, per_page: 100, sort_by: 'cycle.level.nombre', sort_direction: 'asc' })
    wrapper.unmount()
  })

  it('permite reintentar tras un error y muestra el estado vacío localizado', async () => {
    const list = vi.spyOn(generatedApi.api, 'listModules')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(page([], 1, 1))
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar los módulos.')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(list).toHaveBeenCalledTimes(2)
    expect(wrapper.text()).toContain('No hay módulos disponibles.')
    expect(wrapper.find('table').exists()).toBe(false)
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Ez dago modulurik eskuragarri.')
    wrapper.unmount()
  })

  it('ordena por ciclo en ambas direcciones y conserva la ordenación al paginar', async () => {
    const list = vi.spyOn(generatedApi.api, 'listModules').mockResolvedValue(page([programming]))
    const { router, wrapper } = await mountView('/admin/modules?page=2&per_page=100')
    await flushPromises()
    await wrapper.get('[aria-label="Ordenar ascendente: Ciclos Formativos"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ per_page: '100', sort_by: 'cycle.nombre', sort_direction: 'asc' })
    expect(list).toHaveBeenLastCalledWith({ page: 1, per_page: 100, sort_by: 'cycle.nombre', sort_direction: 'asc' })
    expect(wrapper.get('th[aria-sort="ascending"]').text()).toContain('Ciclos Formativos')
    await wrapper.get('[aria-label="Ordenar descendente: Ciclos Formativos"]').trigger('click')
    await flushPromises()
    expect(list).toHaveBeenLastCalledWith({ page: 1, per_page: 100, sort_by: 'cycle.nombre', sort_direction: 'desc' })
    await wrapper.findAll('a.page-link').find((link) => link.text() === 'Siguiente')!.trigger('click')
    await flushPromises()
    expect(list).toHaveBeenLastCalledWith({ page: 2, per_page: 100, sort_by: 'cycle.nombre', sort_direction: 'desc' })
    wrapper.unmount()
  })

  it('rechaza una ordenación no disponible en la tabla', async () => {
    const list = vi.spyOn(generatedApi.api, 'listModules')
    const { wrapper } = await mountView('/admin/modules?sort_by=codigo')
    expect(list).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toContain('La ordenación solicitada no es válida.')
    wrapper.unmount()
  })
})
