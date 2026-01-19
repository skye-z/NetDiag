import { ref } from 'vue'
import { measureJsLatency, TEST_URLS } from '@/utils/network'
import type { CdnCheckResult } from '@/types'

const log = (testItem: string, content: string) => {
  console.log(`【${testItem}】${content}`)
}

export function useCdnCheck() {
  const results = ref<CdnCheckResult[]>([])
  const testing = ref(false)
  const bestCdn = ref<CdnCheckResult | null>(null)

  const runTest = async () => {
    log('CDN可用性测试', '开始测试')
    log('CDN可用性测试', `测试目标: ${TEST_URLS.cdns.length} 个CDN`)
    
    testing.value = true
    results.value = []
    bestCdn.value = null
    
    for (const cdn of TEST_URLS.cdns) {
      results.value.push({
        name: cdn.name,
        url: cdn.url,
        latency: 0,
        status: 'pending'
      })
    }
    
    const testPromises = TEST_URLS.cdns.map(async (cdn, index) => {
      log('CDN可用性测试', `[${index + 1}/${TEST_URLS.cdns.length}] 测试: ${cdn.name} (${cdn.url})`)
      
      try {
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Timeout after 10 seconds')), 10000)
        })
        
        const latency = await Promise.race([measureJsLatency(cdn.url), timeoutPromise]) as number
        log('CDN可用性测试', `成功 - 延迟: ${latency}ms`)
        return {
          name: cdn.name,
          url: cdn.url,
          latency,
          status: 'success'
        }
      } catch (error) {
        log('CDN可用性测试', `失败 - 错误: ${error}`)
        return {
          name: cdn.name,
          url: cdn.url,
          latency: 0,
          status: 'error'
        }
      }
    })
    
    const testResults = await Promise.all(testPromises) as CdnCheckResult[]
    results.value = testResults
    
    const successfulResults = results.value.filter(r => r.status === 'success')
    if (successfulResults.length > 0) {
      bestCdn.value = successfulResults.reduce((best, current) => 
        current.latency < best.latency ? current : best
      )
    }
    
    log('CDN可用性测试', '测试完成')
    log('CDN可用性测试', `总计: ${results.value.length} 个CDN`)
    log('CDN可用性测试', `可用: ${successfulResults.length} 个`)
    log('CDN可用性测试', `不可用: ${results.value.length - successfulResults.length} 个`)
    if (bestCdn.value) {
      log('CDN可用性测试', `最佳CDN: ${bestCdn.value.name} (${bestCdn.value.latency}ms)`)
    }
    
    testing.value = false
  }

  return {
    results,
    testing,
    bestCdn,
    runTest
  }
}