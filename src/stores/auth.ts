import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { authService, type User } from '@/services/auth'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const isAuthenticated = computed(() => !!user.value)
  let initialized = false
  const roles = computed(() => user.value?.roles ?? [])

  function hasRole(role: string) {
    return roles.value.includes(role)
  }

  function clear() {
    user.value = null
  }

  function isGod() {
    return hasRole('God')
  }

  function isAdmin() {
    return hasRole('Admin')
  }

  async function login(email: string, password: string) {
    user.value = await authService.login(email, password)
  }

  // Restaura la sesión (cookie) consultando al servidor, una vez por carga
  async function fetchUser() {
    if (initialized) return
    initialized = true
    try {
      user.value = await authService.me()
    } catch {
      clear()
    }
  }

  async function logout() {
    try {
      await authService.logout()
    } catch {
      // se cierra la sesión local igualmente
    }
    clear()
  }

  return { user, roles, isAuthenticated, hasRole, login, fetchUser, logout, clear, isGod, isAdmin }
})
