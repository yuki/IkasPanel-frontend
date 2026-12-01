import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import App from '@/App.vue'
import AdminSidebar from '@/components/admin/adminSidebar.vue'
import { useAuthStore } from '@/stores/auth'

describe('sidebar de administración en App', () => {
  it('solo aparece en rutas de administración para usuarios autorizados', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const auth = useAuthStore()
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
    })
    await router.push('/')
    await router.isReady()
    const user = { id: 1, name: 'god', roles: ['God'], permissions: [] }
    auth.user = user

    const wrapper = mount(App, { shallow: true, global: { plugins: [pinia, router] } })
    expect(wrapper.findComponent(AdminSidebar).exists()).toBe(false)

    await router.push('/admin')
    expect(wrapper.findComponent(AdminSidebar).exists()).toBe(true)

    await router.push('/admin/users')
    expect(wrapper.findComponent(AdminSidebar).exists()).toBe(true)

    auth.user = { ...user, roles: ['Admin'] }
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent(AdminSidebar).exists()).toBe(true)

    auth.user = { ...user, roles: [] }
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent(AdminSidebar).exists()).toBe(false)

    auth.user = null
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent(AdminSidebar).exists()).toBe(false)
    wrapper.unmount()
  })
})
