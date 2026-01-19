import { ref, computed } from 'vue'
import { checkStreamingUnlock, getIpInfo } from '@/utils/webrtc'
import type { UnlockTestResult } from '@/types'

const log = (testItem: string, content: string) => {
  console.log(`【${testItem}】${content}`)
}

const CONCURRENCY_LIMIT = 10

async function executeWithConcurrency<T>(
  tasks: Array<() => Promise<T>>,
  limit: number
): Promise<T[]> {
  const results: T[] = new Array(tasks.length)
  const executing: Array<Promise<T>> = []
  const taskIndex = { value: 0 }
  const allPromises: Array<Promise<T>> = []

  const executeNext = (): void => {
    if (taskIndex.value >= tasks.length) {
      return
    }

    const currentIndex = taskIndex.value++
    const task = tasks[currentIndex]
    
    if (!task) {
      return
    }

    const promise = task().then((result) => {
      const index = executing.indexOf(promise)
      if (index !== -1) {
        executing.splice(index, 1)
      }
      results[currentIndex] = result
      
      if (executing.length < limit && taskIndex.value < tasks.length) {
        executeNext()
      }
      
      return result
    })

    executing.push(promise)
    allPromises.push(promise)
  }

  const initialBatch = Math.min(limit, tasks.length)
  for (let i = 0; i < initialBatch; i++) {
    executeNext()
  }

  await Promise.all(allPromises)
  return results
}

export function useUnlockTest() {
  const results = ref<UnlockTestResult[]>([])
  const testing = ref(false)
  const currentIp = ref('')
  const currentRegion = ref('')

  const UNLOCK_SERVICES: Array<{ name: string; url: string; type: 'streaming' | 'music' | 'ai' | 'social' | 'gaming' }> = [
    { name: 'Netflix', url: 'https://www.netflix.com', type: 'streaming' },
    { name: 'YouTube', url: 'https://www.youtube.com', type: 'streaming' },
    { name: 'Disney+', url: 'https://www.disneyplus.com', type: 'streaming' },
    { name: 'HBO Max', url: 'https://www.hbomax.com', type: 'streaming' },
    { name: 'Amazon Prime', url: 'https://www.primevideo.com', type: 'streaming' },
    { name: 'Hulu', url: 'https://www.hulu.com', type: 'streaming' },
    { name: 'Apple TV+', url: 'https://tv.apple.com', type: 'streaming' },
    { name: 'Paramount+', url: 'https://www.paramountplus.com', type: 'streaming' },
    { name: 'Peacock', url: 'https://www.peacocktv.com', type: 'streaming' },
    { name: 'BBC iPlayer', url: 'https://www.bbc.co.uk/iplayer', type: 'streaming' },
    { name: 'Twitch', url: 'https://www.twitch.tv', type: 'streaming' },
    { name: 'Spotify', url: 'https://open.spotify.com', type: 'music' },
    { name: 'Apple Music', url: 'https://music.apple.com', type: 'music' },
    { name: 'YouTube Music', url: 'https://music.youtube.com', type: 'music' },
    { name: 'SoundCloud', url: 'https://soundcloud.com', type: 'music' },
    { name: 'Pandora', url: 'https://www.pandora.com', type: 'music' },
    { name: 'Deezer', url: 'https://www.deezer.com', type: 'music' },
    { name: 'Tidal', url: 'https://listen.tidal.com', type: 'music' },
    { name: 'ChatGPT', url: 'https://chat.openai.com', type: 'ai' },
    { name: 'Claude', url: 'https://claude.ai', type: 'ai' },
    { name: 'Bing AI', url: 'https://www.bing.com/new', type: 'ai' },
    { name: 'Google Bard', url: 'https://bard.google.com', type: 'ai' },
    { name: 'Discord', url: 'https://discord.com', type: 'social' },
    { name: 'Telegram', url: 'https://web.telegram.org', type: 'social' },
    { name: 'Twitter/X', url: 'https://twitter.com', type: 'social' },
    { name: 'Facebook', url: 'https://www.facebook.com', type: 'social' },
    { name: 'Instagram', url: 'https://www.instagram.com', type: 'social' },
    { name: 'Reddit', url: 'https://www.reddit.com', type: 'social' },
    { name: 'Steam', url: 'https://store.steampowered.com', type: 'gaming' },
    { name: 'Epic Games', url: 'https://www.epicgames.com', type: 'gaming' },
    { name: 'PlayStation', url: 'https://www.playstation.com', type: 'gaming' },
    { name: 'Xbox', url: 'https://www.xbox.com', type: 'gaming' },
    { name: 'Nintendo', url: 'https://www.nintendo.com', type: 'gaming' }
  ]

  const checkUnlock = async (service: { name: string; url: string; type: 'streaming' | 'music' | 'ai' | 'social' | 'gaming' }): Promise<UnlockTestResult> => {
    const startTime = Date.now()
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 3000)
      
      let unlocked = false
      let region = ''
      
      if (service.name === 'Netflix' || service.name === 'YouTube') {
        const checkResult = await checkStreamingUnlock(service.name)
        unlocked = checkResult.unlocked
        region = checkResult.region
      } else {
        await fetch(service.url + '?t=' + Date.now(), {
          method: 'HEAD',
          mode: 'no-cors',
          signal: controller.signal
        })
        unlocked = true
      }
      
      clearTimeout(timeoutId)
      
      return {
        name: service.name,
        url: service.url,
        type: service.type,
        status: unlocked ? 'unlocked' : 'locked',
        region,
        responseTime: Date.now() - startTime,
        timestamp: Date.now()
      }
    } catch (error) {
      return {
        name: service.name,
        url: service.url,
        type: service.type,
        status: 'locked',
        region: '',
        responseTime: Date.now() - startTime,
        timestamp: Date.now()
      }
    }
  }

  const runTest = async () => {
    log('解锁测试', '开始测试')
    log('解锁测试', `测试目标: ${UNLOCK_SERVICES.length} 个服务`)
    
    testing.value = true
    results.value = []
    
    const ipInfo = await getIpInfo()
    currentIp.value = ipInfo.ip
    currentRegion.value = ipInfo.country
    
    log('解锁测试', `当前 IP: ${currentIp.value}`)
    log('解锁测试', `当前地区: ${currentRegion.value}`)
    
    const tasks = UNLOCK_SERVICES.map((service, index) => {
      return async () => {
        log('解锁测试', `[${index + 1}/${UNLOCK_SERVICES.length}] 测试: ${service.name} (${service.type})`)
        const result = await checkUnlock(service)
        
        if (result.status === 'unlocked') {
          log('解锁测试', `已解锁${result.region ? ` - 地区: ${result.region}` : ''}`)
        } else {
          log('解锁测试', '已锁定')
        }
        
        return result
      }
    })
    
    results.value = await executeWithConcurrency(tasks, CONCURRENCY_LIMIT)
    
    const unlocked = results.value.filter(r => r.status === 'unlocked')
    const locked = results.value.filter(r => r.status === 'locked')
    
    log('解锁测试', '测试完成')
    log('解锁测试', `总计: ${results.value.length} 个服务`)
    log('解锁测试', `已解锁: ${unlocked.length} 个`)
    log('解锁测试', `已锁定: ${locked.length} 个`)
    
    if (streamingResults.value.length > 0) {
      const unlockedStreaming = streamingResults.value.filter(r => r.status === 'unlocked').length
      log('解锁测试', `流媒体: ${unlockedStreaming}/${streamingResults.value.length} 已解锁`)
    }
    
    if (musicResults.value.length > 0) {
      const unlockedMusic = musicResults.value.filter(r => r.status === 'unlocked').length
      log('解锁测试', `音乐: ${unlockedMusic}/${musicResults.value.length} 已解锁`)
    }
    
    if (aiResults.value.length > 0) {
      const unlockedAi = aiResults.value.filter(r => r.status === 'unlocked').length
      log('解锁测试', `AI服务: ${unlockedAi}/${aiResults.value.length} 已解锁`)
    }
    
    if (socialResults.value.length > 0) {
      const unlockedSocial = socialResults.value.filter(r => r.status === 'unlocked').length
      log('解锁测试', `社交: ${unlockedSocial}/${socialResults.value.length} 已解锁`)
    }
    
    if (gamingResults.value.length > 0) {
      const unlockedGaming = gamingResults.value.filter(r => r.status === 'unlocked').length
      log('解锁测试', `游戏: ${unlockedGaming}/${gamingResults.value.length} 已解锁`)
    }
    
    testing.value = false
  }

  const unlockedCount = computed(() => 
    results.value.filter(r => r.status === 'unlocked').length
  )

  const lockedCount = computed(() => 
    results.value.filter(r => r.status === 'locked').length
  )

  const streamingResults = computed(() => 
    results.value.filter(r => r.type === 'streaming')
  )

  const musicResults = computed(() => 
    results.value.filter(r => r.type === 'music')
  )

  const aiResults = computed(() => 
    results.value.filter(r => r.type === 'ai')
  )

  const socialResults = computed(() => 
    results.value.filter(r => r.type === 'social')
  )

  const gamingResults = computed(() => 
    results.value.filter(r => r.type === 'gaming')
  )

  return {
    results,
    testing,
    runTest,
    unlockedCount,
    lockedCount,
    streamingResults,
    musicResults,
    aiResults,
    socialResults,
    gamingResults,
    currentIp,
    currentRegion
  }
}
