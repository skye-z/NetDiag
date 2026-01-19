export const TEST_URLS = {
  latency: [
    { name: '百度', url: 'https://www.baidu.com/favicon.ico' },
    { name: '谷歌', url: 'https://www.google.com/favicon.ico' },
    { name: 'B站', url: 'https://www.bilibili.com/favicon.ico' },
    { name: 'Bing', url: 'https://www.bing.com/favicon.ico' },
    { name: 'GitHub', url: 'https://github.com/favicon.ico' },
    { name: 'Cloudflare', url: 'https://www.cloudflare.com/favicon.ico' },
  ],
  sites: [
    { name: '百度', url: 'https://www.baidu.com/favicon.ico' },
    { name: '谷歌', url: 'https://www.google.com/favicon.ico' },
    { name: 'B站', url: 'https://www.bilibili.com/favicon.ico' },
    { name: '微博', url: 'https://weibo.com/favicon.ico' },
    { name: 'GitHub', url: 'https://github.com/favicon.ico' },
    { name: 'ChatGPT', url: 'https://chatgpt.com/favicon.ico' },
    { name: 'YouTube', url: 'https://www.youtube.com/favicon.ico' },
    { name: 'X(Twitter)', url: 'https://X.com/favicon.ico' }
  ],
  cdns: [
    { name: 'Cloudflare', url: 'https://cdnjs.cloudflare.com/ajax/libs/vue/3.5.22/vue.global.min.js' },
    { name: 'jsDelivr', url: 'https://cdn.jsdelivr.net/npm/vue@3/dist/vue.global.min.js' },
    { name: 'unpkg', url: 'https://unpkg.com/vue@3/dist/vue.global.js' },
    { name: 'BootCDN', url: 'https://cdn.bootcdn.net/ajax/libs/vue/3.5.22/vue.global.min.js' },
    { name: 'Staticfile', url: 'https://cdn.staticfile.net/vue/3.5.22/vue.global.min.js' }
  ],
  speedTest: {
    download: [
      { name: 'Default Server', url: 'https://httpbin.org/bytes/10485760' }
    ],
    upload: 'https://httpbin.org/post'
  }
}

export async function measureLatency(url: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const start = performance.now()
    const img = new Image()
    const timeout = setTimeout(() => {
      reject(new Error('Timeout'))
    }, 3000)
    
    img.onload = () => {
      clearTimeout(timeout)
      const latency = Math.round(performance.now() - start)
      resolve(latency)
    }
    
    img.onerror = () => {
      clearTimeout(timeout)
      reject(new Error('Failed to load'))
    }
    
    img.src = url + '?' + Date.now()
  })
}

export async function measureJsLatency(url: string): Promise<number> {
  const start = performance.now()
  const separator = url.includes('?') ? '&' : '?'
  const response = await fetch(url + separator + 't=' + Date.now(), {
    method: 'GET',
    cache: 'no-store'
  })
  
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`)
  }
  
  const latency = Math.round(performance.now() - start)
  return latency
}

export async function measureDownloadSpeed(
  url: string,
  onProgress?: (progress: number, speed: number) => void
): Promise<number> {
  const startTime = performance.now()
  const totalBytes = 10 * 1024 * 1024
  const sizeParam = `&size=${totalBytes}`
  
  try {
    const separator = url.includes('?') ? '&' : '?'
    const headers: Record<string, string> = {}
    
    const response = await fetch(url + separator + 't=' + Date.now() + sizeParam, {
      mode: 'cors',
      headers
    })
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }
    
    const reader = response.body?.getReader()
    
    if (!reader) {
      throw new Error('No reader available')
    }
    
    let loadedBytes = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      
      loadedBytes += value.length
      const elapsed = (performance.now() - startTime) / 1000
      const speed = (loadedBytes / elapsed) / 1024 / 1024
      const progress = (loadedBytes / totalBytes) * 100
      
      onProgress?.(Math.min(progress, 100), speed)
    }
    
    const totalTime = (performance.now() - startTime) / 1000
    return (loadedBytes / totalTime) / 1024 / 1024
  } catch (error) {
    console.error('Download speed test error:', error)
    throw error
  }
}

export async function measureUploadSpeed(
  url: string,
  onProgress?: (progress: number, speed: number) => void
): Promise<number> {
  const startTime = performance.now()
  const chunkSize = 1024 * 1024
  const totalChunks = 10
  const data = new Uint8Array(chunkSize).fill(Math.random() * 255)
  
  try {
    for (let i = 0; i < totalChunks; i++) {
      await fetch(url, {
        method: 'POST',
        body: data,
        headers: {
          'Content-Type': 'application/octet-stream'
        }
      })
      
      const elapsed = (performance.now() - startTime) / 1000
      const uploadedBytes = (i + 1) * chunkSize
      const speed = (uploadedBytes / elapsed) / 1024 / 1024
      const progress = ((i + 1) / totalChunks) * 100
      
      onProgress?.(progress, speed)
    }
    
    const totalTime = (performance.now() - startTime) / 1000
    const totalBytes = totalChunks * chunkSize
    return (totalBytes / totalTime) / 1024 / 1024
  } catch (error) {
    console.error('Upload speed test error:', error)
    throw error
  }
}

export async function checkSiteAvailability(url: string): Promise<{ success: boolean; responseTime: number; statusCode: number }> {
  return new Promise((resolve) => {
    const start = performance.now()
    const img = new Image()
    const timeout = setTimeout(() => {
      resolve({
        success: false,
        responseTime: Math.round(performance.now() - start),
        statusCode: 0
      })
    }, 10000)
    
    img.onload = () => {
      clearTimeout(timeout)
      resolve({
        success: true,
        responseTime: Math.round(performance.now() - start),
        statusCode: 200
      })
    }
    
    img.onerror = () => {
      clearTimeout(timeout)
      resolve({
        success: false,
        responseTime: Math.round(performance.now() - start),
        statusCode: 0
      })
    }
    
    img.src = url + '?' + Date.now()
  })
}

export function formatSpeed(speed: number): string {
  if (speed >= 1024) {
    return `${(speed / 1024).toFixed(2)} GB/s`
  }
  if (speed >= 1) {
    return `${speed.toFixed(2)} MB/s`
  }
  return `${(speed * 1024).toFixed(2)} KB/s`
}
