<script setup lang="ts">
import { useTheme } from '@/services/theme'
const { resolvedTheme } = useTheme()
</script>
<template>

<table class="table table-bordered table-striped table-hover align-middle mb-0">
    <slot name="colgroup"></slot>
    <thead :class="resolvedTheme === 'light' ? 'table-dark' : 'table-light'">
        <slot name="thead"></slot>
    </thead>
    <tbody class="table-group-divider">
        <slot name="tbody"></slot>
    </tbody>
</table>

</template>