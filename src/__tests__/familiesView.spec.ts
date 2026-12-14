import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createMemoryHistory, createRouter } from 'vue-router'
import FamiliesView from '@/views/admin/familiesView.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import type { Family, Pagination } from '@/types/api'

function page(families: Family[], currentPage = 1, lastPage = 2): AxiosResponse<Pagination & { data: Family[] }> {
  const path = '/api/families'
  return {
    data: {
      data: families, current_page: currentPage, last_page: lastPage, per_page: 50, total: families.length,
      from: families.length ? 1 : null, to: families.length || null, path,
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

const computing: Family = { id: '1', nombre: 'Informática y Comunicaciones', nombre_corto: 'IFC' }
const health: Family = { id: '2', nombre: 'Sanidad', nombre_corto: 'SAN' }

async function mountView(path = '/admin/families') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/admin/families', name: 'adminFamilies', component: FamiliesView }],
  })
  await router.push(path)
  await router.isReady()
  return { router, wrapper: mount(FamiliesView, { global: { plugins: [router] } }) }
}

describe('listado de familias profesionales', () => {
  beforeEach(() => { useLanguage().setLanguage('es') })
  afterEach(() => { useLanguage().setLanguage('es'); vi.restoreAllMocks() })

  it('muestra las familias, permite navegar y traduce las cabeceras', async () => {
    const list = vi.spyOn(generatedApi.api, 'listFamilies')
      .mockResolvedValueOnce(page([computing]))
      .mockResolvedValueOnce(page([health], 2))
    const { router, wrapper } = await mountView()
    await flushPromises()
    expect(list).toHaveBeenNthCalledWith(1, { page: 1, per_page: 50 })
    expect(wrapper.get('h1').text()).toBe('Familias profesionales')
    expect(wrapper.get('tbody tr').findAll('td').map((cell) => cell.text())).toEqual([
      'Informática y Comunicaciones', 'IFC',
    ])
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('thead').text()).toContain('Izen laburra')
    await wrapper.findAll('a.page-link').find((link) => link.text() === 'Hurrengoa')!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query.page).toBe('2')
    expect(list).toHaveBeenNthCalledWith(2, { page: 2, per_page: 50 })
    expect(wrapper.get('tbody').text()).toContain('Sanidad')
    wrapper.unmount()
  })

  it('ordena y cambia el tamaño de página reiniciando la página actual', async () => {
    const list = vi.spyOn(generatedApi.api, 'listFamilies').mockResolvedValue(page([computing]))
    const { router, wrapper } = await mountView('/admin/families?page=2')
    await flushPromises()
    await wrapper.get('[aria-label="Ordenar ascendente: Nombre corto"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ sort_by: 'nombre_corto', sort_direction: 'asc' })
    expect(list).toHaveBeenLastCalledWith({ page: 1, per_page: 50, sort_by: 'nombre_corto', sort_direction: 'asc' })
    await wrapper.get('[aria-label="Ordenar descendente: Nombre corto"]').trigger('click')
    await flushPromises()
    expect(list).toHaveBeenLastCalledWith({ page: 1, per_page: 50, sort_by: 'nombre_corto', sort_direction: 'desc' })
    await wrapper.get('select').setValue('100')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ per_page: '100', sort_by: 'nombre_corto', sort_direction: 'desc' })
    expect(list).toHaveBeenLastCalledWith({ page: 1, per_page: 100, sort_by: 'nombre_corto', sort_direction: 'desc' })
    wrapper.unmount()
  })

  it('muestra errores, permite reintentar y muestra el estado vacío', async () => {
    const list = vi.spyOn(generatedApi.api, 'listFamilies')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(page([], 1, 1))
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar las familias profesionales.')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(list).toHaveBeenCalledTimes(2)
    expect(wrapper.text()).toContain('No hay familias profesionales disponibles.')
    expect(wrapper.find('table').exists()).toBe(false)
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Ez dago lanbide-familiarik eskuragarri.')
    wrapper.unmount()
  })

  it.each([
    ['page=0', 'El número de página no es válido.'],
    ['per_page=500', 'El número de resultados por página no es válido.'],
    ['sort_by=id', 'La ordenación solicitada no es válida.'],
    ['sort_direction=desc', 'La ordenación solicitada no es válida.'],
  ])('rechaza parámetros no válidos (%s)', async (query, message) => {
    const list = vi.spyOn(generatedApi.api, 'listFamilies')
    const { wrapper } = await mountView(`/admin/families?${query}`)
    expect(list).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toContain(message)
    wrapper.unmount()
  })

  it('ignora respuestas antiguas cuando cambia la página', async () => {
    let finishFirst!: (value: AxiosResponse<Pagination & { data: Family[] }>) => void
    vi.spyOn(generatedApi.api, 'listFamilies')
      .mockImplementationOnce(() => new Promise((resolve) => { finishFirst = resolve }))
      .mockResolvedValueOnce(page([health], 2))
    const { router, wrapper } = await mountView()
    await router.push('/admin/families?page=2')
    await flushPromises()
    finishFirst(page([computing]))
    await flushPromises()
    expect(wrapper.get('tbody').text()).toContain('Sanidad')
    expect(wrapper.get('tbody').text()).not.toContain('Informática')
    wrapper.unmount()
  })

  it('descarta la respuesta pendiente si la ruta pasa a tener una página inválida', async () => {
    let finish!: (value: AxiosResponse<Pagination & { data: Family[] }>) => void
    const list = vi.spyOn(generatedApi.api, 'listFamilies')
      .mockImplementationOnce(() => new Promise((resolve) => { finish = resolve }))
    const { router, wrapper } = await mountView()
    await router.push('/admin/families?page=0')
    await flushPromises()
    finish(page([computing]))
    await flushPromises()
    expect(list).toHaveBeenCalledOnce()
    expect(wrapper.get('[role="alert"]').text()).toContain('El número de página no es válido.')
    expect(wrapper.find('table').exists()).toBe(false)
    wrapper.unmount()
  })
})
