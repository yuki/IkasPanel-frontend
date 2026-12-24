<script setup lang="ts">
import { computed, onMounted } from 'vue'
import SideBar from '@/components/sideBar.vue'
import {
    faChartPie, faUserGraduate, faGraduationCap, faUsers, faGear, faCalendarDays, faLandmark, 
    faPersonChalkboard, faStar, faPeopleRoof, faBrain, faChalkboardUser
} from '@fortawesome/free-solid-svg-icons'
    
import { useLanguage } from '@/services/language'
import { useYearStore } from '@/stores/year'
import type { NavLinkGroup } from '@/types/navigation'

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
    <SideBar :groups="navLinks">
        <template #top>
            <div class="border-bottom p-3">
                <div class="d-flex flex-wrap align-items-center gap-4 justify-content-between">
                    <span for="sidebar-year" class="form-label fs-3 mb-0 w-auto">{{ t('course') }}</span>
                    <select id="sidebar-year" v-model="selectedYear" class="form-select w-auto"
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
        </template>
    </SideBar>
</template>
