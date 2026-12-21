import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createMemoryHistory, createRouter } from 'vue-router'
import ListAbsences from '@/views/absences/ListAbsences.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import type { AbsenceListItem, Pagination } from '@/types/api'

function page(items: AbsenceListItem[], currentPage = 1): AxiosResponse<Pagination & { data: AbsenceListItem[] }> {
  const path = '/api/absences'
  return {
    data: {
      data: items, current_page: currentPage, per_page: 50, total: 2, last_page: 2,
      from: 1, to: 1, path, first_page_url: `${path}?page=1`, last_page_url: `${path}?page=2`,
      next_page_url: currentPage === 1 ? `${path}?page=2` : null,
      prev_page_url: currentPage === 2 ? `${path}?page=1` : null,
      links: [
        { url: null, label: 'Previous', page: null, active: false },
        { url: `${path}?page=1`, label: '1', page: 1, active: currentPage === 1 },
        { url: `${path}?page=2`, label: '2', page: 2, active: currentPage === 2 },
        { url: currentPage === 1 ? `${path}?page=2` : null, label: 'Next', page: currentPage === 1 ? 2 : null, active: false },
      ],
    },
    status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() },
  }
}

const absence: AbsenceListItem = {
  id: 'absence-1', user_ausente: 1, created_by: 2, fecha: '2026-10-12',
  horas: '2-3', group_id: 'group-1', aula: 'A1', tarea: 'Ejercicios',
  absent_user: { id: 1, name: 'Ane' }, creator: { id: 2, name: 'Creator hidden' },
  group: { id: 'group-1', nombre: '2º DAW' },
}

async function mountAbsences(path = '/absences') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/absences', name: 'absences', component: ListAbsences },
      { path: '/absences/create', name: 'createAbsence', component: { template: '<div />' } },
    ],
  })
  await router.push(path)
  await router.isReady()
  return { router, wrapper: mount(ListAbsences, { global: { plugins: [router] } }) }
}

describe('listado de guardias', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    useLanguage().setLanguage('es')
  })

  it('permite abrir la creación conservando la página del listado', async () => {
    vi.spyOn(generatedApi.api, 'listAbsences').mockResolvedValue(page([], 2))
    const { router, wrapper } = await mountAbsences('/absences?page=2')
    await wrapper.get('a.btn-primary').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('createAbsence')
    expect(router.currentRoute.value.query.page).toBe('2')
    wrapper.unmount()
  })

  it('muestra las guardias sin el creador y permite paginar', async () => {
    const list = vi.spyOn(generatedApi.api, 'listAbsences')
      .mockResolvedValueOnce(page([absence]))
      .mockResolvedValueOnce(page([{ ...absence, id: 'absence-2', aula: 'B2' }], 2))
    const { router, wrapper } = await mountAbsences()
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('Guardias')
    expect(list).toHaveBeenLastCalledWith({ page: 1, per_page: 50 })
    expect(wrapper.findAll('th').map((header) => header.text())).toEqual([
      'Fecha', 'Horas', 'Docente ausente', 'ID del grupo', 'Aula', 'Tarea', '',
    ])
    expect(wrapper.get('tbody').text()).toContain('Ane')
    expect(wrapper.get('tbody').text()).toContain('2026-10-12')
    expect(wrapper.get('tbody').text()).toContain('Ejercicios')
    expect(wrapper.text()).not.toContain('Creator hidden')
    await wrapper.findAll('a.page-link').find((link) => link.text() === 'Siguiente')!.trigger('click')
    await flushPromises()
    expect(list).toHaveBeenLastCalledWith({ page: 2, per_page: 50 })
    expect(router.currentRoute.value.query.page).toBe('2')
    expect(wrapper.get('tbody').text()).toContain('B2')
    wrapper.unmount()
  })

  it('muestra errores, permite reintentar y traduce el estado vacío', async () => {
    vi.spyOn(generatedApi.api, 'listAbsences')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(page([]))
    const { wrapper } = await mountAbsences()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar las guardias.')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('No hay guardias disponibles.')
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('h1').text()).toBe('Zaintzak')
    expect(wrapper.text()).toContain('Ez dago zaintzarik eskuragarri.')
    wrapper.unmount()
  })

  it('rechaza una página incorrecta sin llamar a la API', async () => {
    const list = vi.spyOn(generatedApi.api, 'listAbsences')
    const { wrapper } = await mountAbsences('/absences?page=0')
    await flushPromises()
    expect(list).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toContain('El número de página no es válido.')
    wrapper.unmount()
  })
})
