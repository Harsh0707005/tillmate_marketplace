import { prisma } from './prisma'

export interface PPNConfig {
  environment: 'development' | 'production'
  username: string
  password: string
  baseUrl: string
}

const DEVELOPMENT_URL = 'https://sandbox.valuetopup.com'
const PRODUCTION_URL = 'https://valuetopup.com'

export async function getPPNConfig(): Promise<PPNConfig> {
  try {
    const [environmentSetting, usernameSetting, passwordSetting] = await Promise.all([
      prisma.setting.findUnique({ where: { key: 'ppn_environment' } }),
      prisma.setting.findUnique({ where: { key: 'ppn_username' } }),
      prisma.setting.findUnique({ where: { key: 'ppn_password' } }),
    ])

    // Check if database settings exist - required, no fallback
    if (!usernameSetting?.value || !passwordSetting?.value) {
      throw new Error('PPN configuration is not set up. Please contact the administrator.')
    }

    // Use database settings exclusively
    const environment = (environmentSetting?.value || 'development') as 'development' | 'production'
    const username = usernameSetting.value
    const password = passwordSetting.value
    const baseUrl = environment === 'production' ? PRODUCTION_URL : DEVELOPMENT_URL

    return {
      environment,
      username,
      password,
      baseUrl,
    }
  } catch (error) {
    console.error('Error fetching PPN config:', error)
    // Re-throw the error - no fallback
    throw error
  }
}

export function getAuthHeader(username: string, password: string): string {
  if (!username || !password) {
    throw new Error('Missing PPN API credentials')
  }
  const token = Buffer.from(`${username}:${password}`).toString('base64')
  return `Basic ${token}`
}

