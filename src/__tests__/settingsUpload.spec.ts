import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import SettingsUpload from '@/components/admin/settings/settingsUpload.vue'
import { generatedApi } from '@/services/api'
import { useLanguage } from '@/services/language'

function response<T>(data: T): AxiosResponse<T> {
  return { data, status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() } }
}

function yearsPage() {
  return response({
    data: [{ id: 2024, activo: false }, { id: 2025, activo: true }],
    current_page: 1, per_page: 100, total: 2, last_page: 1, from: 1, to: 2, path: '',
    first_page_url: '', last_page_url: '', next_page_url: null, prev_page_url: null, links: [],
  })
}

async function selectFile(wrapper: ReturnType<typeof mount>, file: File) {
  const input = wrapper.get('input[type="file"]')
  Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
  await input.trigger('change')
}

describe('subida de matriculaciones', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', { setItem: vi.fn() })
    useLanguage().setLanguage('es')
    vi.spyOn(generatedApi.api, 'listYears').mockResolvedValue(yearsPage())
  })

  afterEach(() => {
    useLanguage().setLanguage('es')
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('preselecciona el año activo, exige fichero y envía año y fichero', async () => {
    const upload = vi.spyOn(generatedApi.api, 'uploadMatriculas').mockResolvedValue(response({
      alumnos: {
        total_rows: 3, created: 2, updated: 0, failed: 1,
        errors: [{ row: 4, errors: { email: ['El correo no es válido.'] } }],
      },
      tutores: null,
      matriculas: { total_rows: 5, created: 5, updated: 0, failed: 0 },
    }))
    const wrapper = mount(SettingsUpload)
    await flushPromises()

    expect((wrapper.get('select').element as HTMLSelectElement).value).toBe('2025')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()

    await wrapper.get('select').setValue(2024)
    const file = new File(['x'], 'matriculas.xlsm')
    await selectFile(wrapper, file)
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeUndefined()
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(upload).toHaveBeenCalledExactlyOnceWith({ file, year: 2024 })
    expect(wrapper.text()).toContain('Fichero procesado.')
    expect(wrapper.text()).toContain('Algunas filas no se pudieron procesar.')
    expect(wrapper.text()).not.toContain('Tutores')
    const toggle = wrapper.get('.accordion-button')
    expect(toggle.classes()).toContain('collapsed')
    expect(toggle.text()).toContain('Detalle de los errores (1)')
    expect(wrapper.get('.accordion-collapse').classes()).not.toContain('show')
    expect(wrapper.get('.accordion-body').text()).toContain('Fila 4')
    expect(wrapper.get('.accordion-body').text()).toContain('El correo no es válido.')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    wrapper.unmount()
  })

  it('muestra el error si falla la subida y permite reintentar', async () => {
    vi.spyOn(generatedApi.api, 'uploadMatriculas').mockRejectedValue(new Error('422'))
    const wrapper = mount(SettingsUpload)
    await flushPromises()
    await selectFile(wrapper, new File(['x'], 'matriculas.xlsx'))
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo subir el fichero.')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeUndefined()
    wrapper.unmount()
  })
})
