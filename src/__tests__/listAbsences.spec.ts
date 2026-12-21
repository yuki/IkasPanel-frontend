import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import ListAbsences from '@/views/absences/ListAbsences.vue'
import CreateEditAbsence from '@/views/absences/CreateEditAbsence.vue'
import CreateCover from '@/views/absences/createCover.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { useAuthStore } from '@/stores/auth'
import type { AbsenceListItem, Cover, Pagination } from '@/types/api'

function response<T>(data: T): AxiosResponse<T> {
  return { data, status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() } }
}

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
  covers: [],
}

async function mountAbsences(path = '/absences', stubModals = false) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/absences', name: 'absences', component: ListAbsences },
      { path: '/absences/create', name: 'createAbsence', component: { template: '<div />' } },
    ],
  })
  await router.push(path)
  await router.isReady()
  const pinia = createPinia()
  return {
    router, pinia,
    wrapper: mount(ListAbsences, {
      global: { plugins: [pinia, router], stubs: { CreateEditAbsence: stubModals, CreateCover: stubModals } },
    }),
  }
}

describe('listado de guardias', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 9, 12, 0, 30))
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    useLanguage().setLanguage('es')
  })

  it('permite abrir la creación en un modal conservando la página del listado', async () => {
    vi.spyOn(generatedApi.api, 'listAbsences').mockResolvedValue(page([], 2))
    vi.spyOn(generatedApi.api, 'listUsers').mockResolvedValue({
      data: { data: [], current_page: 1, per_page: 200, total: 0, last_page: 1, from: null, to: null, path: '/api/users', first_page_url: '', last_page_url: '', next_page_url: null, prev_page_url: null, links: [] },
      status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() },
    })
    vi.spyOn(generatedApi.api, 'listGroups').mockResolvedValue({
      data: { data: [], current_page: 1, per_page: 200, total: 0, last_page: 1, from: null, to: null, path: '/api/groups', first_page_url: '', last_page_url: '', next_page_url: null, prev_page_url: null, links: [] },
      status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() },
    })
    const { router, wrapper } = await mountAbsences('/absences?page=2')
    await wrapper.get('button.btn-primary').trigger('click')
    await flushPromises()
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
    expect(wrapper.get('#create-absence-modal-title').text()).toBe('Registrar ausencia prevista')
    expect(router.currentRoute.value.name).toBe('absences')
    expect(router.currentRoute.value.query.page).toBe('2')
    await wrapper.get('[role="dialog"] .btn-close').trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('confirma cada guardado en el listado y permite cerrar el mensaje', async () => {
    vi.spyOn(generatedApi.api, 'listAbsences')
      .mockResolvedValueOnce(page([]))
      .mockResolvedValueOnce(page([]))
      .mockRejectedValueOnce(new Error('offline'))
    const { wrapper } = await mountAbsences('/absences', true)
    await flushPromises()
    await wrapper.findAll('button.btn-primary')[0]!.trigger('click')
    await wrapper.get('[role="dialog"] .btn-close').trigger('click')
    expect(wrapper.find('.alert-success').exists()).toBe(false)

    await wrapper.findAll('button.btn-primary')[0]!.trigger('click')
    wrapper.getComponent(CreateEditAbsence).vm.$emit('saved', absence)
    await flushPromises()
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(wrapper.get('.alert-success').text()).toContain('Ausencia registrada.')

    await wrapper.findAll('button.btn-primary')[1]!.trigger('click')
    expect(wrapper.find('.alert-success').exists()).toBe(false)
    wrapper.getComponent(CreateCover).vm.$emit('saved')
    await flushPromises()
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(wrapper.get('.alert-success').text()).toContain('Guardia registrada.')
    expect(wrapper.get('.alert-danger').text()).toContain('No se pudieron cargar')
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.alert-success').text()).toContain('Zaintza erregistratu da.')
    await wrapper.get('.alert-success .btn-close').trigger('click')
    expect(wrapper.find('.alert-success').exists()).toBe(false)
    wrapper.unmount()
  })

  it('muestra las guardias sin el creador y permite paginar', async () => {
    const list = vi.spyOn(generatedApi.api, 'listAbsences')
      .mockResolvedValueOnce(page([absence]))
      .mockResolvedValueOnce(page([{ ...absence, id: 'absence-2', aula: 'B2' }], 2))
    const { router, wrapper } = await mountAbsences()
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('Guardias')
    expect(list).toHaveBeenLastCalledWith({ page: 1, per_page: 50, fecha: '2026-10-12', incluir_posteriores: true })
    expect(wrapper.findAll('th').map((header) => header.text())).toEqual([
      'Fecha', 'Horas', 'Docente ausente', 'ID del grupo', 'Aula', 'Tarea', '',
    ])
    expect(wrapper.get('tbody').text()).toContain('Ane')
    expect(wrapper.get('tbody').text()).toContain('2026-10-12')
    expect(wrapper.get('tbody').text()).toContain('Ejercicios')
    expect(wrapper.text()).not.toContain('Creator hidden')
    await wrapper.findAll('a.page-link').find((link) => link.text() === 'Siguiente')!.trigger('click')
    await flushPromises()
    expect(list).toHaveBeenLastCalledWith({ page: 2, per_page: 50, fecha: '2026-10-12', incluir_posteriores: true })
    expect(router.currentRoute.value.query.page).toBe('2')
    expect(wrapper.get('tbody').text()).toContain('B2')
    wrapper.unmount()
  })

  it('separa las ausencias de hoy, cubiertas y próximas en la página actual', async () => {
    const covered: AbsenceListItem = {
      ...absence, id: 'covered', aula: 'Cubierta',
      covers: [
        {
          id: 'cover-1', user_id: 3, fecha: '2026-10-12', hora: '08:00-09:00',
          user: { id: 3, name: 'Iker' },
          pivot: { absence_id: 'covered', cover_id: 'cover-1', created_at: '' },
        },
        {
          id: 'cover-2', user_id: 4, fecha: '2026-10-12', hora: '08:00-09:00',
          user: { id: 4, name: 'Maite' },
          pivot: { absence_id: 'covered', cover_id: 'cover-2', created_at: '' },
        },
      ],
    }
    const upcoming = { ...absence, id: 'upcoming', fecha: '2026-10-13', aula: 'Futura', covers: covered.covers }
    const previous = { ...absence, id: 'previous', fecha: '2026-10-11', aula: 'Anterior' }
    vi.spyOn(generatedApi.api, 'listAbsences')
      .mockResolvedValueOnce(page([absence, covered, upcoming, previous]))
      .mockResolvedValueOnce(page([{ ...upcoming, id: 'upcoming-2', aula: 'Página dos' }], 2))
    const { wrapper } = await mountAbsences()
    await flushPromises()

    const sections = wrapper.findAll('.accordion-button')
    expect(sections.map((button) => button.attributes('aria-expanded'))).toEqual(['false', 'false'])
    expect(wrapper.get('#covered-absences').classes()).not.toContain('show')
    expect(wrapper.get('#upcoming-absences').classes()).not.toContain('show')
    const tables = wrapper.findAll('table')
    expect(tables[0]!.text()).toContain('A1')
    expect(tables[0]!.text()).not.toContain('Cubierta')
    expect(tables[0]!.text()).not.toContain('Futura')
    expect(wrapper.findAll('table').map((table) => table.text()).join(' ')).not.toContain('2026-10-11')
    expect(tables[0]!.find('button').text()).toBe('Cubrir ausencia')

    await sections[0]!.trigger('click')
    expect(sections[0]!.attributes('aria-expanded')).toBe('true')
    expect(wrapper.get('#covered-absences').classes()).toContain('show')
    expect(wrapper.get('#covered-absences table').text()).toContain('Cubierta')
    expect(wrapper.get('#covered-absences table').text()).toContain('Iker, Maite')
    expect(wrapper.get('#covered-absences table').find('button').exists()).toBe(false)

    await sections[1]!.trigger('click')
    expect(sections[0]!.attributes('aria-expanded')).toBe('false')
    expect(sections[1]!.attributes('aria-expanded')).toBe('true')
    expect(wrapper.get('#upcoming-absences table').text()).toContain('Futura')
    expect(wrapper.get('#upcoming-absences table').find('button').exists()).toBe(false)
    await sections[1]!.trigger('click')
    expect(sections[1]!.attributes('aria-expanded')).toBe('false')
    await wrapper.findAll('a.page-link').find((link) => link.text() === 'Siguiente')!.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('No hay ausencias pendientes de hoy en esta página.')
    await wrapper.findAll('.accordion-button')[1]!.trigger('click')
    expect(wrapper.get('#upcoming-absences table').text()).toContain('Página dos')
    expect(wrapper.get('#upcoming-absences table').text()).not.toContain('Futura')
    wrapper.unmount()
  })

  it('confirma los datos, crea la guardia con la hora de la ausencia y actualiza el listado', async () => {
    const cover: Cover = { id: 'cover-1', user_id: 8, fecha: absence.fecha, hora: absence.horas }
    const covered: AbsenceListItem = {
      ...absence,
      covers: [{ ...cover, user: { id: 8, name: 'Iker' }, pivot: { absence_id: absence.id, cover_id: cover.id, created_at: '' } }],
    }
    const list = vi.spyOn(generatedApi.api, 'listAbsences')
      .mockResolvedValueOnce(page([{ ...absence, id: 'other-absence', horas: '1-2' }, absence]))
      .mockResolvedValueOnce(page([covered]))
    const create = vi.spyOn(generatedApi.api, 'createCover').mockResolvedValue(response(cover))
    const attach = vi.spyOn(generatedApi.api, 'attachCoverToAbsence')
      .mockResolvedValue(response({ absence_id: absence.id, cover_id: cover.id, created_at: '' }))
    const { wrapper, pinia } = await mountAbsences()
    useAuthStore(pinia).user = { id: 8, name: 'Iker', roles: [], permissions: [] }
    await flushPromises()
    await wrapper.findAll('tbody button')[1]!.trigger('click')
    const dialog = wrapper.get('[role="dialog"]')
    expect(dialog.get('h2').text()).toBe('¿Vas a cubrir la ausencia?')
    for (const value of ['2026-10-12', '2-3', 'Ane', '2º DAW', 'A1', 'Ejercicios', 'Iker']) {
      expect(dialog.text()).toContain(value)
    }
    expect(create).not.toHaveBeenCalled()
    await dialog.get('form').trigger('submit')
    await flushPromises()
    expect(create).toHaveBeenCalledExactlyOnceWith({ user_id: 8, fecha: '2026-10-12', hora: '2-3' })
    expect(attach).toHaveBeenCalledExactlyOnceWith(absence.id, cover.id)
    expect(create.mock.invocationCallOrder[0]).toBeLessThan(attach.mock.invocationCallOrder[0]!)
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(wrapper.get('.alert-success').text()).toContain('Guardia registrada.')
    expect(list).toHaveBeenCalledTimes(2)
    await wrapper.findAll('.accordion-button')[0]!.trigger('click')
    expect(wrapper.get('#covered-absences').text()).toContain('Iker')
    wrapper.unmount()
  })

  it('permite cancelar y evita guardar sin usuario identificado', async () => {
    vi.spyOn(generatedApi.api, 'listAbsences').mockResolvedValue(page([absence]))
    const create = vi.spyOn(generatedApi.api, 'createCover')
    const { wrapper } = await mountAbsences()
    await flushPromises()
    await wrapper.get('tbody button').trigger('click')
    expect(wrapper.get('[role="dialog"] [role="alert"]').text()).toContain('No se ha podido identificar al usuario')
    expect(wrapper.get('[role="dialog"] button[type="submit"]').attributes('disabled')).toBeDefined()
    await wrapper.get('[role="dialog"] form').trigger('submit')
    expect(create).not.toHaveBeenCalled()
    await wrapper.get('[role="dialog"] .modal-footer button[type="button"]').trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('muestra un docente desconocido en la tabla y en la confirmación', async () => {
    const unknown = { ...absence, user_ausente: null, absent_user: null }
    vi.spyOn(generatedApi.api, 'listAbsences').mockResolvedValue(page([unknown]))
    const { wrapper } = await mountAbsences()
    await flushPromises()
    expect(wrapper.get('tbody').text()).toContain('Docente desconocido')
    await wrapper.get('tbody button').trigger('click')
    expect(wrapper.get('[role="dialog"]').text()).toContain('Docente desconocido')
    wrapper.unmount()
  })

  it('reintenta la asociación sin recrear la guardia incluso tras cerrar el modal', async () => {
    vi.spyOn(generatedApi.api, 'listAbsences').mockResolvedValue(page([absence]))
    const cover: Cover = { id: 'cover-1', user_id: 8, fecha: absence.fecha, hora: absence.horas }
    const create = vi.spyOn(generatedApi.api, 'createCover').mockResolvedValue(response(cover))
    const attach = vi.spyOn(generatedApi.api, 'attachCoverToAbsence')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(response({ absence_id: absence.id, cover_id: cover.id, created_at: '' }))
    const { wrapper, pinia } = await mountAbsences()
    useAuthStore(pinia).user = { id: 8, name: 'Iker', roles: [], permissions: [] }
    await flushPromises()
    await wrapper.get('tbody button').trigger('click')
    await wrapper.get('[role="dialog"] form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[role="dialog"] [role="alert"]').text()).toContain('no se pudo asociar')
    expect(wrapper.find('.alert-success').exists()).toBe(false)
    await wrapper.get('[role="dialog"] .btn-close').trigger('click')
    await wrapper.get('tbody button').trigger('click')
    expect(wrapper.get('[role="dialog"] [role="alert"]').text()).toContain('no se pudo asociar')
    await wrapper.get('[role="dialog"] form').trigger('submit')
    await flushPromises()
    expect(create).toHaveBeenCalledOnce()
    expect(attach).toHaveBeenCalledTimes(2)
    expect(wrapper.get('.alert-success').text()).toContain('Guardia registrada.')
    wrapper.unmount()
  })

  it('muestra errores de creación y bloquea envíos y cierre durante el guardado', async () => {
    vi.spyOn(generatedApi.api, 'listAbsences').mockResolvedValue(page([absence]))
    let rejectCreate!: (reason: Error) => void
    const create = vi.spyOn(generatedApi.api, 'createCover')
      .mockImplementationOnce(() => new Promise((_resolve, reject) => { rejectCreate = reject }))
      .mockRejectedValueOnce(new Error('offline'))
    const attach = vi.spyOn(generatedApi.api, 'attachCoverToAbsence')
    const { wrapper, pinia } = await mountAbsences()
    useAuthStore(pinia).user = { id: 8, name: 'Iker', roles: [], permissions: [] }
    await flushPromises()
    await wrapper.get('tbody button').trigger('click')
    await wrapper.get('[role="dialog"] form').trigger('submit')
    await wrapper.get('[role="dialog"] form').trigger('submit')
    await wrapper.get('[role="dialog"]').trigger('keydown.esc')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
    expect(wrapper.get('[role="dialog"] .btn-close').attributes('disabled')).toBeDefined()
    expect(create).toHaveBeenCalledOnce()
    rejectCreate(new Error('offline'))
    await flushPromises()
    expect(wrapper.get('[role="dialog"] [role="alert"]').text()).toContain('No se pudo registrar la guardia')
    await wrapper.get('[role="dialog"] form').trigger('submit')
    await flushPromises()
    expect(create).toHaveBeenCalledTimes(2)
    expect(attach).not.toHaveBeenCalled()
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
    expect(wrapper.text()).toContain('No hay ausencias pendientes de hoy en esta página.')
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('h1').text()).toBe('Zaintzak')
    expect(wrapper.text()).toContain('Ez dago gaurko absentzia artatugaberik orri honetan.')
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
