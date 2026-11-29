<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

async function logout() {
  await auth.logout()
  await router.push({ name: 'login' })
}
</script>

<template>
  <main class="dashboard">
    <header>
      <h1>Dashboard</h1>
      <button type="button" @click="logout">Cerrar sesión</button>
    </header>
    <p>
      Bienvenido, <strong>{{ auth.user?.name }}</strong>
    </p>
    <h2>Roles</h2>
    <ul v-if="auth.roles.length">
      <li v-for="role in auth.roles" :key="role">{{ role }}</li>
    </ul>
    <p v-else>Sin roles asignados.</p>
  </main>
</template>

<style scoped>
.dashboard {
  padding: 2rem;
}
header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
