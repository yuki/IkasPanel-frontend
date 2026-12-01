import { createApp } from 'vue'
import { createPinia } from 'pinia'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'

import App from './App.vue'
import router from './router'
import { setUnauthorizedHandler } from './services/api'
import { useAuthStore } from './stores/auth'
import { initTheme } from './services/theme'
import { initLanguage } from './services/language'

initTheme()
initLanguage()
const app = createApp(App)

app.use(createPinia())
app.use(router)

// Token caducado o inválido: limpiar sesión y volver al login
setUnauthorizedHandler(() => {
  const auth = useAuthStore()
  if (!auth.user) return
  auth.clear()
  router.push({ name: 'login' })
})

app.mount('#app')
