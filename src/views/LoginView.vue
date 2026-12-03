<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ApiError } from '@/services/api'
import { useTheme } from '@/services/theme'
import { useLanguage } from '@/services/language'

const auth = useAuthStore()
const router = useRouter()
const email = ref('')
const password = ref('')
const error = ref('')
const connectionError = ref(false)
const loading = ref(false)
const { resolvedTheme } = useTheme()
const { t } = useLanguage()
const imageBase = `${import.meta.env.BASE_URL}img/`


async function submit() {
  error.value = ''
  connectionError.value = false
  loading.value = true
  try {
    await auth.login(email.value, password.value)
    await router.push({ name: auth.isGod() || auth.isAdmin() ? 'admin' : 'main' })
  } catch (e) {
    if (e instanceof ApiError) error.value = e.message
    else connectionError.value = true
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
              <label for="email" class="form-label">{{ t('email') }}</label>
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
              <label for="password" class="form-label">{{ t('password') }}</label>
              <input
                id="password"
                v-model="password"
                class="form-control"
                type="password"
                autocomplete="current-password"
                required
              />
            </div>
            <div v-if="error || connectionError" class="alert alert-danger" role="alert">{{ connectionError ? t('connectionError') : error }}</div>
            <button class="btn btn-primary w-100" type="submit" :disabled="loading">
              {{ loading ? t('signingIn') : t('signIn') }}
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
