import axios, { AxiosError } from 'axios'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api'

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors?: Record<string, string[]>,
  ) {
    super(message)
  }
}

let onUnauthorized: (() => void) | null = null

export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler
}

// Sanctum SPA: sesión por cookie + cabecera X-XSRF-TOKEN
export const http = axios.create({
  baseURL: API_URL,
  headers: { Accept: 'application/json' },
  withCredentials: true,
  withXSRFToken: true,
})

http.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; errors?: Record<string, string[]> }>) => {
    const status = error.response?.status ?? 0
    if (status === 401) onUnauthorized?.()
    return Promise.reject(
      new ApiError(
        status,
        error.response?.data?.message ?? error.message,
        error.response?.data?.errors,
      ),
    )
  },
)

// Hay que llamarla antes del login para obtener la cookie XSRF-TOKEN
export const fetchCsrfCookie = () => http.get(new URL('/sanctum/csrf-cookie', API_URL).toString())

export const api = {
  get: <T>(path: string, params?: Record<string, unknown>) =>
    http.get<T>(path, { params }).then((r) => r.data),
  post: <T>(path: string, body?: unknown) => http.post<T>(path, body).then((r) => r.data),
  put: <T>(path: string, body?: unknown) => http.put<T>(path, body).then((r) => r.data),
  delete: <T>(path: string) => http.delete<T>(path).then((r) => r.data),
  // axios genera el multipart/form-data al recibir un FormData
  upload: <T>(path: string, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return http.post<T>(path, form).then((r) => r.data)
  },
}
