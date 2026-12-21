import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { VueDatePicker } from '@vuepic/vue-datepicker'
import { eu } from 'date-fns/locale'
import CreateAbsence from '@/views/absences/CreateEditAbsence.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { useAuthStore } from '@/stores/auth'
import type { Absence, AccessUser, GroupListItem, Pagination } from '@/types/api'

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

const user: AccessUser = { id: 1, name: 'Ane', roles: [], permissions: [], direct_permissions: [] }
const other: AccessUser = { ...user, id: 2, name: 'Iker' }
const group: GroupListItem = {
  id: 'group-1', nombre: 'DAW 1', cycle_id: 'cycle-1', course_id: 'course-1',
  modelo_linguistico: 3, cycle: { id: 'cycle-1', nombre: 'DAW' },
  course: { id: 'course-1', nombre: 'Primero' },
}
const absence: Absence = {
  id: 'absence-1', user_ausente: 2, created_by: 1, fecha: '2026-10-12',
  horas: '11:00-11:30', group_id: group.id, aula: 'A1', tarea: 'Ejercicios',
}

function mockOptions() {
  const users = vi.spyOn(generatedApi.api, 'listUsers')
    .mockResolvedValueOnce(page([user], 1, 2))
    .mockResolvedValueOnce(page([other], 2, 2))
  const groups = vi.spyOn(generatedApi.api, 'listGroups')
    .mockResolvedValueOnce(page([group], 1, 2))
    .mockResolvedValueOnce(page([{ ...group, id: 'group-2', nombre: 'DAW 2' }], 2, 2))
  return { users, groups }
}

async function mountView() {
  const pinia = createPinia()
  setActivePinia(pinia)
  useAuthStore().user = { id: user.id, name: user.name, roles: [], permissions: [] }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/absences', name: 'absences', component: { template: '<div />' } },
      { path: '/absences/create', name: 'createAbsence', component: CreateAbsence },
    ],
  })
  await router.push('/absences/create?page=2')
  await router.isReady()
  return { router, wrapper: mount(CreateAbsence, { global: { plugins: [pinia, router] } }) }
}

async function fillForm(wrapper: Awaited<ReturnType<typeof mountView>>['wrapper']) {
  await wrapper.get('#absence-user').setValue('2')
  await wrapper.get('#absence-date').setValue('2026/10/12')
  await wrapper.get('#absence-date').trigger('keydown.enter')
  await wrapper.get('#absence-hours input[value="11:00-11:30"]').setValue(true)
  await wrapper.get('#absence-group').setValue('group-1')
  await wrapper.get('#absence-classroom').setValue(' A1 ')
  await wrapper.get('#absence-task').setValue(' Ejercicios ')
}

describe('crear guardia', () => {
  beforeEach(() => { useLanguage().setLanguage('es') })
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); useLanguage().setLanguage('es') })

  it('muestra y guarda la fecha local de hoy por defecto', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 23, 0, 30))
    mockOptions()
    const create = vi.spyOn(generatedApi.api, 'createAbsence').mockResolvedValue(response(absence))
    const { wrapper } = await mountView()
    await flushPromises()
    expect((wrapper.get('#absence-date').element as HTMLInputElement).value).toBe('2026/12/23')
    await wrapper.get('#absence-hours input[value="11:00-11:30"]').setValue(true)
    await wrapper.get('#absence-group').setValue('group-1')
    await wrapper.get('#absence-classroom').setValue('A1')
    await wrapper.get('#absence-task').setValue('Ejercicios')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(create).toHaveBeenCalledExactlyOnceWith({
      user_ausente: 1, created_by: 1, fecha: '2026-12-23', horas: '11:00-11:30',
      group_id: 'group-1', aula: 'A1', tarea: 'Ejercicios',
    })
    wrapper.unmount()
  })

  it('carga todas las opciones, selecciona el usuario actual y crea la guardia', async () => {
    const { users, groups } = mockOptions()
    const create = vi.spyOn(generatedApi.api, 'createAbsence').mockResolvedValue(response(absence))
    const { wrapper, router } = await mountView()
    await flushPromises()
    expect(users).toHaveBeenNthCalledWith(2, { page: 2, per_page: 200 })
    expect(groups).toHaveBeenNthCalledWith(2, { page: 2, per_page: 200 })
    expect(wrapper.get('#absence-user').findAll('option').map((option) => option.text())).toEqual([
      'Selecciona una opción', 'Ane', 'Iker',
    ])
    expect((wrapper.get('#absence-user').element as HTMLSelectElement).value).toBe('1')
    expect(wrapper.get('#absence-group').text()).toContain('DAW 2')
    const columns = wrapper.get('#absence-hours').findAll('.col-6')
    expect(columns.map((column) => column.findAll('label').map((label) => label.text()))).toEqual([
      ['08:00-09:00', '09:00-10:00', '10:00-11:00', '11:00-11:30', '11:30-12:30', '12:30-13:30', '13:30-14:30'],
      ['14:30-15:30', '15:30-16:30', '16:30-17:30', '17:30-18:00', '18:00-19:00', '19:00-20:00', '20:00-21:00'],
    ])
    expect(wrapper.find('[name="created_by"]').exists()).toBe(false)
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    await fillForm(wrapper)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(create).toHaveBeenCalledExactlyOnceWith({
      user_ausente: 2, created_by: 1, fecha: '2026-10-12', horas: '11:00-11:30',
      group_id: 'group-1', aula: 'A1', tarea: 'Ejercicios',
    })
    expect(router.currentRoute.value.name).toBe('absences')
    expect(router.currentRoute.value.query.page).toBe('2')
    wrapper.unmount()
  })

  it('crea una guardia por hora y reintenta solo las pendientes tras un error', async () => {
    mockOptions()
    const create = vi.spyOn(generatedApi.api, 'createAbsence')
      .mockResolvedValueOnce(response(absence))
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(response(absence))
    const { wrapper, router } = await mountView()
    await flushPromises()
    await fillForm(wrapper)
    await wrapper.get('#absence-hours input[value="17:30-18:00"]').setValue(true)
    await wrapper.get('#absence-hours input[value="20:00-21:00"]').setValue(true)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(create.mock.calls.map(([payload]) => payload.horas)).toEqual(['11:00-11:30', '17:30-18:00'])
    expect(wrapper.get('[role="alert"]').text()).toContain('Algunas guardias se han creado.')
    expect((wrapper.get('#absence-hours input[value="11:00-11:30"]').element as HTMLInputElement).checked).toBe(false)
    expect((wrapper.get('#absence-hours input[value="17:30-18:00"]').element as HTMLInputElement).checked).toBe(true)
    expect((wrapper.get('#absence-hours input[value="20:00-21:00"]').element as HTMLInputElement).checked).toBe(true)
    expect(router.currentRoute.value.name).toBe('createAbsence')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(create.mock.calls.map(([payload]) => payload.horas)).toEqual([
      '11:00-11:30', '17:30-18:00', '17:30-18:00', '20:00-21:00',
    ])
    expect(router.currentRoute.value.name).toBe('absences')
    wrapper.unmount()
  })

  it('exige al menos una franja seleccionada', async () => {
    mockOptions()
    const create = vi.spyOn(generatedApi.api, 'createAbsence')
    const { wrapper } = await mountView()
    await flushPromises()
    await fillForm(wrapper)
    await wrapper.get('#absence-hours input[value="11:00-11:30"]').setValue(false)
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    await wrapper.get('form').trigger('submit')
    expect(create).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('sigue exigiendo docente para una ausencia prevista', async () => {
    mockOptions()
    const create = vi.spyOn(generatedApi.api, 'createAbsence')
    const { wrapper } = await mountView()
    await flushPromises()
    await fillForm(wrapper)
    await wrapper.get('#absence-user').setValue('')
    expect(wrapper.get('#absence-user').attributes('required')).toBeDefined()
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    await wrapper.get('form').trigger('submit')
    expect(create).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('localiza el calendario y exige una fecha después de borrar la selección', async () => {
    mockOptions()
    const create = vi.spyOn(generatedApi.api, 'createAbsence')
    const { wrapper } = await mountView()
    await flushPromises()
    await fillForm(wrapper)
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeUndefined()
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.getComponent(VueDatePicker).props('locale')).toBe(eu)
    wrapper.getComponent(VueDatePicker).vm.$emit('update:modelValue', null)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    await wrapper.get('form').trigger('submit')
    expect(create).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('informa de errores de carga y permite volver a intentarlo', async () => {
    vi.spyOn(generatedApi.api, 'listUsers')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(page([user]))
    vi.spyOn(generatedApi.api, 'listGroups').mockResolvedValue(page([group]))
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar los usuarios y grupos.')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect((wrapper.get('#absence-user').element as HTMLSelectElement).value).toBe('1')
    wrapper.unmount()
  })

  it('envía el parámetro de página mediante el cliente generado de usuarios', async () => {
    const request = vi.spyOn(generatedApi.instance, 'request')
      .mockResolvedValueOnce(page([user], 1, 2))
      .mockResolvedValueOnce(page([group], 1, 2))
      .mockResolvedValueOnce(page([other], 2, 2))
      .mockResolvedValueOnce(page([], 2, 2))
    const { wrapper } = await mountView()
    await flushPromises()
    const userRequests = request.mock.calls.map(([config]) => config)
      .filter((config) => config.url === '/api/users')
    expect(userRequests.map((config) => config.params)).toEqual([
      { page: 1, per_page: 200 }, { page: 2, per_page: 200 },
    ])
    expect(wrapper.get('#absence-user').text()).toContain('Iker')
    wrapper.unmount()
  })

  it('impide guardar campos vacíos y permite reintentar un error de creación', async () => {
    mockOptions()
    const create = vi.spyOn(generatedApi.api, 'createAbsence')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(response(absence))
    const { wrapper, router } = await mountView()
    await flushPromises()
    await wrapper.get('form').trigger('submit')
    expect(create).not.toHaveBeenCalled()
    await fillForm(wrapper)
    await wrapper.get('#absence-task').setValue('   ')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    await wrapper.get('#absence-task').setValue('Ejercicios')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo crear la guardia.')
    expect(router.currentRoute.value.name).toBe('createAbsence')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(create).toHaveBeenCalledTimes(2)
    expect(router.currentRoute.value.name).toBe('absences')
    wrapper.unmount()
  })

  it('evita crear duplicados mientras se está guardando', async () => {
    mockOptions()
    let finish!: (value: AxiosResponse<Absence>) => void
    const create = vi.spyOn(generatedApi.api, 'createAbsence')
      .mockImplementationOnce(() => new Promise((resolve) => { finish = resolve }))
    const { wrapper } = await mountView()
    await flushPromises()
    await fillForm(wrapper)
    await wrapper.get('form').trigger('submit')
    await wrapper.get('form').trigger('submit')
    expect(create).toHaveBeenCalledOnce()
    finish(response(absence))
    await flushPromises()
    wrapper.unmount()
  })

  it('no vuelve a crear si falla la navegación tras guardar', async () => {
    mockOptions()
    const create = vi.spyOn(generatedApi.api, 'createAbsence').mockResolvedValue(response(absence))
    const { wrapper, router } = await mountView()
    router.beforeEach((to) => to.name === 'absences' ? false : true)
    await flushPromises()
    await fillForm(wrapper)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(create).toHaveBeenCalledOnce()
    expect(wrapper.find('form').exists()).toBe(false)
    expect(wrapper.get('[role="alert"]').text()).toContain('La guardia se ha creado')
    wrapper.unmount()
  })
})
