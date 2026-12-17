import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const evaluaciones = ['e1', 'e2', 'e3']
const apartados = ['class', 'attendance', 'activities', 'grades']

const rutasNotebook = evaluaciones.flatMap(evaluacion =>
  apartados.map(apartado => ({
    path: `/notebooks/show/:id/${evaluacion}/${apartado}`,
    name: `notebook${evaluacion.toUpperCase()}${apartado}`,
    component: () => import('@/views/notebooks/pruebaView.vue'),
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
      path: '/notebooks/show/:id',
      name: 'showNotebook',
      component: () => import('@/views/notebooks/showNotebookView.vue'),
      meta: { requiresAuth: true },
    },
    ...rutasNotebook,
    {
      path: '/covers',
      name: 'covers',
      component: () => import('@/views/MainView.vue'),
      meta: { requiresAuth: true },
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
  const auth = useAuthStore()
  await auth.fetchUser()

  if (to.meta.requiresAuth && !auth.isAuthenticated) return { name: 'login' }
  if (to.meta.guestOnly && auth.isAuthenticated) return { name: 'main' }
})

export default router
