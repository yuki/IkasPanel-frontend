<script setup lang="ts">
import SettingsYear from '@/components/admin/settings/settingsYear.vue'
import settingsUpload from '@/components/admin/settings/settingsUpload.vue'
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faClock, faFileArrowUp } from '@fortawesome/free-solid-svg-icons'
import { useLanguage, type MessageKey } from '@/services/language'
import type { Component } from 'vue'

const { t } = useLanguage()

interface NavLink {
    id: string
    label: MessageKey
    icon: IconDefinition
    component: Component 
}

const sections: NavLink[] = [
    {
        id: 'uploadMatriculations',
        label: 'settingsUploadMatriculations',
        icon: faFileArrowUp,
        component: settingsUpload
    },
    {
        id: 'settingsYear',
        label: 'settingsYear',
        icon: faClock,
        component: SettingsYear
    },
]
</script>

<template>
    <div>
        <h1 class="pb-4">{{ t('settings') }}</h1>

        <div class="accordion" id="settings">
            <div class="accordion-item" v-for="section in sections" :key="section.id">
                <h2 class="accordion-header" :id="'heading-' + section.id">
                    <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" :data-bs-target="'#collapse-' + section.id" aria-expanded="false" :aria-controls="'collapse-' + section.id">
                        <FontAwesomeIcon :icon="section.icon" class="pe-3"/>
                        {{ t(section.label) }}
                    </button>
                </h2>
                <div :id="'collapse-' + section.id" class="accordion-collapse collapse" :aria-labelledby="'heading-' + section.id" data-bs-parent="#settings">
                    <div class="accordion-body">
                        <component :is="section.component" />
                    </div>
                    
                </div>
            </div>
        </div>

    </div>
</template>