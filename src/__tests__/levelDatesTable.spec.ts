import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { VueDatePicker } from '@vuepic/vue-datepicker'
import LevelDatesTable from '@/components/calendar/levelDatesTable.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import type { Calendar, Level } from '@/types/api'

vi.mock('@vuepic/vue-datepicker', async () => {
  const { defineComponent } = await import('vue')
  return {
    VueDatePicker: defineComponent({
      name: 'TestDatePicker',
      props: { modelValue: null, inputAttrs: null, disabled: Boolean },
      emits: ['update:modelValue'],
      template: '<div />',
    }),
  }
})

const levels: Level[] = [
  { id: 'level-a', codigo: 201, nombre: 'Grado medio' },
  { id: 'level-b', codigo: 202, nombre: 'Grado superior' },
]
const dates = ['2026-09-04', '2026-11-12', '', '2027-02-12', '', '', '', '', '']
const otherDates = ['', '', '', '', '', '', '', '', '']

function response(entries: NonNullable<Calendar['levels']>): AxiosResponse<Calendar> {
  return {
    data: {
      id: 12, year_id: 2026, inicio_curso_lectivo: '2026-09-01', fin_curso_lectivo: '2027-06-30',
      lectivos_sin_clase: [], festivos: [], vacaciones: [], levels: entries,
    },
    status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() },
  }
}

function mountTable(calendarLevels: unknown = null) {
  return mount(LevelDatesTable, { props: { levels, calendarId: 12, calendarLevels } })
}

describe('fechas de niveles', () => {
  beforeEach(() => { useLanguage().setLanguage('es') })
  afterEach(() => { vi.restoreAllMocks(); useLanguage().setLanguage('es') })

  it('carga las fechas y guarda nueve posiciones por UUID sin perder niveles desconocidos', async () => {
    const stored = [
      { level_id: 'level-a', fechas: dates },
      { level_id: 'removed-level', fechas: otherDates },
    ]
    const wrapper = mountTable(stored)
    const pickers = wrapper.findAllComponents(VueDatePicker)
    expect(wrapper.findAll('tbody tr').map((row) => row.get('th').text())).toEqual(['Grado medio', 'Grado superior'])
    expect(pickers).toHaveLength(18)
    expect(pickers[0]!.props('modelValue')).toEqual(new Date(2026, 8, 4))
    expect(pickers[2]!.props('modelValue')).toBeNull()
    pickers[1]!.vm.$emit('update:modelValue', null)
    pickers[11]!.vm.$emit('update:modelValue', new Date(2027, 0, 7))
    await wrapper.vm.$nextTick()
    const updated = [
      { level_id: 'level-a', fechas: ['2026-09-04', '', '', '2027-02-12', '', '', '', '', ''] },
      { level_id: 'level-b', fechas: ['', '', '2027-01-07', '', '', '', '', '', ''] },
      { level_id: 'removed-level', fechas: otherDates },
    ]
    const save = vi.spyOn(generatedApi.api, 'updateCalendar').mockResolvedValue(response(updated))
    await wrapper.get('button').trigger('click')
    await flushPromises()
    expect(save).toHaveBeenCalledExactlyOnceWith(12, { levels: updated })
    expect(wrapper.emitted('saved')?.[0]).toEqual([updated])
    expect(wrapper.get('[role="status"]').text()).toContain('Fechas por nivel guardadas')
    expect(wrapper.get('button').attributes('disabled')).toBeDefined()
    wrapper.unmount()
  })

  it('permite guardar niveles sin fechas y conserva los cambios si falla la API', async () => {
    const wrapper = mountTable()
    const empty = levels.map((level) => ({ level_id: level.id, fechas: otherDates }))
    const save = vi.spyOn(generatedApi.api, 'updateCalendar')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(response(empty))
    await wrapper.get('button').trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron guardar')
    expect(wrapper.get('button').attributes('disabled')).toBeUndefined()
    await wrapper.get('button').trigger('click')
    await flushPromises()
    expect(save).toHaveBeenLastCalledWith(12, { levels: empty })
    wrapper.unmount()
  })

  it('carga fechas nulas y acepta que la API devuelva null para las posiciones vacías', async () => {
    const stored = [
      { level_id: 'level-a', fechas: ['2026-12-01', '2026-12-01', '2026-12-02', '2026-12-03', null, null, null, null, null] },
      { level_id: 'level-b', fechas: Array(9).fill(null) },
      { level_id: 'removed-level', fechas: Array(9).fill(null) },
    ]
    const wrapper = mountTable(stored)
    const pickers = wrapper.findAllComponents(VueDatePicker)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(pickers[0]!.props('modelValue')).toEqual(new Date(2026, 11, 1))
    expect(pickers[4]!.props('modelValue')).toBeNull()
    expect(pickers[9]!.props('modelValue')).toBeNull()
    expect(wrapper.get('button').attributes('disabled')).toBeDefined()

    pickers[4]!.vm.$emit('update:modelValue', new Date(2026, 11, 4))
    await wrapper.vm.$nextTick()
    const submitted = [
      { level_id: 'level-a', fechas: ['2026-12-01', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '', '', '', ''] },
      { level_id: 'level-b', fechas: otherDates },
      { level_id: 'removed-level', fechas: otherDates },
    ]
    const returned = submitted.map((entry) => ({
      ...entry, fechas: entry.fechas.map((date) => date || null),
    }))
    const save = vi.spyOn(generatedApi.api, 'updateCalendar').mockResolvedValue(response(returned))
    await wrapper.get('button').trigger('click')
    await flushPromises()
    expect(save).toHaveBeenCalledExactlyOnceWith(12, { levels: submitted })
    expect(wrapper.emitted('saved')?.[0]).toEqual([submitted])
    expect(wrapper.get('[role="status"]').text()).toContain('Fechas por nivel guardadas')
    expect(wrapper.get('button').attributes('disabled')).toBeDefined()
    wrapper.unmount()
  })

  it('no considera un cambio externo el reemplazo de cadenas vacías por null', async () => {
    const initial = levels.map((level) => ({ level_id: level.id, fechas: [...otherDates] }))
    const wrapper = mountTable(initial)
    wrapper.findAllComponents(VueDatePicker)[0]!.vm.$emit('update:modelValue', new Date(2026, 11, 1))
    await wrapper.vm.$nextTick()
    await wrapper.setProps({
      calendarLevels: initial.map((entry) => ({ ...entry, fechas: Array(9).fill(null) })),
    })
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.findAllComponents(VueDatePicker)[0]!.props('modelValue')).toEqual(new Date(2026, 11, 1))
    wrapper.unmount()
  })

  it('rechaza datos existentes mal formados para evitar sobrescribirlos', () => {
    const wrapper = mountTable([{ level_id: 'level-a', fechas: ['2026-09-04'] }])
    expect(wrapper.get('[role="alert"]').text()).toContain('formato de las fechas')
    expect(wrapper.find('button').exists()).toBe(false)
    wrapper.unmount()
  })

  it('rechaza fechas que no son cadenas ni null', () => {
    const wrapper = mountTable([{ level_id: 'level-a', fechas: [42, ...otherDates.slice(1)] }])
    expect(wrapper.get('[role="alert"]').text()).toContain('formato de las fechas')
    expect(wrapper.find('button').exists()).toBe(false)
    wrapper.unmount()
  })

  it('no confirma el guardado si la API devuelve fechas distintas', async () => {
    const wrapper = mountTable()
    vi.spyOn(generatedApi.api, 'updateCalendar').mockResolvedValue(response([]))
    await wrapper.get('button').trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron guardar')
    expect(wrapper.emitted('saved')).toBeUndefined()
    expect(wrapper.get('button').attributes('disabled')).toBeUndefined()
    wrapper.unmount()
  })

  it('avisa de cambios externos y permite recargar sin sobrescribirlos', async () => {
    const initial = levels.map((level) => ({ level_id: level.id, fechas: [...otherDates] }))
    const wrapper = mountTable(initial)
    wrapper.findAllComponents(VueDatePicker)[0]!.vm.$emit('update:modelValue', new Date(2026, 8, 4))
    await wrapper.vm.$nextTick()
    const changed = [
      { level_id: 'level-a', fechas: dates },
      { level_id: 'level-b', fechas: otherDates },
    ]
    await wrapper.setProps({ calendarLevels: changed })
    expect(wrapper.get('[role="alert"]').text()).toContain('han cambiado en el servidor')
    await wrapper.get('[role="alert"] button').trigger('click')
    expect(wrapper.findAllComponents(VueDatePicker)[0]!.props('modelValue')).toEqual(new Date(2026, 8, 4))
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    wrapper.unmount()
  })
})
