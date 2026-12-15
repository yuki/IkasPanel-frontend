import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import GroupsCreateView from '@/views/admin/groups/groupsCreateView.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { useYearStore } from '@/stores/year'
import type { Course, Cycle, Group, Module, Pagination } from '@/types/api'

const cycle: Cycle = {
  id: 'cycle-1', codigo: 1, nombre: 'Informática', family_id: null, level_id: 'level-1', family: null,
  level: { id: 'level-1', codigo: 1, nombre: 'Superior' },
}
const course: Course = { id: 'course-1', nombre: '1' }
const firstModule: Module = {
  id: 'module-1', codigo: 1, nombre: 'Bases de datos', nombre_eus: 'Datu-baseak',
  cycle_id: 'cycle-2', cycle: null,
}
const secondModule: Module = { ...firstModule, id: 'module-2', nombre: 'Aplicaciones' }
const group: Group = { id: 'group-1', nombre: 'DAW 1', cycle_id: 'cycle-2', course_id: 'course-2', modelo_linguistico: 3 }

function response<T>(data: T): AxiosResponse<T> {
  return { data, status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() } }
}

function page<T>(items: T[], currentPage = 1, lastPage = 1): AxiosResponse<Pagination & { data: T[] }> {
  return response({
    data: items, current_page: currentPage, last_page: lastPage, per_page: 200, total: items.length,
    from: items.length ? 1 : null, to: items.length || null, path: '/api',
    first_page_url: '/api?page=1', last_page_url: `/api?page=${lastPage}`,
    next_page_url: null, prev_page_url: null, links: [],
  })
}

async function mountView(year: number | null = 2025, edit = false) {
  const pinia = createPinia()
  setActivePinia(pinia)
  useYearStore().selectYear(year)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/admin/groups', name: 'adminGroups', component: { template: '<div />' } },
      { path: '/admin/groups/create', name: 'adminGroupsCreate', component: GroupsCreateView },
      { path: '/admin/groups/:id', name: 'adminGroupsInfo', component: { template: '<div />' } },
      { path: '/admin/groups/:id/edit', name: 'adminGroupsEdit', component: GroupsCreateView },
    ],
  })
  await router.push(edit ? '/admin/groups/group-1/edit' : '/admin/groups/create')
  await router.isReady()
  return { wrapper: mount(GroupsCreateView, { global: { plugins: [pinia, router] } }), router }
}

async function fillForm(wrapper: Awaited<ReturnType<typeof mountView>>['wrapper']) {
  await wrapper.get('#group-name').setValue(' DAW 1 ')
  await wrapper.get('#group-cycle').setValue('cycle-2')
  await wrapper.get('#group-course').setValue('course-2')
  await wrapper.get('#group-language-model').setValue('3')
}

function mockOptions() {
  vi.spyOn(generatedApi.api, 'listCycles')
    .mockResolvedValueOnce(page([{ ...cycle, nombre: 'Administración' }], 1, 2))
    .mockResolvedValueOnce(page([{ ...cycle, id: 'cycle-2' }], 2, 2))
  vi.spyOn(generatedApi.api, 'listCourses')
    .mockResolvedValueOnce(page([course], 1, 2))
    .mockResolvedValueOnce(page([{ id: 'course-2', nombre: '2' }], 2, 2))
  vi.spyOn(generatedApi.api, 'listCycleModules')
    .mockResolvedValueOnce(page([firstModule], 1, 2))
    .mockResolvedValueOnce(page([secondModule], 2, 2))
}

describe('creación de grupos', () => {
  beforeEach(() => { useLanguage().setLanguage('es'); sessionStorage.clear() })
  afterEach(() => { useLanguage().setLanguage('es'); sessionStorage.clear(); vi.restoreAllMocks() })

  it('carga módulos paginados y asigna los seleccionados al crear el grupo', async () => {
    mockOptions()
    const create = vi.spyOn(generatedApi.api, 'createGroup').mockResolvedValue(response(group))
    const attach = vi.spyOn(generatedApi.api, 'attachGroupModule').mockResolvedValue(response({ year_id: 2025, modules: ['module-2'] }))
    const { wrapper, router } = await mountView()
    await flushPromises()
    expect(generatedApi.api.listCycles).toHaveBeenNthCalledWith(1, { page: 1, per_page: 200, sort_by: 'nombre' })
    expect(generatedApi.api.listCycles).toHaveBeenNthCalledWith(2, { page: 2, per_page: 200, sort_by: 'nombre' })
    expect(generatedApi.api.listCourses).toHaveBeenNthCalledWith(2, { page: 2, per_page: 200 })
    expect(wrapper.get('#group-cycle').findAll('option').map((option) => option.text())).toEqual([
      'Selecciona una opción', 'Administración', 'Informática',
    ])
    expect(wrapper.get('#group-course').findAll('option').map((option) => option.text())).toEqual([
      'Selecciona una opción', '1', '2',
    ])
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    await fillForm(wrapper)
    await flushPromises()
    expect(generatedApi.api.listCycleModules).toHaveBeenNthCalledWith(2, 'cycle-2', { page: 2, per_page: 200 })
    expect(wrapper.findAll('.form-check-label').map((label) => label.text())).toEqual(['Aplicaciones', 'Bases de datos'])
    await wrapper.get('#group-module-module-2').setValue(true)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(create).toHaveBeenCalledExactlyOnceWith({
      nombre: 'DAW 1', cycle_id: 'cycle-2', course_id: 'course-2', modelo_linguistico: 3,
    })
    expect(attach).toHaveBeenCalledWith('group-1', { year_id: 2025, modules: ['module-2'] })
    expect(router.currentRoute.value.name).toBe('adminGroups')
    wrapper.unmount()
  })

  describe('edición de grupos', () => {
      beforeEach(() => { useLanguage().setLanguage('es'); sessionStorage.clear() })
      afterEach(() => { useLanguage().setLanguage('es'); sessionStorage.clear(); vi.restoreAllMocks() })

      it('precarga los módulos del año, actualiza el grupo y sincroniza los cambios', async () => {
        mockOptions()
        vi.spyOn(generatedApi.api, 'showGroup').mockResolvedValue(response(group))
        const assigned = vi.spyOn(generatedApi.api, 'listGroupModules').mockResolvedValue(page([firstModule]))
        const update = vi.spyOn(generatedApi.api, 'updateGroup').mockResolvedValue(response({ ...group, nombre: 'Nuevo nombre' }))
        const attach = vi.spyOn(generatedApi.api, 'attachGroupModule').mockResolvedValue(response({ year_id: 2025, modules: ['module-2'] }))
        const { wrapper, router } = await mountView(2025, true)
        await flushPromises()
        expect(wrapper.get('h1').text()).toBe('Editar grupo')
        expect((wrapper.get('#group-name').element as HTMLInputElement).value).toBe('DAW 1')
        expect(assigned).toHaveBeenCalledWith('group-1', { year_id: 2025, page: 1, per_page: 200 })
        expect((wrapper.get('#group-module-module-1').element as HTMLInputElement).checked).toBe(true)
        await wrapper.get('#group-module-module-1').setValue(false)
        await wrapper.get('#group-module-module-2').setValue(true)
        await wrapper.get('#group-name').setValue('Nuevo nombre')
        await wrapper.get('form').trigger('submit')
        await flushPromises()
        expect(update).toHaveBeenCalledExactlyOnceWith('group-1', {
          nombre: 'Nuevo nombre', cycle_id: 'cycle-2', course_id: 'course-2', modelo_linguistico: 3,
        })
        expect(attach).toHaveBeenCalledExactlyOnceWith('group-1', { year_id: 2025, modules: ['module-2'] })
        expect(router.currentRoute.value.name).toBe('adminGroupsInfo')
        wrapper.unmount()
      })

      it('recarga las asignaciones al cambiar de año sin conservar la selección anterior', async () => {
        mockOptions()
        vi.mocked(generatedApi.api.listCycleModules).mockReset().mockResolvedValue(page([firstModule, secondModule]))
        vi.spyOn(generatedApi.api, 'showGroup').mockResolvedValue(response(group))
        const assigned = vi.spyOn(generatedApi.api, 'listGroupModules')
          .mockResolvedValueOnce(page([firstModule]))
          .mockResolvedValueOnce(page([secondModule]))
        const { wrapper } = await mountView(2025, true)
        await flushPromises()
        useYearStore().selectYear(2026)
        await flushPromises()
        expect(assigned).toHaveBeenLastCalledWith('group-1', { year_id: 2026, page: 1, per_page: 200 })
        expect((wrapper.get('#group-module-module-1').element as HTMLInputElement).checked).toBe(false)
        expect((wrapper.get('#group-module-module-2').element as HTMLInputElement).checked).toBe(true)
        wrapper.unmount()
      })

      it('mantiene visibles las asignaciones existentes al cambiar de ciclo', async () => {
        mockOptions()
        vi.mocked(generatedApi.api.listCycleModules).mockReset()
          .mockResolvedValueOnce(page([firstModule]))
          .mockResolvedValueOnce(page([{ ...secondModule, cycle_id: 'cycle-1' }]))
        vi.spyOn(generatedApi.api, 'showGroup').mockResolvedValue(response(group))
        vi.spyOn(generatedApi.api, 'listGroupModules').mockResolvedValue(page([firstModule]))
        const { wrapper } = await mountView(2025, true)
        await flushPromises()
        await wrapper.get('#group-cycle').setValue('cycle-1')
        await flushPromises()
        expect((wrapper.get('#group-module-module-1').element as HTMLInputElement).checked).toBe(true)
        expect(wrapper.get('label[for="group-module-module-1"]').text()).toContain('asignado de otro ciclo')
        wrapper.unmount()
      })

      it('no repite la actualización al reintentar la asignación', async () => {
        mockOptions()
        vi.spyOn(generatedApi.api, 'showGroup').mockResolvedValue(response(group))
        vi.spyOn(generatedApi.api, 'listGroupModules').mockResolvedValue(page([firstModule]))
        const update = vi.spyOn(generatedApi.api, 'updateGroup').mockResolvedValue(response(group))
        const attach = vi.spyOn(generatedApi.api, 'attachGroupModule')
          .mockRejectedValueOnce(new Error('offline'))
          .mockResolvedValueOnce(response({ year_id: 2025, modules: ['module-1'] }))
        const { wrapper } = await mountView(2025, true)
        await flushPromises()
        await wrapper.get('form').trigger('submit')
        await flushPromises()
        expect(wrapper.get('[role="alert"]').text()).toContain('El grupo se ha actualizado')
        await wrapper.get('[role="alert"] button').trigger('click')
        await flushPromises()
        expect(update).toHaveBeenCalledOnce()
        expect(attach).toHaveBeenCalledTimes(2)
        expect(attach).toHaveBeenLastCalledWith('group-1', { year_id: 2025, modules: ['module-1'] })
        wrapper.unmount()
      })

      it('impide guardar si falla la lectura de módulos asignados', async () => {
        mockOptions()
        vi.spyOn(generatedApi.api, 'showGroup').mockResolvedValue(response(group))
        vi.spyOn(generatedApi.api, 'listGroupModules').mockRejectedValueOnce(new Error('offline'))
        const update = vi.spyOn(generatedApi.api, 'updateGroup')
        const { wrapper } = await mountView(2025, true)
        await flushPromises()
        expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar los módulos.')
        await wrapper.get('form').trigger('submit')
        expect(update).not.toHaveBeenCalled()
        wrapper.unmount()
      })
    })
  it('permite reintentar si falla la carga de opciones', async () => {
    const cycles = vi.spyOn(generatedApi.api, 'listCycles').mockRejectedValueOnce(new Error('offline')).mockResolvedValue(page([cycle]))
    vi.spyOn(generatedApi.api, 'listCourses').mockResolvedValue(page([course]))
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar los ciclos y cursos.')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(cycles).toHaveBeenCalledTimes(2)
    expect(wrapper.get('#group-cycle').text()).toContain('Informática')
    wrapper.unmount()
  })

  it('mantiene los datos al fallar el guardado y permite reintentar', async () => {
    mockOptions()
    const create = vi.spyOn(generatedApi.api, 'createGroup').mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(response(group))
    const attach = vi.spyOn(generatedApi.api, 'attachGroupModule').mockResolvedValue(response({ year_id: 2025, modules: [] }))
    const { wrapper } = await mountView()
    await flushPromises()
    await fillForm(wrapper)
    await flushPromises()
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo crear el grupo.')
    expect((wrapper.get('#group-name').element as HTMLInputElement).value).toBe(' DAW 1 ')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(create).toHaveBeenCalledTimes(2)
    expect(attach).toHaveBeenCalledWith('group-1', { year_id: 2025, modules: [] })
    wrapper.unmount()
  })

  it('no guarda si no hay año seleccionado', async () => {
    mockOptions()
    const create = vi.spyOn(generatedApi.api, 'createGroup')
    const { wrapper } = await mountView(null)
    await flushPromises()
    await fillForm(wrapper)
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('Selecciona un año académico')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    await wrapper.get('form').trigger('submit')
    expect(create).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('reintenta la asignación sin volver a crear el grupo', async () => {
    mockOptions()
    const create = vi.spyOn(generatedApi.api, 'createGroup').mockResolvedValue(response(group))
    const attach = vi.spyOn(generatedApi.api, 'attachGroupModule')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(response({ year_id: 2025, modules: ['module-1'] }))
    const { wrapper, router } = await mountView()
    await flushPromises()
    await fillForm(wrapper)
    await flushPromises()
    await wrapper.get('#group-module-module-1').setValue(true)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('El grupo se ha creado')
    useYearStore().selectYear(2026)
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(create).toHaveBeenCalledOnce()
    expect(attach).toHaveBeenCalledTimes(2)
    expect(attach).toHaveBeenLastCalledWith('group-1', { year_id: 2025, modules: ['module-1'] })
    expect(router.currentRoute.value.name).toBe('adminGroups')
    wrapper.unmount()
  })

  it('descarta respuestas anteriores al cambiar de ciclo y limpia la selección', async () => {
    mockOptions()
    vi.mocked(generatedApi.api.listCycleModules).mockReset()
    let resolveFirst!: (value: AxiosResponse<Pagination & { data: Module[] }>) => void
    vi.mocked(generatedApi.api.listCycleModules)
      .mockImplementationOnce(() => new Promise((resolve) => { resolveFirst = resolve }))
      .mockResolvedValueOnce(page([secondModule]))
      .mockResolvedValueOnce(page([firstModule]))
    const { wrapper } = await mountView()
    await flushPromises()
    await wrapper.get('#group-cycle').setValue('cycle-1')
    await wrapper.get('#group-cycle').setValue('cycle-2')
    await flushPromises()
    await wrapper.get('#group-module-module-2').setValue(true)
    resolveFirst(page([firstModule]))
    await flushPromises()
    expect(wrapper.findAll('.form-check-label').map((label) => label.text())).toEqual(['Aplicaciones'])
    await wrapper.get('#group-cycle').setValue('cycle-1')
    await flushPromises()
    expect(wrapper.find('#group-module-module-2').exists()).toBe(false)
    expect((wrapper.get('#group-module-module-1').element as HTMLInputElement).checked).toBe(false)
    wrapper.unmount()
  })

  it('impide guardar si falla la carga de módulos y permite reintentar', async () => {
    mockOptions()
    vi.mocked(generatedApi.api.listCycleModules).mockReset()
    vi.mocked(generatedApi.api.listCycleModules).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(page([firstModule]))
    const { wrapper } = await mountView()
    await flushPromises()
    await fillForm(wrapper)
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar los módulos.')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(wrapper.find('#group-module-module-1').exists()).toBe(true)
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeUndefined()
    wrapper.unmount()
  })
})
