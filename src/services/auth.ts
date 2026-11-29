import { api, fetchCsrfCookie } from './api'
import type { AuthUser } from '@/types/api'

export type User = AuthUser

export const authService = {
  async login(email: string, password: string): Promise<User> {
    await fetchCsrfCookie()
    return api.post<User>('/auth/login', { email, password })
  },

  me() {
    return api.get<User>('/auth/me')
  },

  logout() {
    return api.post<void>('/auth/logout')
  },
}
