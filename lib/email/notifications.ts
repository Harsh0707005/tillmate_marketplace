/**
 * Email Notifications
 * 
 * High-level functions for sending specific types of notifications.
 * These functions use the templates and email client internally.
 */

import { sendEmail } from './client'
import { getOrderNotificationHTML, getOrderNotificationText, OrderNotificationTemplateData } from './templates'

/**
 * Sends an order notification email to super admins
 */
export async function sendOrderNotificationEmail(
  data: OrderNotificationTemplateData,
  recipients: string[]
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  if (!recipients || recipients.length === 0) {
    return {
      success: false,
      error: 'No recipients provided',
    }
  }

  const subject = `New Order Received - Order #${data.orderId}`

  const result = await sendEmail({
    to: recipients,
    subject,
    html: getOrderNotificationHTML(data),
    text: getOrderNotificationText(data),
  })

  return result
}

