<template>
  <n-config-provider :theme="theme" :locale="zhCN" :date-locale="dateZhCN" :theme-overrides="{ common: { fontWeightStrong: '600' } }">
    <n-global-style />
    <n-layout style="height: 100vh">
      <n-layout-content style="height: 100%">
        <MainTest />
        <div style="position: fixed;width: 100vw;text-align: center;bottom: 10px;font-size: 12px;color: #999;">Copyright © 2020-{{ new Date().getFullYear() }} BetaX Dev Team. All Rights Reserved</div>
      </n-layout-content>
    </n-layout>
  </n-config-provider>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { zhCN, dateZhCN } from 'naive-ui'
import MainTest from '@/components/MainTest.vue'
import { useTheme } from '@/composables/useTheme'

const { theme, loadTheme } = useTheme()

onMounted(() => {
  loadTheme()
})
</script>
