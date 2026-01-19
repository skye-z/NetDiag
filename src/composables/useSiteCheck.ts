import { ref } from 'vue'
import { checkSiteAvailability, TEST_URLS } from '@/utils/network'
import type { SiteCheckResult } from '@/types'

const log = (testItem: string, content: string) => {
  console.log(`【${testItem}】${content}`)
}

export function useSiteCheck() {
  const results = ref<SiteCheckResult[]>([])
  const testing = ref(false)

  const runTest = async () => {
    log('站点可用性测试', '开始测试')
    log('站点可用性测试', `测试目标: ${TEST_URLS.sites.length} 个站点`)
    
    testing.value = true
    results.value = []
    
    const testPromises = TEST_URLS.sites.map(async (site, index) => {
      log('站点可用性测试', `[${index + 1}/${TEST_URLS.sites.length}] 测试: ${site.name} (${site.url})`)
      
      try {
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Timeout after 10 seconds')), 10000)
        })
        
        const checkResult = await Promise.race([checkSiteAvailability(site.url), timeoutPromise]) as any
        log('站点可用性测试', `${checkResult.success ? '可用' : '不可用'} - 响应时间: ${checkResult.responseTime}ms`)
        return {
          name: site.name,
          url: site.url,
          status: checkResult.success ? 'success' : 'error',
          responseTime: checkResult.responseTime,
          statusCode: checkResult.statusCode
        }
      } catch (error) {
        log('站点可用性测试', `失败 - 错误: ${error}`)
        return {
          name: site.name,
          url: site.url,
          status: 'error',
          responseTime: 0,
          statusCode: 0
        }
      }
    })
    
    results.value = await Promise.all(testPromises) as SiteCheckResult[]
    
    const successfulSites = results.value.filter(r => r.status === 'success')
    log('站点可用性测试', '测试完成')
    log('站点可用性测试', `总计: ${results.value.length} 个站点`)
    log('站点可用性测试', `可用: ${successfulSites.length} 个`)
    log('站点可用性测试', `不可用: ${results.value.length - successfulSites.length} 个`)
    
    testing.value = false
  }

  return {
    results,
    testing,
    runTest
  }
}