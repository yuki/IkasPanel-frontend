<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'

const isCollapsed = ref(false)

interface NavLink {
    id: string
    label: string
    route: string
    icon: string
    badge?: string
}

const navLinks: NavLink[] = [
    {
        id: 'dashboard',
        label: 'Dashboard',
        route: '/',
        icon: 'bi-house-door-fill'
    },
    {
        id: 'users',
        label: 'Usuarios',
        route: '/users',
        icon: 'bi-people-fill',
    },
    {
        id: 'courses',
        label: 'Cursos',
        route: '/courses',
        icon: 'bi-book-fill',
        badge: '12'
    },
    {
        id: 'exams',
        label: 'Exámenes',
        route: '/exams',
        icon: 'bi-file-earmark-text-fill'
    },
    {
        id: 'settings',
        label: 'Configuración',
        route: '/settings',
        icon: 'bi-gear-fill'
    }
]

</script>

<template>
    <div class="sidebar border-end p-0 bg-body-tertiary">
        <div class="offcanvas-md offcanvas-end bg-body-tertiary" tabindex="-1" id="sidebarMenu"
            aria-labelledby="sidebarMenuLabel">
            <div class="offcanvas-header">
                <h5 class="offcanvas-title" id="sidebarMenuLabel">Company name</h5> <button type="button"
                    class="btn-close" data-bs-dismiss="offcanvas" data-bs-target="#sidebarMenu"
                    aria-label="Close"></button>
            </div>

            <div class="offcanvas-body d-md-flex flex-column p-0 pt-lg-3 overflow-y-auto">
                <ul class="nav flex-column">
                    <li v-for="link in navLinks" :key="link.id" class="nav-item">
                        <RouterLink
                            class="nav-link d-flex align-items-center gap-2 "
                            :to="link.route"
                            :title="isCollapsed ? link.label : ''"
                        >
                            <i :class="`bi ${link.icon}`"></i>
                            <span class="nav-label">{{ link.label }}</span>

                        </RouterLink>
                    </li>
                </ul>
            </div>
        </div>
    </div>
</template>
<style scoped>
/* .bi {
  display: inline-block;
  width: 1rem;
  height: 1rem;
} */

/*
 * Sidebar
 */

.sidebar {
  height: 100vh;
  width: 250px;
}
/* @media (min-width: 768px) {
  .sidebar .offcanvas-lg {
    position: -webkit-sticky;
    position: sticky;
    top: 48px;
  }
  .navbar-search {
    display: block;
  }
}

.sidebar .nav-link {
  font-size: .875rem;
  font-weight: 500;
}

.sidebar .nav-link.active {
  color: #2470dc;
}

.sidebar-heading {
  font-size: .75rem;
} */

</style>