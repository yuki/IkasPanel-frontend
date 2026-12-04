import { ref } from 'vue'
import { defineStore } from 'pinia'
import { generatedApi } from '@/services/api'
import type { Year } from '@/types/api'

const STORAGE_KEY = 'selectedYear'

function readStoredYear(): number | null {
  try {
    const value = Number(sessionStorage.getItem(STORAGE_KEY))
    return Number.isSafeInteger(value) && value > 0 ? value : null
  } catch {
    return null
  }
}

// Año elegido por el usuario durante la sesión del navegador; no modifica el año activo del servidor.
export const useYearStore = defineStore('year', () => {
  const years = ref<Year[]>([])
  const selectedYear = ref<number | null>(readStoredYear())
  const loading = ref(false)
  const error = ref(false)

  function selectYear(year: number | null) {
    selectedYear.value = year
    try {
      if (year === null) sessionStorage.removeItem(STORAGE_KEY)
      else sessionStorage.setItem(STORAGE_KEY, String(year))
    } catch {
      // sin sessionStorage la selección solo se mantiene en memoria
    }
  }

  async function loadYears() {
    loading.value = true
    error.value = false
    try {
      const result: Year[] = []
      let page = 1
      let hasMore = true
      while (hasMore) {
        const { data } = await generatedApi.api.listYears({ per_page: 100, page })
        if (!Array.isArray(data.data) || data.current_page !== page ||
            !Number.isSafeInteger(data.last_page) || data.last_page < 1) {
          throw new Error('Invalid years pagination response')
        }
        result.push(...data.data)
        hasMore = page < data.last_page
        page++
      }
      years.value = result
      // Si no hay selección guardada (o ya no existe) se usa el año activo
      if (!result.some((year) => year.id === selectedYear.value)) {
        selectYear(result.find((year) => year.activo)?.id ?? null)
      }
    } catch {
      error.value = true
    } finally {
      loading.value = false
    }
  }

  return { years, selectedYear, loading, error, selectYear, loadYears }
})
