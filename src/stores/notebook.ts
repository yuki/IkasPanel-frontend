import { ref } from 'vue'
import { defineStore } from 'pinia'
import { generatedApi } from '@/services/api'
import type { NotebookListItem } from '@/types/api'

export const useNotebookStore = defineStore('notebook', () => {
  const notebook = ref<NotebookListItem | null>(null)
  let selectedId: string | null = null
  let request = 0
  let pending: Promise<NotebookListItem> | null = null

  function selectNotebook(id: string | null) {
    if (selectedId === id) return
    selectedId = id
    request++
    pending = null
    notebook.value = null
  }

  async function loadNotebook(id: string, force = false) {
    selectNotebook(id)
    if (!force && notebook.value?.id === id) return notebook.value
    if (!force && pending) return pending
    const currentRequest = ++request
    const loading = generatedApi.api.showNotebook(id).then(({ data }) => {
      if (currentRequest === request) notebook.value = data
      return data
    })
    pending = loading
    try {
      return await loading
    } finally {
      if (currentRequest === request) pending = null
    }
  }

  function updateSettings(id: string, settings: object) {
    if (notebook.value?.id === id) {
      request++
      pending = null
      notebook.value = { ...notebook.value, settings }
    }
  }

  return { notebook, selectNotebook, loadNotebook, updateSettings }
})
