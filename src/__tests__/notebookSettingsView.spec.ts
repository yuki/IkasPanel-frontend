import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import SettingsView from '@/views/notebooks/settingsView.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { useNotebookStore } from '@/stores/notebook'
import type { NotebookListItem } from '@/types/api'

function response<T>(data: T): AxiosResponse<T> {
  return { data, status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() } }
}

const notebook: NotebookListItem = {
  id: 'one', group_id: 'group', module_id: 'module', user_id: 1, year_id: 2026,
  group: { id: 'group', nombre: 'Grupo' }, module: { id: 'module', nombre: 'Módulo', nombre_eus: 'Modulua', horas: 100 },
}

const calendar = {
  level: [
    '2026-09-04', '2026-09-14', '2026-09-15', '2026-09-21',
    '2026-09-22', '2026-09-28', '2026-09-29', '2026-10-01',
  ],
  noclass: ['2026-09-08', '2026-09-15', { inicio: '2026-09-10', fin: '2026-09-11' }],
}

async function mountView() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/notebooks/:id/settings', component: SettingsView }],
  })
  await router.push('/notebooks/one/settings')
  const wrapper = mount(SettingsView, { global: { plugins: [pinia, router] } })
  return { router, wrapper }
}

describe('configuración del cuaderno', () => {
  beforeEach(() => {
    vi.spyOn(generatedApi.api, 'showNotebookCalendar').mockResolvedValue(response(calendar))
  })

  afterEach(() => {
    useLanguage().setLanguage('es')
    vi.restoreAllMocks()
  })

  it('muestra la tabla y guarda las horas conservando las demás opciones', async () => {
    useLanguage().setLanguage('es')
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response({
      ...notebook, settings: { theme: 'blue', weeklyHours: { monday: 2, tuesday: 1, saturday: 3 } },
    }))
    const update = vi.spyOn(generatedApi.api, 'updateNotebook').mockResolvedValue(response(notebook))
    const { wrapper } = await mountView()
    await flushPromises()

    expect(wrapper.findAll('thead th').map((header) => header.text()))
      .toEqual(['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'])
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
    expect(wrapper.findAll('tbody td input')).toHaveLength(5)
    expect((wrapper.get('#notebook-hours-monday').element as HTMLInputElement).value).toBe('2')
    expect((wrapper.get('#notebook-hours-friday').element as HTMLInputElement).value).toBe('0')
    await wrapper.get('#notebook-hours-monday').setValue('2.5')
    await wrapper.get('#notebook-hours-friday').setValue('4')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(generatedApi.api.showNotebookCalendar).toHaveBeenCalledExactlyOnceWith('one')
    const classSessions = {
      E1: [
        { data: '2026-09-04', duration: 4 },
        { data: '2026-09-07', duration: 2.5 },
        { data: '2026-09-14', duration: 2.5 },
      ],
      E2: [{ data: '2026-09-18', duration: 4 }, { data: '2026-09-21', duration: 2.5 }],
      E3: [
        { data: '2026-09-22', duration: 1 },
        { data: '2026-09-25', duration: 4 },
        { data: '2026-09-28', duration: 2.5 },
      ],
      F1: '2026-09-29',
      F2: '2026-10-01',
    }
    expect(update).toHaveBeenCalledExactlyOnceWith('one', {
      settings: {
        theme: 'blue',
        weeklyHours: { monday: 2.5, tuesday: 1, wednesday: 0, thursday: 0, friday: 4, saturday: 3 },
        classSessions,
      },
    })
    expect(useNotebookStore().notebook?.settings).toEqual({
      theme: 'blue',
      weeklyHours: { monday: 2.5, tuesday: 1, wednesday: 0, thursday: 0, friday: 4, saturday: 3 },
      classSessions,
    })
    expect(wrapper.get('[role="status"]').text()).toContain('guardada')
    wrapper.unmount()
  })

  it('permite reintentar una carga fallida y no guarda valores inválidos', async () => {
    const show = vi.spyOn(generatedApi.api, 'showNotebook')
      .mockRejectedValueOnce(new Error('offline')).mockResolvedValue(response({ ...notebook, settings: null }))
    const update = vi.spyOn(generatedApi.api, 'updateNotebook')
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo cargar')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(show).toHaveBeenCalledTimes(2)
    await wrapper.get('#notebook-hours-monday').setValue('-1')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    await wrapper.get('form').trigger('submit')
    expect(update).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('informa de errores de guardado y de configuraciones incompatibles', async () => {
    const show = vi.spyOn(generatedApi.api, 'showNotebook')
      .mockResolvedValueOnce(response(notebook))
      .mockResolvedValueOnce(response({ ...notebook, settings: { weeklyHours: { monday: 'bad' } } }))
      .mockResolvedValueOnce(response({ ...notebook, id: 'two', settings: { weeklyHours: { monday: 3 } } }))
    vi.spyOn(generatedApi.api, 'updateNotebook').mockRejectedValue(new Error('offline'))
    const { router, wrapper } = await mountView()
    await flushPromises()
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo guardar')
    await router.push('/notebooks/two/settings')
    await flushPromises()
    expect(show).toHaveBeenLastCalledWith('two')
    expect(wrapper.get('[role="alert"]').text()).toContain('formato no válido')
    expect(wrapper.find('form').exists()).toBe(false)
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(show).toHaveBeenCalledTimes(3)
    expect((wrapper.get('#notebook-hours-monday').element as HTMLInputElement).value).toBe('3')
    wrapper.unmount()
  })

  it('no guarda si falla la carga del calendario o contiene fechas inválidas', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.mocked(generatedApi.api.showNotebookCalendar)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(response({ ...calendar, noclass: [{ inicio: '2026-09-11', fin: '2026-09-10' }] }))
      .mockResolvedValueOnce(response({ ...calendar, level: ['2026-02-30', ...calendar.level.slice(1)] }))
      .mockResolvedValueOnce(response({ ...calendar, level: calendar.level.slice(0, 7) }))
      .mockResolvedValueOnce(response({ ...calendar, level: [...calendar.level.slice(0, 7), 'invalid'] }))
    const update = vi.spyOn(generatedApi.api, 'updateNotebook')
    const { wrapper } = await mountView()
    await flushPromises()
    for (let attempt = 0; attempt < 5; attempt++) {
      await wrapper.get('form').trigger('submit')
      await flushPromises()
      expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo guardar')
      expect(update).not.toHaveBeenCalled()
    }
    wrapper.unmount()
  })

  it('no guarda el cuaderno anterior si se cambia de ruta mientras carga su calendario', async () => {
    let resolveCalendar!: (value: AxiosResponse<typeof calendar>) => void
    vi.mocked(generatedApi.api.showNotebookCalendar)
      .mockReturnValueOnce(new Promise((resolve) => { resolveCalendar = resolve }))
    vi.spyOn(generatedApi.api, 'showNotebook')
      .mockResolvedValueOnce(response(notebook))
      .mockResolvedValueOnce(response({ ...notebook, id: 'two' }))
    const update = vi.spyOn(generatedApi.api, 'updateNotebook')
    const { router, wrapper } = await mountView()
    await flushPromises()
    await wrapper.get('form').trigger('submit')
    await router.push('/notebooks/two/settings')
    await flushPromises()
    resolveCalendar(response(calendar))
    await flushPromises()
    expect(update).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('descarta respuestas de carga de un cuaderno anterior', async () => {
    let resolveFirst!: (value: AxiosResponse<NotebookListItem>) => void
    vi.spyOn(generatedApi.api, 'showNotebook')
      .mockReturnValueOnce(new Promise((resolve) => { resolveFirst = resolve }))
      .mockResolvedValueOnce(response({ ...notebook, id: 'two', settings: { weeklyHours: { monday: 5 } } }))
    const update = vi.spyOn(generatedApi.api, 'updateNotebook').mockResolvedValue(response(notebook))
    const { router, wrapper } = await mountView()
    await router.push('/notebooks/two/settings')
    await flushPromises()
    resolveFirst(response({ ...notebook, settings: { weeklyHours: { monday: 1 } } }))
    await flushPromises()
    expect(useNotebookStore().notebook?.id).toBe('two')
    expect((wrapper.get('#notebook-hours-monday').element as HTMLInputElement).value).toBe('5')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(update).toHaveBeenCalledWith('two', expect.objectContaining({
      settings: expect.objectContaining({ weeklyHours: expect.objectContaining({ monday: 5 }) }),
    }))
    wrapper.unmount()
  })
})
