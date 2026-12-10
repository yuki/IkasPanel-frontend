import { ref } from 'vue'

export type Theme = 'system' | 'light' | 'dark'

const theme = ref<Theme>('system')
const resolvedTheme = ref<'light' | 'dark'>('light')
let systemTheme: MediaQueryList

function applyTheme() {
  const resolved = theme.value === 'system' ? (systemTheme.matches ? 'dark' : 'light') : theme.value
  resolvedTheme.value = resolved
  document.documentElement.setAttribute('data-bs-theme', resolved)
}

export function initTheme() {
  const saved = window.localStorage.getItem('theme')
  theme.value = saved === 'system' || saved === 'light' || saved === 'dark' ? saved : 'system'
  systemTheme = window.matchMedia('(prefers-color-scheme: dark)')
  systemTheme.addEventListener('change', applyTheme)
  applyTheme()
}

export function useTheme() {
  function setTheme(value: Theme) {
    theme.value = value
    window.localStorage.setItem('theme', value)
    applyTheme()
  }

  return { theme, resolvedTheme, setTheme }
}


