import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createMemoryHistory, createRouter } from 'vue-router'
import SearchView from '@/views/admin/searchView.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import type { Pagination, Student } from '@/types/api'

function page(name: string, currentPage = 1): AxiosResponse<Pagination & { data: Student[] }> {
  const student: Student = {
    id: '1', nombre: name, apellido1: 'García', apellido2: null,
    cod_alumno: 1, fecha_nacimiento: '2000-01-01', sexo: 'mujer',
  }
  const path = '/api/students/search'
  return {
    data: {
      data: name ? [student] : [], current_page: currentPage, per_page: 50, total: 2,
      last_page: 2, from: 1, to: 1, path,
      first_page_url: `${path}?page=1`, last_page_url: `${path}?page=2`,
      next_page_url: currentPage === 1 ? `${path}?page=2` : null,
      prev_page_url: currentPage === 2 ? `${path}?page=1` : null,
      links: [
        { url: null, label: 'Previous', page: null, active: false },
        { url: `${path}?page=1`, label: '1', page: 1, active: currentPage === 1 },
        { url: `${path}?page=2`, label: '2', page: 2, active: currentPage === 2 },
        { url: currentPage === 1 ? `${path}?page=2` : null, label: 'Next', page: currentPage === 1 ? 2 : null, active: false },
      ],
    },
    status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() },
  }
}

async function mountSearch(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/admin/search', name: 'adminSearch', component: SearchView },
      { path: '/admin/students/:id', name: 'adminStudentInfo', component: { template: '<div />' } },
    ],
  })
  await router.push(path)
  await router.isReady()
  return { router, wrapper: mount(SearchView, { global: { plugins: [router] } }) }
}

describe('búsqueda de alumnos', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    useLanguage().setLanguage('es')
  })

  it('rechaza búsquedas cortas, vacías o demasiado largas sin llamar a la API', async () => {
    const search = vi.spyOn(generatedApi.api, 'searchStudents')
    const { router, wrapper } = await mountSearch('/admin/search?q=abcd')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('5 y 255')
    await router.push('/admin/search')
    await router.push(`/admin/search?q=${'a'.repeat(256)}`)
    await flushPromises()
    expect(search).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('muestra resultados, pagina y ordena conservando la búsqueda', async () => {
    const search = vi.spyOn(generatedApi.api, 'searchStudents')
      .mockResolvedValueOnce(page('Ane'))
      .mockResolvedValueOnce(page('Iker', 2))
      .mockResolvedValueOnce(page('Maite'))
    const { router, wrapper } = await mountSearch('/admin/search?q=garcia')
    await flushPromises()
    expect(search).toHaveBeenLastCalledWith({ q: 'garcia', page: 1, per_page: 50 })
    expect(wrapper.get('tbody').text()).toContain('Ane')
    expect(wrapper.get('tbody a').attributes('href')).toContain('q=garcia')
    await wrapper.findAll('a.page-link').find((link) => link.text() === 'Siguiente')!.trigger('click')
    await flushPromises()
    expect(search).toHaveBeenLastCalledWith({ q: 'garcia', page: 2, per_page: 50 })
    expect(wrapper.get('tbody').text()).toContain('Iker')
    await wrapper.findAll('th').find((header) => header.text().includes('Nombre'))!.get('button').trigger('click')
    await flushPromises()
    expect(search).toHaveBeenLastCalledWith({ q: 'garcia', page: 1, per_page: 50, sort_by: 'nombre', sort_direction: 'asc' })
    expect(router.currentRoute.value.query.q).toBe('garcia')
    expect(wrapper.get('tbody').text()).toContain('Maite')
    wrapper.unmount()
  })

  it('descarta respuestas anteriores al cambiar el texto, incluso a uno no válido', async () => {
    let finishFirst!: (result: AxiosResponse<Pagination & { data: Student[] }>) => void
    const search = vi.spyOn(generatedApi.api, 'searchStudents')
      .mockImplementationOnce(() => new Promise((resolve) => { finishFirst = resolve }))
      .mockResolvedValueOnce(page('Iker'))
    const { router, wrapper } = await mountSearch('/admin/search?q=primero')
    await router.push('/admin/search?q=segundo')
    await flushPromises()
    finishFirst(page('Ane'))
    await flushPromises()
    expect(wrapper.get('tbody').text()).toContain('Iker')
    expect(wrapper.get('tbody').text()).not.toContain('Ane')
    await router.push('/admin/search?q=corto')
    await flushPromises()
    expect(search).toHaveBeenCalledTimes(3)
    await router.push('/admin/search?q=abc')
    await flushPromises()
    expect(search).toHaveBeenCalledTimes(3)
    expect(wrapper.find('table').exists()).toBe(false)
    wrapper.unmount()
  })

  it('permite reintentar un error y muestra el estado vacío', async () => {
    const search = vi.spyOn(generatedApi.api, 'searchStudents')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(page(''))
    const { wrapper } = await mountSearch('/admin/search?q=garcia')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar los alumnos.')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(search).toHaveBeenCalledTimes(2)
    expect(wrapper.text()).toContain('No se encontraron alumnos.')
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Ez da ikaslerik aurkitu.')
    wrapper.unmount()
  })
})
