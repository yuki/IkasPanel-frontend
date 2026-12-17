<script setup lang="ts">
import AttendanceTable from '@/components/notebooks/AttendanceTable.vue';

defineProps<{
  evaluacion: string,
  apartado: string
}>()

const evaluation = {
  id: 12,
  name: 'Primera evaluación',
  startDate: '2026-09-15',
  endDate: '2026-12-19',
  hours: 105
}

const course = {
  id: 3,
  name: 'Desarrollo web en entorno cliente',
  totalHours: 240
}
const students = [
  {
    id: 1,
    name: 'Aitor Fernández',
    absences: {
      '2026-09-21': 2,
      '2026-10-05': 3,
      '2026-11-12': 2
    },
    justified: 3
  },
  {
    id: 2,
    name: 'Ane García',
    absences: {
      '2026-10-14': 4,
      '2026-11-03': 2
    },
    justified: 6
  },
  {
    id: 3,
    name: 'Iker López',
    absences: {},
    justified: 0
  },
  {
    id: 4,
    name: 'Nerea Martínez',
    absences: {
      '2026-09-25': 3,
      '2026-10-20': 2,
      '2026-11-16': 4,
      '2026-12-02': 2
    },
    justified: 5
  },
  {
    id: 5,
    name: 'Unai Pérez',
    absences: {
      '2026-11-10': 2
    },
    justified: 0
  }
]

const previousAbsences: Record<number, number> = {
  1: 5,
  2: 3,
  3: 0,
  4: 8,
  5: 2
}

</script>
<template>
    <AttendanceTable
      :evaluation-id="1"
      :students="students"
      :start-date="evaluation.startDate"
      :end-date="evaluation.endDate"
      :total-evaluation-hours="evaluation.hours"
      :total-course-hours="course.totalHours"
      :previous-absences="previousAbsences"
    />
</template>