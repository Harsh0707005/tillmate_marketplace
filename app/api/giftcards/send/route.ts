import { NextResponse } from 'next/server'
import { getMerchantFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { placeGiftCardOrder, fetchGiftCardByTransactionId } from '@/lib/valuetopup'
import { sendEmail, getGiftCardEmailTemplate } from '@/lib/email'

export async function POST(request: Request) {
  try {
    const merchant = await getMerchantFromRequest()
    
    if (!merchant) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { skuId, skuName, amount, recipientName, recipientEmail } = await request.json()

    // Validate inputs
    if (!skuId || !amount || !recipientName || !recipientEmail) {
      return NextResponse.json(
        { error: 'Missing required fields' },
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

    // Deduct from wallet and create transaction in a transaction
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
          type: 'GIFT_CARD',
          direction: 'DEBIT',
          status: 'PENDING',
          amount,
          productId: skuId,
          productName: skuName || `Gift Card ${skuId}`,
          productCategory: 'Gift Card',
          recipientEmail: recipientEmail,
          recipientName: recipientName,
        },
      })

      return { updatedMerchant, transaction }
    })

    // Call Gift Card API
    try {
      const correlationId = `GC-${result.transaction.id}-${Date.now()}`
      
      let orderRes
      try {
        orderRes = await placeGiftCardOrder({
        skuId,
        amount,
        correlationId,
        transactionCurrencyCode: 'USD',
        recipient: recipientEmail,
          firstName: recipientName.split(' ')[0] || recipientName,
          lastName: recipientName.split(' ').slice(1).join(' ') || '',
        })
      } catch (ppnError: any) {
        // Check if it's a PPN config error
        if (ppnError.message && ppnError.message.includes('PPN configuration')) {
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
        // Re-throw if it's a different error
        throw ppnError
      }

      console.log('Gift card order placed:', orderRes)

      // Try to fetch gift card details if transactionId is available
      let giftCardDetails: any = null
      const txId = orderRes?.payLoad?.transactionId
      if (txId) {
        try {
          const fetchRes = await fetchGiftCardByTransactionId(txId)
          giftCardDetails = fetchRes?.payLoad || orderRes?.payLoad
        } catch (e) {
          console.warn('Failed to fetch gift card details, using order response:', e)
          giftCardDetails = orderRes?.payLoad
        }
      } else {
        giftCardDetails = orderRes?.payLoad
      }

      // Update transaction with success status and external transaction ID
      await (prisma as any).transaction.update({
        where: { id: result.transaction.id },
        data: {
          status: 'SUCCESS',
          correlationId: correlationId,
          externalTransactionId: txId?.toString() || null,
          metadata: {
            orderResponse: orderRes,
            giftCardDetails: giftCardDetails,
          },
        },
      })

      // Extract gift card information
      const giftCardDetail = giftCardDetails?.giftCardDetail || giftCardDetails || {}
      const cardNumber = giftCardDetail.cardNumber || null
      const pin = giftCardDetail.pin || (giftCardDetails?.pins?.[0]?.pinNumber || null)
      const expirationDate = giftCardDetail.expirationDate || null

      // Send email to recipient with gift card details
      try {
        const emailHtml = getGiftCardEmailTemplate({
          recipientName: recipientName,
          giftCardName: skuName || `Gift Card ${skuId}`,
          amount: amount,
          cardNumber: cardNumber,
          pin: pin,
          expirationDate: expirationDate,
          merchantName: merchantData.name,
        })

        await sendEmail({
          to: recipientEmail,
          subject: `🎁 You've Received a $${amount.toFixed(2)} ${skuName} Gift Card!`,
          html: emailHtml,
        })

        console.log('Gift card email sent successfully to:', recipientEmail)
      } catch (emailError: any) {
        // Log email error but don't fail the request
        console.error('Failed to send gift card email:', emailError)
        // Continue with the response even if email fails
      }

      return NextResponse.json({
        success: true,
        message: 'Gift card sent successfully',
        transaction: {
          id: result.transaction.id,
          amount: result.transaction.amount,
          recipient: recipientEmail,
        },
        newWalletBalance: result.updatedMerchant.wallet,
        orderResponse: orderRes,
      })
    } catch (orderError: any) {
      // If gift card API fails, we need to refund the wallet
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
          notes: orderError.message || 'Gift card order failed',
          metadata: {
            error: orderError.message || 'Unknown error',
          },
        },
      })

      console.error('Gift card order failed:', orderError)
      return NextResponse.json(
        { error: 'Failed to send gift card. Wallet refunded.' },
        { status: 500 }
      )
    }
  } catch (error: any) {
    console.error('Send gift card error:', error)
    return NextResponse.json(
      { error: 'Failed to send gift card' },
      { status: 500 }
    )
  }
}
