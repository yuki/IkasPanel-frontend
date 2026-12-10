import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { createPinia } from 'pinia'
import CalendarView from '@/views/admin/calendarView.vue'
import LevelDatesTable from '@/components/calendar/levelDatesTable.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'
import type { Calendar, Pagination } from '@/types/api'

function response<T>(data: T): AxiosResponse<T> {
  return { data, status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() } }
}

describe('localización del calendario', () => {
  beforeEach(() => {
    sessionStorage.setItem('selectedYear', '2026')
    useLanguage().setLanguage('es')
    vi.spyOn(generatedApi.api, 'listLevels').mockResolvedValue(response({
      data: [], current_page: 1, last_page: 1, per_page: 100, total: 0,
      from: null, to: null, path: '', first_page_url: '', last_page_url: '',
      next_page_url: null, prev_page_url: null, links: [],
    }))
  })

  afterEach(() => {
    vi.restoreAllMocks()
    sessionStorage.clear()
    useLanguage().setLanguage('es')
  })

  it('localiza los meses y días del calendario y del selector al cambiar de idioma', async () => {
    const calendar: Calendar = {
      id: 12, year_id: 2026, inicio_curso_lectivo: '2026-09-08', fin_curso_lectivo: '2027-06-22',
      lectivos_sin_clase: [], festivos: [], vacaciones: [],
    }
    const page: Pagination & { data: Calendar[] } = {
      data: [calendar], current_page: 1, last_page: 1, per_page: 100, total: 1,
      from: 1, to: 1, path: '', first_page_url: '', last_page_url: '', next_page_url: null,
      prev_page_url: null, links: [],
    }
    vi.spyOn(generatedApi.api, 'listCalendars').mockResolvedValue(response(page))
    vi.spyOn(generatedApi.api, 'showCalendar').mockResolvedValue(response(calendar))
    const wrapper = mount(CalendarView, {
      attachTo: document.body, global: { plugins: [createPinia()], stubs: { LevelDatesTable: true } },
    })
    await flushPromises()

    expect(wrapper.get('.card-header').text()).toContain('septiembre')
    expect(wrapper.findAll('.weekday').slice(0, 7).map((day) => day.text())).toEqual(['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do'])
    await wrapper.get('#calendar-range').trigger('click')
    await flushPromises()
    expect(wrapper.get('.dp--month-year-select').text().toLowerCase()).toContain('septiembre')
    expect(wrapper.findAll('.dp--calendar-header-item').slice(0, 7).map((day) => day.text().toLowerCase())).toEqual(['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do'])

    useLanguage().setLanguage('eu')
    await flushPromises()
    expect(wrapper.get('.card-header').text()).toContain('iraila')
    expect(wrapper.findAll('.weekday').slice(0, 7).map((day) => day.text())).toEqual(['al', 'as', 'az', 'og', 'or', 'lr', 'ig'])
    expect(wrapper.get('.dp--month-year-select').text().toLowerCase()).toContain('iraila')
    expect(wrapper.findAll('.dp--calendar-header-item').slice(0, 7).map((day) => day.text().toLowerCase())).toEqual(['al', 'as', 'az', 'og', 'or', 'lr', 'ig'])
    await wrapper.get('#calendar-range').trigger('click')
    await wrapper.get('#calendar-festivos').trigger('click')
    await flushPromises()
    expect(wrapper.get('.dp--month-year-select').text().toLowerCase()).toContain('iraila')
    useLanguage().setLanguage('es')
    await flushPromises()
    expect(wrapper.get('.dp--month-year-select').text().toLowerCase()).toContain('septiembre')
    expect(wrapper.findAll('.dp--calendar-header-item').slice(0, 7).map((day) => day.text().toLowerCase())).toEqual(['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do'])
    wrapper.unmount()
  })

  it('permite editar una fecha de nivel con el selector real', async () => {
    const level = { id: 'level-a', codigo: 201, nombre: 'Grado medio' }
    const initial = [{ level_id: level.id, fechas: ['2026-09-04', null, null, null, null, null, null, null, null] }]
    const updated = [{ level_id: level.id, fechas: ['2026-09-05', '', '', '', '', '', '', '', ''] }]
    const returned = [{ level_id: level.id, fechas: ['2026-09-05', null, null, null, null, null, null, null, null] }]
    const calendar: Calendar = {
      id: 12, year_id: 2026, inicio_curso_lectivo: '2026-09-01', fin_curso_lectivo: '2027-06-22',
      lectivos_sin_clase: [], festivos: [], vacaciones: [], levels: returned,
    }
    const save = vi.spyOn(generatedApi.api, 'updateCalendar').mockResolvedValue(response(calendar))
    const wrapper = mount(LevelDatesTable, {
      attachTo: document.body, props: { levels: [level], calendarId: 12, calendarLevels: initial },
    })
    await wrapper.get('#level-level-a-0').trigger('click')
    await flushPromises()
    const day = document.querySelector<HTMLElement>('[aria-label="septiembre 5º, 2026"]')
    expect(day).not.toBeNull()
    day!.click()
    await flushPromises()
    await wrapper.get('button.btn-primary').trigger('click')
    await flushPromises()
    expect(save).toHaveBeenCalledExactlyOnceWith(12, { levels: updated })
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.get('[role="status"]').text()).toContain('Fechas por nivel guardadas')
    wrapper.unmount()
  })

  it('carga y modifica festivos existentes con el selector real', async () => {
    const calendar: Calendar = {
      id: 12, year_id: 2026, inicio_curso_lectivo: '2026-09-01', fin_curso_lectivo: '2027-06-22',
      lectivos_sin_clase: [], festivos: ['2026-10-12'], vacaciones: [],
    }
    const page: Pagination & { data: Calendar[] } = {
      data: [calendar], current_page: 1, last_page: 1, per_page: 100, total: 1,
      from: 1, to: 1, path: '', first_page_url: '', last_page_url: '', next_page_url: null,
      prev_page_url: null, links: [],
    }
    vi.spyOn(generatedApi.api, 'listCalendars').mockResolvedValue(response(page))
    vi.spyOn(generatedApi.api, 'showCalendar').mockResolvedValue(response(calendar))
    const save = vi.spyOn(generatedApi.api, 'updateCalendar').mockResolvedValue(response({
      ...calendar, festivos: ['2026-10-12', '2026-10-13'],
    }))
    const wrapper = mount(CalendarView, {
      attachTo: document.body, global: { plugins: [createPinia()], stubs: { LevelDatesTable: true } },
    })
    await flushPromises()
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect((wrapper.get('#calendar-festivos').element as HTMLInputElement).value).toContain('2026/10/12')
    await wrapper.get('#calendar-festivos').trigger('click')
    await flushPromises()
    await wrapper.get('[aria-label="octubre 13º, 2026"]').trigger('mousedown')
    await wrapper.get('[aria-label="octubre 13º, 2026"]').trigger('mouseup')
    expect(wrapper.get('[data-test-id="dp-2026-10-13"]').attributes('aria-selected')).toBe('true')
    await wrapper.get('.dp--action-select').trigger('click')
    await flushPromises()
    expect((wrapper.get('#calendar-festivos').element as HTMLInputElement).value).toContain('2026/10/13')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(save).toHaveBeenCalledExactlyOnceWith(12, { festivos: ['2026-10-12', '2026-10-13'] })
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    wrapper.unmount()
  })
})
