import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import App from '../App.vue'
import router from '../router'
import { authService } from '@/services/auth'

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
})
