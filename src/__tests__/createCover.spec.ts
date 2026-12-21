import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { format } from 'date-fns'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import CreateCover from '@/views/absences/createCover.vue'
import ListAbsences from '@/views/absences/ListAbsences.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { useAuthStore } from '@/stores/auth'
import { ABSENCE_HOURS } from '@/types/absenceHours'
import type { Absence, AbsenceListItem, AccessUser, Cover, GroupListItem, Pagination } from '@/types/api'

function response<T>(data: T): AxiosResponse<T> {
  return { data, status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() } }
}

function page<T>(items: T[], currentPage = 1, lastPage = 1): AxiosResponse<Pagination & { data: T[] }> {
  return response({
    data: items, current_page: currentPage, last_page: lastPage, per_page: 200, total: items.length,
    from: items.length ? 1 : null, to: items.length || null, path: '/api',
    first_page_url: '', last_page_url: '', next_page_url: null, prev_page_url: null, links: [],
  })
}

const user: AccessUser = { id: 1, name: 'Ane', roles: [], permissions: [], direct_permissions: [] }
const group: GroupListItem = {
  id: 'group-1', nombre: 'DAW 1', cycle_id: 'cycle-1', course_id: 'course-1',
  modelo_linguistico: 3, cycle: { id: 'cycle-1', nombre: 'DAW' },
  course: { id: 'course-1', nombre: 'Primero' },
}
const absence: AbsenceListItem = {
  id: 'absence-1', user_ausente: 1, created_by: 1, fecha: '2026-10-12',
  horas: '08:00-09:00', group_id: group.id, aula: 'A1', tarea: 'Ejercicios',
  absent_user: { id: 1, name: 'Ane' }, creator: { id: 1, name: 'Ane' },
  group: { id: group.id, nombre: group.nombre },
  covers: [],
}
const cover: Cover = { id: 'cover-1', user_id: 1, fecha: '2026-10-12', hora: '08:00-09:00' }

async function mountView(list = false) {
  const pinia = createPinia()
  setActivePinia(pinia)
  useAuthStore().user = { id: 1, name: 'Ane', roles: [], permissions: [] }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/absences', name: 'absences', component: ListAbsences }],
  })
  await router.push('/absences')
  await router.isReady()
  const options = { global: { plugins: [pinia, router] } }
  return list ? mount(ListAbsences, options) : mount(CreateCover, options)
}

describe('registrar guardia', () => {
  beforeEach(() => useLanguage().setLanguage('es'))
  afterEach(() => { vi.restoreAllMocks(); useLanguage().setLanguage('es') })

  it('ofrece todas las horas y guarda una guardia sin incidencias', async () => {
    const create = vi.spyOn(generatedApi.api, 'createCover').mockResolvedValue(response(cover))
    const wrapper = await mountView()
    expect(wrapper.get('#cover-hour').findAll('option').slice(1).map((option) => option.text())).toEqual(ABSENCE_HOURS.flat())
    await wrapper.get('#cover-hour').setValue('08:00-09:00')
    await wrapper.get('#cover-type').setValue('0')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(create).toHaveBeenCalledExactlyOnceWith({ user_id: 1, fecha: format(new Date(), 'yyyy-MM-dd'), hora: '08:00-09:00' })
    expect(wrapper.emitted('saved')).toHaveLength(1)
  })

  it('guarda las observaciones y rechaza texto vacío', async () => {
    const create = vi.spyOn(generatedApi.api, 'createCover').mockResolvedValue(response(cover))
    const wrapper = await mountView()
    await wrapper.get('#cover-hour').setValue('08:00-09:00')
    await wrapper.get('#cover-type').setValue('3')
    await wrapper.get('#cover-observations').setValue('  ')
    await wrapper.get('form').trigger('submit')
    expect(create).not.toHaveBeenCalled()
    await wrapper.get('#cover-observations').setValue(' Incidencia ')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(create).toHaveBeenCalledExactlyOnceWith({
      user_id: 1, fecha: format(new Date(), 'yyyy-MM-dd'), hora: '08:00-09:00', observaciones: 'Incidencia',
    })
  })

  it('carga todas las ausencias de hoy y reintenta la relación sin recrear la guardia', async () => {
    const list = vi.spyOn(generatedApi.api, 'listAbsences')
      .mockResolvedValueOnce(page([], 1, 2))
      .mockResolvedValueOnce(page([{ ...absence, fecha: format(new Date(), 'yyyy-MM-dd') }], 2, 2))
    const create = vi.spyOn(generatedApi.api, 'createCover').mockResolvedValue(response(cover))
    const attach = vi.spyOn(generatedApi.api, 'attachCoverToAbsence')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(response({ absence_id: absence.id, cover_id: cover.id, created_at: '' }))
    const wrapper = await mountView()
    await wrapper.get('#cover-hour').setValue('08:00-09:00')
    await wrapper.get('#cover-type').setValue('1')
    await flushPromises()
    expect(list).toHaveBeenNthCalledWith(2, { page: 2, per_page: 200, fecha: format(new Date(), 'yyyy-MM-dd') })
    await wrapper.get('#cover-absence').setValue(absence.id)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('registro está incompleto')
    expect(wrapper.get('#cover-type').element.closest('fieldset')?.disabled).toBe(true)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(create).toHaveBeenCalledOnce()
    expect(attach).toHaveBeenCalledTimes(2)
    expect(attach).toHaveBeenLastCalledWith(absence.id, cover.id)
    expect(create.mock.invocationCallOrder[0]).toBeLessThan(attach.mock.invocationCallOrder[0]!)
    expect(wrapper.emitted('saved')).toHaveLength(1)
  })

  it('permite reintentar la carga de ausencias previstas', async () => {
    vi.spyOn(generatedApi.api, 'listAbsences')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(page([{ ...absence, fecha: format(new Date(), 'yyyy-MM-dd') }]))
    const wrapper = await mountView()
    await wrapper.get('#cover-type').setValue('1')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(wrapper.get('#cover-absence').text()).toContain('Ane')
  })

  it('solo ofrece ausencias de hoy sin cubrir e incluye la fecha y la tarea', async () => {
    const today = format(new Date(), 'yyyy-MM-dd')
    const todayAbsence = { ...absence, fecha: today }
    const covered = {
      ...todayAbsence, id: 'covered',
      covers: [{ ...cover, user: { id: 1, name: 'Ane' }, pivot: { absence_id: 'covered', cover_id: cover.id, created_at: '' } }],
    }
    vi.spyOn(generatedApi.api, 'listAbsences')
      .mockResolvedValueOnce(page([covered], 1, 2))
      .mockResolvedValueOnce(page([
        todayAbsence,
        { ...todayAbsence, id: 'unknown-teacher', user_ausente: null, absent_user: null },
        { ...absence, id: 'other-day', fecha: '1900-01-01' },
      ], 2, 2))
    const wrapper = await mountView()
    await wrapper.get('#cover-hour').setValue('08:00-09:00')
    await wrapper.get('#cover-type').setValue('1')
    await flushPromises()
    const options = wrapper.get('#cover-absence').findAll('option')
    expect(options).toHaveLength(3)
    expect(options[1]!.attributes('value')).toBe(absence.id)
    expect(options[1]!.text()).toContain(today)
    expect(options[1]!.text()).toContain('Ejercicios')
    expect(options[2]!.text()).toContain('Docente desconocido')
    wrapper.unmount()
  })

  it('muestra el estado vacío si todas las ausencias de hoy están cubiertas', async () => {
    const covered = {
      ...absence, fecha: format(new Date(), 'yyyy-MM-dd'),
      covers: [{ ...cover, user: { id: 1, name: 'Ane' }, pivot: { absence_id: absence.id, cover_id: cover.id, created_at: '' } }],
    }
    vi.spyOn(generatedApi.api, 'listAbsences').mockResolvedValue(page([covered]))
    const wrapper = await mountView()
    await wrapper.get('#cover-type').setValue('1')
    await flushPromises()
    expect(wrapper.text()).toContain('No hay ausencias sin cubrir para hoy.')
    expect(wrapper.find('#cover-absence').exists()).toBe(false)
    wrapper.unmount()
  })

  it('crea la ausencia no prevista con la hora elegida y reintenta sin duplicarla', async () => {
    vi.spyOn(generatedApi.api, 'listUsers').mockResolvedValue(page([user]))
    vi.spyOn(generatedApi.api, 'listGroups').mockResolvedValue(page([group]))
    const createAbsence = vi.spyOn(generatedApi.api, 'createAbsence').mockResolvedValue(response(absence as Absence))
    const create = vi.spyOn(generatedApi.api, 'createCover')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(response(cover))
    const attach = vi.spyOn(generatedApi.api, 'attachCoverToAbsence')
      .mockResolvedValue(response({ absence_id: absence.id, cover_id: cover.id, created_at: '' }))
    const wrapper = await mountView()
    await wrapper.get('#cover-hour').setValue('08:00-09:00')
    await wrapper.get('#cover-type').setValue('2')
    await flushPromises()
    expect(wrapper.find('#absence-hours').exists()).toBe(false)
    expect(wrapper.text()).toContain('08:00-09:00')
    await wrapper.get('#absence-date').setValue('2026/10/12')
    await wrapper.get('#absence-date').trigger('keydown.enter')
    await wrapper.get('#absence-group').setValue(group.id)
    await wrapper.get('#absence-user').setValue('1')
    await wrapper.get('#absence-classroom').setValue('A1')
    await wrapper.get('#absence-task').setValue('Ejercicios')
    await wrapper.get('#cover-hour').setValue('09:00-10:00')
    expect((wrapper.get('#absence-classroom').element as HTMLInputElement).value).toBe('A1')
    await wrapper.get('#cover-hour').setValue('08:00-09:00')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(createAbsence).toHaveBeenCalledExactlyOnceWith({
      user_ausente: 1, created_by: 1, fecha: '2026-10-12', horas: '08:00-09:00',
      group_id: group.id, aula: 'A1', tarea: 'Ejercicios',
    })
    expect(wrapper.get('[role="alert"]').text()).toContain('registro está incompleto')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(createAbsence).toHaveBeenCalledOnce()
    expect(create).toHaveBeenLastCalledWith({ user_id: 1, fecha: '2026-10-12', hora: '08:00-09:00' })
    expect(attach).toHaveBeenCalledExactlyOnceWith(absence.id, cover.id)
    expect(wrapper.emitted('saved')).toHaveLength(1)
  })

  it('permite crear y asociar una ausencia no prevista sin docente conocido', async () => {
    vi.spyOn(generatedApi.api, 'listUsers').mockResolvedValue(page([user]))
    vi.spyOn(generatedApi.api, 'listGroups').mockResolvedValue(page([group]))
    const createAbsence = vi.spyOn(generatedApi.api, 'createAbsence')
      .mockResolvedValue(response({ ...absence, user_ausente: null }))
    const create = vi.spyOn(generatedApi.api, 'createCover').mockResolvedValue(response(cover))
    const attach = vi.spyOn(generatedApi.api, 'attachCoverToAbsence')
      .mockResolvedValue(response({ absence_id: absence.id, cover_id: cover.id, created_at: '' }))
    const wrapper = await mountView()
    await wrapper.get('#cover-hour').setValue('08:00-09:00')
    await wrapper.get('#cover-type').setValue('2')
    await flushPromises()
    const select = wrapper.get('#absence-user')
    expect(select.attributes('required')).toBeUndefined()
    expect((select.element as HTMLSelectElement).selectedIndex).toBe(0)
    await select.setValue('1')
    await select.setValue((select.get('option').element as HTMLOptionElement).value)
    await wrapper.get('#absence-date').setValue('2026/10/12')
    await wrapper.get('#absence-date').trigger('keydown.enter')
    await wrapper.get('#absence-group').setValue(group.id)
    await wrapper.get('#absence-classroom').setValue('A1')
    await wrapper.get('#absence-task').setValue('Ejercicios')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(createAbsence).toHaveBeenCalledExactlyOnceWith({
      user_ausente: null, created_by: 1, fecha: '2026-10-12', horas: '08:00-09:00',
      group_id: group.id, aula: 'A1', tarea: 'Ejercicios',
    })
    expect(create).toHaveBeenCalledOnce()
    expect(attach).toHaveBeenCalledExactlyOnceWith(absence.id, cover.id)
    expect(wrapper.emitted('saved')).toHaveLength(1)
    wrapper.unmount()
  })

  it('abre el formulario de guardia desde el listado', async () => {
    vi.spyOn(generatedApi.api, 'listAbsences').mockResolvedValue(page([]))
    const wrapper = await mountView(true)
    await flushPromises()
    await wrapper.findAll('button').find((button) => button.text() === 'Registrar guardia')!.trigger('click')
    expect(wrapper.get('[role="dialog"] #cover-create-title').text()).toBe('Registrar guardia')
    await wrapper.get('[role="dialog"] .btn-close').trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })
})
