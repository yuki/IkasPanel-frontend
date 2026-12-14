import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createMemoryHistory, createRouter } from 'vue-router'
import CyclesView from '@/views/admin/cyclesView.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import type { Cycle, Pagination } from '@/types/api'

const computing: Cycle = {
  id: 'cycle-1', codigo: 201, nombre: 'Desarrollo de aplicaciones',
  family_id: 'family-1', level_id: 'level-1',
  family: { id: 'family-1', nombre: 'Informática y Comunicaciones', nombre_corto: 'IFC' },
  level: { id: 'level-1', codigo: 201, nombre: 'Grado superior' },
}
const other: Cycle = {
  id: 'cycle-2', codigo: 202, nombre: 'Cuidados auxiliares',
  family_id: null, level_id: 'level-2', family: null,
  level: { id: 'level-2', codigo: 202, nombre: 'Grado medio' },
}

function page(cycles: Cycle[], currentPage = 1, lastPage = 2): AxiosResponse<Pagination & { data: Cycle[] }> {
  const path = '/api/cycles'
  return {
    data: {
      data: cycles, current_page: currentPage, last_page: lastPage, per_page: 50, total: cycles.length,
      from: cycles.length ? 1 : null, to: cycles.length || null, path,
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

async function mountView(path = '/admin/cycles') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/admin/cycles', name: 'adminCycles', component: CyclesView }],
  })
  await router.push(path)
  await router.isReady()
  return { router, wrapper: mount(CyclesView, { global: { plugins: [router] } }) }
}

describe('listado de ciclos formativos', () => {
  beforeEach(() => { useLanguage().setLanguage('es') })
  afterEach(() => { useLanguage().setLanguage('es'); vi.restoreAllMocks() })

  it('muestra los ciclos con familia y nivel, y permite navegar entre páginas', async () => {
    const list = vi.spyOn(generatedApi.api, 'listCycles')
      .mockResolvedValueOnce(page([computing]))
      .mockResolvedValueOnce(page([other], 2))
    const { router, wrapper } = await mountView()
    await flushPromises()
    expect(list).toHaveBeenNthCalledWith(1, { page: 1, per_page: 50 })
    expect(wrapper.get('h1').text()).toBe('Ciclos Formativos')
    expect(wrapper.get('tbody tr').findAll('td').map((cell) => cell.text())).toEqual([
      '201', 'Desarrollo de aplicaciones', 'Informática y Comunicaciones', 'Grado superior',
    ])
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('h1').text()).toBe('Heziketa zikloak')
    expect(wrapper.get('thead').text()).toContain('Maila')
    await wrapper.findAll('a.page-link').find((link) => link.text() === 'Hurrengoa')!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query.page).toBe('2')
    expect(list).toHaveBeenNthCalledWith(2, { page: 2, per_page: 50 })
    expect(wrapper.get('tbody tr').findAll('td').map((cell) => cell.text())).toEqual([
      '202', 'Cuidados auxiliares', '—', 'Grado medio',
    ])
    wrapper.unmount()
  })

  it('ordena por nombre y cambia el tamaño de página conservando la ordenación', async () => {
    const list = vi.spyOn(generatedApi.api, 'listCycles').mockResolvedValue(page([computing]))
    const { router, wrapper } = await mountView('/admin/cycles?page=2')
    await flushPromises()
    await wrapper.get('[aria-label="Ordenar ascendente: Nombre"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ sort_by: 'nombre', sort_direction: 'asc' })
    expect(list).toHaveBeenLastCalledWith({ page: 1, per_page: 50, sort_by: 'nombre', sort_direction: 'asc' })
    await wrapper.get('[aria-label="Ordenar descendente: Nombre"]').trigger('click')
    await flushPromises()
    await wrapper.get('select').setValue('100')
    await flushPromises()
    expect(list).toHaveBeenLastCalledWith({ page: 1, per_page: 100, sort_by: 'nombre', sort_direction: 'desc' })
    wrapper.unmount()
  })

  it('muestra el error y permite reintentar hasta obtener el estado vacío', async () => {
    const list = vi.spyOn(generatedApi.api, 'listCycles')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(page([], 1, 1))
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar los ciclos formativos.')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(list).toHaveBeenCalledTimes(2)
    expect(wrapper.text()).toContain('No hay ciclos formativos disponibles.')
    expect(wrapper.find('table').exists()).toBe(false)
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Ez dago heziketa-ziklorik eskuragarri.')
    wrapper.unmount()
  })

  it('rechaza la ordenación por columnas no admitidas por la API', async () => {
    const list = vi.spyOn(generatedApi.api, 'listCycles')
    const { wrapper } = await mountView('/admin/cycles?sort_by=codigo')
    expect(list).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toContain('La ordenación solicitada no es válida.')
    wrapper.unmount()
  })
})
