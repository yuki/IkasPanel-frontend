import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import App from '@/App.vue'
import MainView from '@/views/MainView.vue'
import LoginView from '@/views/LoginView.vue'
import { initLanguage } from '@/services/language'
import { useAuthStore } from '@/stores/auth'

describe('idioma de la aplicación', () => {
  beforeEach(() => {
    const stored = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
    })
    setActivePinia(createPinia())
    initLanguage()
  })

  afterEach(() => {
    window.localStorage.setItem('language', 'es')
    initLanguage()
    vi.unstubAllGlobals()
    document.documentElement.lang = 'es'
  })

  it('cambia en caliente el menú, el panel, la barra lateral y el login', async () => {
    await import('bootstrap/dist/js/bootstrap.bundle.min.js')
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', name: 'main', component: MainView },
        { path: '/admin', name: 'admin', component: MainView },
        ...['notebooks', 'covers', 'issues', 'absences',
          'adminEnrollments', 'adminStudents', 'adminGroups', 'adminTeachers', 'adminTutors',
          'adminDepartments', 'adminModules', 'adminCycles', 'adminFamilies', 'adminCalendar', 'adminSettings'].map((name) => ({
          path: `/${name}`, name, component: MainView,
        })),
        { path: '/login', name: 'login', component: LoginView },
      ],
    })
    await router.push('/admin')
    await router.isReady()
    const auth = useAuthStore()
    auth.user = { id: 1, name: 'Test', roles: ['Admin'], permissions: [] }
    const main = mount(App, { attachTo: document.body, global: { plugins: [router] } })
    const login = mount(LoginView, { global: { plugins: [router] } })

    const menuToggle = main.get('[data-bs-auto-close="outside"]')
    await menuToggle.trigger('click')
    const languageGroup = main.get('[role="group"][aria-label="Idioma"]')
    const [eu, es] = languageGroup.findAll('button')
    await eu!.trigger('click')
    expect(menuToggle.attributes('aria-expanded')).toBe('true')
    expect(eu!.attributes('aria-pressed')).toBe('true')
    expect(es!.attributes('aria-pressed')).toBe('false')
    expect(window.localStorage.getItem('language')).toBe('eu')
    expect(document.documentElement.lang).toBe('eu')
    expect(main.get('h1').text()).toBe('Panela')
    expect(main.text()).toContain('Koadernoak')
    expect(main.text()).toContain('Matrikulazioak')
    expect(main.text()).toContain('Egutegia')
    expect(main.text()).toContain('Departamentuak')
    expect(main.text()).toContain('Saioa amaitu')
    expect(main.get('#theme + .dropdown-menu').text()).toContain('Iluna')
    expect(main.get('input[type="search"]').attributes('placeholder')).toBe('Bilatu')
    expect(login.text()).toContain('Pasahitza')
    expect(login.get('button[type="submit"]').text()).toBe('Sartu')

    await es!.trigger('click')
    expect(main.get('h1').text()).toBe('Panel')
    expect(main.text()).toContain('Cuadernos')
    expect(main.text()).toContain('Matriculaciones')
    expect(main.text()).toContain('Calendario')
    expect(main.text()).toContain('Departamentos')
    expect(login.text()).toContain('Contraseña')
    expect(document.documentElement.lang).toBe('es')
    const logout = vi.spyOn(auth, 'logout').mockResolvedValue()
    await main.get('.dropdown-menu.text-small .dropdown-item').trigger('click')
    await flushPromises()
    expect(logout).toHaveBeenCalledOnce()
    expect(router.currentRoute.value.name).toBe('login')
    main.unmount()
    login.unmount()
  })

  it('restaura el idioma guardado y utiliza castellano para valores desconocidos', async () => {
    window.localStorage.setItem('language', 'eu')
    initLanguage()
    const router = createRouter({ history: createMemoryHistory(), routes: [] })
    const login = mount(LoginView, { global: { plugins: [router] } })
    expect(document.documentElement.lang).toBe('eu')
    expect(login.text()).toContain('Pasahitza')

    window.localStorage.setItem('language', 'unknown')
    initLanguage()
    await login.vm.$nextTick()
    expect(document.documentElement.lang).toBe('es')
    expect(login.text()).toContain('Contraseña')
    login.unmount()
  })

  it('traduce el error de conexión al cambiar el idioma', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [] })
    vi.spyOn(useAuthStore(), 'login').mockRejectedValue(new Error('offline'))
    const login = mount(LoginView, { global: { plugins: [router] } })
    await login.get('form').trigger('submit')
    await flushPromises()
    expect(login.get('[role="alert"]').text()).toBe('No se pudo conectar con el servidor')
    window.localStorage.setItem('language', 'eu')
    initLanguage()
    await login.vm.$nextTick()
    expect(login.get('[role="alert"]').text()).toBe('Ezin izan da zerbitzariarekin konektatu')
    login.unmount()
  })
})
