import { NextResponse } from 'next/server'
import { getSuperAdminFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const [environmentSetting, publishableKeyDev, secretKeyDev, webhookSecretDev, publishableKeyProd, secretKeyProd, webhookSecretProd] = await Promise.all([
      prisma.setting.findUnique({ where: { key: 'stripe_environment' } }),
      prisma.setting.findUnique({ where: { key: 'stripe_publishable_key_dev' } }),
      prisma.setting.findUnique({ where: { key: 'stripe_secret_key_dev' } }),
      prisma.setting.findUnique({ where: { key: 'stripe_webhook_secret_dev' } }),
      prisma.setting.findUnique({ where: { key: 'stripe_publishable_key_prod' } }),
      prisma.setting.findUnique({ where: { key: 'stripe_secret_key_prod' } }),
      prisma.setting.findUnique({ where: { key: 'stripe_webhook_secret_prod' } }),
    ])

    const environment = environmentSetting?.value || 'development'

    return NextResponse.json({
      environment,
      dev: {
        publishableKey: publishableKeyDev?.value || '',
        secretKey: secretKeyDev?.value || '',
        webhookSecret: webhookSecretDev?.value || '',
        hasSecretKey: !!secretKeyDev?.value,
        hasWebhookSecret: !!webhookSecretDev?.value,
      },
      prod: {
        publishableKey: publishableKeyProd?.value || '',
        secretKey: secretKeyProd?.value || '',
        webhookSecret: webhookSecretProd?.value || '',
        hasSecretKey: !!secretKeyProd?.value,
        hasWebhookSecret: !!webhookSecretProd?.value,
      },
    })
  } catch (error: any) {
    console.error('Error fetching Stripe config:', error)
    return NextResponse.json(
      { error: 'Failed to fetch Stripe configuration' },
      { status: 500 }
    )
  }
}

export async function PUT(request: Request) {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { environment, dev, prod } = await request.json()

    if (!environment || !['development', 'production'].includes(environment)) {
      return NextResponse.json(
        { error: 'Environment must be either "development" or "production"' },
        { status: 400 }
      )
    }

    // Validate dev keys if provided
    if (dev) {
      if (dev.publishableKey && !dev.publishableKey.startsWith('pk_')) {
        return NextResponse.json(
          { error: 'Invalid development publishable key format. Should start with pk_' },
          { status: 400 }
        )
      }
      if (dev.secretKey && !dev.secretKey.startsWith('sk_')) {
        return NextResponse.json(
          { error: 'Invalid development secret key format. Should start with sk_' },
          { status: 400 }
        )
      }
      if (dev.webhookSecret && !dev.webhookSecret.startsWith('whsec_')) {
        return NextResponse.json(
          { error: 'Invalid development webhook secret format. Should start with whsec_' },
          { status: 400 }
        )
      }
    }

    // Validate prod keys if provided
    if (prod) {
      if (prod.publishableKey && !prod.publishableKey.startsWith('pk_')) {
        return NextResponse.json(
          { error: 'Invalid production publishable key format. Should start with pk_' },
          { status: 400 }
        )
      }
      if (prod.secretKey && !prod.secretKey.startsWith('sk_')) {
        return NextResponse.json(
          { error: 'Invalid production secret key format. Should start with sk_' },
          { status: 400 }
        )
      }
      if (prod.webhookSecret && !prod.webhookSecret.startsWith('whsec_')) {
        return NextResponse.json(
          { error: 'Invalid production webhook secret format. Should start with whsec_' },
          { status: 400 }
        )
      }
    }

    // Update environment
    await prisma.setting.upsert({
      where: { key: 'stripe_environment' },
      update: { value: environment },
      create: {
        key: 'stripe_environment',
        value: environment,
        description: 'Stripe environment (development or production)',
      },
    })

    // Update dev keys
    if (dev) {
      const devUpdates = []
      if (dev.publishableKey) {
        devUpdates.push(
          prisma.setting.upsert({
            where: { key: 'stripe_publishable_key_dev' },
            update: { value: dev.publishableKey },
            create: {
              key: 'stripe_publishable_key_dev',
              value: dev.publishableKey,
              description: 'Stripe Development Publishable Key',
            },
          })
        )
      }
      if (dev.secretKey) {
        devUpdates.push(
          prisma.setting.upsert({
            where: { key: 'stripe_secret_key_dev' },
            update: { value: dev.secretKey },
            create: {
              key: 'stripe_secret_key_dev',
              value: dev.secretKey,
              description: 'Stripe Development Secret Key',
            },
          })
        )
      }
      if (dev.webhookSecret) {
        devUpdates.push(
          prisma.setting.upsert({
            where: { key: 'stripe_webhook_secret_dev' },
            update: { value: dev.webhookSecret },
            create: {
              key: 'stripe_webhook_secret_dev',
              value: dev.webhookSecret,
              description: 'Stripe Development Webhook Secret',
            },
          })
        )
      }
      if (devUpdates.length > 0) {
        await Promise.all(devUpdates)
      }
    }

    // Update prod keys
    if (prod) {
      const prodUpdates = []
      if (prod.publishableKey) {
        prodUpdates.push(
          prisma.setting.upsert({
            where: { key: 'stripe_publishable_key_prod' },
            update: { value: prod.publishableKey },
            create: {
              key: 'stripe_publishable_key_prod',
              value: prod.publishableKey,
              description: 'Stripe Production Publishable Key',
            },
          })
        )
      }
      if (prod.secretKey) {
        prodUpdates.push(
          prisma.setting.upsert({
            where: { key: 'stripe_secret_key_prod' },
            update: { value: prod.secretKey },
            create: {
              key: 'stripe_secret_key_prod',
              value: prod.secretKey,
              description: 'Stripe Production Secret Key',
            },
          })
        )
      }
      if (prod.webhookSecret) {
        prodUpdates.push(
          prisma.setting.upsert({
            where: { key: 'stripe_webhook_secret_prod' },
            update: { value: prod.webhookSecret },
            create: {
              key: 'stripe_webhook_secret_prod',
              value: prod.webhookSecret,
              description: 'Stripe Production Webhook Secret',
            },
          })
        )
      }
      if (prodUpdates.length > 0) {
        await Promise.all(prodUpdates)
      }
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error updating Stripe config:', error)
    return NextResponse.json(
      { error: 'Failed to update Stripe configuration' },
      { status: 500 }
    )
  }
}

