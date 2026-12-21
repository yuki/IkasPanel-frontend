import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import ClassRoomView from '@/views/notebooks/classRoomView.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { useNotebookStore } from '@/stores/notebook'
import type { NotebookListItem } from '@/types/api'

function response<T>(data: T): AxiosResponse<T> {
  return { data, status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() } }
}

const notebook: NotebookListItem = {
  id: 'one', group_id: 'group', module_id: 'module', user_id: 1, year_id: 2026,
  group: { id: 'group', nombre: 'Grupo' },
  module: { id: 'module', nombre: 'Módulo', nombre_eus: 'Modulua', horas: 100 },
}
const students = [
  { id: 'student-1', nombre: 'Ane', apellido1: 'García', apellido2: null,
    group_course_id: 'course', group_course_nombre: 'Curso', course_id: null },
  { id: 'student-2', nombre: 'Iker', apellido1: 'López', apellido2: 'Pérez',
    group_course_id: 'course', group_course_nombre: 'Curso', course_id: 'course' },
]

async function mountView() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/notebooks/:id/classroom', component: ClassRoomView }],
  })
  await router.push('/notebooks/one/classroom')
  const wrapper = mount(ClassRoomView, { global: { plugins: [pinia, router] } })
  return { wrapper, router }
}

afterEach(() => {
  vi.restoreAllMocks()
  useLanguage().setLanguage('es')
})

describe('distribución del aula', () => {
  it('carga el alumnado, guarda sus posiciones y conserva los demás ajustes', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response({
      ...notebook, settings: { theme: 'blue', weeklyHours: { monday: 2 } },
    }))
    const list = vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    const update = vi.spyOn(generatedApi.api, 'updateNotebook').mockResolvedValue(response(notebook))
    const { wrapper } = await mountView()
    await flushPromises()
    expect(list).toHaveBeenCalledExactlyOnceWith('one')
    expect(wrapper.findAll('.student-card').map((card) => card.text())).toEqual(['García, Ane', 'López Pérez, Iker'])
    await wrapper.findAll('.student-card')[0]!.trigger('dragstart')
    await wrapper.findAll('.classroom-cell')[1]!.trigger('drop')
    await wrapper.get('button.btn-primary').trigger('click')
    await flushPromises()
    const settings = {
      theme: 'blue', weeklyHours: { monday: 2 },
      classroom: {
        columns: 8, rows: 6,
        positions: [
          { student_id: 'student-1', x: 1, y: 0 },
          { student_id: 'student-2', x: null, y: null },
        ],
      },
    }
    expect(update).toHaveBeenCalledExactlyOnceWith('one', { settings })
    expect(useNotebookStore().notebook?.settings).toEqual(settings)
    expect(wrapper.get('[role="status"]').text()).toContain('guardada')
    wrapper.unmount()
  })

  it('recupera la distribución y concilia los cambios de alumnado', async () => {
    const layout = {
      columns: 2, rows: 1, positions: [
        { student_id: 'student-1', x: 1, y: 0 },
        { student_id: 'former-student', x: 0, y: 0 },
      ],
    }
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response({ ...notebook, settings: { classroom: layout } }))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.findAll('.classroom-cell')).toHaveLength(2)
    expect(wrapper.findAll('.classroom-cell')[1]!.text()).toContain('García, Ane')
    expect(wrapper.get('.col-xl-2').text()).toContain('López Pérez, Iker')
    expect(wrapper.text()).toContain('1 de 2 alumnos colocados')
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('2 ikasletik 1 kokatuta')
    expect(wrapper.text()).toContain('Arbela')
    wrapper.unmount()
  })

  it('permite reintentar errores de carga y guardado', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents')
      .mockRejectedValueOnce(new Error('offline')).mockResolvedValue(response(students))
    const update = vi.spyOn(generatedApi.api, 'updateNotebook')
      .mockRejectedValueOnce(new Error('offline')).mockResolvedValue(response(notebook))
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    await wrapper.get('button.btn-primary').trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo guardar')
    expect(useNotebookStore().notebook?.settings).toBeUndefined()
    await wrapper.get('button.btn-primary').trigger('click')
    await flushPromises()
    expect(update).toHaveBeenCalledTimes(2)
    expect(wrapper.get('[role="status"]').text()).toContain('guardada')
    wrapper.unmount()
  })

  it('bloquea cambios y guardados repetidos mientras guarda', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    let finish!: (value: AxiosResponse<NotebookListItem>) => void
    const update = vi.spyOn(generatedApi.api, 'updateNotebook')
      .mockReturnValueOnce(new Promise((resolve) => { finish = resolve }))
    const { wrapper } = await mountView()
    await flushPromises()
    await wrapper.get('button.btn-primary').trigger('click')
    expect(wrapper.get('fieldset').attributes('disabled')).toBeDefined()
    expect(wrapper.findAll('.student-card')[0]!.attributes('draggable')).toBe('false')
    await wrapper.findAll('.student-card')[0]!.trigger('dragstart')
    await wrapper.findAll('.classroom-cell')[0]!.trigger('drop')
    await wrapper.get('button.btn-primary').trigger('click')
    expect(update).toHaveBeenCalledOnce()
    expect(wrapper.findAll('.classroom-cell')[0]!.find('.student-card').exists()).toBe(false)
    finish(response(notebook))
    await flushPromises()
    expect(wrapper.get('[role="status"]').text()).toContain('guardada')
    wrapper.unmount()
  })

  it('rechaza distribuciones inválidas sin sobrescribirlas', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response({
      ...notebook,
      settings: { classroom: { columns: 2, rows: 1, positions: [
        { student_id: 'student-1', x: 0, y: 0 },
        { student_id: 'student-2', x: 0, y: 0 },
      ] } },
    }))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    const update = vi.spyOn(generatedApi.api, 'updateNotebook')
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('formato no válido')
    expect(wrapper.find('button.btn-primary').exists()).toBe(false)
    expect(update).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('descarta cargas antiguas al cambiar de cuaderno', async () => {
    let finish!: (value: AxiosResponse<typeof students>) => void
    vi.spyOn(generatedApi.api, 'showNotebook')
      .mockResolvedValueOnce(response(notebook))
      .mockResolvedValueOnce(response({ ...notebook, id: 'two' }))
    vi.spyOn(generatedApi.api, 'listNotebookStudents')
      .mockReturnValueOnce(new Promise((resolve) => { finish = resolve }))
      .mockResolvedValueOnce(response([students[1]!]))
    const update = vi.spyOn(generatedApi.api, 'updateNotebook').mockResolvedValue(response(notebook))
    const { wrapper, router } = await mountView()
    await router.push('/notebooks/two/classroom')
    await flushPromises()
    finish(response(students))
    await flushPromises()
    expect(wrapper.text()).toContain('López Pérez, Iker')
    expect(wrapper.text()).not.toContain('García, Ane')
    await wrapper.get('button.btn-primary').trigger('click')
    await flushPromises()
    expect(update).toHaveBeenCalledWith('two', expect.objectContaining({ settings: expect.objectContaining({
      classroom: expect.objectContaining({ positions: [{ student_id: 'student-2', x: null, y: null }] }),
    }) }))
    wrapper.unmount()
  })
})
