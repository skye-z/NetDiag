import { ref, computed } from 'vue'
import { measureDownloadSpeed, measureUploadSpeed, TEST_URLS, formatSpeed } from '@/utils/network'
import type { SpeedTestResult } from '@/types'

interface SpeedServer {
  name: string
  url: string
  host: string
  pingUrl?: string
  uploadUrl?: string
}

const log = (testItem: string, content: string) => {
  console.log(`【${testItem}】${content}`)
}

export function useSpeedTest(servers: () => SpeedServer[]) {
  const result = ref<SpeedTestResult>({
    downloadSpeed: 0,
    uploadSpeed: 0,
    downloadProgress: 0,
    uploadProgress: 0,
    status: 'idle',
    currentServer: ''
  })

  const testing = computed(() => {
    return result.value.status !== 'idle' && result.value.status !== 'completed' && result.value.status !== 'error'
  })

  const checkServerConnectivity = async (serverUrl: string, serverName: string, pingUrl?: string): Promise<boolean> => {
    const urlToCheck = pingUrl || serverUrl
    log('速度测试', `检查服务器连通性: ${serverName} (${urlToCheck})`)
    
    try {
      const startTime = performance.now()
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Connectivity check timeout after 1 second')), 1000)
      })
      
      const response = await Promise.race([
        fetch(urlToCheck, {
          method: 'HEAD',
          mode: 'cors'
        }),
        timeoutPromise
      ]) as Response
      
      const latency = performance.now() - startTime
      const isConnected = response.status === 200
      
      if (isConnected) {
        log('速度测试', `服务器 ${serverName} 连通 - 延迟: ${Math.round(latency)}ms`)
      } else {
        log('速度测试', `服务器 ${serverName} 不通 - HTTP状态码: ${response.status}`)
      }
      
      return isConnected
    } catch (error) {
      log('速度测试', `服务器 ${serverName} 不通 - 错误: ${error}`)
      return false
    }
  }

  const runDownloadTest = async (serverUrl: string, serverName: string) => {
    log('下载速度测试', `开始测试`)
    log('下载速度测试', `服务器: ${serverName}`)
    log('下载速度测试', `URL: ${serverUrl}`)
    
    result.value.status = 'downloading'
    result.value.downloadProgress = 0
    result.value.currentServer = serverName
    
    try {
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Download timeout after 10 seconds')), 10000)
      })
      
      const speed = await Promise.race([
        measureDownloadSpeed(
          serverUrl,
          (progress, speed) => {
            result.value.downloadProgress = progress
            result.value.downloadSpeed = speed
            if (progress % 10 === 0 || progress === 100) {
              log('下载速度测试', `进度: ${progress.toFixed(1)}% - 当前速度: ${formatSpeed(speed)}`)
            }
          }
        ),
        timeoutPromise
      ]) as number
      
      result.value.downloadSpeed = speed
      result.value.downloadProgress = 100
      result.value.status = 'idle'
      log('下载速度测试', `完成 - 最终速度: ${formatSpeed(speed)}`)
    } catch (error) {
      result.value.status = 'error'
      log('下载速度测试', `失败 - 错误: ${error}`)
      throw error
    }
  }

  const runUploadTest = async (serverUrl: string, serverName: string) => {
    log('上传速度测试', `开始测试`)
    log('上传速度测试', `服务器: ${serverName}`)
    log('上传速度测试', `URL: ${serverUrl}`)
    
    result.value.status = 'uploading'
    result.value.uploadProgress = 0
    
    try {
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Upload timeout after 10 seconds')), 10000)
      })
      
      const speed = await Promise.race([
        measureUploadSpeed(
          serverUrl,
          (progress, speed) => {
            result.value.uploadProgress = progress
            result.value.uploadSpeed = speed
            if (progress % 20 === 0 || progress === 100) {
              log('上传速度测试', `进度: ${progress.toFixed(1)}% - 当前速度: ${formatSpeed(speed)}`)
            }
          }
        ),
        timeoutPromise
      ]) as number
      
      result.value.uploadSpeed = speed
      result.value.uploadProgress = 100
      result.value.status = 'idle'
      log('上传速度测试', `完成 - 最终速度: ${formatSpeed(speed)}`)
    } catch (error) {
      result.value.status = 'error'
      log('上传速度测试', `失败 - 错误: ${error}`)
      throw error
    }
  }

  const runFullTest = async () => {
    log('速度测试', `开始完整测试`)
    
    result.value = {
      downloadSpeed: 0,
      uploadSpeed: 0,
      downloadProgress: 0,
      uploadProgress: 0,
      status: 'searching',
      currentServer: ''
    }
    
    let serverList = servers()
    
    if (serverList.length === 0) {
      log('速度测试', 'GitHub服务器列表为空，使用默认服务器')
      serverList = TEST_URLS.speedTest.download.map(s => ({
        name: s.name,
        url: s.url,
        host: ''
      }))
    }
    
    log('速度测试', `将尝试 ${serverList.length} 个服务器`)
    
    let downloadSuccess = false
    let uploadSuccess = false
    
    for (const server of serverList) {
      if (downloadSuccess && uploadSuccess) {
        break
      }
      
      const isConnected = await checkServerConnectivity(server.url, server.name, server.pingUrl)
      
      if (!isConnected) {
        log('速度测试', `服务器 ${server.name} 不通，跳过`)
        continue
      }
      
      if (!downloadSuccess) {
        log('速度测试', `正在尝试下载服务器: ${server.name} (${server.url})`)
        result.value.status = 'downloading'
        result.value.currentServer = server.name
        
        try {
          await runDownloadTest(server.url, server.name)
          downloadSuccess = true
          log('速度测试', `下载测试成功 - 速度: ${formatSpeed(result.value.downloadSpeed)}`)
        } catch (error) {
          log('速度测试', `下载服务器 ${server.name} 测试失败，尝试下一个服务器`)
          log('速度测试', `错误: ${error}`)
        }
      }
      
      if (downloadSuccess && !uploadSuccess) {
        const uploadUrl = server.uploadUrl || server.url
        log('速度测试', `正在尝试上传服务器: ${server.name} (${uploadUrl})`)
        result.value.status = 'uploading'
        
        try {
          await runUploadTest(uploadUrl, server.name)
          uploadSuccess = true
          log('速度测试', `上传测试成功 - 速度: ${formatSpeed(result.value.uploadSpeed)}`)
        } catch (error) {
          log('速度测试', `上传服务器 ${server.name} 测试失败，尝试下一个服务器`)
          log('速度测试', `错误: ${error}`)
        }
      }
    }
    
    if (!downloadSuccess) {
      log('速度测试', `${serverList.length} 个下载服务器均失败，尝试默认服务器`)
      
      const defaultServers = TEST_URLS.speedTest.download.map(s => ({
        name: s.name,
        url: s.url,
        host: ''
      }))
      
      for (const server of defaultServers) {
        const isConnected = await checkServerConnectivity(server.url, server.name)
        
        if (!isConnected) {
          log('速度测试', `默认服务器 ${server.name} 不通，跳过`)
          continue
        }
        
        log('速度测试', `正在尝试默认下载服务器: ${server.name} (${server.url})`)
        result.value.status = 'downloading'
        result.value.currentServer = server.name
        
        try {
          await runDownloadTest(server.url, server.name)
          downloadSuccess = true
          log('速度测试', `下载测试成功 - 速度: ${formatSpeed(result.value.downloadSpeed)}`)
          break
        } catch (error) {
          log('速度测试', `默认下载服务器 ${server.name} 测试失败，尝试下一个服务器`)
          log('速度测试', `错误: ${error}`)
        }
      }
    }
    
    if (downloadSuccess && !uploadSuccess) {
      log('速度测试', `${serverList.length} 个上传服务器均失败，尝试默认服务器`)
      
      const defaultServers = TEST_URLS.speedTest.download.map(s => ({
        name: s.name,
        url: s.url,
        host: ''
      }))
      
      for (const server of serverList.concat(defaultServers)) {
        const isConnected = await checkServerConnectivity(server.url, server.name)
        
        if (!isConnected) {
          log('速度测试', `服务器 ${server.name} 不通，跳过`)
          continue
        }
        
        log('速度测试', `正在尝试上传服务器: ${server.name} (${server.url})`)
        result.value.status = 'uploading'
        
        try {
          await runUploadTest(server.url, server.name)
          uploadSuccess = true
          log('速度测试', `上传测试成功 - 速度: ${formatSpeed(result.value.uploadSpeed)}`)
          break
        } catch (error) {
          log('速度测试', `上传服务器 ${server.name} 测试失败，尝试下一个服务器`)
          log('速度测试', `错误: ${error}`)
        }
      }
    }
    
    if (downloadSuccess && uploadSuccess) {
      result.value.status = 'completed'
      log('速度测试', `测试完成`)
      log('速度测试', `下载速度: ${formatSpeed(result.value.downloadSpeed)}`)
      log('速度测试', `上传速度: ${formatSpeed(result.value.uploadSpeed)}`)
    } else {
      result.value.status = 'error'
      if (!downloadSuccess) {
        throw new Error('所有下载服务器均不可用')
      } else {
        throw new Error('所有上传服务器均不可用')
      }
    }
  }

  const reset = () => {
    result.value = {
      downloadSpeed: 0,
      uploadSpeed: 0,
      downloadProgress: 0,
      uploadProgress: 0,
      status: 'idle',
      currentServer: ''
    }
  }

  return {
    result,
    testing,
    runDownloadTest,
    runUploadTest,
    runFullTest,
    reset,
    formatSpeed
  }
}