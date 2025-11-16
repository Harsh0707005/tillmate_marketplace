import { NextResponse } from 'next/server'
import { getMerchantFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { sendEmail, getTopupEmailTemplate } from '@/lib/email'
import { getPPNConfig, getAuthHeader } from '@/lib/ppn-config'

export async function POST(request: Request) {
  try {
    const merchant = await getMerchantFromRequest()

    if (!merchant) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { skuId, amount, mobile, productId, productName, email, countryCode } = await request.json()

    // Validate inputs
    if (!skuId || !amount || !mobile || !email) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Basic email validation
    if (typeof email !== 'string' || !email.includes('@')) {
      return NextResponse.json(
        { error: 'A valid email address is required' },
        { status: 400 }
      )
    }

    if (typeof amount !== 'number' || amount <= 0) {
      return NextResponse.json(
        { error: 'Invalid amount' },
        { status: 400 }
      )
    }

    // Get merchant with current wallet balance
    const merchantData = await (prisma as any).merchant.findUnique({
      where: { id: merchant.merchantId },
    })

    if (!merchantData) {
      return NextResponse.json(
        { error: 'Merchant not found' },
        { status: 404 }
      )
    }

    // Check wallet balance
    if (merchantData.wallet < amount) {
      return NextResponse.json(
        { error: 'Insufficient wallet balance' },
        { status: 400 }
      )
    }

    // Deduct from wallet and create transaction
    const result = await (prisma as any).$transaction(async (tx: any) => {
      // Deduct wallet
      const updatedMerchant = await tx.merchant.update({
        where: { id: merchant.merchantId },
        data: {
          wallet: {
            decrement: amount,
          },
        },
      })

      // Create transaction record
      const transaction = await tx.transaction.create({
        data: {
          merchantId: merchant.merchantId,
          type: 'MOBILE_TOPUP',
          direction: 'DEBIT',
          status: 'PENDING',
          amount,
          productId: skuId,
          productName: productName || `Topup ${skuId}`,
          productCategory: 'Mobile Topup',
          recipientPhone: mobile,
          countryCode: countryCode || null,
        },
      })

      return { updatedMerchant, transaction }
    })

    // Call Topup API
    try {
      const correlationId = `TOP-${result.transaction.id}-${Date.now()}`
      let config
      try {
        config = await getPPNConfig()
      } catch (ppnError: any) {
        // Refund wallet if PPN config is missing
        await (prisma as any).merchant.update({
          where: { id: merchant.merchantId },
          data: {
            wallet: {
              increment: amount,
            },
          },
        })

        await (prisma as any).transaction.update({
          where: { id: result.transaction.id },
          data: {
            status: 'FAILED',
            notes: 'Service temporarily unavailable',
            metadata: {
              error: 'PPN configuration not set up',
            },
          },
        })

        return NextResponse.json(
          { error: 'We cannot process this at the moment, please try again later.' },
          { status: 503 }
        )
      }

      const topupRes = await fetch(`${config.baseUrl}/api/v2/transaction/topup`, {
        method: 'POST',
        headers: {
          Authorization: getAuthHeader(config.username, config.password),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          skuId,
          amount,
          mobile,
          correlationId,
          senderMobile: '',
          boostPin: '',
          numberOfPlanMonths: 0,
          transactionCurrencyCode: 'USD',
          additionalInfos: [],
        }),
      })

      if (!topupRes.ok) {
        const text = await topupRes.text()
        throw new Error(`Topup API failed: ${topupRes.status} ${text}`)
      }

      const topupData = await topupRes.json()

      // Treat non-000 response codes as failures even if HTTP status is 200
      if (topupData?.responseCode !== '000') {
        console.error('Topup failed with provider error:', topupData)

        // Refund wallet and rollback transaction
        await (prisma as any).merchant.update({
          where: { id: merchant.merchantId },
          data: {
            wallet: {
              increment: amount,
            },
          },
        })

        // Update transaction status to FAILED
        await (prisma as any).transaction.update({
          where: { id: result.transaction.id },
          data: {
            status: 'FAILED',
            notes: topupData.responseMessage || 'Topup failed due to invalid mobile number or amount.',
            metadata: {
              topupResponse: topupData,
              error: topupData.responseMessage || 'Unknown error',
            },
          },
        })

        return NextResponse.json(
          {
            error:
              topupData.responseMessage ||
              'Topup failed due to invalid mobile number or amount.',
            topupResponse: topupData,
          },
          { status: 400 }
        )
      }

      console.log('Topup successful:', topupData)

      // Update transaction with success status and external transaction ID
      const payload = topupData?.payLoad || {}
      await (prisma as any).transaction.update({
        where: { id: result.transaction.id },
        data: {
          status: 'SUCCESS',
          correlationId: correlationId,
          externalTransactionId: payload.transactionId?.toString() || null,
          metadata: {
            topupResponse: topupData,
            topupDetail: payload.topupDetail || {},
            product: payload.product || {},
          },
        },
      })

      // Attempt to send confirmation email (non-blocking for main success path)
      try {
        const detail = payload.topupDetail || {}
        const product = payload.product || {}

        const emailHtml = getTopupEmailTemplate({
          recipientEmail: email,
          mobileNumber: detail.mobileNumber || mobile,
          operatorName: detail.operatorName || product.productName || productName,
          countryCode: detail.countryCode,
          amount: payload.invoiceAmount ?? payload.faceValue ?? amount,
          transactionId: payload.transactionId,
          transactionDate: payload.transactionDate,
          productName: product.productName || productName,
        })

        await sendEmail({
          to: email,
          subject: 'Your mobile topup receipt',
          html: emailHtml,
        })
      } catch (emailError: any) {
        console.error('Failed to send topup confirmation email:', emailError)
        // Do not fail the transaction if email fails
      }

      return NextResponse.json({
        success: true,
        message: 'Topup sent successfully',
        transaction: {
          id: result.transaction.id,
          amount: result.transaction.amount,
          recipient: mobile,
        },
        newWalletBalance: result.updatedMerchant.wallet,
        topupResponse: topupData,
      })
    } catch (topupError: any) {
      // If topup API fails, refund the wallet
      await (prisma as any).merchant.update({
        where: { id: merchant.merchantId },
        data: {
          wallet: {
            increment: amount,
          },
        },
      })

      // Update transaction status to FAILED
      await (prisma as any).transaction.update({
        where: { id: result.transaction.id },
        data: {
          status: 'FAILED',
          notes: topupError.message || 'Topup failed',
          metadata: {
            error: topupError.message || 'Unknown error',
          },
        },
      })

      console.error('Topup failed:', topupError)
      return NextResponse.json(
        { error: 'Failed to send topup. Wallet refunded.' },
        { status: 500 }
      )
    }
  } catch (error: any) {
    console.error('Send topup error:', error)
    return NextResponse.json(
      { error: 'Failed to send topup' },
      { status: 500 }
    )
  }
}

