import type { Pagination } from '@/types/api'

export async function fetchAllPages<T>(fetchPage: (page: number) => Promise<Pagination & { data: T[] }>): Promise<T[]> {
  const items: T[] = []
  let page = 1
  let lastPage: number
  do {
    const data = await fetchPage(page)
    if (!Array.isArray(data.data) || data.current_page !== page ||
        !Number.isSafeInteger(data.last_page) || data.last_page < page) {
      throw new Error('Invalid pagination response')
    }
    items.push(...data.data)
    lastPage = data.last_page
    page++
  } while (page <= lastPage)
  return items
}
