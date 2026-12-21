import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import SideBar from '@/components/sideBar.vue'
import NotebookSidebar from '@/components/notebooks/notebookSidebar.vue'
import router from '@/router'
import { useLanguage } from '@/services/language'
import { useAuthStore } from '@/stores/auth'
import { generatedApi } from '@/services/api'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import type { NotebookListItem } from '@/types/api'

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
    const show = vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue({
      data: {
        id: 'notebook-1', group_id: 'group', module_id: 'module', year_id: 2026, user_id: 1, settings: {},
        group: { id: 'group', nombre: 'Grupo' }, module: { id: 'module', nombre: 'Módulo', nombre_eus: 'Modulua', horas: 100 },
      },
      status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() },
    })
    await router.push({ name: 'showNotebook', params: { id: 'notebook-1' } })
    await router.isReady()
    const wrapper = mount(NotebookSidebar, { global: { plugins: [pinia, router] } })
    const header = wrapper.findAll('.offcanvas-body > span')
    expect(header.map((item) => item.text())).toEqual(['Grupo', 'Módulo (100 h)'])
    const groups = wrapper.findAll('.offcanvas-body > .border-top')
    expect(groups).toHaveLength(4)
    expect(groups.map((group) => group.findAll('.nav-link').length)).toEqual([4, 4, 4, 2])
    expect(wrapper.findAll('.nav-link').map((link) => link.attributes('href'))).toEqual(
      [
        ...['e1', 'e2', 'e3'].flatMap((evaluation) =>
          ['lessonday', 'attendance', 'activities', 'grades'].map((section) =>
            `/notebooks/notebook-1/${evaluation}/${section}`,
          ),
        ),
        '/notebooks/notebook-1/classroom',
        '/notebooks/notebook-1/settings',
      ],
    )
    const link = groups[1]!.findAll('.nav-link')[2]!
    const push = vi.spyOn(router, 'push')
    await link.trigger('click')
    await push.mock.results[0]?.value
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('notebookE2activities')
    expect(router.currentRoute.value.params.id).toBe('notebook-1')
    expect(link.classes()).not.toContain('link-body-emphasis')
    expect(wrapper.findAll('.offcanvas-body > span').map((item) => item.element))
      .toEqual(header.map((item) => item.element))
    expect(show).toHaveBeenCalledTimes(1)

    let resolveNotebook!: (response: AxiosResponse<NotebookListItem>) => void
    show.mockReturnValueOnce(new Promise((resolve) => { resolveNotebook = resolve }))
    const navigation = router.push({ name: 'showNotebook', params: { id: 'notebook-2' } })
    await flushPromises()
    expect(wrapper.find('.offcanvas-body > span').exists()).toBe(false)
    resolveNotebook({
      data: {
        id: 'notebook-2', group_id: 'group-2', module_id: 'module', year_id: 2026, user_id: 1, settings: {},
        group: { id: 'group-2', nombre: 'Otro grupo' }, module: { id: 'module', nombre: 'Módulo', nombre_eus: 'Modulua', horas: 100 },
      },
      status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() },
    })
    await navigation
    await flushPromises()
    expect(wrapper.findAll('.offcanvas-body > span').map((item) => item.text())).toEqual(['Otro grupo', 'Módulo (100 h)'])
    wrapper.unmount()
  })
})
