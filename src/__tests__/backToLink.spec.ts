import { describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import BackToLink from '@/components/backToLink.vue'

describe('enlace de vuelta', () => {
  it('muestra la etiqueta y el chevron y navega conservando parámetros y consulta', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', name: 'home', component: { template: '<div />' } },
        { path: '/items/:id', name: 'item', component: { template: '<div />' } },
      ],
    })
    await router.push('/')
    await router.isReady()
    const wrapper = mount(BackToLink, {
      props: { link: { name: 'item', params: { id: '123' }, query: { page: '2' } }, name: 'Volver' },
      global: { plugins: [router] },
    })
    expect(wrapper.text()).toBe('Volver')
    expect(wrapper.get('svg').attributes('data-icon')).toBe('chevron-left')
    expect(wrapper.get('svg').attributes('aria-hidden')).toBe('true')
    await wrapper.setProps({ name: 'Itzuli' })
    expect(wrapper.text()).toBe('Itzuli')
    await wrapper.get('a').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/items/123?page=2')
    wrapper.unmount()
  })
})
