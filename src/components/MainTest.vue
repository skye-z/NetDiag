<template>
  <div class="main-container">
    <div class="top-buttons">
      <n-button-group>
        <n-button tertiary round @click="showHistoryModal = true">
          <template #icon>
            <n-icon size="24" :component="TimeOutline" />
          </template>
        </n-button>
        <n-button tertiary round @click="showSettingsModal = true">
          <template #icon>
            <n-icon size="24" :component="SettingsOutline" />
          </template>
        </n-button>
      </n-button-group>
    </div>

    <n-modal v-model:show="showSettingsModal" preset="card" title="设置" style="width: 300px;">
      <div style="display: flex;margin-bottom: 20px;">
        <div style="flex: 1;">
          <n-text strong style="margin-right: 10px;">黑暗模式</n-text>
          <n-switch v-model:value="isDark" size="medium" />
        </div>
        <div style="flex: 1;">
          <n-text strong style="margin-right: 10px;">高级模式</n-text>
          <n-switch v-model:value="isAdvancedMode" size="medium" />
        </div>
      </div>
      <div>
        <n-text strong>测速服务器来源</n-text>
        <div style="display: flex;margin-top: 10px;">
          <n-select v-model:value="serverSource" :options="serverSourceOptions" style="width: 200px;margin-right: 10px;"
            @update:value="loadSpeedServers" />
          <n-button type="primary" @click="loadSpeedServers(serverSource, true)" :loading="loadingServers">
            同步
          </n-button>
        </div>
      </div>
    </n-modal>

    <n-modal v-model:show="showHistoryModal" preset="card" title="测速历史" style="width: 400px; max-height: 80vh;">
      <template #header-extra>
        <n-space>
          <n-button size="small" @click="clearHistory" v-if="history.length > 0">
            清空
          </n-button>
        </n-space>
      </template>
      <n-data-table :columns="historyColumns" :data="history" size="small" :max-height="500" />
    </n-modal>

    <div class="center-section">
      <div class="speed-button-container">
        <n-button size="large" type="primary" v-if="!isTesting" class="speed-button" @click="startAllTests">
          <div class="button-text">开始测试</div>
        </n-button>
        <n-spin v-else :size="64" />
      </div>
    </div>
    <div class="tips">上滑查看结果</div>
    <div class="content-section">
      <n-scrollbar>
        <div :style="{ padding: isAdvancedMode ? '10px' : 'calc(50vh - 135px) 10px 0 10px' }">
          <div v-if="isAdvancedMode" class="section-title">高级模式</div>
          <n-timeline>
            <n-timeline-item :type="initTest ? undefined : (latencyResults.length > 0 ? 'success' : 'error')">
              <template v-if="latencyTesting" #icon>
                <n-spin :size="14" />
              </template>
              <template #header>
                <div>
                  <span>延迟测试</span>
                  <n-button style="position: absolute;top: 0;right: 0;" size="small" @click="runLatencyTest"
                    :loading="latencyTesting">{{ latencyTesting ? '' : '测试' }}</n-button>
                </div>
              </template>
              <template v-if="latencyTesting" #footer>
                测试中...
              </template>
              <template v-else-if="latencyResults.length > 0" #footer>
                平均延迟: {{ latencyAverage }} ms
              </template>
              <template v-else #footer>未测试</template>
              <div v-if="isAdvancedMode">
                <n-tag v-for="(result, index) in latencyResults" :key="index" :bordered="false"
                  :type="result.success ? (result.latency < 100 ? 'success' : 'warning') : 'error'"
                  style="margin-right: 10px;margin-top: 10px;">
                  {{ result.name }} <span v-if="result.success">{{ result.latency }}ms</span>
                </n-tag>
              </div>
            </n-timeline-item>

            <n-timeline-item
              :type="initTest ? undefined : (speedResult.downloadSpeed > 0 || speedResult.uploadSpeed > 0 ? 'success' : 'error')">
              <template v-if="speedTesting" #icon>
                <n-spin :size="14" />
              </template>
              <template #header>
                <div>
                  <span>速度测试</span>
                  <n-button style="position: absolute;top: 0;right: 0;" size="small" @click="runFullSpeedTest"
                    :loading="speedTesting">{{ speedTesting ? '' : '测试' }}</n-button>
                </div>
              </template>
              <template v-if="speedTesting" #footer>
                测试中...
              </template>
              <template v-else-if="speedResult.downloadSpeed > 0 || speedResult.uploadSpeed > 0" #footer>
                下载: {{ formatSpeed(speedResult.downloadSpeed) }} | 上传: {{ formatSpeed(speedResult.uploadSpeed) }}
              </template>
              <template v-else #footer>未测试</template>
              <div v-if="isAdvancedMode && (speedResult.downloadSpeed > 0 || speedResult.uploadSpeed > 0)">
                <n-statistic label="服务器">
                  {{ speedResult.currentServer || '未知服务器' }}
                </n-statistic>
                <div style="margin-top: 10px;">
                  <n-statistic label="下载进度">
                    <n-progress type="line" :percentage="speedResult.downloadProgress" :show-indicator="true" />
                  </n-statistic>
                  <n-statistic label="上传进度">
                    <n-progress type="line" :percentage="speedResult.uploadProgress" :show-indicator="true" />
                  </n-statistic>
                </div>
              </div>
            </n-timeline-item>

            <n-timeline-item :type="initTest ? undefined : (siteResults.length > 0 ? 'success' : 'error')">
              <template v-if="siteTesting" #icon>
                <n-spin :size="14" />
              </template>
              <template #header>
                <div>
                  <span>站点可用性</span>
                  <n-button style="position: absolute;top: 0;right: 0;" size="small" @click="runSiteTest"
                    :loading="siteTesting">{{ siteTesting ? '' : '测试' }}</n-button>
                </div>
              </template>
              <template v-if="siteTesting" #footer>
                测试中...
              </template>
              <template v-else-if="siteResults.length > 0" #footer>
                可用: {{ siteAvailableCount }}/{{ siteResults.length }}
              </template>
              <template v-else #footer>未测试</template>
              <div v-if="isAdvancedMode">
                <n-tag v-for="(result, index) in siteResults" :key="index" :bordered="false"
                  :type="result.status === 'success' ? 'success' : 'error'"
                  style="margin-right: 10px;margin-top: 10px;">
                  {{ result.name }}
                </n-tag>
              </div>
            </n-timeline-item>

            <n-timeline-item :type="initTest ? undefined : (cdnResults.length > 0 ? 'success' : 'error')">
              <template v-if="cdnTesting" #icon>
                <n-spin :size="14" />
              </template>
              <template #header>
                <div>
                  <span>内容分发网络</span>
                  <n-button style="position: absolute;top: 0;right: 0;" size="small" @click="runCdnTest"
                    :loading="cdnTesting">{{ cdnTesting ? '' : '测试' }}</n-button>
                </div>
              </template>
              <template v-if="cdnTesting" #footer>
                测试中...
              </template>
              <template v-else-if="cdnResults.length > 0" #footer>
                可用: {{cdnResults.filter(r => r.status === 'success').length}}/{{ cdnResults.length }}
                <span v-if="bestCdn" style="margin-left: 8px;">最佳: {{ bestCdn.name }}</span>
              </template>
              <template v-else #footer>未测试</template>
              <div v-if="isAdvancedMode && !cdnTesting">
                <n-tag v-for="(result, index) in cdnResults" :key="index" :bordered="false"
                  :type="result.status === 'success' ? (result.latency < 100 ? 'success' : 'warning') : 'error'"
                  style="margin-right: 10px;margin-top: 10px;">
                  {{ result.name }} <span v-if="result.status === 'success'">{{ result.latency }}ms</span>
                </n-tag>
              </div>
            </n-timeline-item>

            <n-timeline-item :type="initTest ? undefined : (unlockResults.length > 0 ? 'success' : 'error')">
              <template v-if="unlockTesting" #icon>
                <n-spin :size="14" />
              </template>
              <template #header>
                <div class="timeline-header">
                  <span>解锁测试</span>
                  <n-button class="timeline-button" size="small" @click="runUnlockTest" :loading="unlockTesting">{{
                    unlockTesting ? '' : '测试' }}</n-button>
                </div>
              </template>
              <template v-if="unlockTesting" #footer>
                测试中...
              </template>
              <template v-else-if="unlockResults.length > 0" #footer>
                可用: {{ unlockedCount }}/{{ unlockResults.length }}
                <span v-if="currentIp" style="margin-left: 8px;">IP: {{ currentIp }}</span>
                <span v-if="currentRegion" style="margin-left: 8px;">地区: {{ currentRegion }}</span>
              </template>
              <template v-else #footer>未测试</template>
              <div v-if="isAdvancedMode">
                <n-tag v-for="(result, index) in unlockResults" :key="index" :bordered="false"
                  :type="result.status === 'unlocked' ? 'success' : 'error'"
                  style="margin-right: 10px;margin-top: 10px;">
                  {{ result.name }}
                </n-tag>
              </div>
            </n-timeline-item>
          </n-timeline>
        </div>
      </n-scrollbar>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, h, watch, onMounted } from 'vue'
import { NTag } from 'naive-ui'
import { TimeOutline, SettingsOutline } from '@vicons/ionicons5'
import { useLatency } from '@/composables/useLatency'
import { useSpeedTest } from '@/composables/useSpeedTest'
import { useSiteCheck } from '@/composables/useSiteCheck'
import { useCdnCheck } from '@/composables/useCdnCheck'
import { useUnlockTest } from '@/composables/useUnlockTest'
import { useHistory } from '@/composables/useHistory'
import { useTheme } from '@/composables/useTheme'

const { isDark, loadTheme } = useTheme()

loadTheme()

const initTest = ref(true)
const showHistoryModal = ref(false)
const showSettingsModal = ref(false)
const isAdvancedMode = ref(localStorage.getItem('netdiag-mode') === 'advanced')

watch(isAdvancedMode, (newValue) => {
  localStorage.setItem('netdiag-mode', newValue ? 'advanced' : 'basic')
})

const serverSource = ref('cn')
const loadingServers = ref(false)
const speedServerOptions = ref<Array<{
  name: string
  url: string
  host: string
  province: string
  city: string
  operator: string
  sponsor: string
  pingUrl: string
  uploadUrl: string
  websocketUrl: string
}>>([])
const serverSourceOptions = [
  { label: 'CN.csv', value: 'cn' },
  { label: 'ID.csv', value: 'id' },
  { label: 'SG.csv', value: 'sg' },
  { label: 'TW.csv', value: 'tw' },
  { label: 'HK.csv', value: 'hk' },
  { label: 'US.csv', value: 'us' }
]

onMounted(() => {
  loadSpeedServers(serverSource.value, false)
})

const loadSpeedServers = async (source: string, forceRefresh = false) => {
  console.log(`加载测速服务器列表: ${source}, 强制刷新: ${forceRefresh}`)

  if (!source) {
    console.warn('服务器来源为空，跳过加载')
    return
  }

  loadingServers.value = true

  const storageKey = `netdiag-servers-${source}`

  if (!forceRefresh) {
    const cached = localStorage.getItem(storageKey)
    if (cached) {
      try {
        console.log('从缓存加载服务器列表')
        speedServerOptions.value = JSON.parse(cached)
        loadingServers.value = false
        return
      } catch (error) {
        console.error('解析缓存失败:', error)
      }
    }
  }

  try {
    const officialUrl = `https://raw.githubusercontent.com/spiritLHLS/speedtest.cn-CN-ID/refs/heads/main/${source.toUpperCase()}.csv`
    const proxyUrl = `https://gh-proxy.org/https://raw.githubusercontent.com/spiritLHLS/speedtest.cn-CN-ID/refs/heads/main/${source.toUpperCase()}.csv`

    let response
    try {
      console.log('尝试使用官方地址:', officialUrl)
      response = await fetch(officialUrl)
    } catch (error) {
      console.log('官方地址失败，尝试使用代理:', proxyUrl)
      response = await fetch(proxyUrl)
    }

    const csvText = await response.text()
    const lines = csvText.split('\n').filter(line => line.trim())

    speedServerOptions.value = lines.slice(1).map(line => {
      const parts = line.split(',')
      const cros = parts[3]?.trim() || '1'
      if (cros !== '1') {
        return null as any
      }

      return {
        name: parts[15]?.trim() || '',
        url: parts[20]?.trim() || '',
        host: parts[5]?.trim() || '',
        province: parts[7]?.trim() || '',
        city: parts[8]?.trim() || '',
        operator: parts[10]?.trim() || '',
        sponsor: parts[15]?.trim() || '',
        pingUrl: parts[19]?.trim() || '',
        uploadUrl: parts[21]?.trim() || '',
        websocketUrl: parts[22]?.trim() || ''
      }
    }).filter(server => server !== null && server.name && server.url && server.url.startsWith('https://'))

    localStorage.setItem(storageKey, JSON.stringify(speedServerOptions.value))
    console.log(`成功加载 ${speedServerOptions.value.length} 个服务器，已缓存`)
  } catch (error) {
    console.error('加载服务器列表失败:', error)
    speedServerOptions.value = []
  }

  loadingServers.value = false
}

const latency = useLatency()
const { results: latencyResults, testing: latencyTesting, averageLatency: latencyAverage, runTest: runLatencyTest } = latency

const speed = useSpeedTest(() => speedServerOptions.value)
const { result: speedResult, testing: speedTesting, runFullTest: runFullSpeedTest, formatSpeed } = speed

const site = useSiteCheck()
const { results: siteResults, testing: siteTesting, runTest: runSiteTest } = site

const cdn = useCdnCheck()
const { results: cdnResults, testing: cdnTesting, bestCdn, runTest: runCdnTest } = cdn

const unlockTest = useUnlockTest()
const { results: unlockResults, testing: unlockTesting, runTest: runUnlockTest, unlockedCount, currentIp, currentRegion } = unlockTest

const { history, clearHistory, addFullTestHistory, exportHistoryItemToPDF } = useHistory()

const isTesting = ref(false)
const hasResults = ref(false)

const siteAvailableCount = computed(() => {
  const results = siteResults.value
  if (!results || results.length === 0) return 0
  return results.filter(r => r.status === 'success').length
})

const historyColumns = computed(() => {
  return [
    { title: '时间', key: 'timestamp', render: (row: any) => new Date(row.timestamp).toLocaleString() },
    {
      title: '操作',
      key: 'actions',
      render: (row: any) => {
        return h(
          'div',
          { style: { display: 'flex', gap: '8px' } },
          [
            h(
              'button',
              {
                onClick: () => exportHistoryItemToPDF(row),
                style: {
                  padding: '4px 8px',
                  fontSize: '12px',
                  cursor: 'pointer',
                  backgroundColor: '#2080f0',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px'
                }
              },
              '导出PDF'
            )
          ]
        )
      }
    }
  ]
})

const startAllTests = async () => {
  initTest.value = false
  isTesting.value = true
  hasResults.value = true

  try {
    await Promise.all([
      runLatencyTest(),
      runFullSpeedTest(),
      runSiteTest(),
      runCdnTest(),
      runUnlockTest()
    ])
  } catch (error) {
    console.error('Test error:', error)
  }

  const waitForAllTestsToComplete = () => {
    return new Promise<void>((resolve) => {
      const checkInterval = setInterval(() => {
        if (!latencyTesting.value &&
          !speedTesting.value &&
          !siteTesting.value &&
          !cdnTesting.value &&
          !unlockTesting.value) {
          clearInterval(checkInterval)
          resolve()
        }
      }, 100)
    })
  }

  await waitForAllTestsToComplete()
  await new Promise(resolve => setTimeout(resolve, 300))

  addFullTestHistory({
    latency: {
      results: latencyResults.value,
      averageLatency: latencyAverage.value
    },
    speed: speedResult.value,
    site: {
      results: siteResults.value
    },
    cdn: {
      results: cdnResults.value,
      bestCdn: bestCdn.value
    },
    unlock: {
      results: unlockResults.value,
      unlockedCount: unlockedCount.value,
      totalCount: unlockResults.value.length
    }
  })

  isTesting.value = false
}
</script>

<style scoped>
.main-container {
  display: flex;
  height: 100%;
  position: relative;
  gap: 24px;
  box-sizing: border-box;
}

.top-buttons {
  position: fixed;
  top: 16px;
  left: 16px;
  z-index: 1001;
  display: flex;
  gap: 8px;
}

.center-section {
  flex: 1;
  min-width: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 400px;
}

.speed-button-container {
  z-index: 1000;
}

.speed-button {
  width: 300px;
  height: 300px;
  border-radius: 50%;
  font-size: 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  transition: none;
}

.speed-button :deep(.n-button__content) {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}

.button-text {
  font-size: 28px;
  font-weight: bold;
}

.loading-text {
  font-size: 18px;
  font-weight: bold;
}

.content-section {
  width: 400px;
}

.timeline-header {
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.timeline-button {
  position: absolute;
  top: 0;
  right: 0;
}

.content-section:deep(.n-scrollbar) {
  height: 100vh;
}

.section-title {
  font-size: 24px;
  font-weight: bold;
  margin-bottom: 10px;
}

.tips {
  display: none;
}

@media (max-width: 768px) {
  .main-container {
    flex-direction: column;
    gap: 0;
  }

  .center-section {
    flex: none;
    padding: 10vh 0;
  }

  .speed-button {
    width: 200px;
    height: 200px;
  }

  .button-text {
    font-size: 20px;
  }

  .content-section {
    padding-bottom: calc(50vh - 10px);
    width: 100%;
    flex: 1;
  }

  .content-section:deep(.n-scrollbar) {
    height: max-content;
  }

  .section-title {
    text-align: center;
    margin-top: 5px;
  }

  .tips {
    display: block;
    font-size: 16px;
    font-weight: bold;
    text-align: center;
    color: #999;
    margin-bottom: 15vh;
  }
}
</style>
