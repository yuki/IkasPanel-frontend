<script setup lang="ts">
import SideBar from '@/components/sideBar.vue'
import { faChartPie, faPersonChalkboard, faFilePen, faUserSlash } from '@fortawesome/free-solid-svg-icons'

import type { NavLinkGroup } from '@/types/navigation'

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
        route: `notebookE${i + 1}class`,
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
</script>

<template>
  <SideBar :groups="navLinks">
    <template #top>
      <span class="m-4 fs-3">GRoup</span>
    </template>
  </SideBar>
</template>
