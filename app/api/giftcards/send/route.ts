import { NextResponse } from 'next/server'
import { getMerchantFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { placeGiftCardOrder } from '@/lib/valuetopup'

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
          giftCardId: skuId,
          giftCardName: skuName || `Gift Card ${skuId}`,
          amount,
          type: 'Send',
          recipient: recipientEmail,
        },
      })

      return { updatedMerchant, transaction }
    })

    // Call PPN Gift Card API
    try {
      const correlationId = `send-${result.transaction.id}-${Date.now()}`
      
      const orderRes = await placeGiftCardOrder({
        skuId,
        amount,
        correlationId,
        transactionCurrencyCode: 'USD',
        recipient: recipientEmail,
        firstName: recipientName.split(' ')[0] || recipientName,
        lastName: recipientName.split(' ').slice(1).join(' ') || '',
      })

      console.log('Gift card order placed:', orderRes)

      // Here you could send an email to the recipient with the gift card details
      // using the orderRes data which contains giftCardDetail with cardNumber, pin, etc.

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

      // Delete the transaction
      await (prisma as any).transaction.delete({
        where: { id: result.transaction.id },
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
