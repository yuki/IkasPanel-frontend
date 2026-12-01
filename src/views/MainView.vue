<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import { useLanguage } from '@/services/language'

const auth = useAuthStore()
const { t } = useLanguage()
</script>

<template>

  <header>
    <h1>{{ t('dashboard') }}</h1>
  </header>
  <p>
    {{ t('welcome') }}, <strong>{{ auth.user?.name }}</strong>
  </p>
  <h2 id="roles">{{ t('roles') }}</h2>
  <ul v-if="auth.roles.length">
    <li v-for="role in auth.roles" :key="role">{{ role }}</li>
  </ul>
  <p v-else>{{ t('noRoles') }}</p>

</template>

<style scoped>

</style>
