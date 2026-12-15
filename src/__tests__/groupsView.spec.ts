import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createMemoryHistory, createRouter } from 'vue-router'
import GroupsView from '@/views/admin/groups/groupsView.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import type { GroupListItem, Pagination } from '@/types/api'

const group: GroupListItem = {
  id: 'group-1', nombre: 'DAW 1',
  cycle_id: 'cycle-1', course_id: 'course-1', modelo_linguistico: 3,
  cycle: { id: 'cycle-1', nombre: 'Desarrollo web' },
  course: { id: 'course-1', nombre: 'Primero' },
}

function page(groups: GroupListItem[], currentPage = 1): AxiosResponse<Pagination & { data: GroupListItem[] }> {
  const path = '/api/groups'
  return {
    data: {
      data: groups, current_page: currentPage, last_page: 2, per_page: 50, total: groups.length,
      from: groups.length ? 1 : null, to: groups.length || null, path,
      first_page_url: `${path}?page=1`, last_page_url: `${path}?page=2`,
      next_page_url: currentPage === 1 ? `${path}?page=2` : null,
      prev_page_url: currentPage === 2 ? `${path}?page=1` : null,
      links: [
        { url: currentPage === 2 ? `${path}?page=1` : null, label: 'Previous', page: currentPage === 2 ? 1 : null, active: false },
        { url: `${path}?page=1`, label: '1', page: 1, active: currentPage === 1 },
        { url: `${path}?page=2`, label: '2', page: 2, active: currentPage === 2 },
        { url: currentPage === 1 ? `${path}?page=2` : null, label: 'Next', page: currentPage === 1 ? 2 : null, active: false },
      ],
    },
    status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() },
  }
}

async function mountView(path = '/admin/groups') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/admin/groups', name: 'adminGroups', component: GroupsView },
      { path: '/admin/groups/create', name: 'adminGroupsCreate', component: { template: '<div />' } },
      { path: '/admin/groups/:id', name: 'adminGroupsInfo', component: { template: '<div />' } },
    ],
  })
  await router.push(path)
  await router.isReady()
  return { router, wrapper: mount(GroupsView, { global: { plugins: [router] } }) }
}

describe('listado de grupos', () => {
  beforeEach(() => { useLanguage().setLanguage('es') })
  afterEach(() => { useLanguage().setLanguage('es'); vi.restoreAllMocks() })

  it('muestra los grupos, pagina y cambia el tamaño de página', async () => {
    const list = vi.spyOn(generatedApi.api, 'listGroups')
      .mockResolvedValueOnce(page([group]))
      .mockResolvedValueOnce(page([{ ...group, id: 'group-2', nombre: 'DAW 2' }], 2))
      .mockResolvedValueOnce(page([group]))
    const { router, wrapper } = await mountView()
    await flushPromises()
    expect(list).toHaveBeenNthCalledWith(1, { page: 1, per_page: 50 })
    expect(wrapper.get('h1').text()).toBe('Grupos')
    expect(wrapper.get('a.btn-primary').attributes('href')).toBe('/admin/groups/create')
    expect(wrapper.get('tbody a').attributes('href')).toBe('/admin/groups/group-1')
    expect(wrapper.get('tbody tr').findAll('td').map((cell) => cell.text())).toEqual([
      'DAW 1', 'Desarrollo web', 'Primero', '3',
    ])
    expect(wrapper.get('thead').text()).not.toContain('Año académico')
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('h1').text()).toBe('Taldeak')
    await wrapper.findAll('a.page-link').find((link) => link.text() === 'Hurrengoa')!.trigger('click')
    await flushPromises()
    expect(list).toHaveBeenNthCalledWith(2, { page: 2, per_page: 50 })
    expect(wrapper.get('tbody tr').text()).toContain('DAW 2')
    await wrapper.get('select').setValue('100')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ per_page: '100' })
    expect(list).toHaveBeenNthCalledWith(3, { page: 1, per_page: 100 })
    wrapper.unmount()
  })

  it('ordena por nombre y por ciclo, y conserva la ordenación al paginar', async () => {
    const list = vi.spyOn(generatedApi.api, 'listGroups').mockResolvedValue(page([group]))
    const { router, wrapper } = await mountView('/admin/groups?page=2')
    await flushPromises()
    await wrapper.get('[aria-label="Ordenar ascendente: Nombre"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ sort_by: 'nombre', sort_direction: 'asc' })
    expect(list).toHaveBeenLastCalledWith({ page: 1, per_page: 50, sort_by: 'nombre', sort_direction: 'asc' })
    await wrapper.get('[aria-label="Ordenar ascendente: Ciclos Formativos"]').trigger('click')
    await flushPromises()
    expect(list).toHaveBeenLastCalledWith({ page: 1, per_page: 50, sort_by: 'cycle.nombre', sort_direction: 'asc' })
    await wrapper.get('[aria-label="Ordenar descendente: Ciclos Formativos"]').trigger('click')
    await flushPromises()
    await wrapper.findAll('a.page-link').find((link) => link.text() === 'Siguiente')!.trigger('click')
    await flushPromises()
    expect(list).toHaveBeenLastCalledWith({ page: 2, per_page: 50, sort_by: 'cycle.nombre', sort_direction: 'desc' })
    wrapper.unmount()
  })

  it('permite reintentar tras un error y muestra el estado vacío localizado', async () => {
    const list = vi.spyOn(generatedApi.api, 'listGroups')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(page([]))
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar los grupos.')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(list).toHaveBeenCalledTimes(2)
    expect(wrapper.text()).toContain('No hay grupos disponibles.')
    expect(wrapper.find('table').exists()).toBe(false)
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Ez dago talderik eskuragarri.')
    wrapper.unmount()
  })

  it.each([
    ['/admin/groups?page=0', 'El número de página no es válido.'],
    ['/admin/groups?per_page=10', 'El número de resultados por página no es válido.'],
    ['/admin/groups?sort_by=course.nombre', 'La ordenación solicitada no es válida.'],
  ])('rechaza parámetros no válidos: %s', async (path, message) => {
    const list = vi.spyOn(generatedApi.api, 'listGroups')
    const { wrapper } = await mountView(path)
    expect(list).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toContain(message)
    wrapper.unmount()
  })
})
