import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import SideBar from '@/components/sideBar.vue'
import NotebookSidebar from '@/components/notebooks/notebookSidebar.vue'
import router from '@/router'
import { useLanguage } from '@/services/language'
import { useAuthStore } from '@/stores/auth'

describe('títulos del menú lateral', () => {
  afterEach(() => { useLanguage().setLanguage('es'); vi.restoreAllMocks() })

  it('traduce los títulos y los actualiza al cambiar de idioma', async () => {
    useLanguage().setLanguage('es')
    const wrapper = mount(SideBar, {
      props: { groups: [{ id: 'e1', title: 'notebookE1', links: [] }, { id: 'other', links: [] }] },
      global: { stubs: { RouterLink: RouterLinkStub } },
    })
    expect(wrapper.findAll('.offcanvas-body > .border-top span').map((item) => item.text()))
      .toEqual(['1ª Evaluación'])
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.offcanvas-body > .border-top span').text()).toBe('1. Ebaluazioa')
    wrapper.unmount()
  })

  it('mantiene el cuaderno al navegar entre evaluaciones y apartados', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const auth = useAuthStore()
    auth.user = { id: 1, name: 'Test', roles: [], permissions: [] }
    vi.spyOn(auth, 'fetchUser').mockResolvedValue()
    await router.push({ name: 'showNotebook', params: { id: 'notebook-1' } })
    await router.isReady()
    const wrapper = mount(NotebookSidebar, { global: { plugins: [pinia, router] } })
    const groups = wrapper.findAll('.offcanvas-body > .border-top')
    expect(groups).toHaveLength(3)
    expect(groups.map((group) => group.findAll('.nav-link').length)).toEqual([4, 4, 4])
    expect(wrapper.findAll('.nav-link').map((link) => link.attributes('href'))).toEqual(
      ['e1', 'e2', 'e3'].flatMap((evaluation) =>
        ['class', 'attendance', 'activities', 'grades'].map((section) =>
          `/notebooks/show/notebook-1/${evaluation}/${section}`,
        ),
      ),
    )
    const link = groups[1]!.findAll('.nav-link')[2]!
    const push = vi.spyOn(router, 'push')
    await link.trigger('click')
    await push.mock.results[0]?.value
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('notebookE2activities')
    expect(router.currentRoute.value.params.id).toBe('notebook-1')
    expect(link.classes()).not.toContain('link-body-emphasis')
    wrapper.unmount()
  })
})
