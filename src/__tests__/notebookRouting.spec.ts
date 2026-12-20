import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import App from '@/App.vue'
import router, { notebookAccessError } from '@/router'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { useAuthStore } from '@/stores/auth'
import { useNotebookStore } from '@/stores/notebook'
import type { NotebookListItem } from '@/types/api'

vi.mock('@/views/notebooks/attendanceView.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@/views/notebooks/lessondayView.vue', () => ({ default: { template: '<div />' } }))

const notebook: NotebookListItem = {
  id: 'one', group_id: 'group', module_id: 'module', user_id: 1, year_id: 2026,
  group: { id: 'group', nombre: 'Grupo' }, module: { id: 'module', nombre: 'Módulo', nombre_eus: 'Modulua', horas: 100 },
}

function response(settings: object | null | undefined, id = 'one'): AxiosResponse<NotebookListItem> {
  return {
    data: { ...notebook, id, settings },
    status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() },
  }
}

describe('acceso a cuadernos', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    const auth = useAuthStore()
    auth.user = { id: 1, name: 'Test', roles: [], permissions: [] }
    vi.spyOn(auth, 'fetchUser').mockResolvedValue()
    useLanguage().setLanguage('es')
    await router.push('/')
  })

  afterEach(() => {
    vi.restoreAllMocks()
    useLanguage().setLanguage('es')
  })

  it('redirige al formulario si la configuración es nula o no está presente', async () => {
    const show = vi.spyOn(generatedApi.api, 'showNotebook')
      .mockResolvedValueOnce(response(null))
      .mockResolvedValueOnce(response(undefined, 'two'))
    await router.push('/notebooks/one')
    expect(router.currentRoute.value.fullPath).toBe('/notebooks/one/settings')
    useNotebookStore().updateSettings('one', { weeklyHours: {} })
    await router.push('/notebooks/one/e1/lessonday')
    expect(router.currentRoute.value.fullPath).toBe('/notebooks/one/e1/lessonday')
    await router.push('/notebooks/two/e1/attendance')
    expect(router.currentRoute.value.fullPath).toBe('/notebooks/two/settings')
    expect(show.mock.calls.map(([id]) => id)).toEqual(['one', 'two'])
  })

  it('reutiliza el cuaderno al cambiar de apartado y carga otro al cambiar de ID', async () => {
    const show = vi.spyOn(generatedApi.api, 'showNotebook')
      .mockResolvedValueOnce(response({}))
      .mockResolvedValueOnce(response(null, 'two'))
    await router.push('/notebooks/one?tab=info#section')
    expect(router.currentRoute.value.fullPath).toBe('/notebooks/one?tab=info#section')
    await router.push('/notebooks/one/e1/attendance?date=1')
    expect(router.currentRoute.value.fullPath).toBe('/notebooks/one/e1/attendance?date=1')
    await router.push('/notebooks/two/e2/lessonday')
    expect(router.currentRoute.value.fullPath).toBe('/notebooks/two/settings')
    expect(show.mock.calls.map(([id]) => id)).toEqual(['one', 'two'])
    expect(useNotebookStore().notebook?.id).toBe('two')
  })

  it('comparte una carga en curso entre navegaciones del mismo cuaderno', async () => {
    let resolveNotebook!: (result: AxiosResponse<NotebookListItem>) => void
    const show = vi.spyOn(generatedApi.api, 'showNotebook')
      .mockReturnValueOnce(new Promise((resolve) => { resolveNotebook = resolve }))
    const first = router.push('/notebooks/one')
    await flushPromises()
    const second = router.push('/notebooks/one/e1/attendance')
    await flushPromises()
    expect(show).toHaveBeenCalledTimes(1)
    resolveNotebook(response({}))
    await Promise.all([first, second])
    expect(router.currentRoute.value.path).toBe('/notebooks/one/e1/attendance')
    expect(useNotebookStore().notebook?.id).toBe('one')
  })

  it('hereda el metadato en los apartados y lo desactiva en configuración', () => {
    expect(router.resolve('/notebooks/one').meta.notebookIsSetted).toBe(true)
    expect(router.resolve('/notebooks/one/e1/attendance').meta.notebookIsSetted).toBe(true)
    expect(router.resolve('/notebooks/one/settings').meta.notebookIsSetted).toBe(false)
    expect(router.resolve('/notebooks/create').meta.notebookIsSetted).toBeUndefined()
  })

  it('no consulta al entrar en configuración ni en el listado o creación', async () => {
    const show = vi.spyOn(generatedApi.api, 'showNotebook')
    await router.push('/notebooks/one/settings')
    await router.push('/notebooks')
    await router.push('/notebooks/create')
    expect(show).not.toHaveBeenCalled()
    expect(router.currentRoute.value.name).toBe('createNotebook')
  })

  it('comprueba la autenticación antes de consultar', async () => {
    const show = vi.spyOn(generatedApi.api, 'showNotebook')
    useAuthStore().user = null
    await router.push('/notebooks/one/e1/lessonday')
    expect(router.currentRoute.value.name).toBe('login')
    expect(show).not.toHaveBeenCalled()
  })

  it('informa de errores de consulta y permite reintentar la ruta original', async () => {
    const show = vi.spyOn(generatedApi.api, 'showNotebook')
      .mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(response({}))
    const wrapper = mount(App, {
      global: { plugins: [router], stubs: { NavBar: true, AdminSidebar: true, NotebookSidebar: true, RouterView: true } },
    })
    await router.push('/notebooks/one/e1/lessonday?date=1')
    expect(router.currentRoute.value.path).toBe('/')
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo cargar el cuaderno')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(show).toHaveBeenCalledTimes(2)
    expect(router.currentRoute.value.fullPath).toBe('/notebooks/one/e1/lessonday?date=1')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('ignora errores de consultas superadas por otra navegación', async () => {
    let rejectFirst!: (error: Error) => void
    vi.spyOn(generatedApi.api, 'showNotebook')
      .mockReturnValueOnce(new Promise((_, reject) => { rejectFirst = reject }))
      .mockResolvedValueOnce(response({}, 'two'))
    const first = router.push('/notebooks/one')
    await flushPromises()
    await router.push('/notebooks/two')
    rejectFirst(new Error('offline'))
    await first
    expect(router.currentRoute.value.path).toBe('/notebooks/two')
    expect(notebookAccessError.value).toBeNull()
  })

  it('no conserva un cuaderno al salir y descarta cargas antiguas', async () => {
    let resolveFirst!: (result: AxiosResponse<NotebookListItem>) => void
    const show = vi.spyOn(generatedApi.api, 'showNotebook')
      .mockReturnValueOnce(new Promise((resolve) => { resolveFirst = resolve }))
      .mockResolvedValueOnce(response({}, 'two'))
      .mockResolvedValueOnce(response({}, 'two'))
    const first = router.push('/notebooks/one')
    await flushPromises()
    await router.push('/notebooks/two')
    resolveFirst(response({}, 'one'))
    await first
    expect(useNotebookStore().notebook?.id).toBe('two')
    await router.push('/notebooks')
    expect(useNotebookStore().notebook).toBeNull()
    await router.push('/notebooks/two/e1/lessonday')
    expect(show.mock.calls.map(([id]) => id)).toEqual(['one', 'two', 'two'])
  })
})
