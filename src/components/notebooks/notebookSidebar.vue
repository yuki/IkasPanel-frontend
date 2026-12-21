<script setup lang="ts">
import SideBar from '@/components/sideBar.vue'
import { useNotebookStore } from '@/stores/notebook'
import { faChartPie, faPersonChalkboard, faFilePen, faUserSlash, faGear, faChessBoard } from '@fortawesome/free-solid-svg-icons'
import { useLanguage } from '@/services/language'
const { t } = useLanguage()

import type { NavLinkGroup } from '@/types/navigation'

const notebooks = useNotebookStore()
const navLinks: NavLinkGroup[] = []

const titles = ['notebookE1', 'notebookE2', 'notebookE3'] as const

titles.forEach((title, i) => {
  const links: NavLinkGroup = {
    id: `e${i + 1}`,
    title,
    links: [
      {
        id: 'notebookClassSession',
        label: 'notebookClassSession',
        route: `notebookE${i + 1}lessonday`,
        icon: faPersonChalkboard,
      },
      {
        id: 'notebookAttendance',
        label: 'notebookAttendance',
        route: `notebookE${i + 1}attendance`,
        icon: faUserSlash,
      },
      {
        id: 'notebookActivities',
        label: 'notebookActivities',
        route: `notebookE${i + 1}activities`,
        icon: faFilePen,
      },
      {
        id: 'notebookGrades',
        label: 'notebookGrades',
        route: `notebookE${i + 1}grades`,
        icon: faChartPie,
      },
    ],
  }
  navLinks.push(links)
})
navLinks.push({
  id: 'notebookSettings',
  links: [
    {
      id: 'notebookClassRoomSettings',
      label: 'notebookClassRoomSettings',
      route: 'notebookClassRoomSettings',
      icon: faChessBoard,
    },
    {
      id: 'notebookSettings',
      label: 'settings',
      route: 'notebookSettings',
      icon: faGear,
    },
  ],
})
</script>

<template>
  <SideBar :groups="navLinks">
    <template #top>
      <span v-if="notebooks.notebook" class="fs-3 px-4 my-3">{{ notebooks.notebook.group.nombre }}</span>
      <span v-if="notebooks.notebook" class="fs-6 px-4 mb-3">{{ notebooks.notebook.module.nombre }} ({{ notebooks.notebook.module.horas }} {{ t('notebookAttendanceHourAbbreviation') }})</span>
    </template>
  </SideBar>
</template>
