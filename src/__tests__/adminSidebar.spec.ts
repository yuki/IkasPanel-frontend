import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import AdminSidebar from '@/components/admin/adminSidebar.vue'
import { generatedApi } from '@/services/api'
import type { Year } from '@/types/api'

function yearsResponse(data: Year[]) {
  return {
    data: {
      data, current_page: 1, per_page: 100, total: data.length, last_page: 1,
      from: null, to: null, path: '', first_page_url: '', last_page_url: '',
      next_page_url: null, prev_page_url: null, links: [],
    },
    status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() },
  } as AxiosResponse
}

const years: Year[] = [{ id: 2024, activo: false }, { id: 2025, activo: true }, { id: 2026, activo: false }]

function mountSidebar(routeName = 'admin') {
  const pinia = createPinia()
  setActivePinia(pinia)
  return mount(AdminSidebar, {
    global: {
      plugins: [pinia],
      stubs: { RouterLink: RouterLinkStub },
      mocks: { $route: { name: routeName } },
    },
  })
}

describe('sidebar de administración', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.spyOn(generatedApi.api, 'listYears').mockResolvedValue(yearsResponse(years))
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('selecciona por defecto el año activo en el desplegable Curso', async () => {
    const wrapper = mountSidebar()
    await flushPromises()

    const select = wrapper.find<HTMLSelectElement>('#sidebar-year')
    expect(wrapper.find('span[for="sidebar-year"]').text()).toBe('Curso')
    expect(wrapper.find('span[for="sidebar-year"]').classes()).toContain('fs-3')
    expect(select.classes()).toContain('w-50')
    expect(select.findAll('option').map((option) => option.text())).toEqual(['2024', '2025', '2026'])
    expect(select.element.value).toBe('2025')
    expect(sessionStorage.getItem('selectedYear')).toBe('2025')
    wrapper.unmount()
  })

  it('mantiene seleccionado el año guardado cuando las opciones cargan después', async () => {
    sessionStorage.setItem('selectedYear', '2024')
    const wrapper = mountSidebar()
    await flushPromises()

    expect(wrapper.find<HTMLSelectElement>('#sidebar-year').element.value).toBe('2024')
    wrapper.unmount()
  })

  it('muestra el año guardado antes de que termine de cargar la lista', async () => {
    sessionStorage.setItem('selectedYear', '2024')
    vi.mocked(generatedApi.api.listYears).mockReturnValue(new Promise(() => {}))
    const wrapper = mountSidebar()
    await flushPromises()

    const select = wrapper.find<HTMLSelectElement>('#sidebar-year')
    expect(select.element.value).toBe('2024')
    expect(select.attributes('disabled')).toBeUndefined()
    wrapper.unmount()
  })

  it('usa el año activo si el año guardado ya no existe', async () => {
    sessionStorage.setItem('selectedYear', '1999')
    const wrapper = mountSidebar()
    await flushPromises()

    expect(wrapper.find<HTMLSelectElement>('#sidebar-year').element.value).toBe('2025')
    expect(sessionStorage.getItem('selectedYear')).toBe('2025')
    wrapper.unmount()
  })

  it('guarda el año elegido en la sesión sin modificar el servidor', async () => {
    const activate = vi.spyOn(generatedApi.api, 'activateYear')
    const wrapper = mountSidebar()
    await flushPromises()

    await wrapper.find('#sidebar-year').setValue('2026')
    expect(sessionStorage.getItem('selectedYear')).toBe('2026')
    expect(activate).not.toHaveBeenCalled()
    wrapper.unmount()

    const remounted = mountSidebar()
    await flushPromises()
    expect(remounted.find<HTMLSelectElement>('#sidebar-year').element.value).toBe('2026')
    remounted.unmount()
  })

  it('muestra los iconos de los enlaces de navegación', () => {
    const wrapper = mountSidebar()

    const links = wrapper.findAll('.nav-item')
    expect(links.length).toBeGreaterThan(0)
    for (const link of links) {
      expect(link.find('svg').exists()).toBe(true)
    }
    expect(wrapper.find('svg[data-icon="chart-pie"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('agrupa los enlaces con el estilo de navegación actualizado y distingue la ruta actual', () => {
    const wrapper = mountSidebar('adminStudents')
    const groups = wrapper.findAll('.offcanvas-body > .border-bottom').slice(1)

    expect(groups).toHaveLength(4)
    for (const group of groups) {
      expect(group.find('ul').classes()).toEqual(expect.arrayContaining(['nav-pills', 'flex-column', 'py-3']))
      expect(group.find('.nav-item').classes()).toContain('px-4')
    }

    const studentsLink = wrapper.findAll('.nav-link').find((link) => link.text().includes('Alumnos'))
    expect(studentsLink).toBeDefined()
    expect(studentsLink?.classes()).not.toContain('link-body-emphasis')
    expect(wrapper.findAll('.nav-link').find((link) => link.text().includes('Panel'))?.classes())
      .toContain('link-body-emphasis')
    wrapper.unmount()
  })
})
