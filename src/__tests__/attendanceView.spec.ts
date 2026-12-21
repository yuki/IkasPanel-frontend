import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import AttendanceView from '@/views/notebooks/attendanceView.vue'
import AttendanceTable from '@/components/notebooks/AttendanceTable.vue'
import NavBar from '@/components/main/navBar.vue'
import { confirmAttendanceNavigation } from '@/composables/useAttendanceAutosave'
import router from '@/router'
import { ApiError, generatedApi } from '@/services/api'
import type { StudentAttendanceSnapshot } from '@/services/attendanceService'
import { useLanguage } from '@/services/language'
import { useNotebookStore } from '@/stores/notebook'
import { useAuthStore } from '@/stores/auth'
import type { NotebookListItem, NotebookStudentAttendance, NotebookStudentsAttendanceItem } from '@/types/api'

function response<T>(data: T, etag = '"v1"'): AxiosResponse<T> {
  return { data, status: 200, statusText: 'OK', headers: { etag }, config: { headers: new AxiosHeaders() } }
}

function snapshot(absences: Record<string, number> = {}): StudentAttendanceSnapshot {
  return { records: [], etag: '"v1"', absences, observations: {}, justified: 0, previousAbsences: 0 }
}

function mockDialog(dialog: HTMLDialogElement) {
  dialog.showModal = () => { dialog.open = true }
  dialog.close = () => {
    dialog.open = false
    dialog.dispatchEvent(new Event('close'))
  }
}

const notebook: NotebookListItem = {
  id: 'one', group_id: 'group', module_id: 'module', user_id: 1, year_id: 2026,
  group: { id: 'group', nombre: 'Grupo' }, module: { id: 'module', nombre: 'Módulo', nombre_eus: 'Modulua', horas: 100 },
  settings: {
    classSessions: {
      E1: [{ data: '2026-09-07', duration: 2 }, { data: '2026-09-09', duration: 3 }],
      E2: [{ data: '2026-10-05', duration: 4 }],
      E3: [],
    },
  },
}
const students = [
  { id: 'student-uuid', nombre: 'Ane', apellido1: 'García', apellido2: null,
    group_course_id: 'course', group_course_nombre: 'Curso', course_id: null },
  { id: 'other-uuid', nombre: 'Iker', apellido1: 'López', apellido2: 'Pérez',
    group_course_id: 'course', group_course_nombre: 'Curso', course_id: 'course' },
]

function attendanceList(
  first: NotebookStudentAttendance = { attendance: [] },
  etag = '"v1"',
): NotebookStudentsAttendanceItem[] {
  return [
    { student_id: 'other-uuid', attendance: [], etag: '"other"' },
    { student_id: 'student-uuid', attendance: first.attendance, etag },
  ]
}

async function mountView() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/notebooks/:id/attendance', component: AttendanceView }],
  })
  router.beforeEach(() => confirmAttendanceNavigation())
  await router.push('/notebooks/one/attendance')
  const wrapper = mount({
    props: { evaluacion: { type: String, required: true } },
    template: '<RouterView v-slot="{ Component }"><component :is="Component" :evaluacion="evaluacion" apartado="attendance" /></RouterView>',
  }, {
    props: { evaluacion: 'e1', apartado: 'attendance' },
    global: { plugins: [pinia, router] },
  })
  return { router, wrapper }
}

describe('asistencia del cuaderno', () => {
  beforeEach(() => {
    vi.spyOn(generatedApi.api, 'showNotebookStudentAttendance').mockResolvedValue(response({ attendance: [] }))
    vi.spyOn(generatedApi.api, 'listNotebookStudentsAttendance').mockResolvedValue(response(attendanceList()))
    vi.spyOn(generatedApi.api, 'updateNotebookStudentAttendance')
      .mockImplementation(async (_notebook, _student, data) => response(data, '"v2"'))
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    useLanguage().setLanguage('es')
  })

  it('muestra el alumnado y solo las sesiones de la evaluación, con su duración', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    const list = vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    const { wrapper } = await mountView()
    await flushPromises()

    expect(list).toHaveBeenCalledExactlyOnceWith('one')
    expect(generatedApi.api.listNotebookStudentsAttendance).toHaveBeenCalledExactlyOnceWith('one')
    expect(generatedApi.api.showNotebookStudentAttendance).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('García, Ane')
    expect(wrapper.text()).toContain('López Pérez, Iker')
    expect(wrapper.text()).toContain('07/09')
    expect(wrapper.text()).toContain('09/09')
    expect(wrapper.text()).not.toContain('08/09')
    expect(wrapper.text()).not.toContain('Guardado')
    expect(wrapper.findAll('tbody tr')[0]!.findAll('td')[6]!.text()).toBe('0.0%')

    await wrapper.findAll('tbody tr')[0]!.findAll('input')[1]!.setValue('1')
    expect(wrapper.findAll('tbody tr')[0]!.text()).toContain('20.0%')
    await wrapper.setProps({ evaluacion: 'e2' })
    await flushPromises()
    expect(wrapper.text()).toContain('05/10')
    expect(wrapper.text()).not.toContain('07/09')
    await wrapper.setProps({ evaluacion: 'e3' })
    await flushPromises()
    expect(wrapper.findAll('tbody tr')[0]!.findAll('input')).toHaveLength(1)
    expect(wrapper.findAll('tbody tr')[0]!.findAll('td')[1]!.text()).toBe('—')
    wrapper.unmount()
  })

  it('muestra la evaluación de la ruta y la traduce al cambiar de idioma', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const auth = useAuthStore()
    auth.user = { id: 1, name: 'Test', roles: [], permissions: [] }
    vi.spyOn(auth, 'fetchUser').mockResolvedValue()
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    await router.push('/notebooks/one/e1/attendance')
    const wrapper = mount({ template: '<RouterView />' }, { global: { plugins: [pinia, router] } })
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('Asistencia · 1ª Evaluación')
    await router.push('/notebooks/one/e2/attendance')
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('Asistencia · 2ª Evaluación')
    useLanguage().setLanguage('eu')
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('Asistentzia · 2. Ebaluazioa')
    await router.push('/notebooks/one/e3/attendance')
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('Asistentzia · 3. Ebaluazioa')
    wrapper.unmount()
  })

  it('muestra la duración de cada sesión debajo de su fecha', async () => {
    const table = mount(AttendanceTable, {
      props: {
        notebookId: 'one',
        evaluationId: 'e1',
        students: [],
        sessions: [{ data: '2026-09-07', duration: 2 }, { data: '2026-09-09', duration: 1.5 }],
      },
    })
    const rows = table.findAll('thead tr')
    expect(rows[0]!.findAll('th').slice(-2).map((header) => header.text()))
      .toEqual([expect.stringContaining('07/09'), expect.stringContaining('09/09')])
    expect(rows[1]!.findAll('th').slice(-2).map((header) => header.text())).toEqual(['2 h', '1.5 h'])
    await table.setProps({ sessions: [{ data: '2026-09-09', duration: 3 }] })
    expect(table.findAll('thead tr')[1]!.findAll('th').slice(-1)[0]!.text()).toBe('3 h')
    table.unmount()
  })

  it('acumula las faltas hasta cada evaluación y marca solo las que superan el 20% del módulo', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response({
      ...notebook,
      module: { ...notebook.module, horas: 10 },
      settings: { classSessions: {
        E1: [{ data: '2026-09-07', duration: 2 }],
        E2: [{ data: '2026-10-05', duration: 4 }],
        E3: [{ data: '2027-01-11', duration: 2 }],
      } },
    }))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    vi.mocked(generatedApi.api.listNotebookStudentsAttendance).mockResolvedValue(
      response(attendanceList({ attendance: [
        { evaluation: 'e1', absences: [{ date: '2026-09-07', hours: 2 }] },
        { evaluation: 'e2', absences: [{ date: '2026-10-05', hours: 0 }] },
        { evaluation: 'e3', absences: [{ date: '2027-01-11', hours: 1 }] },
      ] })),
    )
    const { wrapper } = await mountView()
    await flushPromises()
    vi.useFakeTimers()
    const courseCell = (index = 0) => wrapper.findAll('tbody tr')[index]!.findAll('td')[6]!
    expect(courseCell().text()).toBe('20.0%')
    expect(courseCell().classes()).not.toContain('text-danger')
    expect(courseCell(1).text()).toBe('0.0%')
    const firstInput = wrapper.findAll('tbody tr')[0]!.findAll('input')[1]!
    await firstInput.setValue('1.9')
    expect(courseCell().text()).toBe('19.0%')
    expect(courseCell().classes()).not.toContain('text-danger')
    await firstInput.setValue('2')
    await vi.advanceTimersByTimeAsync(1500)
    await wrapper.setProps({ evaluacion: 'e2' })
    await vi.advanceTimersByTimeAsync(0)
    expect(courseCell().text()).toBe('20.0%')
    expect(courseCell().classes()).not.toContain('text-danger')
    await wrapper.findAll('tbody tr')[0]!.findAll('input')[1]!.setValue('0.001')
    expect(courseCell().text()).toContain('20.0%')
    expect(courseCell().classes()).toContain('text-danger')
    expect(courseCell().text()).toContain('Supera el 20%')
    await vi.advanceTimersByTimeAsync(1500)
    await wrapper.setProps({ evaluacion: 'e3' })
    await vi.advanceTimersByTimeAsync(0)
    expect(courseCell().text()).toContain('30.0%')
    expect(courseCell().classes()).toContain('text-danger')
    expect(courseCell(1).text()).toBe('0.0%')
    wrapper.unmount()
  })

  it.each([null, 0, -1])('muestra el porcentaje como no disponible si las horas del módulo son %s', async (hours) => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response({
      ...notebook, module: { ...notebook.module, horas: hours },
    }))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    const { wrapper } = await mountView()
    await flushPromises()
    const cell = wrapper.findAll('tbody tr')[0]!.findAll('td')[6]!
    expect(cell.text()).toBe('—')
    expect(cell.attributes('title')).toContain('No se dispone de horas')
    expect(cell.classes()).not.toContain('text-danger')
    wrapper.unmount()
  })

  it('informa del error si una evaluación anterior tiene faltas inválidas', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    vi.mocked(generatedApi.api.listNotebookStudentsAttendance)
      .mockResolvedValue(response(attendanceList({ attendance: [{ evaluation: 'e1', absences: [{ date: '2026-09-07' }] }] })))
    const { wrapper } = await mountView()
    await flushPromises()
    await wrapper.setProps({ evaluacion: 'e2' })
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo cargar')
    expect(wrapper.find('table').exists()).toBe(false)
    wrapper.unmount()
  })

  it('identifica al alumnado cuyo curso de matrícula es distinto al del grupo', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response([
      ...students,
      { ...students[1]!, id: 'repeater-uuid', nombre: 'Nerea', course_id: 'other-course' },
    ]))
    vi.mocked(generatedApi.api.listNotebookStudentsAttendance).mockResolvedValue(response([
      ...attendanceList(), { student_id: 'repeater-uuid', attendance: [], etag: '"repeater"' },
    ]))
    const { wrapper } = await mountView()
    await flushPromises()
    const rows = wrapper.findAll('tbody tr')
    expect(rows[0]!.get('abbr').text()).toBe('(R)')
    expect(rows[0]!.get('abbr').attributes('title')).toBe('Repetidor')
    expect(rows[0]!.get('abbr').classes()).toContain('text-danger')
    expect(rows[1]!.find('abbr').exists()).toBe(false)
    expect(rows[2]!.get('abbr').text()).toBe('(R)')
    useLanguage().setLanguage('eu')
    await flushPromises()
    expect(rows[2]!.get('abbr').attributes('title')).toBe('Errepikatzailea')
    wrapper.unmount()
  })

  it('localiza los días desde el menú aunque Intl no admita euskera', async () => {
    useLanguage().setLanguage('es')
    const DateTimeFormat = Intl.DateTimeFormat
    vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function (_locale, options) {
      return new DateTimeFormat('es-ES', options)
    })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: ['notebooks', 'covers', 'issues', 'absences'].map((name) => ({
        path: `/${name}`, name, component: { template: '<div />' },
      })),
    })
    await router.push('/notebooks')
    const table = mount({
      components: { AttendanceTable, NavBar },
      data: () => ({
        students: [{ id: 'student', name: 'García, Ane', isRepeater: false, attendance: snapshot() }],
        sessions: [{ data: '2026-09-07', duration: 2 }, { data: '2026-09-09', duration: 2 }],
      }),
      template: '<div><NavBar /><AttendanceTable notebook-id="one" evaluation-id="e1" :students="students" :sessions="sessions" /></div>',
    }, {
      global: { plugins: [createPinia(), router] },
    })
    const headers = () => table.findAll('thead tr')[0]!.findAll('th').slice(-2).map((header) => header.text())
    expect(headers()).toEqual(['lun, 07/09', 'mié, 09/09'])
    expect(table.find('tbody input[aria-label*="lun"]').exists()).toBe(true)
    const buttons = table.get('[role="group"][aria-label="Idioma"]').findAll('button')
    await buttons[0]!.trigger('click')
    expect(headers()).toEqual(['al, 07/09', 'az, 09/09'])
    expect(table.findAll('thead tr')[1]!.findAll('th').slice(-2).map((header) => header.text()))
      .toEqual(['2 o', '2 o'])
    expect(table.find('tbody input[aria-label*="al, 07/09"]').exists()).toBe(true)
    await buttons[1]!.trigger('click')
    expect(headers()).toEqual(['lun, 07/09', 'mié, 09/09'])
    expect(table.findAll('thead tr')[1]!.findAll('th').slice(-2).map((header) => header.text()))
      .toEqual(['2 h', '2 h'])
    table.unmount()
  })

  it('autoguarda 1,5 segundos después de la última edición usando la evaluación y el UUID del alumno', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    const put = vi.mocked(generatedApi.api.updateNotebookStudentAttendance)
    const { wrapper } = await mountView()
    await flushPromises()
    vi.useFakeTimers()
    const input = wrapper.findAll('tbody tr')[0]!.findAll('input')[1]!
    await input.setValue('1')
    await vi.advanceTimersByTimeAsync(1000)
    await input.setValue('2')
    await vi.advanceTimersByTimeAsync(1499)
    expect(put).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(put).toHaveBeenCalledExactlyOnceWith(
      'one', 'student-uuid',
      { attendance: [{ evaluation: 'e1', absences: [{ date: '2026-09-07', hours: 2 }], justified: 0 }] },
      { headers: { 'If-Match': '"v1"' } },
    )
    wrapper.unmount()
  })

  it('asocia la asistencia y el ETag a cada alumno aunque la respuesta conjunta esté desordenada', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    vi.mocked(generatedApi.api.listNotebookStudentsAttendance).mockResolvedValue(response([
      { student_id: 'other-uuid', etag: '"other-version"', attendance: [
        { evaluation: 'e1', justified: 0, absences: [{ date: '2026-09-07', hours: 2, observation: 'Otra' }] },
      ] },
      { student_id: 'student-uuid', etag: '"first-version"', attendance: [
        { evaluation: 'e1', justified: 0, absences: [{ date: '2026-09-07', hours: 1 }] },
        { evaluation: 'e2', absences: [{ date: '2026-10-05', hours: 3 }] },
      ] },
    ]))
    const put = vi.mocked(generatedApi.api.updateNotebookStudentAttendance)
    const { wrapper } = await mountView()
    await flushPromises()
    const rows = wrapper.findAll('tbody tr')
    expect((rows[0]!.findAll('input')[1]!.element as HTMLInputElement).value).toBe('1')
    expect((rows[1]!.findAll('input')[1]!.element as HTMLInputElement).value).toBe('2')
    expect(rows[1]!.find('td[title="Otra"]').exists()).toBe(true)
    vi.useFakeTimers()
    await rows[0]!.findAll('input')[1]!.setValue('2')
    await rows[1]!.findAll('input')[1]!.setValue('1')
    await vi.advanceTimersByTimeAsync(1500)
    expect(put).toHaveBeenCalledTimes(2)
    expect(put).toHaveBeenCalledWith(
      'one', 'student-uuid', { attendance: [
        { evaluation: 'e1', justified: 0, absences: [{ date: '2026-09-07', hours: 2 }] },
        { evaluation: 'e2', absences: [{ date: '2026-10-05', hours: 3 }] },
      ] }, { headers: { 'If-Match': '"first-version"' } },
    )
    expect(put).toHaveBeenCalledWith(
      'one', 'other-uuid', { attendance: [
        { evaluation: 'e1', justified: 0, absences: [{ date: '2026-09-07', hours: 1, observation: 'Otra' }] },
      ] }, { headers: { 'If-Match': '"other-version"' } },
    )
    expect(generatedApi.api.showNotebookStudentAttendance).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('guarda las faltas y las observaciones de la celda', async () => {
    const put = vi.mocked(generatedApi.api.updateNotebookStudentAttendance)
    vi.useFakeTimers()
    const table = mount(AttendanceTable, {
      attachTo: document.body,
      props: {
        notebookId: 'one',
        evaluationId: 'e1',
        students: [{ id: 'student', name: 'García, Ane', isRepeater: false, attendance: snapshot() }],
        sessions: [{ data: '2026-09-07', duration: 2 }, { data: '2026-09-09', duration: 3 }],
      },
    })
    const dialog = table.get('dialog').element as HTMLDialogElement
    mockDialog(dialog)
    const button = table.get('tbody button[aria-label*="07/09"]')
    await button.trigger('click')
    expect(dialog.open).toBe(true)
    expect(table.get('dialog').text()).toContain('García, Ane')
    expect(table.get('dialog').text()).toContain('07/09')
    await table.get('#attendance-dialog-hours').setValue('1.5')
    await table.get('#attendance-dialog-observation').setValue('Cita médica')
    await table.get('dialog form').trigger('submit')
    expect(dialog.open).toBe(false)
    expect(document.activeElement).toBe(button.element)
    const cell = button.element.closest('td')!
    expect(cell.title).toBe('Cita médica')
    expect(button.attributes('title')).toBe('Cita médica')
    expect(cell.querySelector('.observation-indicator')).not.toBeNull()
    expect((cell.querySelector('input') as HTMLInputElement).value).toBe('1.5')
    expect(table.findAll('.observation-indicator')).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(5000)
    expect(put).toHaveBeenCalledExactlyOnceWith(
      'one', 'student',
      { attendance: [{ evaluation: 'e1', justified: 0,
        absences: [{ date: '2026-09-07', hours: 1.5, observation: 'Cita médica' }] }] },
      { headers: { 'If-Match': '"v1"' } },
    )
    expect(table.text()).toContain('Guardado')
    await button.trigger('click')
    expect((table.get('#attendance-dialog-hours').element as HTMLInputElement).value).toBe('1.5')
    expect((table.get('#attendance-dialog-observation').element as HTMLTextAreaElement).value).toBe('Cita médica')
    await table.get('#attendance-dialog-observation').setValue('')
    await table.get('dialog form').trigger('submit')
    expect(cell.querySelector('.observation-indicator')).toBeNull()
    expect(cell.hasAttribute('title')).toBe(false)
    await vi.advanceTimersByTimeAsync(5000)
    expect(put).toHaveBeenLastCalledWith(
      'one', 'student',
      { attendance: [{ evaluation: 'e1', justified: 0, absences: [{ date: '2026-09-07', hours: 1.5 }] }] },
      { headers: { 'If-Match': '"v2"' } },
    )
    table.unmount()
  })

  it('permite observaciones sin faltas, valida el diálogo y avisa antes de perderlas', async () => {
    const put = vi.mocked(generatedApi.api.updateNotebookStudentAttendance)
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    vi.useFakeTimers()
    const table = mount(AttendanceTable, {
      props: {
        notebookId: 'one',
        evaluationId: 'e1',
        students: [{ id: 'student', name: 'García, Ane', isRepeater: false, attendance: snapshot() }],
        sessions: [{ data: '2026-09-07', duration: 2 }],
      },
    })
    const dialog = table.get('dialog').element as HTMLDialogElement
    mockDialog(dialog)
    const button = table.get('tbody button[aria-label*="07/09"]')
    await button.trigger('click')
    await table.get('#attendance-dialog-hours').setValue('3')
    expect(table.get('dialog button[type="submit"]').attributes('disabled')).toBeDefined()
    expect(table.get('dialog [role="alert"]').text()).toContain('Revisa las horas')
    await table.get('dialog button[type="button"]').trigger('click')
    expect(confirmAttendanceNavigation()).toBe(true)
    await button.trigger('click')
    await table.get('#attendance-dialog-observation').setValue('Observación sin falta')
    expect(confirmAttendanceNavigation()).toBe(false)
    await table.get('dialog form').trigger('submit')
    expect(button.attributes('title')).toBe('Observación sin falta')
    expect(confirmAttendanceNavigation()).toBe(false)
    const unload = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(unload)
    expect(unload.defaultPrevented).toBe(true)
    await vi.advanceTimersByTimeAsync(5000)
    expect(put).toHaveBeenCalledExactlyOnceWith(
      'one', 'student',
      { attendance: [{ evaluation: 'e1', justified: 0,
        absences: [{ date: '2026-09-07', hours: 0, observation: 'Observación sin falta' }] }] },
      { headers: { 'If-Match': '"v1"' } },
    )
    expect(confirmAttendanceNavigation()).toBe(true)
    expect(confirm).toHaveBeenCalledTimes(2)
    table.unmount()
  })

  it('no guarda ausencias inválidas ni justificadas superiores al total', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    const put = vi.mocked(generatedApi.api.updateNotebookStudentAttendance)
    const { wrapper } = await mountView()
    await flushPromises()
    vi.useFakeTimers()
    const inputs = wrapper.findAll('tbody tr')[0]!.findAll('input')
    expect(inputs[1]!.attributes('max')).toBe('2')
    expect(inputs[1]!.attributes('aria-label')).toContain('García, Ane')
    await inputs[1]!.setValue('1')
    await inputs[1]!.setValue('-1')
    await vi.advanceTimersByTimeAsync(5000)
    expect(put).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Revisa las horas')
    await inputs[1]!.setValue('3')
    await vi.advanceTimersByTimeAsync(5000)
    expect(put).not.toHaveBeenCalled()
    await inputs[1]!.setValue('1')
    await inputs[0]!.setValue('2')
    await vi.advanceTimersByTimeAsync(5000)
    expect(put).not.toHaveBeenCalled()
    await inputs[0]!.setValue('1')
    await vi.advanceTimersByTimeAsync(5000)
    expect(put).toHaveBeenCalledExactlyOnceWith(
      'one', 'student-uuid',
      { attendance: [{ evaluation: 'e1', absences: [{ date: '2026-09-07', hours: 1 }], justified: 1 }] },
      { headers: { 'If-Match': '"v1"' } },
    )
    wrapper.unmount()
  })

  it('admite horas decimales justificadas sin errores de redondeo', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    const put = vi.mocked(generatedApi.api.updateNotebookStudentAttendance)
    const { wrapper } = await mountView()
    await flushPromises()
    vi.useFakeTimers()
    const inputs = wrapper.findAll('tbody tr')[0]!.findAll('input')
    await inputs[1]!.setValue('0.7')
    await inputs[2]!.setValue('0.1')
    await inputs[0]!.setValue('0.8')
    await vi.advanceTimersByTimeAsync(5000)
    expect(put).toHaveBeenCalledTimes(1)
    expect(wrapper.text()).not.toContain('Revisa las horas')
    wrapper.unmount()
  })

  it('no considera guardada una edición inválida realizada durante una petición', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    let resolveSave!: (value: AxiosResponse<NotebookStudentAttendance>) => void
    const put = vi.mocked(generatedApi.api.updateNotebookStudentAttendance)
    put.mockReturnValueOnce(new Promise((resolve) => { resolveSave = resolve }))
    const { wrapper } = await mountView()
    await flushPromises()
    vi.useFakeTimers()
    const input = wrapper.findAll('tbody tr')[0]!.findAll('input')[1]!
    await input.setValue('1')
    await vi.advanceTimersByTimeAsync(5000)
    expect(put).toHaveBeenCalledTimes(1)
    await input.setValue('3')
    resolveSave(response({ attendance: [{ evaluation: 'e1', justified: 0, absences: [{ date: '2026-09-07', hours: 1 }] }] }, '"v2"'))
    await vi.advanceTimersByTimeAsync(5000)
    expect(put).toHaveBeenCalledTimes(1)
    expect(wrapper.text()).toContain('Revisa las horas')
    expect(wrapper.text()).not.toContain('Guardado')
    await input.setValue('2')
    await vi.advanceTimersByTimeAsync(5000)
    expect(put).toHaveBeenCalledTimes(2)
    expect(wrapper.text()).toContain('Guardado')
    wrapper.unmount()
  })

  it('no envía cambios descartados que estaban en cola detrás de un guardado', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    let resolveSave!: (value: AxiosResponse<NotebookStudentAttendance>) => void
    const put = vi.mocked(generatedApi.api.updateNotebookStudentAttendance)
    put.mockReturnValueOnce(new Promise((resolve) => { resolveSave = resolve }))
    const { wrapper } = await mountView()
    await flushPromises()
    vi.useFakeTimers()
    const input = wrapper.findAll('tbody tr')[0]!.findAll('input')[1]!
    await input.setValue('1')
    await vi.advanceTimersByTimeAsync(5000)
    await input.setValue('2')
    await vi.advanceTimersByTimeAsync(5000)
    wrapper.unmount()
    resolveSave(response({ attendance: [{ evaluation: 'e1', justified: 0, absences: [{ date: '2026-09-07', hours: 1 }] }] }, '"v2"'))
    await vi.advanceTimersByTimeAsync(5000)
    expect(put).toHaveBeenCalledTimes(1)
  })

  it('avisa antes de abandonar cambios pendientes o cerrar la página', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook')
      .mockResolvedValueOnce(response(notebook))
      .mockResolvedValueOnce(response({ ...notebook, id: 'two' }))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    const { router, wrapper } = await mountView()
    await flushPromises()
    router.beforeEach((to) => {
      useNotebookStore().selectNotebook(typeof to.params.id === 'string' ? to.params.id : null)
    })
    await wrapper.findAll('tbody tr')[0]!.findAll('input')[1]!.setValue('1')
    const unload = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(unload)
    expect(unload.defaultPrevented).toBe(true)
    await router.push('/notebooks/two/attendance')
    expect(router.currentRoute.value.params.id).toBe('one')
    expect(useNotebookStore().notebook?.id).toBe('one')
    await router.push('/notebooks/two/attendance')
    expect(router.currentRoute.value.params.id).toBe('two')
    expect(confirm).toHaveBeenCalledTimes(2)
    wrapper.unmount()
    const afterUnmount = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(afterUnmount)
    expect(afterUnmount.defaultPrevented).toBe(false)
  })

  it('conserva una edición pendiente cuando se actualiza la lista de alumnos', async () => {
    vi.useFakeTimers()
    const table = mount(AttendanceTable, {
      props: {
        notebookId: 'one',
        evaluationId: 'e1',
        students: [{ id: 'student', name: 'Ane', isRepeater: false, attendance: snapshot({ '2026-09-07': 0 }) }],
        sessions: [{ data: '2026-09-07', duration: 2 }],
      },
    })
    await table.findAll('tbody input')[1]!.setValue('1')
    await table.setProps({
      students: [{ id: 'student', name: 'Ane García', isRepeater: false, attendance: snapshot({ '2026-09-07': 0 }) }],
    })
    expect((table.findAll('tbody input')[1]!.element as HTMLInputElement).value).toBe('1')
    expect(table.text()).toContain('Ane García')
    table.unmount()
  })

  it('carga la asistencia existente y conserva las demás evaluaciones y campos ajenos', async () => {
    const stored = {
      attendance: [
        { evaluation: 'e2', justified: 3, absences: [{ date: '2026-10-05', hours: 3, observation: 'Otra evaluación' }] },
        { evaluation: 'e1', justified: 0, custom: 'conservar',
          absences: [
            { date: '2026-09-07', hours: 1, observation: 'Anterior', custom: 'conservar' },
            { date: '2026-08-31', hours: 1, observation: 'Otra sesión' },
          ] },
      ],
    }
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    vi.mocked(generatedApi.api.listNotebookStudentsAttendance)
      .mockResolvedValueOnce(response(attendanceList(stored, '"original"')))
    const put = vi.mocked(generatedApi.api.updateNotebookStudentAttendance)
    const { wrapper } = await mountView()
    await flushPromises()
    const row = wrapper.findAll('tbody tr')[0]!
    expect((row.findAll('input')[1]!.element as HTMLInputElement).value).toBe('1')
    expect(row.find('td[title="Anterior"]').exists()).toBe(true)
    expect(row.findAll('td')[6]!.text()).toBe('2.0%')
    vi.useFakeTimers()
    await row.findAll('input')[1]!.setValue('2')
    expect(row.findAll('td')[6]!.text()).toBe('3.0%')
    await vi.advanceTimersByTimeAsync(5000)
    expect(put).toHaveBeenCalledExactlyOnceWith(
      'one', 'student-uuid',
      { attendance: [stored.attendance[0], {
        ...stored.attendance[1],
        absences: [
          { date: '2026-09-07', hours: 2, observation: 'Anterior', custom: 'conservar' },
          { date: '2026-08-31', hours: 1, observation: 'Otra sesión' },
        ],
      }] },
      { headers: { 'If-Match': '"original"' } },
    )
    wrapper.unmount()
  })

  it('conserva los cambios tras un conflicto, no reintenta y recarga solo tras confirmación', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    const get = vi.mocked(generatedApi.api.showNotebookStudentAttendance)
    const put = vi.mocked(generatedApi.api.updateNotebookStudentAttendance)
    let rejectSave!: (error: Error) => void
    put.mockReturnValueOnce(new Promise((_resolve, reject) => { rejectSave = reject }))
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const { wrapper } = await mountView()
    await flushPromises()
    vi.useFakeTimers()
    const row = wrapper.findAll('tbody tr')[0]!
    const input = row.findAll('input')[1]!
    await input.setValue('1')
    await vi.advanceTimersByTimeAsync(5000)
    await input.setValue('2')
    await vi.advanceTimersByTimeAsync(5000)
    rejectSave(new ApiError(412, 'Conflict'))
    await vi.advanceTimersByTimeAsync(0)
    expect(row.text()).toContain('ha cambiado en el servidor')
    expect((input.element as HTMLInputElement).value).toBe('2')
    await input.setValue('1.5')
    await vi.advanceTimersByTimeAsync(10000)
    expect(put).toHaveBeenCalledTimes(1)
    expect(confirmAttendanceNavigation()).toBe(false)
    await row.get('button.btn-link').trigger('click')
    expect(get).not.toHaveBeenCalled()
    expect((input.element as HTMLInputElement).value).toBe('1.5')
    confirm.mockReturnValue(true)
    get.mockRejectedValueOnce(new Error('offline'))
    await row.get('button.btn-link').trigger('click')
    await vi.advanceTimersByTimeAsync(0)
    expect(row.text()).toContain('No se pudo recargar')
    expect(get).toHaveBeenCalledExactlyOnceWith('one', 'student-uuid')
    expect((input.element as HTMLInputElement).value).toBe('1.5')
    get.mockResolvedValueOnce(response({
      attendance: [{ evaluation: 'e1', justified: 0, absences: [{ date: '2026-09-07', hours: 1 }] }],
    }, '"server"'))
    await row.get('button.btn-link').trigger('click')
    await vi.advanceTimersByTimeAsync(0)
    expect(get).toHaveBeenCalledTimes(2)
    expect((input.element as HTMLInputElement).value).toBe('1')
    expect(row.text()).not.toContain('ha cambiado en el servidor')
    await input.setValue('2')
    await vi.advanceTimersByTimeAsync(5000)
    expect(put).toHaveBeenCalledTimes(2)
    expect(put.mock.calls[1]![3]).toEqual({ headers: { 'If-Match': '"server"' } })
    wrapper.unmount()
  })

  it('actualiza el acumulado anterior al recargar la asistencia tras un conflicto', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    const get = vi.mocked(generatedApi.api.showNotebookStudentAttendance)
    vi.mocked(generatedApi.api.listNotebookStudentsAttendance).mockResolvedValue(response(attendanceList({ attendance: [
      { evaluation: 'e1', absences: [{ date: '2026-09-07', hours: 1 }] },
      { evaluation: 'e2', absences: [{ date: '2026-10-05', hours: 0 }] },
    ] })))
    vi.mocked(generatedApi.api.updateNotebookStudentAttendance).mockRejectedValueOnce(new ApiError(412, 'Conflict'))
    const { wrapper } = await mountView()
    await flushPromises()
    await wrapper.setProps({ evaluacion: 'e2' })
    await flushPromises()
    vi.useFakeTimers()
    const row = wrapper.findAll('tbody tr')[0]!
    expect(row.findAll('td')[6]!.text()).toBe('1.0%')
    await row.findAll('input')[1]!.setValue('1')
    await vi.advanceTimersByTimeAsync(1500)
    expect(row.text()).toContain('ha cambiado en el servidor')
    get.mockResolvedValueOnce(response({ attendance: [
      { evaluation: 'e1', absences: [{ date: '2026-09-07', hours: 2 }] },
      { evaluation: 'e2', absences: [{ date: '2026-10-05', hours: 2 }] },
    ] }, '"server"'))
    await row.get('button.btn-link').trigger('click')
    await vi.advanceTimersByTimeAsync(0)
    expect(row.findAll('td')[6]!.text()).toBe('4.0%')
    wrapper.unmount()
  })

  it.each([
    ['ETag ausente', response({ attendance: [] }, '')],
    ['ETag débil', response({ attendance: [] }, 'W/"v1"')],
    ['evaluación duplicada', response({ attendance: [{ evaluation: 'e1' }, { evaluation: 'E1' }] })],
    ['falta incompleta', response({ attendance: [{ evaluation: 'e1', absences: [{ date: '2026-09-07' }] }] })],
  ])('muestra error de carga ante %s en lugar de datos vacíos', async (_description, attendanceResponse) => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    vi.mocked(generatedApi.api.listNotebookStudentsAttendance).mockResolvedValueOnce(response(
      attendanceList(attendanceResponse.data, attendanceResponse.headers['etag']),
    ))
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo cargar')
    expect(wrapper.find('table').exists()).toBe(false)
    expect(generatedApi.api.updateNotebookStudentAttendance).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it.each([
    ['falta un alumno', [attendanceList()[0]!]],
    ['sobra un alumno', [...attendanceList(), { student_id: 'extra', attendance: [], etag: '"extra"' }]],
    ['un alumno está duplicado', [...attendanceList(), attendanceList()[0]!]],
    ['el identificador está vacío', [{ student_id: '', attendance: [], etag: '"v1"' }, attendanceList()[0]!]],
  ])('muestra error si %s en la respuesta conjunta', async (_description, entries) => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    vi.mocked(generatedApi.api.listNotebookStudentsAttendance).mockResolvedValueOnce(response(entries))
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo cargar')
    expect(wrapper.find('table').exists()).toBe(false)
    expect(generatedApi.api.showNotebookStudentAttendance).not.toHaveBeenCalled()
    expect(generatedApi.api.updateNotebookStudentAttendance).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('muestra un grupo vacío sin crear asistencias ficticias', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response([]))
    vi.mocked(generatedApi.api.listNotebookStudentsAttendance).mockResolvedValue(response([]))
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.find('table').exists()).toBe(true)
    expect(wrapper.find('tbody input').exists()).toBe(false)
    expect(generatedApi.api.showNotebookStudentAttendance).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('permite reintentar un fallo del endpoint conjunto', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    const bulk = vi.mocked(generatedApi.api.listNotebookStudentsAttendance)
    bulk.mockRejectedValueOnce(new Error('offline'))
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo cargar')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('García, Ane')
    expect(bulk).toHaveBeenCalledTimes(2)
    expect(generatedApi.api.showNotebookStudentAttendance).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('exige recargar si el guardado responde sin un nuevo ETag', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    const put = vi.mocked(generatedApi.api.updateNotebookStudentAttendance)
    put.mockImplementationOnce(async (_notebook, _student, data) => response(data, ''))
    const { wrapper } = await mountView()
    await flushPromises()
    vi.useFakeTimers()
    const row = wrapper.findAll('tbody tr')[0]!
    await row.findAll('input')[1]!.setValue('1')
    await vi.advanceTimersByTimeAsync(5000)
    expect(row.text()).toContain('ha cambiado en el servidor')
    await vi.advanceTimersByTimeAsync(10000)
    expect(put).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('no confirma el guardado si la respuesta omite los datos enviados', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    const put = vi.mocked(generatedApi.api.updateNotebookStudentAttendance)
    put.mockResolvedValueOnce(response({ attendance: [] }, '"v2"'))
    const { wrapper } = await mountView()
    await flushPromises()
    vi.useFakeTimers()
    const row = wrapper.findAll('tbody tr')[0]!
    await row.findAll('input')[1]!.setValue('1')
    await vi.advanceTimersByTimeAsync(5000)
    expect(row.text()).toContain('No se pudo confirmar el guardado')
    expect(row.text()).not.toContain('Guardado')
    expect((row.findAll('input')[1]!.element as HTMLInputElement).value).toBe('1')
    expect(put).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('permite reintentar un error de guardado sin renovar el ETag por detrás', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockResolvedValue(response(students))
    const get = vi.mocked(generatedApi.api.showNotebookStudentAttendance)
    const put = vi.mocked(generatedApi.api.updateNotebookStudentAttendance)
    put.mockRejectedValueOnce(new ApiError(500, 'Error'))
    const { wrapper } = await mountView()
    await flushPromises()
    vi.useFakeTimers()
    const row = wrapper.findAll('tbody tr')[0]!
    await row.findAll('input')[1]!.setValue('1')
    await vi.advanceTimersByTimeAsync(5000)
    expect(row.text()).toContain('Error al guardar')
    await row.get('button.btn-link').trigger('click')
    await vi.advanceTimersByTimeAsync(5000)
    expect(put).toHaveBeenCalledTimes(2)
    expect(put.mock.calls[1]![3]).toEqual({ headers: { 'If-Match': '"v1"' } })
    expect(get).not.toHaveBeenCalled()
    expect(row.text()).toContain('Guardado')
    wrapper.unmount()
  })

  it('permite reintentar un error de carga e informa de sesiones inválidas', async () => {
    vi.spyOn(generatedApi.api, 'showNotebook').mockResolvedValue(response(notebook))
    vi.spyOn(generatedApi.api, 'listNotebookStudents')
      .mockRejectedValueOnce(new Error('offline')).mockResolvedValue(response(students))
    const { wrapper } = await mountView()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo cargar')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('García, Ane')
    await wrapper.setProps({ evaluacion: 'e4' })
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('formato no válido')
    expect(wrapper.find('table').exists()).toBe(false)
    wrapper.unmount()
  })

  it('descarta respuestas del cuaderno anterior al cambiar de ruta', async () => {
    let resolveStudents!: (value: AxiosResponse<typeof students>) => void
    vi.spyOn(generatedApi.api, 'showNotebook')
      .mockResolvedValueOnce(response(notebook))
      .mockResolvedValueOnce(response({ ...notebook, id: 'two' }))
    vi.spyOn(generatedApi.api, 'listNotebookStudents')
      .mockReturnValueOnce(new Promise((resolve) => { resolveStudents = resolve }))
      .mockResolvedValueOnce(response([students[1]!]))
    vi.mocked(generatedApi.api.listNotebookStudentsAttendance).mockImplementation(async (id) =>
      response(id === 'two' ? [attendanceList()[0]!] : attendanceList()),
    )
    const { router, wrapper } = await mountView()
    await router.push('/notebooks/two/attendance')
    await flushPromises()
    resolveStudents(response(students))
    await flushPromises()
    expect(wrapper.text()).toContain('López Pérez, Iker')
    expect(wrapper.text()).not.toContain('García, Ane')
    wrapper.unmount()
  })

  it('descarta la asistencia conjunta del cuaderno anterior si llega tarde', async () => {
    let resolveAttendance!: (value: AxiosResponse<NotebookStudentsAttendanceItem[]>) => void
    vi.spyOn(generatedApi.api, 'showNotebook')
      .mockResolvedValueOnce(response(notebook))
      .mockResolvedValueOnce(response({ ...notebook, id: 'two' }))
    vi.spyOn(generatedApi.api, 'listNotebookStudents').mockImplementation(async (id) =>
      response(id === 'two' ? [students[1]!] : students),
    )
    vi.mocked(generatedApi.api.listNotebookStudentsAttendance)
      .mockReturnValueOnce(new Promise((resolve) => { resolveAttendance = resolve }))
      .mockResolvedValueOnce(response([attendanceList()[0]!]))
    const { router, wrapper } = await mountView()
    await router.push('/notebooks/two/attendance')
    await flushPromises()
    resolveAttendance(response(attendanceList()))
    await flushPromises()
    expect(wrapper.text()).toContain('López Pérez, Iker')
    expect(wrapper.text()).not.toContain('García, Ane')
    wrapper.unmount()
  })
})
