<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ApiError } from '@/services/api'
import { useTheme } from '@/services/theme'

const auth = useAuthStore()
const router = useRouter()
const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)
const { resolvedTheme } = useTheme()
const imageBase = `${import.meta.env.BASE_URL}img/`


async function submit() {
  error.value = ''
  loading.value = true
  try {
    await auth.login(email.value, password.value)
    await router.push({ name: 'dashboard' })
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'No se pudo conectar con el servidor'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="container min-vh-100 d-flex align-items-center justify-content-center py-4">
    <div class="d-flex w-100 flex-column align-items-center">
      <img id="logo" :src="`${imageBase}${resolvedTheme === 'dark' ? 'logo-white.svg' : 'logo.svg'}`" 
          alt="logo" class="img-fluid mb-4" width="300" 
      />
      <form class="login-form w-100" @submit.prevent="submit">
        <div class="card border-0">
          <div class="card-body p-4">
            <div class="mb-3">
              <label for="email" class="form-label">Email</label>
              <input
                id="email"
                v-model="email"
                class="form-control"
                type="email"
                autocomplete="username"
                required
              />
            </div>
            <div class="mb-3">
              <label for="password" class="form-label">Contraseña</label>
              <input
                id="password"
                v-model="password"
                class="form-control"
                type="password"
                autocomplete="current-password"
                required
              />
            </div>
            <div v-if="error" class="alert alert-danger" role="alert">{{ error }}</div>
            <button class="btn btn-primary w-100" type="submit" :disabled="loading">
              {{ loading ? 'Entrando…' : 'Entrar' }}
            </button>
          </div>
        </div>
      </form>
    </div>
  </main>
</template>

<style scoped>
.login-form {
  max-width: 20rem;
}
</style>
