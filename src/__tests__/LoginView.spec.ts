import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import LoginView from '@/views/LoginView.vue'
import { authService } from '@/services/auth'
import { ApiError } from '@/services/api'

async function mountLogin() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/login', name: 'login', component: LoginView },
      { path: '/', name: 'main', component: { template: '<div />' } },
      { path: '/admin', name: 'admin', component: { template: '<div />' } },
    ],
  })
  await router.push('/login')
  await router.isReady()
  return { router, wrapper: mount(LoginView, { global: { plugins: [pinia, router] } }) }
}

describe('destino tras iniciar sesión', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each([
    { roles: ['God'], path: '/admin' },
    { roles: ['Admin'], path: '/admin' },
    { roles: ['Profesor'], path: '/' },
    { roles: [], path: '/' },
  ])('redirige roles $roles a $path', async ({ roles, path }) => {
    const login = vi.spyOn(authService, 'login').mockResolvedValue({
      id: 1, name: 'Test', roles, permissions: [],
    })
    const { router, wrapper } = await mountLogin()
    await wrapper.get('#email').setValue('test@example.com')
    await wrapper.get('#password').setValue('password')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(login).toHaveBeenCalledExactlyOnceWith('test@example.com', 'password')
    expect(router.currentRoute.value.path).toBe(path)
    wrapper.unmount()
  })

  it('mantiene el formulario y muestra el error si falla el inicio de sesión', async () => {
    vi.spyOn(authService, 'login').mockRejectedValue(new ApiError(422, 'Credenciales incorrectas'))
    const { router, wrapper } = await mountLogin()
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/login')
    expect(wrapper.get('[role="alert"]').text()).toBe('Credenciales incorrectas')
    wrapper.unmount()
  })
})
