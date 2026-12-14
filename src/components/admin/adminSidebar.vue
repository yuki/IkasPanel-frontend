<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import {
    faChartPie, faUserGraduate, faGraduationCap, faUsers, faGear, faCalendarDays, faLandmark, 
    faPersonChalkboard, faStar, faPeopleRoof, faBrain, faChalkboardUser
}
    from '@fortawesome/free-solid-svg-icons'
import { useLanguage, type MessageKey } from '@/services/language'
import { useYearStore } from '@/stores/year'

const isCollapsed = ref(false)
const { t } = useLanguage()
const yearStore = useYearStore()
// Incluye el año guardado en sesión aunque la lista aún no haya cargado (o falle), para que siempre se vea
const yearOptions = computed(() => {
    const ids = yearStore.years.map((year) => year.id)
    const selected = yearStore.selectedYear
    return selected !== null && !ids.includes(selected) ? [selected, ...ids] : ids
})
// v-model re-sincroniza la selección cuando las opciones cambian
const selectedYear = computed({
    get: () => yearStore.selectedYear,
    set: (year) => yearStore.selectYear(year),
})

onMounted(() => { void yearStore.loadYears() })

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
                id: 'tutors',
                label: 'tutors',
                route: 'adminTutors',
                icon: faStar
            },
            {
                id: 'teachers',
                label: 'teachers',
                route: 'adminTeachers',
                icon: faPersonChalkboard
            },
            {
                id: 'departments',
                label: 'departments',
                route: 'adminDepartments',
                icon: faLandmark
            },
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
                id: 'calendar',
                label: 'calendar',
                route: 'adminCalendar',
                icon: faCalendarDays
            },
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
    <div class="sidebar border-end col-2 p-0 bg-body-tertiary">
        <div class="offcanvas-lg offcanvas-start bg-body-tertiary" tabindex="-1" id="sidebarMenu" aria-labelledby="sidebarMenuLabel">
            <div class="offcanvas-header">
                <h5 class="offcanvas-title" id="sidebarMenuLabel">Admin - IkasPanel</h5> <button type="button"
                    class="btn-close" data-bs-dismiss="offcanvas" data-bs-target="#sidebarMenu"
                    :aria-label="t('close')"></button>
            </div>

            <div class="offcanvas-body d-md-flex flex-column overflow-y-auto">
                <div class="border-bottom p-3">
                    <div class="d-flex align-items-center gap-4 justify-content-evenly">
                        <span for="sidebar-year" class="form-label fs-3 mb-0 ">{{ t('course') }}</span>
                        <select id="sidebar-year" v-model="selectedYear" class="form-select  w-50"
                            :disabled="!yearOptions.length">
                            <option v-for="year in yearOptions" :key="year" :value="year">{{ year }}</option>
                        </select>
                    </div>
                    <div v-if="yearStore.error" class="form-text text-danger" role="alert">
                        {{ t('yearsLoadError') }}
                        <button type="button" class="btn btn-link btn-sm p-0 align-baseline"
                            @click="yearStore.loadYears()">{{ t('retry') }}</button>
                    </div>
                </div>
                <div v-for="group in navLinks" :key="group.id" class="border-bottom">
                    <ul class="nav nav-pills flex-column py-3">
                        <li v-for="link in group.links" :key="link.id" class="nav-item px-4">
                            <RouterLink
                                :class="'nav-link gap-2 d-flex align-items-center ' + ($route.name !==  link.route ? 'link-body-emphasis' : '')"
                                :exactActiveClass="'active'"
                                :to="{ name: link.route }"
                                :title="isCollapsed ? t(link.label) : ''">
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
/*
.sidebar {
    max-width: 15%;
}
*/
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
