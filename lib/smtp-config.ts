import { prisma } from './prisma'

export interface SMTPConfig {
  host: string
  port: number
  user: string
  password: string
  from: string
  fromName: string
}

export async function getSMTPConfig(): Promise<SMTPConfig> {
  try {
    const [hostSetting, portSetting, userSetting, passwordSetting, fromSetting, fromNameSetting] = await Promise.all([
      prisma.setting.findUnique({ where: { key: 'smtp_host' } }),
      prisma.setting.findUnique({ where: { key: 'smtp_port' } }),
      prisma.setting.findUnique({ where: { key: 'smtp_user' } }),
      prisma.setting.findUnique({ where: { key: 'smtp_password' } }),
      prisma.setting.findUnique({ where: { key: 'smtp_from' } }),
      prisma.setting.findUnique({ where: { key: 'smtp_from_name' } }),
    ])

    if (!hostSetting?.value || !portSetting?.value || !userSetting?.value || !passwordSetting?.value || !fromSetting?.value || !fromNameSetting?.value) {
      throw new Error('SMTP configuration is not set up. Please contact the administrator.')
    }

    return {
      host: hostSetting.value,
      port: parseInt(portSetting.value),
      user: userSetting.value,
      password: passwordSetting.value,
      from: fromSetting.value,
      fromName: fromNameSetting.value,
    }
  } catch (error) {
    console.error('Error fetching SMTP config:', error)
    throw error
  }
}

