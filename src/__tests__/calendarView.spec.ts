import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { VueDatePicker } from '@vuepic/vue-datepicker'
import CalendarView from '@/views/admin/calendarView.vue'
import AcademicCalendar from '@/components/calendar/academicCalendar.vue'
import LevelDatesTable from '@/components/calendar/levelDatesTable.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import { useYearStore } from '@/stores/year'
import type { Calendar, Level, Pagination } from '@/types/api'

vi.mock('@vuepic/vue-datepicker', async () => {
  const { defineComponent } = await import('vue')
  return {
    VueDatePicker: defineComponent({
      name: 'TestDatePicker',
      props: { modelValue: null, inputAttrs: null, multiDates: Boolean, multiCalendars: null, disabled: Boolean },
      emits: ['update:modelValue'],
      template: '<div />',
    }),
  }
})

function response<T>(data: T): AxiosResponse<T> {
  return { data, status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() } }
}

function calendar(year = 2026, id = 12): Calendar {
  return {
    id, year_id: year, inicio_curso_lectivo: `${year}-09-08`, fin_curso_lectivo: `${year + 1}-06-22`,
    lectivos_sin_clase: [], festivos: [`${year}-10-12`], vacaciones: [], puentes: [`${year}-12-07`],
  }
}

function page<T>(items: T[], currentPage = 1, lastPage = 1): Pagination & { data: T[] } {
  return {
    data: items, current_page: currentPage, last_page: lastPage, per_page: 100, total: items.length,
    from: null, to: null, path: '', first_page_url: '', last_page_url: '', next_page_url: null,
    prev_page_url: null, links: [],
  }
}

function mountView() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const wrapper = mount(CalendarView, {
    global: { plugins: [pinia], stubs: { AcademicCalendar: true, LevelDatesTable: true } },
  })
  return wrapper
}

describe('calendario del año de sesión', () => {
  beforeEach(() => {
    sessionStorage.setItem('selectedYear', '2026')
    useLanguage().setLanguage('es')
    vi.spyOn(generatedApi.api, 'listLevels').mockResolvedValue(response(page<Level>([])))
  })

  it('carga todas las páginas de niveles y pasa los datos del calendario a la tabla', async () => {
    const data = { ...calendar(), levels: [{ level_id: 'a', fechas: Array(9).fill('') }] }
    vi.spyOn(generatedApi.api, 'listCalendars').mockResolvedValue(response(page([data])))
    vi.spyOn(generatedApi.api, 'showCalendar').mockResolvedValue(response(data))
    vi.mocked(generatedApi.api.listLevels)
      .mockResolvedValueOnce(response(page<Level>([{ id: 'a', codigo: 201, nombre: 'Medio' }], 1, 2)))
      .mockResolvedValueOnce(response(page<Level>([{ id: 'b', codigo: 202, nombre: 'Superior' }], 2, 2)))
    const wrapper = mountView()
    await flushPromises()
    expect(generatedApi.api.listLevels).toHaveBeenNthCalledWith(1, { per_page: 100, page: 1, sort_by: 'nombre' })
    expect(generatedApi.api.listLevels).toHaveBeenNthCalledWith(2, { per_page: 100, page: 2, sort_by: 'nombre' })
    expect(wrapper.getComponent({ name: 'LevelDatesTable' }).props()).toMatchObject({
      calendarId: 12, calendarLevels: data.levels,
      levels: [{ id: 'a', codigo: 201, nombre: 'Medio' }, { id: 'b', codigo: 202, nombre: 'Superior' }],
    })
    wrapper.unmount()
  })

  it('informa si falla la carga de niveles y permite reintentar', async () => {
    const data = calendar()
    vi.spyOn(generatedApi.api, 'listCalendars').mockResolvedValue(response(page([data])))
    vi.spyOn(generatedApi.api, 'showCalendar').mockResolvedValue(response(data))
    vi.mocked(generatedApi.api.listLevels).mockRejectedValueOnce(new Error('offline'))
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar los niveles')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(wrapper.findComponent({ name: 'LevelDatesTable' }).exists()).toBe(true)
    wrapper.unmount()
  })

  it('mantiene los cambios del calendario y bloquea guardados simultáneos de niveles', async () => {
    const initial = [{ level_id: 'a', fechas: Array(9).fill('') }]
    const data = { ...calendar(), levels: initial }
    vi.spyOn(generatedApi.api, 'listCalendars').mockResolvedValue(response(page([data])))
    vi.spyOn(generatedApi.api, 'showCalendar').mockResolvedValue(response(data))
    vi.mocked(generatedApi.api.listLevels)
      .mockResolvedValue(response(page<Level>([{ id: 'a', codigo: 201, nombre: 'Medio' }])))
    let resolveSave!: (value: AxiosResponse<Calendar>) => void
    const pending = new Promise<AxiosResponse<Calendar>>((resolve) => { resolveSave = resolve })
    const updated = [{ level_id: 'a', fechas: ['2026-09-04', '', '', '', '', '', '', '', ''] }]
    const save = vi.spyOn(generatedApi.api, 'updateCalendar')
      .mockReturnValueOnce(pending)
      .mockResolvedValueOnce(response({ ...data, levels: updated, inicio_curso_lectivo: '2026-09-10' }))
    const pinia = createPinia()
    setActivePinia(pinia)
    const wrapper = mount(CalendarView, { global: { plugins: [pinia], stubs: { AcademicCalendar: true } } })
    await flushPromises()
    wrapper.findAllComponents(VueDatePicker)[0]!.vm.$emit('update:modelValue', [new Date(2026, 8, 10), new Date(2027, 5, 22)])
    const table = wrapper.getComponent(LevelDatesTable)
    table.findAllComponents(VueDatePicker)[0]!.vm.$emit('update:modelValue', new Date(2026, 8, 4))
    await wrapper.vm.$nextTick()
    await table.get('button').trigger('click')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    resolveSave(response({ ...data, levels: updated }))
    await flushPromises()
    expect(table.props('calendarLevels')).toEqual(updated)
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeUndefined()
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(save).toHaveBeenNthCalledWith(1, 12, { levels: updated })
    expect(save).toHaveBeenNthCalledWith(2, 12, {
      inicio_curso_lectivo: '2026-09-10', fin_curso_lectivo: '2027-06-22',
    })
    wrapper.unmount()
  })

  it('usa un solo calendario en móvil y restaura el múltiple al ampliar', async () => {
    const originalWidth = window.innerWidth
    window.innerWidth = 375
    try {
      const data = calendar()
      vi.spyOn(generatedApi.api, 'listCalendars').mockResolvedValue(response(page([data])))
      vi.spyOn(generatedApi.api, 'showCalendar').mockResolvedValue(response(data))
      const wrapper = mountView()
      await flushPromises()
      expect(wrapper.findAllComponents(VueDatePicker)[0]!.props('multiCalendars')).toBe(false)
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))
      await wrapper.vm.$nextTick()
      expect(wrapper.findAllComponents(VueDatePicker)[0]!.props('multiCalendars')).toEqual({ solo: true })
      wrapper.unmount()
    } finally {
      window.innerWidth = originalWidth
    }
  })

  afterEach(() => {
    vi.restoreAllMocks()
    sessionStorage.clear()
  })

  it('busca por año en todas las páginas y carga el calendario por su identificador', async () => {
    const data = { ...calendar(), lectivos_sin_clase: ['2026-09-11'] }
    const list = vi.spyOn(generatedApi.api, 'listCalendars')
      .mockResolvedValueOnce(response(page([calendar(2025, 2025)], 1, 2)))
      .mockResolvedValueOnce(response(page([data], 2, 2)))
    const show = vi.spyOn(generatedApi.api, 'showCalendar').mockResolvedValue(response(data))
    const wrapper = mountView()
    await flushPromises()

    expect(list).toHaveBeenNthCalledWith(2, { per_page: 100, page: 2 })
    expect(show).toHaveBeenCalledExactlyOnceWith(12)
    const range = wrapper.getComponent(VueDatePicker).props('modelValue')
    expect(range).toEqual([new Date(2026, 8, 8), new Date(2027, 5, 22)])
    expect(wrapper.getComponent({ name: 'AcademicCalendar' }).props()).toMatchObject({
      year: 2026, schoolDays: ['2026-09-08', '2027-06-22'], holidays: ['2026-10-12'],
      bridges: ['2026-12-07'], noClassDays: ['2026-09-11'],
    })
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    wrapper.unmount()
  })

  it('guarda únicamente el rango modificado y conserva los cambios si falla', async () => {
    const data = calendar()
    vi.spyOn(generatedApi.api, 'listCalendars').mockResolvedValue(response(page([data])))
    vi.spyOn(generatedApi.api, 'showCalendar').mockResolvedValue(response(data))
    const update = vi.spyOn(generatedApi.api, 'updateCalendar')
      .mockRejectedValueOnce(new Error('Error'))
      .mockResolvedValueOnce(response({ ...data, inicio_curso_lectivo: '2026-09-10', fin_curso_lectivo: '2027-06-25' }))
    const wrapper = mountView()
    await flushPromises()
    wrapper.getComponent(VueDatePicker).vm.$emit('update:modelValue', [new Date(2026, 8, 10), new Date(2027, 5, 25)])
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(update).toHaveBeenCalledWith(12, { inicio_curso_lectivo: '2026-09-10', fin_curso_lectivo: '2027-06-25' })
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo guardar')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeUndefined()
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.text()).toContain('Calendario guardado.')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    wrapper.unmount()
  })

  it('carga y guarda los cinco selectores de fechas múltiples', async () => {
    const data: Calendar = {
      ...calendar(), carnaval: ['2027-02-08'], fiestas_locales: ['2027-04-12'],
      vacaciones: [{ inicio: '2026-12-30', fin: '2027-01-01' }],
    }
    vi.spyOn(generatedApi.api, 'listCalendars').mockResolvedValue(response(page([data])))
    vi.spyOn(generatedApi.api, 'showCalendar').mockResolvedValue(response(data))
    const updated = {
      festivos: ['2026-10-13'], carnaval: ['2027-02-09'], fiestas_locales: ['2027-04-13'],
      vacaciones: ['2026-12-30', '2027-01-01'], puentes: [],
    }
    const update = vi.spyOn(generatedApi.api, 'updateCalendar').mockResolvedValue(response({ ...data, ...updated }))
    const wrapper = mountView()
    await flushPromises()
    const pickers = wrapper.findAllComponents(VueDatePicker)
    const picker = (id: string) => pickers.find((item) => item.props('inputAttrs')?.id === `calendar-${id}`)!
    expect(pickers).toHaveLength(7)
    for (const picker of pickers.slice(1)) expect(picker.props('multiDates')).toBe(true)
    expect(picker('vacaciones').props('modelValue')).toEqual([new Date(2026, 11, 30), new Date(2026, 11, 31), new Date(2027, 0, 1)])
    picker('festivos').vm.$emit('update:modelValue', [new Date(2026, 9, 13)])
    picker('carnaval').vm.$emit('update:modelValue', [new Date(2027, 1, 9)])
    picker('fiestas_locales').vm.$emit('update:modelValue', [new Date(2027, 3, 13)])
    picker('vacaciones').vm.$emit('update:modelValue', [new Date(2027, 0, 1), new Date(2026, 11, 30)])
    picker('puentes').vm.$emit('update:modelValue', null)
    await wrapper.vm.$nextTick()
    expect(wrapper.getComponent({ name: 'AcademicCalendar' }).props('carnival')).toEqual(['2027-02-09'])
    expect(wrapper.getComponent({ name: 'AcademicCalendar' }).props('localHolidays')).toEqual(['2027-04-13'])
    expect(wrapper.getComponent({ name: 'AcademicCalendar' }).props('vacations')).toEqual(updated.vacaciones)
    expect(wrapper.getComponent({ name: 'AcademicCalendar' }).props('holidays')).toEqual(updated.festivos)
    expect(wrapper.getComponent({ name: 'AcademicCalendar' }).props('bridges')).toEqual([])
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(update).toHaveBeenCalledExactlyOnceWith(12, updated)
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    wrapper.unmount()
  })

  it('conserva los intervalos de vacaciones existentes cuando solo cambia otro campo', async () => {
    const data: Calendar = { ...calendar(), vacaciones: [{ inicio: '2026-12-30', fin: '2027-01-01' }] }
    vi.spyOn(generatedApi.api, 'listCalendars').mockResolvedValue(response(page([data])))
    vi.spyOn(generatedApi.api, 'showCalendar').mockResolvedValue(response(data))
    const update = vi.spyOn(generatedApi.api, 'updateCalendar')
      .mockResolvedValue(response({ ...data, carnaval: ['2027-02-08'] }))
    const wrapper = mountView()
    await flushPromises()
    wrapper.findAllComponents(VueDatePicker).find((picker) => picker.props('inputAttrs')?.id === 'calendar-carnaval')!
      .vm.$emit('update:modelValue', [new Date(2027, 1, 8)])
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(update).toHaveBeenCalledExactlyOnceWith(12, { carnaval: ['2027-02-08'] })
    wrapper.unmount()
  })

  it('ignora respuestas antiguas cuando cambia el año', async () => {
    let resolveFirst!: (value: AxiosResponse<Pagination & { data: Calendar[] }>) => void
    const first = new Promise<AxiosResponse<Pagination & { data: Calendar[] }>>((resolve) => { resolveFirst = resolve })
    vi.spyOn(generatedApi.api, 'listCalendars')
      .mockReturnValueOnce(first)
      .mockResolvedValueOnce(response(page([calendar(2027, 99)])))
    const show = vi.spyOn(generatedApi.api, 'showCalendar').mockResolvedValue(response(calendar(2027, 99)))
    const wrapper = mountView()
    useYearStore().selectYear(2027)
    await flushPromises()
    resolveFirst(response(page([calendar()])))
    await flushPromises()
    expect(show).toHaveBeenCalledExactlyOnceWith(99)
    expect(wrapper.getComponent({ name: 'AcademicCalendar' }).props('year')).toBe(2027)
    wrapper.unmount()
  })

  it('informa si hay varios calendarios para el mismo año', async () => {
    vi.spyOn(generatedApi.api, 'listCalendars').mockResolvedValue(response(page([calendar(), calendar(2026, 13)])))
    const show = vi.spyOn(generatedApi.api, 'showCalendar')
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('varios calendarios')
    expect(show).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('actualiza los días lectivos de la vista previa al cambiar el rango', async () => {
    const wrapper = mount(AcademicCalendar, {
      props: {
        year: 2026,
        range: [new Date(2026, 8, 8), new Date(2027, 5, 22)],
        schoolDays: ['2026-09-08', '2027-06-22'],
      },
    })
    const september = wrapper.findAll('.card')[0]!
    const day = (number: number) => september.findAll('.day').find((item) => item.text() === String(number))!
    expect(day(8).classes()).toContain('schoolday')
    expect(day(8).classes()).toContain('presentationDay')
    expect(day(9).classes()).not.toContain('presentationDay')
    await wrapper.setProps({ schoolDays: ['2026-09-09', '2027-06-22'] })
    expect(day(8).classes()).not.toContain('schoolday')
    expect(day(8).classes()).not.toContain('presentationDay')
    expect(day(9).classes()).toContain('presentationDay')
    await wrapper.setProps({ schoolDays: ['2026-09-12', '2027-06-22'], holidays: ['2026-09-12'] })
    expect(day(12).classes()).toContain('holiday')
    expect(day(12).classes()).toContain('presentationDay')
    await wrapper.setProps({ schoolDays: [] })
    expect(wrapper.findAll('.day.presentationDay')).toHaveLength(0)
    wrapper.unmount()
  })

  it('representa cada categoría, las coincidencias y el cambio de idioma', async () => {
    const wrapper = mount(AcademicCalendar, {
      props: {
        year: 2026,
        range: [new Date(2026, 8, 1), new Date(2027, 5, 22)],
        schoolDays: ['2026-09-01', '2027-06-22'],
        holidays: ['2026-09-08', '2026-09-14'],
        bridges: ['2026-09-09'],
        vacations: ['2026-09-10'],
        carnival: ['2026-09-11', '2026-09-14'],
        localHolidays: ['2026-09-12'],
        noClassDays: ['2026-09-13'],
      },
    })
    const september = wrapper.findAll('.card')[0]!
    const day = (number: number) => september.findAll('.day').find((item) => item.text() === String(number))!
    for (const [number, category] of [[8, 'holiday'], [9, 'bridge'], [10, 'vacation'], [11, 'carnival'], [12, 'local-holiday'], [13, 'no-class']] as const) {
      expect(day(number).classes()).toContain(category)
    }
    const colors = [8, 9, 10, 11, 12, 13].map((number) => (day(number).element as HTMLElement).style.backgroundColor)
    expect(new Set(colors).size).toBe(6)
    expect(day(14).attributes('title')).toBe('Festivos, Carnaval')
    expect(day(14).attributes('style')).toContain('linear-gradient')
    expect(wrapper.text()).toContain('septiembre')
    expect(wrapper.text()).toContain('Días lectivos sin clase')
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('iraila')
    expect(wrapper.text()).toContain('Eskolarik gabeko eskola-egunak')
    expect(day(14).attributes('title')).toBe('Jaiegunak, Inauteriak')
    await wrapper.setProps({ carnival: ['2026-09-15'] })
    expect(day(14).attributes('title')).toBe('Jaiegunak')
    expect(day(15).classes()).toContain('carnival')
    wrapper.unmount()
  })

  it('traduce el mensaje sin rango al cambiar el idioma', async () => {
    const wrapper = mount(AcademicCalendar)
    expect(wrapper.text()).toContain('Selecciona un rango de fechas')
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Hautatu data-tarte bat')
    wrapper.unmount()
  })
})
