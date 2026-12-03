<script setup lang="ts">
import { useLanguage } from '@/services/language'

const { t } = useLanguage()
</script>

<template>
  <section>
    <h1>{{ t('enrollmentDetails') }}</h1>
    <p>{{ t('enrollmentDetailsPending') }}</p>
  </section>
</template>
