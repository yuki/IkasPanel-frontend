import { createRouter, createWebHistory, type RouteLocationNormalizedLoaded } from 'vue-router'
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useNotebookStore } from '@/stores/notebook'
import { confirmAttendanceNavigation } from '@/composables/useAttendanceAutosave'
import { useLanguage, type MessageKey } from '@/services/language'

declare module 'vue-router' {
  interface RouteMeta {
    titleKey?: MessageKey
  }
}

export function updateDocumentTitle(route: Pick<RouteLocationNormalizedLoaded, 'matched'>) {
  const { t } = useLanguage()
  const titleKey = [...route.matched].reverse().find(record => record.meta.titleKey)?.meta.titleKey
  document.title = titleKey ? `${t(titleKey)} - IkasPanel` : 'IkasPanel'
}

export const notebookAccessError = ref<string | null>(null)
let navigationRequest = 0

const evaluaciones = ['e1', 'e2', 'e3']
const apartados: { path: string; titleKey: MessageKey }[] = [
  { path: 'lessonday', titleKey: 'notebookClassSession' },
  { path: 'attendance', titleKey: 'notebookAttendance' },
  { path: 'activities', titleKey: 'notebookActivities' },
  { path: 'grades', titleKey: 'notebookGrades' },
]

const rutasNotebook = evaluaciones.flatMap(evaluacion =>
  apartados.map(({ path: apartado, titleKey }) => ({
    path: `${evaluacion}/${apartado}`,
    name: `notebook${evaluacion.toUpperCase()}${apartado}`,
    component: () => import(`@/views/notebooks/${apartado}View.vue`),
    props: {
      evaluacion,
      apartado
    },
    meta: { requiresAuth: true, titleKey }
  }))
)


const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'main',
      component: () => import('@/views/MainView.vue'),
      meta: { requiresAuth: true, titleKey: 'dashboard' },
    },
    {
      path: '/absences',
      name: 'absences',
      component: () => import('@/views/absences/ListAbsences.vue'),
      meta: { requiresAuth: true, titleKey: 'absences' },
    },
    {
      path: '/notebooks',
      name: 'notebooks',
      component: () => import('@/views/notebooks/listNotebooksView.vue'),
      meta: { requiresAuth: true, titleKey: 'notebooks' },
    },
    {
      path: '/notebooks/create',
      name: 'createNotebook',
      component: () => import('@/views/notebooks/createNotebookView.vue'),
      meta: { requiresAuth: true, titleKey: 'notebookCreate' },
    },
    {
      path: '/notebooks/:id',
      name: 'showNotebook',
      component: () => import('@/views/notebooks/showNotebookView.vue'),
      meta: { requiresAuth: true, notebookIsSetted: true, titleKey: 'notebook' },
      children: [
        ...rutasNotebook,
        {
          path: 'settings',
          name: 'notebookSettings',
          component: () => import('@/views/notebooks/settingsView.vue'),
          meta: { requiresAuth: true, notebookIsSetted: false, titleKey: 'notebookSettings' },
        },
        {
          path: 'classroom',
          name: 'notebookClassRoomSettings',
          component: () => import('@/views/notebooks/classRoomView.vue'),
          meta: { requiresAuth: true, notebookIsSetted: false, titleKey: 'notebookClassRoomSettings' },
        },
      ]
    },
    {
      path: '/issues',
      name: 'issues',
      component: () => import('@/views/MainView.vue'),
      meta: { requiresAuth: true, titleKey: 'issues' },
    },
    {
      path: '/admin',
      name: 'admin',
      component: () => import('@/views/AdminView.vue'),
      meta: { requiresAuth: true, requiresAdmin: true, titleKey: 'dashboard' },
      children: [
        {
          path: 'search',
          name: 'adminSearch',
          component: () => import('@/views/admin/searchView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true, titleKey: 'search' },
        },
        {
          path: 'calendar',
          name: 'adminCalendar',
          component: () => import('@/views/admin/calendarView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true, titleKey: 'calendar' },
        },
        {
          path: 'cycles',
          name: 'adminCycles',
          component: () => import('@/views/admin/cyclesView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true, titleKey: 'cycles' },
        },
        {
          path: 'families',
          name: 'adminFamilies',
          component: () => import('@/views/admin/familiesView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true, titleKey: 'professionalFamilies' },
        },
        {
          path: 'modules',
          name: 'adminModules',
          component: () => import('@/views/admin/modulesView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true, titleKey: 'modules' },
        },
        {
          path: 'students',
          name: 'adminStudents',
          component: () => import('@/views/admin/studentsView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true, titleKey: 'students' },
        },
        {
          path: 'students/:id',
          name: 'adminStudentInfo',
          component: () => import('@/components/studentInfo.vue'),
          meta: { requiresAuth: true, requiresAdmin: true, titleKey: 'student' },
        },
        {
          path: 'enrollments',
          name: 'adminEnrollments',
          component: () => import('@/views/admin/enrollmentsView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true, titleKey: 'enrollments' },
        },
        {
          path: 'enrollments/:id',
          name: 'adminEnrollmentInfo',
          component: () => import('@/views/admin/enrollmentInfoView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true, titleKey: 'enrollmentDetails' },
        },
        {
          path: 'teachers',
          name: 'adminTeachers',
          component: () => import('@/views/admin/teachersView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true, titleKey: 'teachers' },
        },
        {
          path: 'tutors',
          name: 'adminTutors',
          component: () => import('@/views/admin/tutorsView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true, titleKey: 'tutors' },
        },
        {
          path: 'departments',
          name: 'adminDepartments',
          component: () => import('@/views/admin/departmentsView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true, titleKey: 'departments' },
        },
        {
          path: 'groups',
          name: 'adminGroups',
          component: () => import('@/views/admin/groups/groupsView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true, titleKey: 'groups' },
        },
        {
          path: 'groups/:id',
          name: 'adminGroupsInfo',
          component: () => import('@/views/admin/groups/groupsShowView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true, titleKey: 'groupDetails' },
        },
        {
          path: 'groups/:id/edit',
          name: 'adminGroupsEdit',
          component: () => import('@/views/admin/groups/groupsCreateView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true, titleKey: 'editGroup' },
        },
        {
          path: 'groups/create',
          name: 'adminGroupsCreate',
          component: () => import('@/views/admin/groups/groupsCreateView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true, titleKey: 'createGroup' },
        },
        {
          path: 'settings',
          name: 'adminSettings',
          component: () => import('@/views/admin/settingsView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true, titleKey: 'settings' },
        },
      ]
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { guestOnly: true, titleKey: 'signIn' },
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

router.afterEach((to) => {
  updateDocumentTitle(to)
})

export default router
