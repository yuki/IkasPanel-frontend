<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import { useRoute } from 'vue-router'
import AdminSidebar from '@/components/admin/adminSidebar.vue';
import NavBar from '@/components/main/navBar.vue'
import NotebookSidebar from '@/components/notebooks/notebookSidebar.vue';

const auth = useAuthStore()
const route = useRoute()
</script>
<template>
  <NavBar v-if="auth.user" />

  <div class="container-fluid">
    <div class="row">

      <AdminSidebar v-if="route.path.startsWith('/admin') && auth.user && (auth.isGod() || auth.isAdmin())" />
      <NotebookSidebar v-if="route.path.startsWith('/notebooks/show/') && auth.user" />

      <main id="main" class="container col-lg-10 col-md-12">
        <RouterView class="p-2 p-md-4"/>
      </main>

    </div>
  </div>
</template>
