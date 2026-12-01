import { describe, expect, it } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import AdminSidebar from '@/components/admin/adminSidebar.vue'

describe('sidebar de administración', () => {
  it('muestra los iconos de los enlaces de navegación', () => {
    const wrapper = mount(AdminSidebar, {
      global: { stubs: { RouterLink: RouterLinkStub } },
    })

    const links = wrapper.findAll('.nav-item')
    expect(links.length).toBeGreaterThan(0)
    for (const link of links) {
      expect(link.find('svg').exists()).toBe(true)
    }
    expect(wrapper.find('svg[data-icon="chart-pie"]').exists()).toBe(true)
    wrapper.unmount()
  })
})
