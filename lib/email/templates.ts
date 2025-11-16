/**
 * Email Templates
 * 
 * This module contains all email templates used in the application.
 * Templates are separated from the email sending logic for better maintainability.
 */

export interface OrderNotificationTemplateData {
  orderId: number
  merchantName: string
  merchantEmail: string
  productName: string
  quantity: number
  totalPrice: number
  orderDate: string
}

/**
 * Generates HTML email template for order notifications
 */
export function getOrderNotificationHTML(data: OrderNotificationTemplateData): string {
  const { orderId, merchantName, merchantEmail, productName, quantity, totalPrice, orderDate } = data

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>New Order Received - Order #${orderId}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333333;
      background-color: #f4f4f4;
      padding: 20px;
    }
    .email-container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }
    .email-header {
      background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%);
      color: #ffffff;
      padding: 30px 20px;
      text-align: center;
    }
    .email-header h1 {
      font-size: 24px;
      font-weight: 600;
      margin: 0;
    }
    .email-body {
      padding: 30px 20px;
      background-color: #f9fafb;
    }
    .intro-text {
      font-size: 16px;
      color: #374151;
      margin-bottom: 20px;
    }
    .order-card {
      background-color: #ffffff;
      border-radius: 8px;
      padding: 20px;
      margin: 20px 0;
      border: 1px solid #e5e7eb;
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 0;
      border-bottom: 1px solid #e5e7eb;
    }
    .detail-row:last-of-type {
      border-bottom: none;
    }
    .detail-label {
      font-weight: 600;
      color: #6b7280;
      font-size: 14px;
    }
    .detail-value {
      color: #111827;
      font-size: 14px;
      font-weight: 500;
      text-align: right;
    }
    .order-id {
      font-size: 18px;
      font-weight: 700;
      color: #4F46E5;
    }
    .total-row {
      margin-top: 16px;
      padding-top: 16px;
      border-top: 2px solid #4F46E5;
    }
    .total-label {
      font-size: 16px;
      font-weight: 600;
      color: #374151;
    }
    .total-value {
      font-size: 20px;
      font-weight: 700;
      color: #4F46E5;
    }
    .footer-text {
      margin-top: 24px;
      font-size: 14px;
      color: #6b7280;
      line-height: 1.6;
    }
    .cta-button {
      display: inline-block;
      margin-top: 20px;
      padding: 12px 24px;
      background-color: #4F46E5;
      color: #ffffff;
      text-decoration: none;
      border-radius: 6px;
      font-weight: 600;
      font-size: 14px;
    }
    .email-footer {
      background-color: #f9fafb;
      padding: 20px;
      text-align: center;
      border-top: 1px solid #e5e7eb;
      font-size: 12px;
      color: #9ca3af;
    }
    @media only screen and (max-width: 600px) {
      body {
        padding: 10px;
      }
      .email-header {
        padding: 20px 15px;
      }
      .email-header h1 {
        font-size: 20px;
      }
      .email-body {
        padding: 20px 15px;
      }
      .detail-row {
        flex-direction: column;
        align-items: flex-start;
        gap: 4px;
      }
      .detail-value {
        text-align: left;
      }
    }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="email-header">
      <h1>📦 New Order Received</h1>
    </div>
    <div class="email-body">
      <p class="intro-text">
        You have received a new physical item order that requires your attention.
      </p>
      
      <div class="order-card">
        <div class="detail-row">
          <span class="detail-label">Order ID</span>
          <span class="detail-value order-id">#${orderId}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Merchant Name</span>
          <span class="detail-value">${escapeHtml(merchantName)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Merchant Email</span>
          <span class="detail-value">${escapeHtml(merchantEmail)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Product</span>
          <span class="detail-value">${escapeHtml(productName)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Quantity</span>
          <span class="detail-value">${quantity}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Order Date</span>
          <span class="detail-value">${escapeHtml(orderDate)}</span>
        </div>
        <div class="detail-row total-row">
          <span class="total-label">Total Amount</span>
          <span class="total-value">$${formatCurrency(totalPrice)}</span>
        </div>
      </div>
      
      <p class="footer-text">
        Please review and process this order in the Super Admin dashboard.
      </p>
      
      <a href="${getDashboardUrl()}" class="cta-button">View Order in Dashboard</a>
    </div>
    <div class="email-footer">
      <p>This is an automated notification. Please do not reply to this email.</p>
    </div>
  </div>
</body>
</html>
  `.trim()
}

/**
 * Generates plain text email template for order notifications
 */
export function getOrderNotificationText(data: OrderNotificationTemplateData): string {
  const { orderId, merchantName, merchantEmail, productName, quantity, totalPrice, orderDate } = data

  return `
New Order Received - Order #${orderId}

You have received a new physical item order that requires your attention.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ORDER DETAILS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Order ID:        #${orderId}
Merchant Name:   ${merchantName}
Merchant Email:  ${merchantEmail}
Product:         ${productName}
Quantity:        ${quantity}
Order Date:      ${orderDate}
Total Amount:    $${formatCurrency(totalPrice)}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Please review and process this order in the Super Admin dashboard.

${getDashboardUrl()}

This is an automated notification. Please do not reply to this email.
  `.trim()
}

/**
 * Helper function to escape HTML special characters
 */
function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  }
  return text.replace(/[&<>"']/g, (m) => map[m])
}

/**
 * Helper function to format currency
 */
function formatCurrency(amount: number): string {
  return amount.toFixed(2)
}

/**
 * Helper function to get dashboard URL
 * Uses environment variables for production, falls back to localhost for development
 */
function getDashboardUrl(): string {
  // Try multiple possible environment variable names
  // Note: This runs server-side, so window is not available
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXT_PUBLIC_BASE_URL ||
    process.env.APP_URL ||
    process.env.BASE_URL ||
    'http://localhost:3000' // Fallback for development
  
  return `${baseUrl}/superadmin/orders`
}

/**
 * Gift Card Email Template Data
 */
export interface GiftCardEmailTemplateData {
  recipientName: string
  giftCardName: string
  amount: number
  cardNumber: string | null
  pin: string | null
  expirationDate: string | null
  merchantName: string
}

/**
 * Generates HTML email template for gift cards
 */
export function getGiftCardEmailTemplate(data: GiftCardEmailTemplateData): string {
  const { recipientName, giftCardName, amount, cardNumber, pin, expirationDate, merchantName } = data

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>You've Received a Gift Card!</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      line-height: 1.6;
      color: #333;
      background-color: #f4f4f4;
      padding: 20px;
    }
    .email-container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }
    .email-header {
      background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%);
      color: #ffffff;
      padding: 30px 20px;
      text-align: center;
    }
    .email-header h1 {
      font-size: 24px;
      font-weight: 600;
      margin: 0;
    }
    .email-body {
      padding: 30px 20px;
    }
    .gift-card-info {
      background-color: #f9fafb;
      border-radius: 8px;
      padding: 20px;
      margin: 20px 0;
      border: 2px dashed #e5e7eb;
    }
    .gift-card-details {
      background-color: #ffffff;
      border-radius: 8px;
      padding: 20px;
      margin: 20px 0;
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      padding: 12px 0;
      border-bottom: 1px solid #e5e7eb;
    }
    .detail-row:last-child {
      border-bottom: none;
    }
    .detail-label {
      font-weight: 600;
      color: #6b7280;
    }
    .detail-value {
      color: #111827;
      font-weight: 500;
      font-family: monospace;
    }
    .footer {
      text-align: center;
      padding: 20px;
      color: #6b7280;
      font-size: 14px;
    }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="email-header">
      <h1>🎁 You've Received a Gift Card!</h1>
    </div>
    <div class="email-body">
      <p>Hi ${recipientName},</p>
      <p>Great news! You've received a <strong>$${amount.toFixed(2)} ${giftCardName}</strong> gift card from ${merchantName}.</p>
      
      <div class="gift-card-details">
        <h2 style="margin-bottom: 15px; color: #111827;">Gift Card Details</h2>
        ${cardNumber ? `<div class="detail-row">
          <span class="detail-label">Card Number:</span>
          <span class="detail-value">${cardNumber}</span>
        </div>` : ''}
        ${pin ? `<div class="detail-row">
          <span class="detail-label">PIN:</span>
          <span class="detail-value">${pin}</span>
        </div>` : ''}
        ${expirationDate ? `<div class="detail-row">
          <span class="detail-label">Expiration Date:</span>
          <span class="detail-value">${expirationDate}</span>
        </div>` : ''}
        <div class="detail-row">
          <span class="detail-label">Amount:</span>
          <span class="detail-value">$${amount.toFixed(2)}</span>
        </div>
      </div>
      
      <p style="margin-top: 20px;">Enjoy your gift card!</p>
    </div>
    <div class="footer">
      <p>This gift card was sent to you by ${merchantName}</p>
    </div>
  </div>
</body>
</html>
  `
}

/**
 * Topup Email Template Data
 */
export interface TopupEmailTemplateData {
  recipientEmail: string
  mobileNumber: string
  operatorName: string
  countryCode?: string
  amount: number
  transactionId?: string
  transactionDate?: string
  productName?: string
}

/**
 * Generates HTML email template for mobile topups
 */
export function getTopupEmailTemplate(data: TopupEmailTemplateData): string {
  const { mobileNumber, operatorName, countryCode, amount, transactionId, transactionDate, productName } = data

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Mobile Topup Receipt</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      line-height: 1.6;
      color: #333;
      background-color: #f4f4f4;
      padding: 20px;
    }
    .email-container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }
    .email-header {
      background: linear-gradient(135deg, #10B981 0%, #059669 100%);
      color: #ffffff;
      padding: 30px 20px;
      text-align: center;
    }
    .email-header h1 {
      font-size: 24px;
      font-weight: 600;
      margin: 0;
    }
    .email-body {
      padding: 30px 20px;
    }
    .topup-details {
      background-color: #f9fafb;
      border-radius: 8px;
      padding: 20px;
      margin: 20px 0;
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      padding: 12px 0;
      border-bottom: 1px solid #e5e7eb;
    }
    .detail-row:last-child {
      border-bottom: none;
    }
    .detail-label {
      font-weight: 600;
      color: #6b7280;
    }
    .detail-value {
      color: #111827;
      font-weight: 500;
    }
    .footer {
      text-align: center;
      padding: 20px;
      color: #6b7280;
      font-size: 14px;
    }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="email-header">
      <h1>📱 Mobile Topup Successful!</h1>
    </div>
    <div class="email-body">
      <p>Your mobile topup has been processed successfully.</p>
      
      <div class="topup-details">
        <h2 style="margin-bottom: 15px; color: #111827;">Topup Details</h2>
        <div class="detail-row">
          <span class="detail-label">Mobile Number:</span>
          <span class="detail-value">${countryCode ? `${countryCode} ` : ''}${mobileNumber}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Operator:</span>
          <span class="detail-value">${operatorName || productName || 'N/A'}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Amount:</span>
          <span class="detail-value">$${amount.toFixed(2)}</span>
        </div>
        ${transactionId ? `<div class="detail-row">
          <span class="detail-label">Transaction ID:</span>
          <span class="detail-value">${transactionId}</span>
        </div>` : ''}
        ${transactionDate ? `<div class="detail-row">
          <span class="detail-label">Date:</span>
          <span class="detail-value">${transactionDate}</span>
        </div>` : ''}
      </div>
      
      <p style="margin-top: 20px;">Your mobile account has been credited successfully.</p>
    </div>
    <div class="footer">
      <p>Thank you for using our service!</p>
    </div>
  </div>
</body>
</html>
  `
}

/**
 * Welcome Email Template Data
 */
export interface WelcomeEmailTemplateData {
  merchantName: string
  merchantEmail: string
}

/**
 * Generates HTML email template for merchant welcome emails
 */
export function getWelcomeEmailTemplate(data: WelcomeEmailTemplateData): string {
  const { merchantName, merchantEmail } = data

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to Tillmate Marketplace!</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      line-height: 1.6;
      color: #333;
      background-color: #f4f4f4;
      padding: 20px;
    }
    .email-container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }
    .email-header {
      background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%);
      color: #ffffff;
      padding: 30px 20px;
      text-align: center;
    }
    .email-header h1 {
      font-size: 24px;
      font-weight: 600;
      margin: 0;
    }
    .email-body {
      padding: 30px 20px;
    }
    .welcome-section {
      background-color: #f9fafb;
      border-radius: 8px;
      padding: 20px;
      margin: 20px 0;
    }
    .footer {
      text-align: center;
      padding: 20px;
      color: #6b7280;
      font-size: 14px;
    }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="email-header">
      <h1>Welcome to Tillmate Marketplace!</h1>
    </div>
    <div class="email-body">
      <p>Hi ${merchantName},</p>
      <p>Welcome to Tillmate Marketplace! We're excited to have you on board.</p>
      
      <div class="welcome-section">
        <h2 style="margin-bottom: 15px; color: #111827;">Getting Started</h2>
        <p>Your account has been successfully created with the email: <strong>${merchantEmail}</strong></p>
        <p style="margin-top: 15px;">You can now:</p>
        <ul style="margin-left: 20px; margin-top: 10px;">
          <li>Browse and purchase digital gift cards</li>
          <li>Send mobile topups</li>
          <li>Order physical products</li>
          <li>Manage your wallet and transactions</li>
        </ul>
      </div>
      
      <p style="margin-top: 20px;">If you have any questions, please don't hesitate to reach out to our support team.</p>
      <p style="margin-top: 10px;">Best regards,<br>The Tillmate Marketplace Team</p>
    </div>
    <div class="footer">
      <p>Thank you for joining us!</p>
    </div>
  </div>
</body>
</html>
  `
}

