<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faChartPie, faUserGraduate, faGraduationCap, faUsers, faGear, 
    faPersonChalkboard, faStar, faPeopleRoof, faBrain, faChalkboardUser  } 
    from '@fortawesome/free-solid-svg-icons'
import { useLanguage, type MessageKey } from '@/services/language'

const isCollapsed = ref(false)
const { t } = useLanguage()

interface NavLink {
    id: string
    label: MessageKey
    route: string
    icon: IconDefinition
}

interface NavLinkGroup {
    id: string
    links: NavLink[]
}

const navLinks: NavLinkGroup[] = [
    {
        id: 'main',
        links: [
            {
                id: 'dashboard',
                label: 'dashboard',
                route: 'admin',
                icon: faChartPie
            },
                {
                id: 'enrollments',
                label: 'enrollments',
                route: 'adminEnrollments',
                icon: faGraduationCap,
            },
            {
                id: 'students',
                label: 'students',
                route: 'adminStudents',
                icon: faUserGraduate
            },
            {
                id: 'groups',
                label: 'groups',
                route: 'adminGroups',
                icon: faUsers,
            }
        ]
    },
    {
        id: 'teachers',
        links: [
            {
                id: 'teachers',
                label: 'teachers',
                route: 'adminTeachers',
                icon: faPersonChalkboard
            },
            {
                id: 'tutors',
                label: 'tutors',
                route: 'adminTutors',
                icon: faStar
            }
        ]
    },
    {
        id: 'studies',
        links: [
            {
                id: 'modules',
                label: 'modules',
                route: 'adminModules',
                icon: faChalkboardUser
            },
            {
                id: 'cycles',
                label: 'cycles',
                route: 'adminCycles',
                icon: faBrain
            },
            {
                id: 'families',
                label: 'professionalFamilies',
                route: 'adminFamilies',
                icon: faPeopleRoof
            }
        ]
    },
    {
        id: 'settings',
        links: [
            {
                id: 'settings',
                label: 'settings',
                route: 'adminSettings',
                icon: faGear
            }
        ]
    }
]

</script>

<template>
    <div class="sidebar border-end col-lg-2 p-0 bg-body-tertiary">
        <div class="offcanvas-lg offcanvas-start bg-body-tertiary" tabindex="-1" id="sidebarMenu" aria-labelledby="sidebarMenuLabel">
            <div class="offcanvas-header">
                <h5 class="offcanvas-title" id="sidebarMenuLabel">Admin - IkasPanel</h5> <button type="button"
                    class="btn-close" data-bs-dismiss="offcanvas" data-bs-target="#sidebarMenu"
                    :aria-label="t('close')"></button>
            </div>

            <div class="offcanvas-body d-md-flex flex-column p-0 pt-lg-3 overflow-y-auto">
                <div v-for="group in navLinks" :key="group.id" class="nav-group mb-3 pb-3 border-bottom">
                    <ul class="nav flex-column">
                        <li v-for="link in group.links" :key="link.id" class="nav-item">
                            <RouterLink
                                class="nav-link d-flex align-items-center gap-2 "
                                :to="{name: link.route}"
                                :title="isCollapsed ? t(link.label) : ''"
                            >
                                <FontAwesomeIcon :icon="link.icon" />
                                <span class="nav-label">{{ t(link.label) }}</span>
                            </RouterLink>
                        </li>
                    </ul>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
@media (min-width: 992px) {
    .sidebar {
        position: sticky;
        top: 4rem;
        align-self: flex-start;
        height: calc(100vh - 4rem);
        overflow-y: auto;
    }
}
</style>