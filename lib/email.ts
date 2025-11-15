import nodemailer from 'nodemailer'

// Email configuration from environment variables
const emailConfig = {
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER, // Your email address
    pass: process.env.SMTP_APP_PASSWORD, // App password (not regular password)
  },
  from: process.env.SMTP_FROM || process.env.SMTP_USER, // From email address
  fromName: process.env.SMTP_FROM_NAME || 'Tillmate Marketplace',
}

// Create reusable transporter
let transporter: nodemailer.Transporter | null = null

function getTransporter() {
  if (!transporter) {
    if (!emailConfig.auth.user || !emailConfig.auth.pass) {
      throw new Error('SMTP_USER and SMTP_APP_PASSWORD must be set in environment variables')
    }

    transporter = nodemailer.createTransport({
      host: emailConfig.host,
      port: emailConfig.port,
      secure: emailConfig.secure,
      auth: {
        user: emailConfig.auth.user,
        pass: emailConfig.auth.pass,
      },
    })
  }
  return transporter
}

// Verify email configuration
export async function verifyEmailConfig() {
  try {
    const transport = getTransporter()
    await transport.verify()
    console.log('Email server is ready to send messages')
    return true
  } catch (error) {
    console.error('Email configuration error:', error)
    return false
  }
}

// Send email function
export async function sendEmail(options: {
  to: string | string[]
  subject: string
  html: string
  text?: string
}) {
  try {
    const transport = getTransporter()
    
    const mailOptions = {
      from: `"${emailConfig.fromName}" <${emailConfig.from}>`,
      to: Array.isArray(options.to) ? options.to.join(', ') : options.to,
      subject: options.subject,
      html: options.html,
      text: options.text || options.html.replace(/<[^>]*>/g, ''), // Strip HTML for text version
    }

    const info = await transport.sendMail(mailOptions)
    console.log('Email sent:', info.messageId)
    return { success: true, messageId: info.messageId }
  } catch (error: any) {
    console.error('Error sending email:', error)
    throw new Error(`Failed to send email: ${error.message}`)
  }
}

// Email templates

export function getGiftCardEmailTemplate(data: {
  recipientName: string
  giftCardName: string
  amount: number
  cardNumber?: string
  pin?: string
  expirationDate?: string
  merchantName?: string
}) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your Gift Card</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
    <h1 style="color: white; margin: 0; font-size: 28px;">🎁 You've Received a Gift Card!</h1>
  </div>
  
  <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0; border-top: none;">
    <p style="font-size: 16px; margin-bottom: 20px;">Hi ${data.recipientName},</p>
    
    <p style="font-size: 16px; margin-bottom: 20px;">
      ${data.merchantName ? `${data.merchantName} has` : 'You have'} received a <strong>$${data.amount.toFixed(2)}</strong> gift card for <strong>${data.giftCardName}</strong>!
    </p>
    
    ${data.cardNumber || data.pin ? `
    <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border: 2px solid #667eea;">
      <h2 style="color: #667eea; margin-top: 0; font-size: 20px;">Gift Card Details</h2>
      ${data.cardNumber ? `
      <p style="margin: 10px 0;">
        <strong>Card Number:</strong><br>
        <span style="font-family: monospace; font-size: 18px; letter-spacing: 2px; color: #333;">${data.cardNumber}</span>
      </p>
      ` : ''}
      ${data.pin ? `
      <p style="margin: 10px 0;">
        <strong>PIN:</strong><br>
        <span style="font-family: monospace; font-size: 18px; letter-spacing: 2px; color: #333;">${data.pin}</span>
      </p>
      ` : ''}
      ${data.expirationDate ? `
      <p style="margin: 10px 0;">
        <strong>Expiration Date:</strong> ${data.expirationDate}
      </p>
      ` : ''}
    </div>
    ` : `
    <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border: 2px solid #667eea;">
      <p style="text-align: center; font-size: 18px; margin: 0;">
        Your gift card details will be available shortly. Please check your account or contact support if you have any questions.
      </p>
    </div>
    `}
    
    <p style="font-size: 14px; color: #666; margin-top: 30px;">
      Thank you for using Tillmate Marketplace!<br>
      If you have any questions, please contact our support team.
    </p>
  </div>
  
  <div style="text-align: center; margin-top: 20px; color: #999; font-size: 12px;">
    <p>This is an automated message from Tillmate Marketplace. Please do not reply to this email.</p>
  </div>
</body>
</html>
  `.trim()
}

export function getWelcomeEmailTemplate(data: {
  name: string
  email: string
}) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to Tillmate Marketplace</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
    <h1 style="color: white; margin: 0; font-size: 28px;">Welcome to Tillmate Marketplace!</h1>
  </div>
  
  <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0; border-top: none;">
    <p style="font-size: 16px; margin-bottom: 20px;">Hi ${data.name},</p>
    
    <p style="font-size: 16px; margin-bottom: 20px;">
      Thank you for joining Tillmate Marketplace! We're excited to have you on board.
    </p>
    
    <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border: 2px solid #667eea;">
      <h2 style="color: #667eea; margin-top: 0; font-size: 20px;">Get Started</h2>
      <ul style="margin: 10px 0; padding-left: 20px;">
        <li>Top up your wallet to start sending gift cards</li>
        <li>Browse our collection of digital gift cards</li>
        <li>Send gift cards to anyone, anywhere</li>
        <li>Track your transaction history</li>
      </ul>
    </div>
    
    <p style="font-size: 14px; color: #666; margin-top: 30px;">
      If you have any questions, please don't hesitate to contact our support team.
    </p>
    
    <p style="font-size: 16px; margin-top: 30px;">
      Best regards,<br>
      The Tillmate Marketplace Team
    </p>
  </div>
  
  <div style="text-align: center; margin-top: 20px; color: #999; font-size: 12px;">
    <p>This is an automated message from Tillmate Marketplace. Please do not reply to this email.</p>
  </div>
</body>
</html>
  `.trim()
}

export function getTopupEmailTemplate(data: {
  recipientEmail: string
  mobileNumber: string
  operatorName?: string
  countryCode?: string
  amount: number
  transactionId?: string
  transactionDate?: string
  productName?: string
}) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your Mobile Topup Receipt</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
    <h1 style="color: white; margin: 0; font-size: 24px;">Mobile Topup Confirmation</h1>
  </div>
  
  <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0; border-top: none;">
    <p style="font-size: 16px; margin-bottom: 20px;">
      Hello,
    </p>

    <p style="font-size: 16px; margin-bottom: 20px;">
      Your mobile topup has been processed successfully.
    </p>

    <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border: 2px solid #667eea;">
      <h2 style="color: #667eea; margin-top: 0; font-size: 18px;">Topup Details</h2>
      <p style="margin: 8px 0;">
        <strong>Mobile Number:</strong><br>
        ${data.mobileNumber}
      </p>
      ${data.operatorName || data.countryCode ? `
      <p style="margin: 8px 0;">
        <strong>Operator:</strong><br>
        ${data.operatorName || ''} ${data.countryCode ? `(${data.countryCode})` : ''}
      </p>
      ` : ''}
      ${data.productName ? `
      <p style="margin: 8px 0;">
        <strong>Product:</strong><br>
        ${data.productName}
      </p>
      ` : ''}
      <p style="margin: 8px 0;">
        <strong>Amount:</strong><br>
        $${data.amount.toFixed(2)}
      </p>
      ${data.transactionId ? `
      <p style="margin: 8px 0;">
        <strong>Transaction ID:</strong><br>
        ${data.transactionId}
      </p>
      ` : ''}
      ${data.transactionDate ? `
      <p style="margin: 8px 0;">
        <strong>Transaction Date:</strong><br>
        ${new Date(data.transactionDate).toLocaleString()}
      </p>
      ` : ''}
    </div>

    <p style="font-size: 14px; color: #666; margin-top: 30px;">
      Thank you for using Tillmate Marketplace for your mobile topup.<br>
      If you have any questions, please contact our support team.
    </p>
  </div>
  
  <div style="text-align: center; margin-top: 20px; color: #999; font-size: 12px;">
    <p>This is an automated message from Tillmate Marketplace. Please do not reply to this email.</p>
  </div>
</body>
</html>
  `.trim()
}

