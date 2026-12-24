<script setup lang="ts">
import { watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useRoute, useRouter } from 'vue-router'
import AdminSidebar from '@/components/admin/adminSidebar.vue';
import NavBar from '@/components/main/navBar.vue'
import NotebookSidebar from '@/components/notebooks/notebookSidebar.vue';
import { notebookAccessError, updateDocumentTitle } from '@/router'
import { useLanguage } from '@/services/language'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const { language, t } = useLanguage()

watch(language, () => {
  updateDocumentTitle(route)
})
</script>
<template>
  <NavBar v-if="auth.user" />

  <div class="container-fluid">
    <div class="row flex-lg-nowrap">

      <AdminSidebar v-if="route.path.startsWith('/admin') && auth.user && (auth.isGod() || auth.isAdmin())" />
      <NotebookSidebar v-if="route.matched.some(record => record.name === 'showNotebook') && auth.user" />

      <main id="main" class="container col-lg col-md-12" style="min-width: 0">
        <div v-if="notebookAccessError" class="alert alert-danger" role="alert">
          {{ t('notebookLoadError') }}
          <button type="button" class="btn btn-link" @click="router.push(notebookAccessError)">{{ t('retry') }}</button>
        </div>
        <RouterView class="p-2 p-md-4"/>
      </main>

    </div>
  </div>
</template>
