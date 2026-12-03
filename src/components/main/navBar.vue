<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useTheme } from '@/services/theme'
import { useLanguage } from '@/services/language'

const auth = useAuthStore()
const router = useRouter()
const { theme, resolvedTheme, setTheme } = useTheme()
const { language, setLanguage, t } = useLanguage()
const userMenu = ref<HTMLDetailsElement | null>(null)
const imageBase = `${import.meta.env.BASE_URL}img/`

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
      <ul class="navbar-nav me-auto mb-2 mb-lg-0">
        <li class="nav-item">
          <a class="nav-link active" aria-current="page" href="#">{{ t('link1') }}</a>
        </li>
        <li class="nav-item">
          <a class="nav-link" href="#">{{ t('link2') }}</a>
        </li>
        <li class="nav-item">
          <a class="nav-link" href="#">{{ t('link3') }}</a>
        </li>
      </ul>
      <form class="d-flex me-3" role="search">
        <input class="form-control me-2" type="search" :placeholder="t('search')" :aria-label="t('search')"/>
        <button class="btn btn-outline-success" type="submit">{{ t('search') }}</button>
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
