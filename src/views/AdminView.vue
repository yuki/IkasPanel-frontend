<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
const auth = useAuthStore()
</script>

<template>
  <RouterView v-if="auth.isAuthenticated" />
</template>