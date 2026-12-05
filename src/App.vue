<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import { useRoute } from 'vue-router'
import AdminSidebar from '@/components/admin/adminSidebar.vue';
import NavBar from '@/components/main/navBar.vue'

const auth = useAuthStore()
const route = useRoute()
</script>
<template>
  <NavBar v-if="auth.user" />

  <div class="container-fluid">
    <div class="row">

      <AdminSidebar v-if="route.path.startsWith('/admin') && auth.user && (auth.isGod() || auth.isAdmin())" />

      <main id="main" class="container col-md-9 ms-sm-auto col-lg-10">
        <RouterView class="p-5"/>
      </main>

    </div>
  </div>
</template>
