import { generatedApi } from '@/services/api'
import type { Year } from '@/types/api'

export async function fetchAllYears(): Promise<Year[]> {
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
  return result
}
