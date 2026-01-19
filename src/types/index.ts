export interface LatencyResult {
  url: string
  name: string
  latency: number
  success: boolean
  timestamp: number
}

export interface SpeedTestResult {
  downloadSpeed: number
  uploadSpeed: number
  downloadProgress: number
  uploadProgress: number
  status: 'idle' | 'searching' | 'downloading' | 'uploading' | 'completed' | 'error'
  currentServer: string
}

export interface SiteCheckResult {
  name: string
  url: string
  status: 'pending' | 'success' | 'error'
  responseTime: number
  statusCode: number
}

export interface CdnCheckResult {
  name: string
  url: string
  latency: number
  status: 'pending' | 'success' | 'error'
}

export interface TestHistory {
  id: string
  type: 'latency' | 'speed' | 'site' | 'cdn' | 'unlock' | 'full'
  timestamp: number
  result: any
}

export interface UnlockTestResult {
  name: string
  url: string
  type: 'streaming' | 'music' | 'ai' | 'social' | 'gaming'
  status: 'unlocked' | 'locked'
  region?: string
  responseTime: number
  timestamp: number
}
