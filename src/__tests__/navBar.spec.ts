import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import NavBar from '@/components/main/navBar.vue'
import { useAuthStore } from '@/stores/auth'
import { initTheme } from '@/services/theme'
import { useLanguage } from '@/services/language'
import appRouter from '@/router'
import { nextTick } from 'vue'

describe('navegación del dashboard', () => {
  let systemDark = false
  let onSystemChange: () => void

  beforeEach(() => {
    setActivePinia(createPinia())
    const stored = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
    })
    systemDark = false
    vi.stubGlobal('matchMedia', () => ({
      get matches() {
        return systemDark
      },
      addEventListener: (_event: string, callback: () => void) => {
        onSystemChange = callback
      },
    }))
    initTheme()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    document.documentElement.removeAttribute('data-bs-theme')
  })

  function mountNav() {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', name: 'dashboard', component: { template: '<div />' } },
        { path: '/login', name: 'login', component: { template: '<div />' } },
        { path: '/notebooks', name: 'notebooks', component: { template: '<div />' } },
        { path: '/absences', name: 'absences', component: { template: '<div />' } },
        { path: '/issues', name: 'issues', component: { template: '<div />' } },
        { path: '/admin/search', name: 'adminSearch', component: { template: '<div />' } },
      ],
    })
    const auth = useAuthStore()
    auth.user = { id: 1, name: 'Test', roles: [], permissions: [] }
    return { wrapper: mount(NavBar, { global: { plugins: [router] } }), router, auth }
  }

  it('solo busca con al menos cinco caracteres y reinicia los parámetros anteriores', async () => {
    const { wrapper, router } = mountNav()
    await router.push('/admin/search?q=anterior&page=2')
    const input = wrapper.get('input[type="search"]')
    const button = wrapper.get('form[role="search"] button')
    await input.setValue(' abcd ')
    expect(button.attributes('disabled')).toBeDefined()
    await wrapper.get('form[role="search"]').trigger('submit')
    await flushPromises()
    expect(router.currentRoute.value.query.q).toBe('anterior')
    await input.setValue(' abcde ')
    expect(button.attributes('disabled')).toBeUndefined()
    await wrapper.get('form[role="search"]').trigger('submit')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('adminSearch')
    expect(router.currentRoute.value.query).toEqual({ q: 'abcde' })
    wrapper.unmount()
  })

  it('muestra los enlaces de navegación traducidos y conserva el enlace activo', async () => {
    const { wrapper, router } = mountNav()
    await router.push('/notebooks')
    await router.isReady()
    const links = wrapper.findAll('.nav-pills .nav-link')
    expect(links.map((link) => link.text())).toEqual(['Cuadernos', 'Guardias', 'Incidencias'])
    expect(links.map((link) => link.attributes('href'))).toEqual(
      ['notebooks', 'absences', 'issues'].map((name) => appRouter.resolve({ name }).href),
    )
    expect(links[0]!.classes()).toContain('active')
    expect(links[0]!.attributes('aria-current')).toBe('page')
    expect(links[1]!.attributes('aria-current')).toBeUndefined()
    expect(links[2]!.attributes('aria-current')).toBeUndefined()

    await links[1]!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('absences')
    expect(links[0]!.classes()).not.toContain('active')
    expect(links[1]!.classes()).toContain('active')
    expect(links[1]!.attributes('aria-current')).toBe('page')

    useLanguage().setLanguage('eu')
    await nextTick()
    expect(links.map((link) => link.text())).toEqual(['Koadernoak', 'Zaintzak', 'Matxurak'])
    useLanguage().setLanguage('es')
    wrapper.unmount()
  })

  it('actualiza el logo al cambiar el tema y la preferencia del sistema', async () => {
    const { wrapper } = mountNav()
    const logo = wrapper.get('#logo')
    const options = wrapper.findAll('#theme + .dropdown-menu button')
    expect(logo.attributes('src')).toMatch(/\/img\/logo\.svg$/)
    await options[1]!.trigger('click')
    expect(logo.attributes('src')).toMatch(/\/img\/logo-white\.svg$/)
    await options[2]!.trigger('click')
    expect(logo.attributes('src')).toMatch(/\/img\/logo\.svg$/)
    systemDark = true
    onSystemChange()
    await nextTick()
    expect(logo.attributes('src')).toMatch(/\/img\/logo-white\.svg$/)
    await options[0]!.trigger('click')
    expect(logo.attributes('src')).toMatch(/\/img\/logo\.svg$/)
    wrapper.unmount()
  })

  it('cambia y guarda el tema, y sigue el sistema cuando está seleccionado', async () => {
    const { wrapper } = mountNav()
    const themeMenu = wrapper.get('#theme').element.nextElementSibling
    expect(themeMenu?.querySelectorAll('img')).toHaveLength(3)
    const options = wrapper.findAll('#theme + .dropdown-menu button')
    expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light')
    await options[1]!.trigger('click')
    expect(window.localStorage.getItem('theme')).toBe('dark')
    expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark')
    expect(wrapper.get('#theme img').attributes('src')).toContain('moon-solid-full.svg')
    await options[2]!.trigger('click')
    expect(wrapper.get('#theme img').attributes('src')).toContain('circle-half-stroke-solid-full.svg')
    expect(options[2]!.attributes('aria-pressed')).toBe('true')
    systemDark = true
    onSystemChange()
    expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark')
    await options[0]!.trigger('click')
    onSystemChange()
    expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light')
    expect(wrapper.get('#theme img').attributes('src')).toContain('sun-solid-full.svg')
    wrapper.unmount()
  })

  it('restaura el tema guardado', () => {
    window.localStorage.setItem('theme', 'dark')
    initTheme()
    const { wrapper } = mountNav()
    expect(wrapper.get('#theme + .dropdown-menu button.active').text()).toContain('Oscuro')
    expect(wrapper.get('#theme img').attributes('src')).toContain('moon-solid-full.svg')
    expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark')
    wrapper.unmount()
  })

  it('abre y cierra el desplegable de tema con Bootstrap', async () => {
    await import('bootstrap/dist/js/bootstrap.bundle.min.js')
    const { wrapper } = mountNav()
    document.body.appendChild(wrapper.element)
    await wrapper.get('#theme').trigger('click')
    expect(wrapper.get('#theme + .dropdown-menu').classes()).toContain('show')
    await wrapper.findAll('#theme + .dropdown-menu button')[1]!.trigger('click')
    expect(wrapper.get('#theme + .dropdown-menu').classes()).not.toContain('show')
    expect(wrapper.get('#theme + .dropdown-menu button.active').text()).toContain('Oscuro')
    wrapper.unmount()
  })

  it('cierra sesión desde el menú de usuario y vuelve al login', async () => {
    await import('bootstrap/dist/js/bootstrap.bundle.min.js')
    const { wrapper, router, auth } = mountNav()
    document.body.appendChild(wrapper.element)
    const logout = vi.spyOn(auth, 'logout').mockResolvedValue()
    await router.push('/')
    await wrapper.get('[data-bs-auto-close="outside"]').trigger('click')
    expect(wrapper.get('.dropdown-menu.text-small').classes()).toContain('show')
    await wrapper.get('.dropdown-menu.text-small .dropdown-item').trigger('click')
    await flushPromises()
    expect(logout).toHaveBeenCalledOnce()
    expect(router.currentRoute.value.name).toBe('login')
    wrapper.unmount()
  })
})
