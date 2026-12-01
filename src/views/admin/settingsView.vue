<script setup lang="ts">
import SettingsYear from '@/components/admin/settings/settingsYear.vue'
import { useLanguage, type MessageKey } from '@/services/language'

const { t } = useLanguage()

interface NavLink {
    id: string
    label: MessageKey
    route: string
}

const sections: NavLink[] = [
    {
        id: 'dashboard',
        label: 'settingsYear',
        route: '/',
    }
]
</script>

<template>
    <div>
        <h1 class="pb-4">{{ t('settings') }}</h1>

        <div class="accordion" id="settings">
            <div class="accordion-item" v-for="section in sections" :key="section.id">
                <h2 class="accordion-header" :id="'heading-' + section.id">
                    <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" :data-bs-target="'#collapse-' + section.id" aria-expanded="false" :aria-controls="'collapse-' + section.id">
                        {{ t(section.label) }}
                    </button>
                </h2>
                <div :id="'collapse-' + section.id" class="accordion-collapse collapse" :aria-labelledby="'heading-' + section.id" data-bs-parent="#settings">
                    <div class="accordion-body">
                        <SettingsYear />
                    </div>
                    
                </div>
            </div>
        </div>

    </div>
</template>