<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import NavBar from '@/components/main/navBar.vue'
import AdminSidebar from '@/components/main/adminSidebar.vue';

const auth = useAuthStore()
</script>

<template>
  <NavBar />
  <div class="container-fluid">
    <div class="row">
      <AdminSidebar />

      <main id="dashboard" class="container col-md-9 ms-sm-auto col-lg-10 px-md-4">
        <header>
          <h1>Dashboard</h1>
        </header>
        <p>
          Bienvenido, <strong>{{ auth.user?.name }}</strong> Bienvenido Bienvenido Bienvenido Bienvenido Bienvenido Bienvenido Bienvenido Bienvenido Bienvenido Bienvenido Bienvenido Bienvenido Bienvenido Bienvenido Bienvenido Bienvenido Bienvenido Bienvenido Bienvenido Bienvenido
        </p>
        <h2 id="roles">Roles</h2>
        <ul v-if="auth.roles.length">
          <li v-for="role in auth.roles" :key="role">{{ role }}</li>
        </ul>
        <p v-else>Sin roles asignados.</p>
      </main>
    </div>
  </div>
</template>

<style scoped>
/* .dashboard {
  padding: 2rem;
} */
 main {
  padding: 2rem;
}

</style>
