import { getSMTPConfig } from './smtp-config'
import nodemailer from 'nodemailer'

export async function sendEmail({
  to,
  subject,
  html,
  text,
}: {
  to: string | string[]
  subject: string
  html: string
  text?: string
}) {
  try {
    const config = await getSMTPConfig()
    
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.port === 465, // true for 465, false for other ports
      auth: {
        user: config.user,
        pass: config.password,
      },
    })

    const recipients = Array.isArray(to) ? to.join(', ') : to

    const info = await transporter.sendMail({
      from: `"${config.fromName}" <${config.from}>`,
      to: recipients,
      subject,
      text: text || html.replace(/<[^>]*>/g, ''), // Strip HTML for text version
      html,
    })

    console.log('Email sent:', info.messageId)
    return { success: true, messageId: info.messageId }
  } catch (error: any) {
    console.error('Error sending email:', error)
    throw new Error(`Failed to send email: ${error.message}`)
  }
}

export async function sendOrderNotificationEmail({
  orderId,
  merchantName,
  merchantEmail,
  productName,
  quantity,
  totalPrice,
  orderDate,
  superAdminEmails,
}: {
  orderId: number
  merchantName: string
  merchantEmail: string
  productName: string
  quantity: number
  totalPrice: number
  orderDate: string
  superAdminEmails: string[]
}) {
  const subject = `New Order Received - Order #${orderId}`
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #4F46E5; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
        .content { background-color: #f9fafb; padding: 20px; border-radius: 0 0 8px 8px; }
        .order-details { background-color: white; padding: 15px; border-radius: 8px; margin: 15px 0; }
        .detail-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb; }
        .detail-row:last-child { border-bottom: none; }
        .label { font-weight: 600; color: #6b7280; }
        .value { color: #111827; }
        .total { font-size: 18px; font-weight: bold; color: #4F46E5; margin-top: 10px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1 style="margin: 0;">New Order Received</h1>
        </div>
        <div class="content">
          <p>You have received a new physical item order:</p>
          
          <div class="order-details">
            <div class="detail-row">
              <span class="label">Order ID:</span>
              <span class="value">#${orderId}</span>
            </div>
            <div class="detail-row">
              <span class="label">Merchant:</span>
              <span class="value">${merchantName}</span>
            </div>
            <div class="detail-row">
              <span class="label">Merchant Email:</span>
              <span class="value">${merchantEmail}</span>
            </div>
            <div class="detail-row">
              <span class="label">Product:</span>
              <span class="value">${productName}</span>
            </div>
            <div class="detail-row">
              <span class="label">Quantity:</span>
              <span class="value">${quantity}</span>
            </div>
            <div class="detail-row">
              <span class="label">Order Date:</span>
              <span class="value">${orderDate}</span>
            </div>
            <div class="total">
              Total Amount: $${totalPrice.toFixed(2)}
            </div>
          </div>
          
          <p style="margin-top: 20px; color: #6b7280; font-size: 14px;">
            Please review and process this order in the Super Admin dashboard.
          </p>
        </div>
      </div>
    </body>
    </html>
  `

  const text = `
New Order Received - Order #${orderId}

You have received a new physical item order:

Order ID: #${orderId}
Merchant: ${merchantName}
Merchant Email: ${merchantEmail}
Product: ${productName}
Quantity: ${quantity}
Order Date: ${orderDate}
Total Amount: $${totalPrice.toFixed(2)}

Please review and process this order in the Super Admin dashboard.
  `

  return sendEmail({
    to: superAdminEmails,
    subject,
    html,
    text,
  })
}
