import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import LessonDayView from '@/views/notebooks/lessondayView.vue'
import { confirmAttendanceNavigation } from '@/composables/useAttendanceAutosave'
import { ApiError, generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { getNotebookEvaluationKey } from '@/services/notebookEvaluation'
import type { NotebookLessonday, NotebookListItem } from '@/types/api'

function response<T>(data: T): AxiosResponse<T> {
  return { data, status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() } }
}

const notebook: NotebookListItem = {
  id: 'one', group_id: 'group', module_id: 'module', user_id: 1, year_id: 2026,
  group: { id: 'group', nombre: 'Grupo' },
  module: { id: 'module', nombre: 'Módulo', nombre_eus: 'Modulua', horas: 100 },
  settings: { classSessions: {
    E1: [{ data: '2026-09-07', duration: 2 }, { data: '2026-09-09', duration: 1.5 }],
    E2: [{ data: '2026-10-05', duration: 3 }],
    E3: [],
  } },
}

async function mountView() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      ...['e1', 'e2', 'e3'].map((evaluation) => ({
        path: `/notebooks/:id/${evaluation}/lessonday`,
        component: LessonDayView,
        props: { evaluacion: evaluation, apartado: 'lessonday' },
      })),
      { path: '/other', component: { template: '<div />' } },
    ],
  })
  router.beforeEach(() => confirmAttendanceNavigation())
  await router.push('/notebooks/one/e1/lessonday')
  const wrapper = mount({ template: '<RouterView />' }, { global: { plugins: [pinia, router] } })
  return { wrapper, router }
}

describe('actividades de impartición', () => {
  beforeEach(() => {
    vi.spyOn(generatedApi.api, 'listNotebookLessondays').mockResolvedValue(response([]))
  })
  afterEach(() => {
    vi.useRealTimers()
    useLanguage().setLanguage('es')
    vi.restoreAllMocks()
  })

  it('muestra las sesiones y permite editar campos independientes', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('Actividades de impartición · 1ª Evaluación')
    expect(generatedApi.api.listNotebookLessondays).toHaveBeenCalledWith('one', { evaluation: 'e1' })
    expect(wrapper.findAll('thead tr')[0]!.findAll('th').map((th) => th.text())).toEqual([
      'Fecha', 'Horas previstas', 'Unidades didácticas', 'Actividades previstas', 'Actividades realizadas', 'Observaciones',
    ])
    expect(wrapper.findAll('thead tr')[1]!.findAll('th').map((th) => th.text())).toEqual(['Bloque', 'Unidad', 'Nombre'])
    const rows = wrapper.findAll('tbody tr')
    expect(rows).toHaveLength(2)
    expect(rows[0]!.get('time').attributes('datetime')).toBe('2026-09-07')
    expect(rows[0]!.get('time').text()).toBe('07/09/2026')
    expect(rows[0]!.findAll('td')[0]!.text()).toBe('2 h')
    expect(rows[1]!.findAll('td')[0]!.text()).toBe('1.5 h')
    const inputs = rows[0]!.findAll('input')
    expect(inputs).toHaveLength(3)
    await inputs[0]!.setValue('1')
    await inputs[1]!.setValue('2')
    await inputs[2]!.setValue('Redes')
    const textareas = rows[0]!.findAll('textarea')
    expect(textareas).toHaveLength(3)
    await textareas[0]!.setValue('Ejercicios\nPrueba')
    await textareas[1]!.setValue('Práctica')
    await textareas[2]!.setValue('Observación')
    expect(rows[1]!.findAll('input').every((input) => (input.element as HTMLInputElement).value === '')).toBe(true)
    expect((textareas[0]!.element as HTMLTextAreaElement).value).toBe('Ejercicios\nPrueba')
    expect((textareas[2]!.element as HTMLTextAreaElement).value).toBe('Observación')
    useLanguage().setLanguage('eu')
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('Irakasteko Jarduerak · 1. Ebaluazioa')
    expect(wrapper.text()).toContain('Unitate didaktikoak')
    expect(rows[0]!.findAll('td')[0]!.text()).toBe('2 o')
    expect(rows[0]!.get('input').attributes('aria-label')).toContain('Blokea')
    wrapper.unmount()
  })

  it('carga los datos existentes y guarda cada fila tras 1,5 segundos de inactividad', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    const stored: NotebookLessonday = {
      notebook_id: 'one', evaluation: 'e1', date: '2026-09-07',
      lessonday: { block: 'Antiguo', extra: { kept: true } }, etag: '"v1"',
    }
    vi.mocked(generatedApi.api.listNotebookLessondays).mockResolvedValue(response([stored]))
    const put = vi.spyOn(generatedApi.api, 'putNotebookLessonday').mockImplementation(async (_id, evaluation, date, data) =>
      response({ notebook_id: 'one', evaluation, date, lessonday: data.lessonday, etag: '"v2"' }))
    const { wrapper } = await mountView()
    await flushPromises()
    vi.useFakeTimers()
    const rows = wrapper.findAll('tbody tr')
    expect((rows[0]!.get('input').element as HTMLInputElement).value).toBe('Antiguo')
    await rows[0]!.findAll('input')[0]!.setValue('Nuevo')
    await vi.advanceTimersByTimeAsync(1000)
    await rows[0]!.findAll('input')[1]!.setValue('2')
    await rows[0]!.findAll('textarea')[0]!.setValue('Ejercicios\nPrueba')
    await rows[0]!.findAll('textarea')[1]!.setValue('Práctica\nRepaso')
    await rows[1]!.findAll('input')[0]!.setValue('Otra')
    await vi.advanceTimersByTimeAsync(1499)
    expect(put).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(put).toHaveBeenCalledTimes(2)
    expect(put).toHaveBeenCalledWith('one', 'e1', '2026-09-07', { lessonday: {
      block: 'Nuevo', unit: '2', name: '', plannedActivities: 'Ejercicios\nPrueba', completedActivities: 'Práctica\nRepaso', observations: '',
      extra: { kept: true },
    } }, { headers: { 'If-Match': '"v1"' } })
    expect(put).toHaveBeenCalledWith('one', 'e1', '2026-09-09', { lessonday: {
      block: 'Otra', unit: '', name: '', plannedActivities: '', completedActivities: '', observations: '',
    } }, { headers: { 'If-None-Match': '*' } })
    const unload = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(unload)
    expect(unload.defaultPrevented).toBe(false)
    wrapper.unmount()
  })

  it('serializa las modificaciones durante el guardado y utiliza el ETag actualizado', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    let resolveFirst!: (result: AxiosResponse<NotebookLessonday>) => void
    const put = vi.spyOn(generatedApi.api, 'putNotebookLessonday')
      .mockReturnValueOnce(new Promise((resolve) => { resolveFirst = resolve }))
      .mockImplementationOnce(async (_id, evaluation, date, data) =>
        response({ notebook_id: 'one', evaluation, date, lessonday: data.lessonday, etag: '"v2"' }))
    const { wrapper } = await mountView()
    await flushPromises()
    vi.useFakeTimers()
    const input = wrapper.get('tbody input')
    await input.setValue('Primero')
    await vi.advanceTimersByTimeAsync(1500)
    await input.setValue('Segundo')
    await vi.advanceTimersByTimeAsync(1500)
    expect(put).toHaveBeenCalledTimes(1)
    await input.setValue('Tercero')
    resolveFirst(response({
      notebook_id: 'one', evaluation: 'e1', date: '2026-09-07',
      lessonday: put.mock.calls[0]![3].lessonday, etag: '"v1"',
    }))
    await vi.advanceTimersByTimeAsync(0)
    expect(put).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1499)
    expect(put).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(put).toHaveBeenCalledTimes(2)
    expect(put.mock.calls[1]![3].lessonday).toMatchObject({ block: 'Tercero' })
    expect(put.mock.calls[1]![4]).toEqual({ headers: { 'If-Match': '"v1"' } })
    wrapper.unmount()
  })

  it('conserva los cambios ante un conflicto hasta que se confirme la recarga', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    const put = vi.spyOn(generatedApi.api, 'putNotebookLessonday').mockRejectedValue(new ApiError(412, 'conflict'))
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { wrapper } = await mountView()
    await flushPromises()
    vi.useFakeTimers()
    await wrapper.get('tbody input').setValue('Local')
    await vi.advanceTimersByTimeAsync(1500)
    expect(wrapper.text()).toContain('la sesión ha cambiado en el servidor')
    await wrapper.get('tbody input').setValue('Local actualizado')
    await vi.advanceTimersByTimeAsync(1500)
    expect(put).toHaveBeenCalledTimes(1)
    expect((wrapper.get('tbody input').element as HTMLInputElement).value).toBe('Local actualizado')
    vi.mocked(generatedApi.api.listNotebookLessondays).mockResolvedValue(response([{
      notebook_id: 'one', evaluation: 'e1', date: '2026-09-07', lessonday: { block: 'Servidor' }, etag: '"server"',
    }]))
    await wrapper.get('tbody button').trigger('click')
    await vi.advanceTimersByTimeAsync(0)
    expect(confirm).toHaveBeenCalled()
    expect((wrapper.get('tbody input').element as HTMLInputElement).value).toBe('Servidor')
    wrapper.unmount()
  })

  it('permite reintentar un error de guardado sin perder la fila', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const put = vi.spyOn(generatedApi.api, 'putNotebookLessonday')
      .mockRejectedValueOnce(new Error('offline'))
      .mockImplementationOnce(async (_id, evaluation, date, data) =>
        response({ notebook_id: 'one', evaluation, date, lessonday: data.lessonday, etag: '"saved"' }))
    const { wrapper } = await mountView()
    await flushPromises()
    vi.useFakeTimers()
    await wrapper.get('tbody input').setValue('Pendiente')
    await vi.advanceTimersByTimeAsync(1500)
    expect(wrapper.text()).toContain('Error al guardar')
    expect((wrapper.get('tbody input').element as HTMLInputElement).value).toBe('Pendiente')
    await wrapper.get('tbody button').trigger('click')
    await vi.advanceTimersByTimeAsync(1500)
    expect(put).toHaveBeenCalledTimes(2)
    expect(wrapper.text()).toContain('Guardado')
    wrapper.unmount()
  })

  it('rechaza respuestas sin ETag fuerte en lugar de sobrescribir datos', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(generatedApi.api.listNotebookLessondays).mockResolvedValue(response([{
      notebook_id: 'one', evaluation: 'e1', date: '2026-09-07', lessonday: {}, etag: 'W/"weak"',
    }]))
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo cargar')
    expect(wrapper.find('table').exists()).toBe(false)
    wrapper.unmount()
  })

  it('avisa antes de perder cambios al cambiar de evaluación o cerrar la página', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    const { router, wrapper } = await mountView()
    await flushPromises()
    await wrapper.get('tbody input').setValue('1')
    const unload = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(unload)
    expect(unload.defaultPrevented).toBe(true)
    await router.push('/notebooks/one/e2/lessonday')
    expect(router.currentRoute.value.path).toBe('/notebooks/one/e1/lessonday')
    expect((wrapper.get('tbody input').element as HTMLInputElement).value).toBe('1')
    await router.push('/notebooks/one/e2/lessonday')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/notebooks/one/e2/lessonday')
    expect(wrapper.get('h1').text()).toBe('Actividades de impartición · 2ª Evaluación')
    expect(wrapper.get('time').attributes('datetime')).toBe('2026-10-05')
    expect((wrapper.get('tbody input').element as HTMLInputElement).value).toBe('')
    expect(confirm).toHaveBeenCalledTimes(2)
    await router.push('/notebooks/one/e3/lessonday')
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('Actividades de impartición · 3ª Evaluación')
    expect(wrapper.text()).toContain('No hay sesiones en esta evaluación')
    wrapper.unmount()
    const afterUnmount = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(afterUnmount)
    expect(afterUnmount.defaultPrevented).toBe(false)
  })

  it('identifica las evaluaciones sin distinguir mayúsculas y rechaza valores desconocidos', () => {
    expect(getNotebookEvaluationKey('E1')).toBe('notebookE1')
    expect(getNotebookEvaluationKey('e2')).toBe('notebookE2')
    expect(getNotebookEvaluationKey('E3')).toBe('notebookE3')
    expect(getNotebookEvaluationKey('e4')).toBeUndefined()
    expect(getNotebookEvaluationKey('constructor')).toBeUndefined()
  })

  it('permite reintentar un error de carga y rechaza sesiones inválidas', async () => {
    const show = vi.spyOn(generatedApi.api, 'showNotebook')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(response({ ...notebook, settings: { classSessions: {
        E1: [{ data: '2026-02-30', duration: 2 }],
      } } }))
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo cargar')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(show).toHaveBeenCalledTimes(2)
    expect(wrapper.get('[role="alert"]').text()).toContain('formato no válido')
    expect(wrapper.find('table').exists()).toBe(false)
    wrapper.unmount()
  })

  it('descarta la respuesta anterior al cambiar de cuaderno durante la carga', async () => {
    let resolveFirst!: (result: AxiosResponse<NotebookListItem>) => void
    vi.spyOn(generatedApi.api, 'showNotebook')
      .mockReturnValueOnce(new Promise((resolve) => { resolveFirst = resolve }))
      .mockResolvedValueOnce(response({
        ...notebook, id: 'two', settings: { classSessions: { E1: [{ data: '2026-10-05', duration: 3 }] } },
      }))
    const { wrapper, router } = await mountView()
    await router.push('/notebooks/two/e1/lessonday')
    await flushPromises()
    resolveFirst(response(notebook))
    await flushPromises()
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
    expect(wrapper.get('time').attributes('datetime')).toBe('2026-10-05')
    wrapper.unmount()
  })
})
