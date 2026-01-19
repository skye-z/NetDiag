import { ref } from 'vue'
import type { TestHistory } from '@/types'

const STORAGE_KEY = 'netdiag_history'

export function useHistory() {
  const history = ref<TestHistory[]>([])

  const loadHistory = () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        history.value = JSON.parse(stored)
      }
    } catch (error) {
      console.error('Failed to load history:', error)
    }
  }

  const saveHistory = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history.value))
    } catch (error) {
      console.error('Failed to save history:', error)
    }
  }

  const addHistory = (type: TestHistory['type'], result: any) => {
    const newRecord: TestHistory = {
      id: Date.now().toString(),
      type,
      timestamp: Date.now(),
      result
    }
    history.value.unshift(newRecord)
    if (history.value.length > 100) {
      history.value = history.value.slice(0, 100)
    }
    saveHistory()
  }

  const addFullTestHistory = (results: {
    latency: any
    speed: any
    site: any
    cdn: any
    unlock: any
  }) => {
    const newRecord: TestHistory = {
      id: Date.now().toString(),
      type: 'full',
      timestamp: Date.now(),
      result: results
    }
    history.value.unshift(newRecord)
    if (history.value.length > 100) {
      history.value = history.value.slice(0, 100)
    }
    saveHistory()
  }

  const clearHistory = () => {
    history.value = []
    saveHistory()
  }

  const deleteHistoryItem = (id: string) => {
    history.value = history.value.filter(item => item.id !== id)
    saveHistory()
  }

  const getHistoryByType = (type: TestHistory['type']) => {
    return history.value.filter(item => item.type === type)
  }

  const exportHistory = () => {
    const dataStr = JSON.stringify(history.value, null, 2)
    const blob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `netdiag_history_${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const exportHistoryItemToPDF = async (item: TestHistory) => {
    const { jsPDF } = await import('jspdf')
    const html2canvas = await import('html2canvas')
    
    const pdf = new jsPDF('p', 'mm', 'a4')
    const pageWidth = pdf.internal.pageSize.getWidth()
    const pageHeight = pdf.internal.pageSize.getHeight()
    const margin = 15

    const createContentElement = () => {
      const div = document.createElement('div')
      div.style.position = 'absolute'
      div.style.left = '-9999px'
      div.style.width = '180mm'
      div.style.padding = '15px'
      div.style.fontFamily = 'Arial, "Microsoft YaHei", sans-serif'
      div.style.fontSize = '10px'
      div.style.lineHeight = '1.4'
      div.style.color = '#333333'
      div.style.backgroundColor = '#ffffff'

      const result = item.result
      const testDate = new Date(item.timestamp)
      const typeMap: Record<string, string> = {
        latency: '延迟测试',
        speed: '速度测试',
        site: '站点可用性',
        cdn: 'CDN可用性',
        unlock: '解锁测试',
        full: '完整测速'
      }

      let html = `
        <div style="font-family: Arial, 'Microsoft YaHei', sans-serif;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 2px solid #1a73e8; padding-bottom: 15px;">
            <div>
              <h1 style="font-size: 24px; font-weight: bold; color: #1a73e8; margin: 0;">NetDiag</h1>
              <p style="font-size: 12px; color: #666; margin: 5px 0 0 0;">网络诊断工具</p>
            </div>
            <div style="text-align: right;">
              <p style="font-size: 14px; font-weight: bold; color: #333; margin: 0;">测试报告</p>
              <p style="font-size: 11px; color: #666; margin: 5px 0 0 0;">报告编号: ${item.id}</p>
            </div>
          </div>

          <div style="display: flex; justify-content: space-between; margin-bottom: 20px; background: #f8f9fa; padding: 12px; border-radius: 6px;">
            <div>
              <p style="font-size: 11px; color: #666; margin: 0 0 4px 0;">测试时间</p>
              <p style="font-size: 12px; font-weight: bold; color: #333; margin: 0;">${testDate.toLocaleString('zh-CN')}</p>
            </div>
            <div>
              <p style="font-size: 11px; color: #666; margin: 0 0 4px 0;">测试类型</p>
              <p style="font-size: 12px; font-weight: bold; color: #333; margin: 0;">${typeMap[item.type] || item.type}</p>
            </div>
            <div>
              <p style="font-size: 11px; color: #666; margin: 0 0 4px 0;">报告日期</p>
              <p style="font-size: 12px; font-weight: bold; color: #333; margin: 0;">${testDate.toLocaleDateString('zh-CN')}</p>
            </div>
          </div>
      `

      if (item.type === 'full') {
        if (result.latency) {
          html += `
            <div style="margin-bottom: 20px;">
              <div style="background: #e3f2fd; padding: 8px 12px; border-radius: 4px 4px 0 0; border-left: 4px solid #1976d2;">
                <h2 style="font-size: 14px; font-weight: bold; color: #1976d2; margin: 0;">延迟测试</h2>
              </div>
              <div style="border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 4px 4px; padding: 12px;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                  <div>
                    <p style="font-size: 11px; color: #666; margin: 0;">平均延迟</p>
                    <p style="font-size: 18px; font-weight: bold; color: #1976d2; margin: 4px 0 0 0;">${result.latency.averageLatency || 0} <span style="font-size: 12px;">ms</span></p>
                  </div>
                </div>
                ${result.latency.results && result.latency.results.length > 0 ? `
                  <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
                    <thead>
                      <tr style="background: #f5f5f5;">
                        <th style="padding: 8px; text-align: left; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">服务名称</th>
                        <th style="padding: 8px; text-align: center; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">状态</th>
                        <th style="padding: 8px; text-align: right; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">延迟</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${result.latency.results.map((r: any) => `
                        <tr style="border-bottom: 1px solid #f0f0f0;">
                          <td style="padding: 8px; font-size: 11px; color: #333;">${r.name}</td>
                          <td style="padding: 8px; text-align: center;">
                            <span style="padding: 2px 8px; border-radius: 3px; font-size: 10px; font-weight: bold; background: ${r.success ? '#e8f5e9' : '#ffebee'}; color: ${r.success ? '#2e7d32' : '#c62828'};">${r.success ? '成功' : '失败'}</span>
                          </td>
                          <td style="padding: 8px; text-align: right; font-size: 11px; color: #333;">${r.success ? r.latency + 'ms' : '-'}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                ` : ''}
              </div>
            </div>
          `
        }

        if (result.speed) {
          html += `
            <div style="margin-bottom: 20px;">
              <div style="background: #e8f5e9; padding: 8px 12px; border-radius: 4px 4px 0 0; border-left: 4px solid #388e3c;">
                <h2 style="font-size: 14px; font-weight: bold; color: #388e3c; margin: 0;">速度测试</h2>
              </div>
              <div style="border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 4px 4px; padding: 12px;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 15px;">
                  <div>
                    <p style="font-size: 11px; color: #666; margin: 0;">测试服务器</p>
                    <p style="font-size: 13px; font-weight: bold; color: #333; margin: 4px 0 0 0;">${result.speed.currentServer || '未知'}</p>
                  </div>
                </div>
                <div style="display: flex; gap: 20px;">
                  <div style="flex: 1; background: #f5f5f5; padding: 12px; border-radius: 6px; text-align: center;">
                    <p style="font-size: 11px; color: #666; margin: 0 0 8px 0;">下载速度</p>
                    <p style="font-size: 24px; font-weight: bold; color: #388e3c; margin: 0;">${result.speed.downloadSpeed?.toFixed(2) || 0}</p>
                    <p style="font-size: 12px; color: #666; margin: 4px 0 0 0;">Mbps</p>
                  </div>
                  <div style="flex: 1; background: #f5f5f5; padding: 12px; border-radius: 6px; text-align: center;">
                    <p style="font-size: 11px; color: #666; margin: 0 0 8px 0;">上传速度</p>
                    <p style="font-size: 24px; font-weight: bold; color: #388e3c; margin: 0;">${result.speed.uploadSpeed?.toFixed(2) || 0}</p>
                    <p style="font-size: 12px; color: #666; margin: 4px 0 0 0;">Mbps</p>
                  </div>
                </div>
              </div>
            </div>
          `
        }

        if (result.site) {
          const successCount = result.site.results?.filter((r: any) => r.status === 'success').length || 0
          html += `
            <div style="margin-bottom: 20px;">
              <div style="background: #fff3e0; padding: 8px 12px; border-radius: 4px 4px 0 0; border-left: 4px solid #f57c00;">
                <h2 style="font-size: 14px; font-weight: bold; color: #f57c00; margin: 0;">站点可用性</h2>
              </div>
              <div style="border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 4px 4px; padding: 12px;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                  <div>
                    <p style="font-size: 11px; color: #666; margin: 0;">可用站点</p>
                    <p style="font-size: 18px; font-weight: bold; color: #f57c00; margin: 4px 0 0 0;">${successCount} / ${result.site.results?.length || 0}</p>
                  </div>
                </div>
                ${result.site.results && result.site.results.length > 0 ? `
                  <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
                    <thead>
                      <tr style="background: #f5f5f5;">
                        <th style="padding: 8px; text-align: left; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">站点名称</th>
                        <th style="padding: 8px; text-align: center; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">状态</th>
                        <th style="padding: 8px; text-align: right; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">延迟</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${result.site.results.map((r: any) => `
                        <tr style="border-bottom: 1px solid #f0f0f0;">
                          <td style="padding: 8px; font-size: 11px; color: #333;">${r.name}</td>
                          <td style="padding: 8px; text-align: center;">
                            <span style="padding: 2px 8px; border-radius: 3px; font-size: 10px; font-weight: bold; background: ${r.status === 'success' ? '#e8f5e9' : '#ffebee'}; color: ${r.status === 'success' ? '#2e7d32' : '#c62828'};">${r.status === 'success' ? '可用' : '不可用'}</span>
                          </td>
                          <td style="padding: 8px; text-align: right; font-size: 11px; color: #333;">${r.status === 'success' ? (r.responseTime || 0) + 'ms' : '-'}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                ` : ''}
              </div>
            </div>
          `
        }

        if (result.cdn) {
          html += `
            <div style="margin-bottom: 20px;">
              <div style="background: #f3e5f5; padding: 8px 12px; border-radius: 4px 4px 0 0; border-left: 4px solid #7b1fa2;">
                <h2 style="font-size: 14px; font-weight: bold; color: #7b1fa2; margin: 0;">CDN可用性</h2>
              </div>
              <div style="border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 4px 4px; padding: 12px;">
                ${result.cdn.bestCdn ? `
                  <div style="background: #e8f5e9; padding: 10px; border-radius: 6px; margin-bottom: 12px;">
                    <p style="font-size: 11px; color: #666; margin: 0;">最佳CDN</p>
                    <p style="font-size: 16px; font-weight: bold; color: #388e3c; margin: 4px 0 0 0;">${result.cdn.bestCdn.name} <span style="font-size: 12px; color: #666;">(${result.cdn.bestCdn.latency}ms)</span></p>
                  </div>
                ` : ''}
                ${result.cdn.results && result.cdn.results.length > 0 ? `
                  <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                      <tr style="background: #f5f5f5;">
                        <th style="padding: 8px; text-align: left; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">CDN名称</th>
                        <th style="padding: 8px; text-align: right; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">延迟</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${result.cdn.results.map((r: any) => `
                        <tr style="border-bottom: 1px solid #f0f0f0;">
                          <td style="padding: 8px; font-size: 11px; color: #333;">${r.name}</td>
                          <td style="padding: 8px; text-align: right; font-size: 11px; color: #333;">${r.latency}ms</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                ` : ''}
              </div>
            </div>
          `
        }

        if (result.unlock) {
          const unlockTypeMap: Record<string, string> = {
            streaming: '流媒体',
            music: '音乐',
            ai: 'AI',
            social: '社交',
            gaming: '游戏'
          }
          html += `
            <div style="margin-bottom: 20px;">
              <div style="background: #fce4ec; padding: 8px 12px; border-radius: 4px 4px 0 0; border-left: 4px solid #c2185b;">
                <h2 style="font-size: 14px; font-weight: bold; color: #c2185b; margin: 0;">解锁测试</h2>
              </div>
              <div style="border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 4px 4px; padding: 12px;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                  <div>
                    <p style="font-size: 11px; color: #666; margin: 0;">已解锁服务</p>
                    <p style="font-size: 18px; font-weight: bold; color: #c2185b; margin: 4px 0 0 0;">${result.unlock.unlockedCount || 0} / ${result.unlock.totalCount || 0}</p>
                  </div>
                </div>
                ${result.unlock.results && result.unlock.results.length > 0 ? `
                  <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
                    <thead>
                      <tr style="background: #f5f5f5;">
                        <th style="padding: 8px; text-align: left; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">服务名称</th>
                        <th style="padding: 8px; text-align: center; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">类型</th>
                        <th style="padding: 8px; text-align: center; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">状态</th>
                        <th style="padding: 8px; text-align: right; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">响应时间</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${result.unlock.results.map((r: any) => `
                        <tr style="border-bottom: 1px solid #f0f0f0;">
                          <td style="padding: 8px; font-size: 11px; color: #333;">${r.name}</td>
                          <td style="padding: 8px; text-align: center; font-size: 11px; color: #666;">${unlockTypeMap[r.type] || r.type}</td>
                          <td style="padding: 8px; text-align: center;">
                            <span style="padding: 2px 8px; border-radius: 3px; font-size: 10px; font-weight: bold; background: ${r.status === 'unlocked' ? '#e8f5e9' : '#ffebee'}; color: ${r.status === 'unlocked' ? '#2e7d32' : '#c62828'};">${r.status === 'unlocked' ? '已解锁' : '已锁定'}</span>
                          </td>
                          <td style="padding: 8px; text-align: right; font-size: 11px; color: #333;">${r.status === 'unlocked' ? r.responseTime + 'ms' : '-'}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                ` : ''}
              </div>
            </div>
          `
        }
      } else {
        html += `
          <div style="margin-bottom: 20px;">
            <div style="background: #e3f2fd; padding: 8px 12px; border-radius: 4px 4px 0 0; border-left: 4px solid #1976d2;">
              <h2 style="font-size: 14px; font-weight: bold; color: #1976d2; margin: 0;">${typeMap[item.type] || item.type}</h2>
            </div>
            <div style="border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 4px 4px; padding: 12px;">
        `

        switch (item.type) {
          case 'latency':
            html += `
              <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                <div>
                  <p style="font-size: 11px; color: #666; margin: 0;">平均延迟</p>
                  <p style="font-size: 18px; font-weight: bold; color: #1976d2; margin: 4px 0 0 0;">${result.averageLatency || 0} <span style="font-size: 12px;">ms</span></p>
                </div>
              </div>
              ${result.results && result.results.length > 0 ? `
                <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
                  <thead>
                    <tr style="background: #f5f5f5;">
                      <th style="padding: 8px; text-align: left; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">服务名称</th>
                      <th style="padding: 8px; text-align: center; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">状态</th>
                      <th style="padding: 8px; text-align: right; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">延迟</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${result.results.map((r: any) => `
                      <tr style="border-bottom: 1px solid #f0f0f0;">
                        <td style="padding: 8px; font-size: 11px; color: #333;">${r.name}</td>
                        <td style="padding: 8px; text-align: center;">
                          <span style="padding: 2px 8px; border-radius: 3px; font-size: 10px; font-weight: bold; background: ${r.success ? '#e8f5e9' : '#ffebee'}; color: ${r.success ? '#2e7d32' : '#c62828'};">${r.success ? '成功' : '失败'}</span>
                        </td>
                        <td style="padding: 8px; text-align: right; font-size: 11px; color: #333;">${r.success ? r.latency + 'ms' : '-'}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              ` : ''}
            `
            break
          case 'speed':
            html += `
              <div style="display: flex; justify-content: space-between; margin-bottom: 15px;">
                <div>
                  <p style="font-size: 11px; color: #666; margin: 0;">测试服务器</p>
                  <p style="font-size: 13px; font-weight: bold; color: #333; margin: 4px 0 0 0;">${result.currentServer || '未知'}</p>
                </div>
              </div>
              <div style="display: flex; gap: 20px;">
                <div style="flex: 1; background: #f5f5f5; padding: 12px; border-radius: 6px; text-align: center;">
                  <p style="font-size: 11px; color: #666; margin: 0 0 8px 0;">下载速度</p>
                  <p style="font-size: 24px; font-weight: bold; color: #388e3c; margin: 0;">${result.downloadSpeed?.toFixed(2) || 0}</p>
                  <p style="font-size: 12px; color: #666; margin: 4px 0 0 0;">Mbps</p>
                </div>
                <div style="flex: 1; background: #f5f5f5; padding: 12px; border-radius: 6px; text-align: center;">
                  <p style="font-size: 11px; color: #666; margin: 0 0 8px 0;">上传速度</p>
                  <p style="font-size: 24px; font-weight: bold; color: #388e3c; margin: 0;">${result.uploadSpeed?.toFixed(2) || 0}</p>
                  <p style="font-size: 12px; color: #666; margin: 4px 0 0 0;">Mbps</p>
                </div>
              </div>
            `
            break
          case 'site':
            const successCount = result.results?.filter((r: any) => r.status === 'success').length || 0
            html += `
              <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                <div>
                  <p style="font-size: 11px; color: #666; margin: 0;">可用站点</p>
                  <p style="font-size: 18px; font-weight: bold; color: #f57c00; margin: 4px 0 0 0;">${successCount} / ${result.results?.length || 0}</p>
                </div>
              </div>
              ${result.results && result.results.length > 0 ? `
                <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
                  <thead>
                    <tr style="background: #f5f5f5;">
                      <th style="padding: 8px; text-align: left; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">站点名称</th>
                      <th style="padding: 8px; text-align: center; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">状态</th>
                      <th style="padding: 8px; text-align: right; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">延迟</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${result.results.map((r: any) => `
                      <tr style="border-bottom: 1px solid #f0f0f0;">
                        <td style="padding: 8px; font-size: 11px; color: #333;">${r.name}</td>
                        <td style="padding: 8px; text-align: center;">
                          <span style="padding: 2px 8px; border-radius: 3px; font-size: 10px; font-weight: bold; background: ${r.status === 'success' ? '#e8f5e9' : '#ffebee'}; color: ${r.status === 'success' ? '#2e7d32' : '#c62828'};">${r.status === 'success' ? '可用' : '不可用'}</span>
                        </td>
                        <td style="padding: 8px; text-align: right; font-size: 11px; color: #333;">${r.status === 'success' ? (r.responseTime || 0) + 'ms' : '-'}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              ` : ''}
            `
            break
          case 'cdn':
            html += `
              ${result.bestCdn ? `
                <div style="background: #e8f5e9; padding: 10px; border-radius: 6px; margin-bottom: 12px;">
                  <p style="font-size: 11px; color: #666; margin: 0;">最佳CDN</p>
                  <p style="font-size: 16px; font-weight: bold; color: #388e3c; margin: 4px 0 0 0;">${result.bestCdn.name} <span style="font-size: 12px; color: #666;">(${result.bestCdn.latency}ms)</span></p>
                </div>
              ` : ''}
              ${result.results && result.results.length > 0 ? `
                <table style="width: 100%; border-collapse: collapse;">
                  <thead>
                    <tr style="background: #f5f5f5;">
                      <th style="padding: 8px; text-align: left; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">CDN名称</th>
                      <th style="padding: 8px; text-align: right; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">延迟</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${result.results.map((r: any) => `
                      <tr style="border-bottom: 1px solid #f0f0f0;">
                        <td style="padding: 8px; font-size: 11px; color: #333;">${r.name}</td>
                        <td style="padding: 8px; text-align: right; font-size: 11px; color: #333;">${r.latency}ms</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              ` : ''}
            `
            break
          case 'unlock':
            const unlockTypeMap: Record<string, string> = {
              streaming: '流媒体',
              music: '音乐',
              ai: 'AI',
              social: '社交',
              gaming: '游戏'
            }
            html += `
              <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                <div>
                  <p style="font-size: 11px; color: #666; margin: 0;">已解锁服务</p>
                  <p style="font-size: 18px; font-weight: bold; color: #c2185b; margin: 4px 0 0 0;">${result.unlockedCount || 0} / ${result.totalCount || 0}</p>
                </div>
              </div>
              ${result.results && result.results.length > 0 ? `
                <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
                  <thead>
                    <tr style="background: #f5f5f5;">
                      <th style="padding: 8px; text-align: left; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">服务名称</th>
                      <th style="padding: 8px; text-align: center; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">类型</th>
                      <th style="padding: 8px; text-align: center; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">状态</th>
                      <th style="padding: 8px; text-align: right; font-size: 11px; color: #666; border-bottom: 2px solid #e0e0e0;">响应时间</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${result.results.map((r: any) => `
                      <tr style="border-bottom: 1px solid #f0f0f0;">
                        <td style="padding: 8px; font-size: 11px; color: #333;">${r.name}</td>
                        <td style="padding: 8px; text-align: center; font-size: 11px; color: #666;">${unlockTypeMap[r.type] || r.type}</td>
                        <td style="padding: 8px; text-align: center;">
                          <span style="padding: 2px 8px; border-radius: 3px; font-size: 10px; font-weight: bold; background: ${r.status === 'unlocked' ? '#e8f5e9' : '#ffebee'}; color: ${r.status === 'unlocked' ? '#2e7d32' : '#c62828'};">${r.status === 'unlocked' ? '已解锁' : '已锁定'}</span>
                        </td>
                        <td style="padding: 8px; text-align: right; font-size: 11px; color: #333;">${r.responseTime}ms</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              ` : ''}
            `
            break
        }

        html += '</div></div>'
      }

      html += `
          <div style="margin-top: 30px; padding-top: 15px; border-top: 1px solid #e0e0e0; text-align: center; color: #999; font-size: 10px;">
            <p style="margin: 0;">本报告由 NetDiag 网络诊断工具生成 | ${testDate.toLocaleString('zh-CN')}</p>
            <p style="margin: 5px 0 0 0;">报告编号: ${item.id}</p>
          </div>
        </div>
      `

      div.innerHTML = html
      return div
    }

    const contentElement = createContentElement()
    document.body.appendChild(contentElement)

    try {
      const canvas = await html2canvas.default(contentElement, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      })

      const imgData = canvas.toDataURL('image/png')
      const imgWidth = pageWidth - 2 * margin
      const imgHeight = (canvas.height * imgWidth) / canvas.width

      let heightLeft = imgHeight
      let position = margin

      pdf.addImage(imgData, 'PNG', margin, position, imgWidth, imgHeight)
      heightLeft -= pageHeight - 2 * margin

      while (heightLeft > 0) {
        position = heightLeft - imgHeight + margin
        pdf.addPage()
        pdf.addImage(imgData, 'PNG', margin, position, imgWidth, imgHeight)
        heightLeft -= pageHeight - 2 * margin
      }

      pdf.save(`netdiag_report_${new Date(item.timestamp).toISOString().replace(/[:.]/g, '-')}.pdf`)
    } finally {
      document.body.removeChild(contentElement)
    }
  }

  loadHistory()

  return {
    history,
    addHistory,
    addFullTestHistory,
    clearHistory,
    deleteHistoryItem,
    getHistoryByType,
    exportHistory,
    exportHistoryItemToPDF
  }
}
