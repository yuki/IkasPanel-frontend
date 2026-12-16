import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import App from '../App.vue'
import router from '../router'
import { authService } from '@/services/auth'
import { useAuthStore } from '@/stores/auth'
import NotebookSidebar from '@/components/notebooks/notebookSidebar.vue'
import { generatedApi } from '@/services/api'
import { AxiosHeaders } from 'axios'

vi.mock('@/views/notebooks/attendanceView.vue', () => ({ default: { template: '<div />' } }))

describe('App', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('muestra el login si no hay sesión', async () => {
    vi.spyOn(authService, 'me').mockRejectedValue(new Error('No session'))
    await router.push('/')
    await router.isReady()
    const wrapper = mount(App, { global: { plugins: [router] } })
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('login')
    expect(wrapper.find('form input[type="email"]').exists()).toBe(true)
    expect(wrapper.find('form input[type="password"]').exists()).toBe(true)
    expect(wrapper.find('form button[type="submit"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('solo muestra el menú del cuaderno en sus rutas autenticadas', async () => {
    const auth = useAuthStore()
    auth.user = { id: 1, name: 'Test', roles: [], permissions: [] }
    vi.spyOn(auth, 'fetchUser').mockResolvedValue()
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue({
      data: {
        id: '123', group_id: 'group', module_id: 'module', year_id: 2026, user_id: 1, settings: {},
        group: { id: 'group', nombre: 'Grupo' }, module: { id: 'module', nombre: 'Módulo', nombre_eus: 'Modulua', horas: 100 },
      },
      status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() },
    })
    await router.push('/notebooks')
    const wrapper = mount(App, {
      global: { plugins: [router], stubs: { NavBar: true, AdminSidebar: true, NotebookSidebar: true, RouterView: true } },
    })

    for (const [path, visible] of [
      ['/notebooks', false],
      ['/notebooks/create', false],
      ['/notebooks/123', true],
      ['/notebooks/123/e1/attendance', true],
      ['/notebooks/123/settings?tab=general', true],
      ['/', false],
    ] as const) {
      await router.push(path)
      expect(wrapper.findComponent(NotebookSidebar).exists()).toBe(visible)
    }

    await router.push('/notebooks/123')
    auth.user = null
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent(NotebookSidebar).exists()).toBe(false)
    wrapper.unmount()
  })
})
