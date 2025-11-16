import { prisma } from './prisma'

export interface StripeConfig {
  environment: 'development' | 'production'
  publishableKey: string
  secretKey: string
  webhookSecret: string
}

export async function getStripeConfig(): Promise<StripeConfig> {
  try {
    const [environmentSetting, publishableKeyDev, secretKeyDev, webhookSecretDev, publishableKeyProd, secretKeyProd, webhookSecretProd] = await Promise.all([
      prisma.setting.findUnique({ where: { key: 'stripe_environment' } }),
      prisma.setting.findUnique({ where: { key: 'stripe_publishable_key_dev' } }),
      prisma.setting.findUnique({ where: { key: 'stripe_secret_key_dev' } }),
      prisma.setting.findUnique({ where: { key: 'stripe_webhook_secret_dev' } }),
      prisma.setting.findUnique({ where: { key: 'stripe_publishable_key_prod' } }),
      prisma.setting.findUnique({ where: { key: 'stripe_secret_key_prod' } }),
      prisma.setting.findUnique({ where: { key: 'stripe_webhook_secret_prod' } }),
    ])

    const environment = (environmentSetting?.value || 'development') as 'development' | 'production'
    const isProd = environment === 'production'

    const publishableKey = isProd ? publishableKeyProd?.value : publishableKeyDev?.value
    const secretKey = isProd ? secretKeyProd?.value : secretKeyDev?.value
    const webhookSecret = isProd ? webhookSecretProd?.value : webhookSecretDev?.value

    // Check if database settings exist - required, no fallback
    if (!publishableKey || !secretKey || !webhookSecret) {
      throw new Error('Stripe configuration is not set up. Please contact the administrator.')
    }

    return {
      environment,
      publishableKey,
      secretKey,
      webhookSecret,
    }
  } catch (error) {
    console.error('Error fetching Stripe config:', error)
    // Re-throw the error - no fallback
    throw error
  }
}

