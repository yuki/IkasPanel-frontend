<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useTheme } from '@/services/theme'

const auth = useAuthStore()
const router = useRouter()
const { theme, setTheme } = useTheme()
const userMenu = ref<HTMLDetailsElement | null>(null)

const themeOptions = {
  light: { label: 'Claro', icon: `${import.meta.env.BASE_URL}img/icons/sun-solid-full.svg` },
  dark: { label: 'Oscuro', icon: `${import.meta.env.BASE_URL}img/icons/moon-solid-full.svg` },
  system: { label: 'Sistema', icon: `${import.meta.env.BASE_URL}img/icons/circle-half-stroke-solid-full.svg` },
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
<header class="p-3 border-bottom">
    <div class="container">
        <div class="d-flex flex-wrap align-items-center justify-content-center justify-content-lg-start">
            <a href="/" class="d-flex align-items-center mb-2 mb-lg-0 link-body-emphasis text-decoration-none">
                <img src="/img/logo.svg" alt="logo" class="me-3" width="120" />
            </a>
            <ul class="nav col-12 col-lg-auto me-lg-auto mb-2 justify-content-center mb-md-0">
                <li><a href="#" class="nav-link px-2 link-secondary">Link1</a></li>
                <li><a href="#" class="nav-link px-2 link-body-emphasis">Link2</a></li>
                <li><a href="#" class="nav-link px-2 link-body-emphasis">Link3</a></li>
            </ul>
            <div class="dropdown">
                <button id="theme" class="btn btn-sm dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Seleccionar tema">
                    <img :src="themeOptions[theme].icon" alt="" class="theme-icon me-1" />
                </button>
                <ul class="dropdown-menu" aria-labelledby="theme">
                    <li v-for="(option, value) in themeOptions" :key="value">
                        <button type="button" class="dropdown-item d-flex align-items-center" :class="{ active: theme === value }" :aria-pressed="theme === value" @click="setTheme(value)">
                            <img :src="option.icon" alt="" class="theme-icon me-2" />
                            {{ option.label }}
                        </button>
                    </li>
                </ul>
            </div>
            <div class="dropdown text-end">
                <a class="d-block link-body-emphasis text-decoration-none dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">
                    <span class="d-none d-sm-inline mx-1">{{ auth.user?.name }}</span>
                    <!-- <img src="" alt="mdo" width="32" height="32" class="rounded-circle"> -->
                </a>
                <ul class="dropdown-menu text-small" style="">
                    <li><a class="dropdown-item"  @click="logout">Sign out</a></li>
                </ul>
            </div>
        </div>
    </div>
</header>
</template>

<style scoped>
.theme-icon {
  width: 1.25rem;
  height: 1.25rem;
}

[data-bs-theme='dark'] .theme-icon {
  filter: invert(1);
}
</style>
