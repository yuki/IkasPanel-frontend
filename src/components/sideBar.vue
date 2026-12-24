<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { useLanguage } from '@/services/language'
import type { NavLinkGroup } from '@/types/navigation'

withDefaults(defineProps<{ groups?: NavLinkGroup[] }>(), {
    groups: () => [],
})

const { t } = useLanguage()
</script>

<template>
    <div class="sidebar border-end p-0 bg-body-tertiary">
        <div class="offcanvas-lg offcanvas-start bg-body-tertiary" tabindex="-1" id="sidebarMenu" aria-labelledby="sidebarMenuLabel">
            <div class="offcanvas-header">
                <h5 class="offcanvas-title" id="sidebarMenuLabel">Admin - IkasPanel</h5>
                <button type="button" class="btn-close" data-bs-dismiss="offcanvas" data-bs-target="#sidebarMenu"
                    :aria-label="t('close')">
                </button>
            </div>

            <div class="offcanvas-body d-md-flex flex-column overflow-y-auto border-bottom">
                <slot name="top" />
                <div v-for="group in groups" :key="group.id" class="border-top py-2">
                    <span v-if="group.title" class="m-4 fs-4">{{ t(group.title) }}</span>
                    <ul class="nav nav-pills flex-column py-3">
                        <li v-for="link in group.links" :key="link.id" class="nav-item px-4">
                            <RouterLink
                                :class="'nav-link gap-4 d-flex align-items-center ' + ($route.name !== link.route ? 'link-body-emphasis' : '')"
                                :exactActiveClass="'active'"
                                :to="{ name: link.route }"
                            >
                                <FontAwesomeIcon v-if="link.icon" :icon="link.icon" />
                                <span class="nav-label">{{ t(link.label) }}</span>
                            </RouterLink>
                        </li>
                    </ul>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
@media (min-width: 992px) {
    .sidebar {
        position: sticky;
        top: 4rem;
        align-self: flex-start;
        height: calc(100vh - 4rem);
        overflow-y: auto;
        flex: 0 0 clamp(240px, 20vw, 280px);
        width: clamp(240px, 20vw, 280px);
        min-width: 240px;
    }
}
</style>