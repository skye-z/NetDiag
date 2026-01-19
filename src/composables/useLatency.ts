import { ref } from 'vue'
import { measureLatency, TEST_URLS } from '@/utils/network'
import type { LatencyResult } from '@/types'

const log = (testItem: string, content: string) => {
  console.log(`【${testItem}】${content}`)
}

export function useLatency() {
  const results = ref<LatencyResult[]>([])
  const testing = ref(false)
  const averageLatency = ref(0)

  const runTest = async () => {
    log('延迟测试', '开始测试')
    log('延迟测试', `测试目标: ${TEST_URLS.latency.length} 个 URL`)
    
    testing.value = true
    results.value = []
    
    const testPromises = TEST_URLS.latency.map(async (item, index) => {
      log('延迟测试', `[${index + 1}/${TEST_URLS.latency.length}] 测试: ${item.url}`)
      
      try {
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Timeout after 3 seconds')), 30000)
        })
        
        const latency = await Promise.race([measureLatency(item.url), timeoutPromise]) as number
        log('延迟测试', `成功 - 延迟: ${latency}ms`)
        return {
          url:item.url,
          name:item.name,
          latency,
          success: true,
          timestamp: Date.now()
        }
      } catch (error) {
        log('延迟测试', `失败 - 错误: ${error}`)
        return {
          url:item.url,
          name:item.name,
          latency: 0,
          success: false,
          timestamp: Date.now()
        }
      }
    })
    console.log(testPromises)
    results.value = await Promise.all(testPromises)
    
    const successfulResults = results.value.filter(r => r.success)
    
    if (successfulResults.length > 0) {
      averageLatency.value = Math.round(
        successfulResults.reduce((sum, r) => sum + r.latency, 0) / successfulResults.length
      )
    }
    
    log('延迟测试', '测试完成')
    log('延迟测试', `总计: ${results.value.length} 个测试`)
    log('延迟测试', `成功: ${successfulResults.length} 个`)
    log('延迟测试', `失败: ${results.value.length - successfulResults.length} 个`)
    log('延迟测试', `平均延迟: ${averageLatency.value}ms`)
    
    testing.value = false
  }

  return {
    results,
    testing,
    averageLatency,
    runTest
  }
}
