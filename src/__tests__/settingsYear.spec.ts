import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import SettingsYear from '@/components/admin/settings/settingsYear.vue'
import { generatedApi, setUnauthorizedHandler } from '@/services/api'
import { useLanguage } from '@/services/language'
import type { Year } from '@/types/api'

function response<T>(data: T): AxiosResponse<T> {
  return { data, status: 200, statusText: 'OK', headers: {}, config: { headers: new AxiosHeaders() } }
}

function page(data: Year[], currentPage = 1, total = data.length) {
  const lastPage = Math.max(1, Math.ceil(total / 100))
  const path = '/api/years'
  return response({
    data,
    current_page: currentPage,
    per_page: 100,
    total,
    last_page: lastPage,
    from: data.length ? (currentPage - 1) * 100 + 1 : null,
    to: data.length ? (currentPage - 1) * 100 + data.length : null,
    path,
    first_page_url: `${path}?page=1`,
    last_page_url: `${path}?page=${lastPage}`,
    next_page_url: currentPage < lastPage ? `${path}?page=${currentPage + 1}` : null,
    prev_page_url: currentPage > 1 ? `${path}?page=${currentPage - 1}` : null,
    links: [],
  })
}

describe('configuración del año activo', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', { setItem: vi.fn() })
    useLanguage().setLanguage('es')
  })

  afterEach(() => {
    useLanguage().setLanguage('es')
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('carga todas las páginas y guarda únicamente el año cambiado', async () => {
    const firstPage = Array.from({ length: 100 }, (_, i) => ({ id: 1926 + i, activo: i === 99 }))
    const get = vi.spyOn(generatedApi.api, 'listYears')
      .mockResolvedValueOnce(page(firstPage, 1, 101))
      .mockResolvedValueOnce(page([{ id: 2026, activo: false }], 2, 101))
    const post = vi.spyOn(generatedApi.api, 'activateYear').mockResolvedValue(response({ id: 2026, activo: true }))
    const wrapper = mount(SettingsYear)
    await flushPromises()

    expect(get).toHaveBeenNthCalledWith(1, { per_page: 100, page: 1 })
    expect(get).toHaveBeenNthCalledWith(2, { per_page: 100, page: 2 })
    expect(wrapper.findAll('option')).toHaveLength(102)
    expect(wrapper.findAll('option')[101]?.text()).toBe('2026')
    expect((wrapper.get('select').element as HTMLSelectElement).value).toBe('2025')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    await wrapper.get('form').trigger('submit')
    expect(post).not.toHaveBeenCalled()

    await wrapper.get('select').setValue('2026')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(post).toHaveBeenCalledExactlyOnceWith(2026)
    expect(wrapper.get('[role="status"]').text()).toBe('Año activo guardado.')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    await wrapper.get('select').setValue('2025')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeUndefined()
    wrapper.unmount()
  })

  it('permite seleccionar un año cuando no hay ninguno activo y traduce el formulario', async () => {
    vi.spyOn(generatedApi.api, 'listYears').mockResolvedValue(page([{ id: 2025, activo: false }]))
    const wrapper = mount(SettingsYear)
    await flushPromises()
    expect((wrapper.get('select').element as HTMLSelectElement).selectedIndex).toBe(0)
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    useLanguage().setLanguage('eu')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('label').text()).toBe('Ikasturtea')
    expect(wrapper.get('button[type="submit"]').text()).toBe('Gorde')
    await wrapper.get('select').setValue('2025')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeUndefined()
    wrapper.unmount()
  })

  it('muestra errores, permite reintentar la carga y conserva la selección si falla el guardado', async () => {
    vi.spyOn(generatedApi.api, 'listYears')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(page([{ id: 2025, activo: true }, { id: 2026, activo: false }]))
    const post = vi.spyOn(generatedApi.api, 'activateYear')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(response({ id: 2026, activo: true }))
    const wrapper = mount(SettingsYear)
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar los años.')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    await wrapper.get('select').setValue('2026')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toBe('No se pudo guardar el año activo.')
    expect((wrapper.get('select').element as HTMLSelectElement).value).toBe('2026')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeUndefined()
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(post).toHaveBeenCalledTimes(2)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.get('[role="status"]').text()).toBe('Año activo guardado.')
    wrapper.unmount()
  })

  it('informa si no hay años disponibles', async () => {
    vi.spyOn(generatedApi.api, 'listYears').mockResolvedValue(page([]))
    const wrapper = mount(SettingsYear)
    await flushPromises()
    expect(wrapper.text()).toContain('No hay años disponibles.')
    expect(wrapper.find('form').exists()).toBe(false)
    wrapper.unmount()
  })

  it.each([
    { data: [] },
    { data: [], current_page: 1, last_page: 0 },
    { data: [], current_page: 2, last_page: 2 },
  ])('muestra un error si la paginación no es válida: %j', async (invalidPage) => {
    const previousAdapter = generatedApi.instance.defaults.adapter
    generatedApi.instance.defaults.adapter = async (config) => ({ ...response(invalidPage), config })
    const wrapper = mount(SettingsYear)
    try {
      await flushPromises()
      expect(wrapper.get('[role="alert"]').text()).toContain('No se pudieron cargar los años.')
    } finally {
      wrapper.unmount()
      generatedApi.instance.defaults.adapter = previousAdapter
    }
  })

  it('bloquea el formulario mientras se guarda', async () => {
    vi.spyOn(generatedApi.api, 'listYears').mockResolvedValue(page([{ id: 2025, activo: false }]))
    let finishSave!: () => void
    const post = vi.spyOn(generatedApi.api, 'activateYear').mockImplementation(() => new Promise((resolve) => {
      finishSave = () => resolve(response({ id: 2025, activo: true }))
    }))
    const wrapper = mount(SettingsYear)
    await flushPromises()
    await wrapper.get('select').setValue('2025')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('select').attributes('disabled')).toBeDefined()
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    await wrapper.get('form').trigger('submit')
    expect(post).toHaveBeenCalledOnce()
    finishSave()
    await flushPromises()
    expect(wrapper.get('select').attributes('disabled')).toBeUndefined()
    wrapper.unmount()
  })

  it('utiliza Axios con las rutas, credenciales y manejo de sesión existentes', async () => {
    const previousAdapter = generatedApi.instance.defaults.adapter
    const unauthorized = vi.fn()
    setUnauthorizedHandler(unauthorized)
    const requests: { url?: string; method?: string; params: unknown; credentials?: boolean; xsrf?: boolean | ((config: unknown) => boolean | undefined) }[] = []
    generatedApi.instance.defaults.adapter = async (config) => {
      requests.push({
        url: config.url,
        method: config.method,
        params: config.params,
        credentials: config.withCredentials,
        xsrf: typeof config.withXSRFToken === 'boolean' ? config.withXSRFToken : undefined,
      })
      if (config.method === 'post') {
        throw new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, {
          ...response({ message: 'Unauthorized' }),
          status: 401,
          config,
        })
      }
      return { ...page([{ id: 2025, activo: true }]), config }
    }
    try {
      const result = await generatedApi.api.listYears({ per_page: 100, page: 1 })
      expect(result.data.data?.[0]?.id).toBe(2025)
      expect(requests[0]).toMatchObject({
        url: '/years', method: 'get', params: { per_page: 100, page: 1 }, credentials: true, xsrf: true,
      })
      await expect(generatedApi.api.activateYear(2025)).rejects.toMatchObject({ status: 401 })
      expect(requests[1]).toMatchObject({ url: '/years/2025/active', method: 'post', credentials: true, xsrf: true })
      expect(unauthorized).toHaveBeenCalledOnce()
    } finally {
      generatedApi.instance.defaults.adapter = previousAdapter
      setUnauthorizedHandler(() => {})
    }
  })
})
