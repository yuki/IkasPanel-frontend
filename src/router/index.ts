import { createRouter, createWebHistory } from 'vue-router'
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useNotebookStore } from '@/stores/notebook'
import { confirmAttendanceNavigation } from '@/composables/useAttendanceAutosave'

export const notebookAccessError = ref<string | null>(null)
let navigationRequest = 0

const evaluaciones = ['e1', 'e2', 'e3']
const apartados = ['lessonday', 'attendance', 'activities', 'grades']

const rutasNotebook = evaluaciones.flatMap(evaluacion =>
  apartados.map(apartado => ({
    path: `${evaluacion}/${apartado}`,
    name: `notebook${evaluacion.toUpperCase()}${apartado}`,
    component: () => import(`@/views/notebooks/${apartado}View.vue`),
    props: {
      evaluacion,
      apartado
    },
    meta: { requiresAuth: true }
  }))
)


const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'main',
      component: () => import('@/views/MainView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/absences',
      name: 'absences',
      component: () => import('@/views/absences/ListAbsences.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/absences/create',
      name: 'createAbsence',
      component: () => import('@/views/absences/CreateEditAbsence.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/notebooks',
      name: 'notebooks',
      component: () => import('@/views/notebooks/listNotebooksView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/notebooks/create',
      name: 'createNotebook',
      component: () => import('@/views/notebooks/createNotebookView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/notebooks/:id',
      name: 'showNotebook',
      component: () => import('@/views/notebooks/showNotebookView.vue'),
      meta: { requiresAuth: true, notebookIsSetted: true },
      children: [
        ...rutasNotebook,
        {
          path: 'settings',
          name: 'notebookSettings',
          component: () => import('@/views/notebooks/settingsView.vue'),
          meta: { requiresAuth: true, notebookIsSetted: false },
        },
        {
          path: 'classroom',
          name: 'notebookClassRoomSettings',
          component: () => import('@/views/notebooks/classRoomView.vue'),
          meta: { requiresAuth: true, notebookIsSetted: false },
        },
      ]
    },
    {
      path: '/issues',
      name: 'issues',
      component: () => import('@/views/MainView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/admin',
      name: 'admin',
      component: () => import('@/views/AdminView.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
      children: [
        {
          path: 'search',
          name: 'adminSearch',
          component: () => import('@/views/admin/searchView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true },
        },
        {
          path: 'calendar',
          name: 'adminCalendar',
          component: () => import('@/views/admin/calendarView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true },
        },
        {
          path: 'cycles',
          name: 'adminCycles',
          component: () => import('@/views/admin/cyclesView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true },
        },
        {
          path: 'families',
          name: 'adminFamilies',
          component: () => import('@/views/admin/familiesView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true },
        },
        {
          path: 'modules',
          name: 'adminModules',
          component: () => import('@/views/admin/modulesView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true },
        },
        {
          path: 'students',
          name: 'adminStudents',
          component: () => import('@/views/admin/studentsView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true },
        },
        {
          path: 'students/:id',
          name: 'adminStudentInfo',
          component: () => import('@/components/studentInfo.vue'),
          meta: { requiresAuth: true, requiresAdmin: true },
        },
        {
          path: 'enrollments',
          name: 'adminEnrollments',
          component: () => import('@/views/admin/enrollmentsView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true },
        },
        {
          path: 'enrollments/:id',
          name: 'adminEnrollmentInfo',
          component: () => import('@/views/admin/enrollmentInfoView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true },
        },
        {
          path: 'teachers',
          name: 'adminTeachers',
          component: () => import('@/views/admin/teachersView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true },
        },
        {
          path: 'tutors',
          name: 'adminTutors',
          component: () => import('@/views/admin/tutorsView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true },
        },
        {
          path: 'departments',
          name: 'adminDepartments',
          component: () => import('@/views/admin/departmentsView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true },
        },
        {
          path: 'groups',
          name: 'adminGroups',
          component: () => import('@/views/admin/groups/groupsView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true },
        },
        {
          path: 'groups/:id',
          name: 'adminGroupsInfo',
          component: () => import('@/views/admin/groups/groupsShowView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true },
        },
        {
          path: 'groups/:id/edit',
          name: 'adminGroupsEdit',
          component: () => import('@/views/admin/groups/groupsCreateView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true },
        },
        {
          path: 'groups/create',
          name: 'adminGroupsCreate',
          component: () => import('@/views/admin/groups/groupsCreateView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true },
        },
        {
          path: 'settings',
          name: 'adminSettings',
          component: () => import('@/views/admin/settingsView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true },
        },
      ]
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { guestOnly: true },
    },
    { path: '/:pathMatch(.*)*', redirect: { name: 'main' } },
  ],
})

router.beforeEach(async (to) => {
  if (!confirmAttendanceNavigation()) return false
  const request = ++navigationRequest
  notebookAccessError.value = null
  const auth = useAuthStore()
  const notebooks = useNotebookStore()
  const id = to.params.id
  notebooks.selectNotebook(
    to.matched.some(record => record.name === 'showNotebook') && typeof id === 'string' ? id : null,
  )
  await auth.fetchUser()

  if (request !== navigationRequest) return false
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    notebooks.selectNotebook(null)
    return { name: 'login' }
  }
  if (to.meta.guestOnly && auth.isAuthenticated) return { name: 'main' }

  if (to.meta.notebookIsSetted) {
    if (typeof id !== 'string' || !id) {
      notebookAccessError.value = to.fullPath
      return false
    }
    try {
      const notebook = await notebooks.loadNotebook(id)
      if (request !== navigationRequest) return false
      if (notebook.settings == null) return { name: 'notebookSettings', params: { id } }
    } catch {
      if (request === navigationRequest && auth.isAuthenticated) notebookAccessError.value = to.fullPath
      return false
    }
  }
})

export default router
