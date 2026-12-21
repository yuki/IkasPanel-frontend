<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useTheme } from '@/services/theme'
import { useLanguage } from '@/services/language'
import type { RouteNavLink } from '@/types/navigation'

const auth = useAuthStore()
const router = useRouter()
const { theme, resolvedTheme, setTheme } = useTheme()
const { language, setLanguage, t } = useLanguage()
const userMenu = ref<HTMLDetailsElement | null>(null)
const searchText = ref('')
const imageBase = `${import.meta.env.BASE_URL}img/`

const navLinks: RouteNavLink[] = [
  { id: 'notebooks', label: 'notebooks', route: 'notebooks' },
  { id: 'absences', label: 'absences', route: 'absences' },
  { id: 'issues', label: 'issues', route: 'issues' },
]

const themeOptions = {
  light: { icon: `${import.meta.env.BASE_URL}img/icons/sun-solid-full.svg` },
  dark: { icon: `${import.meta.env.BASE_URL}img/icons/moon-solid-full.svg` },
  system: { icon: `${import.meta.env.BASE_URL}img/icons/circle-half-stroke-solid-full.svg` },
} as const

function closeMenu(event: MouseEvent) {
  if (event.target instanceof Node && !userMenu.value?.contains(event.target)) {
    userMenu.value?.removeAttribute('open')
  }
}

function closeOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape' && userMenu.value?.open) {
    userMenu.value.open = false
    userMenu.value.querySelector('summary')?.focus()
  }
}

async function logout() {
  await auth.logout()
  await router.push({ name: 'login' })
}

function searchStudents() {
  const q = searchText.value.trim()
  if (q.length < 5 || q.length > 255) return
  void router.push({ name: 'adminSearch', query: { q } })
}

onMounted(() => {
  document.addEventListener('click', closeMenu)
  document.addEventListener('keydown', closeOnEscape)
})

onUnmounted(() => {
  document.removeEventListener('click', closeMenu)
  document.removeEventListener('keydown', closeOnEscape)
})
</script>

<template>
<nav class="navbar navbar-expand-lg bg-body-tertiary border-bottom sticky-top">
  <div class="container">
    <button class="navbar-toggler nav-link px-3 text-white" type="button" data-bs-toggle="offcanvas" data-bs-target="#sidebarMenu" aria-controls="sidebarMenu" aria-expanded="false" :aria-label="t('navigation')">
        <span class="navbar-toggler-icon"></span>
    </button>

    <RouterLink class="navbar-brand" to="/">
        <img id="logo" :src="`${imageBase}${resolvedTheme === 'dark' ? 'logo-white.svg' : 'logo.svg'}`" alt="logo" class="me-3" width="120" />
    </RouterLink>
    
    <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarSupportedContent" aria-controls="navbarSupportedContent" aria-expanded="false" :aria-label="t('navigation')">
      <span class="navbar-toggler-icon"></span>
    </button>
    <div class="collapse navbar-collapse" id="navbarSupportedContent">
      <ul class="nav nav-pills me-auto mb-2 mb-lg-0">
        <li v-for="link in navLinks" :key="link.id" class="nav-item px-4">
            <RouterLink
                :class="'nav-link gap-2 d-flex align-items-center ' + ($route.name !==  link.id ? 'link-body-emphasis' : '')"
                :exactActiveClass="'active'"
                :to="{ name: link.route }"
            >
              <span class="nav-label">{{ t(link.label) }}</span>
            </RouterLink>
        </li>
      </ul>
      <form class="d-flex me-3" role="search" @submit.prevent="searchStudents">
        <input v-model="searchText" class="form-control me-2" type="search" maxlength="255" :placeholder="t('search')" :aria-label="t('search')" aria-describedby="search-help"/>
        <button class="btn btn-outline-success" type="submit" :disabled="searchText.trim().length < 5">{{ t('search') }}</button>
        <span id="search-help" class="visually-hidden">{{ t('searchMinimum') }}</span>
      </form>
      <div class="d-flex align-items-center gap-2">
        <div class="dropdown">
            <button id="theme" class="btn btn-sm dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false" :aria-label="t('selectTheme')">
                <img :src="themeOptions[theme].icon" alt="" class="theme-icon me-1" />
            </button>
            <ul class="dropdown-menu" aria-labelledby="theme">
                <li v-for="(option, value) in themeOptions" :key="value">
                    <button type="button" class="dropdown-item d-flex align-items-center" :class="{ active: theme === value }" :aria-pressed="theme === value" @click="setTheme(value)">
                        <img :src="option.icon" alt="" class="theme-icon me-2" />
                        {{ t(value) }}
                    </button>
                </li>
            </ul>
        </div>
        <div class="dropdown">
            <a class="d-block link-body-emphasis text-decoration-none dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown" data-bs-auto-close="outside" aria-expanded="false">
                <span class="mx-1">{{ auth.user?.name }}</span>
                <!-- <img src="" alt="mdo" width="32" height="32" class="rounded-circle"> -->
            </a>
            <ul class="dropdown-menu text-small" style="">
                <li>
                    <div class="dropdown-item-text d-flex align-items-center gap-1" role="group" :aria-label="t('language')">
                        <button type="button" class="btn btn-sm" :class="{ 'fw-bold': language === 'eu' }" :aria-pressed="language === 'eu'" @click="setLanguage('eu')">EU</button>
                        <span aria-hidden="true">|</span>
                        <button type="button" class="btn btn-sm" :class="{ 'fw-bold': language === 'es' }" :aria-pressed="language === 'es'" @click="setLanguage('es')">ES</button>
                    </div>
                </li>
                <li><button type="button" class="dropdown-item" @click="logout">{{ t('signOut') }}</button></li>
            </ul>
        </div>
      </div>
      
    </div>
  </div>
</nav>
</template>

<style scoped>
@media (min-width: 992px) {
  .navbar {
    height: 4rem;
  }
}

.theme-icon {
  width: 1.25rem;
  height: 1.25rem;
}

[data-bs-theme='dark'] .theme-icon {
  filter: invert(1);
}
</style>
