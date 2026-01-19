export async function getWebRTCInfo(): Promise<{ ip: string; region: string }> {
  return new Promise((resolve, reject) => {
    const rtc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    })
    
    rtc.onicecandidate = (event) => {
      if (event.candidate) {
        const candidate = event.candidate.candidate
        const ipMatch = candidate.match(/(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})/)
        if (ipMatch && ipMatch[1]) {
          rtc.close()
          resolve({
            ip: ipMatch[1],
            region: 'Unknown'
          })
        }
      }
    }
    
    rtc.onicegatheringstatechange = () => {
      if (rtc.iceGatheringState === 'complete') {
        rtc.close()
        reject(new Error('Failed to get IP via WebRTC'))
      }
    }
    
    rtc.createDataChannel('')
    rtc.createOffer().then(offer => rtc.setLocalDescription(offer))
    
    setTimeout(() => {
      rtc.close()
      reject(new Error('WebRTC timeout'))
    }, 5000)
  })
}

export async function getIpInfo(): Promise<{ ip: string; country: string; region: string; city: string }> {
  try {
    const response = await fetch('https://ipapi.co/json/')
    if (!response.ok) throw new Error('Failed to fetch IP info')
    const data = await response.json()
    return {
      ip: data.ip || '',
      country: data.country_name || '',
      region: data.region || '',
      city: data.city || ''
    }
  } catch (error) {
    return {
      ip: '',
      country: '',
      region: '',
      city: ''
    }
  }
}

export async function getNetflixRegion(): Promise<{ region: string; unlocked: boolean }> {
  try {
    const response = await fetch('https://netflix.com/title/80018499', {
      method: 'GET',
      redirect: 'follow'
    })
    const text = await response.text()
    
    if (text.includes('Netflix is not available in your region') || text.includes('Sorry, Netflix is not available')) {
      return { region: '', unlocked: false }
    }
    
    const regionMatch = text.match(/"isDefault":\s*true|"country":"([A-Z]{2})"/i)
    const region = regionMatch ? regionMatch[1] || 'US' : 'US'
    
    return { region, unlocked: true }
  } catch (error) {
    return { region: '', unlocked: false }
  }
}

export async function getYouTubeRegion(): Promise<{ region: string; unlocked: boolean }> {
  try {
    const response = await fetch('https://www.youtube.com/')
    const text = await response.text()
    
    if (text.includes('YouTube is not available in your country')) {
      return { region: '', unlocked: false }
    }
    
    const regionMatch = text.match(/"gl":"([A-Z]{2})"/i)
    const region = regionMatch && regionMatch[1] ? regionMatch[1] : 'US'

    return { region, unlocked: true }
  } catch (error) {
    return { region: '', unlocked: false }
  }
}

export async function checkStreamingUnlock(service: string): Promise<{ unlocked: boolean; region: string; latency: number }> {
  const start = performance.now()
  
  try {
    let result: { region: string; unlocked: boolean }
    
    switch (service) {
      case 'Netflix':
        result = await getNetflixRegion()
        break
      case 'YouTube':
        result = await getYouTubeRegion()
        break
      default:
        result = { region: '', unlocked: false }
    }
    
    const latency = Math.round(performance.now() - start)
    return {
      unlocked: result.unlocked,
      region: result.region,
      latency
    }
  } catch (error) {
    const latency = Math.round(performance.now() - start)
    return {
      unlocked: false,
      region: '',
      latency
    }
  }
}
