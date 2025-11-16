/**
 * Email Client
 * 
 * Core email sending functionality using nodemailer.
 * This module handles the actual SMTP connection and email delivery.
 */

import nodemailer, { Transporter } from 'nodemailer'
import { getSMTPConfig } from '../smtp-config'
import { EmailOptions, EmailResult, SMTPConfig } from './types'

let transporterCache: Transporter | null = null

/**
 * Creates and caches a nodemailer transporter instance
 */
async function getTransporter(): Promise<Transporter> {
  if (transporterCache) {
    return transporterCache
  }

  const config = await getSMTPConfig()
  
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465, // true for 465, false for other ports
    auth: {
      user: config.user,
      pass: config.password,
    },
    // Additional options for better reliability
    pool: true, // Use connection pooling
    maxConnections: 5,
    maxMessages: 100,
    rateDelta: 1000,
    rateLimit: 5,
  })

  // Verify connection
  try {
    await transporter.verify()
    console.log('SMTP connection verified successfully')
  } catch (error) {
    console.error('SMTP connection verification failed:', error)
    throw new Error(`SMTP connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }

  transporterCache = transporter
  return transporter
}

/**
 * Clears the transporter cache (useful for testing or config changes)
 */
export function clearTransporterCache(): void {
  transporterCache = null
}

/**
 * Formats recipients for nodemailer
 */
function formatRecipients(
  recipients: string | string[] | { email: string; name?: string }[]
): string | { address: string; name: string }[] {
  if (typeof recipients === 'string') {
    return recipients
  }

  if (Array.isArray(recipients)) {
    // Check if it's an array of EmailRecipient objects
    if (recipients.length > 0 && typeof recipients[0] === 'object' && 'email' in recipients[0]) {
      return recipients.map((r) => {
        const recipient = r as { email: string; name?: string }
        return {
          address: recipient.email,
          name: recipient.name || '',
        }
      })
    }
    // Otherwise, it's an array of strings
    return recipients.join(', ')
  }

  return recipients
}

/**
 * Sends an email using the configured SMTP settings
 */
export async function sendEmail(options: EmailOptions): Promise<EmailResult> {
  try {
    const transporter = await getTransporter()
    const config = await getSMTPConfig()

    const mailOptions = {
      from: `"${config.fromName}" <${config.from}>`,
      to: formatRecipients(options.to),
      subject: options.subject,
      html: options.html,
      text: options.text || stripHtml(options.html),
      ...(options.cc && { cc: formatRecipients(options.cc) }),
      ...(options.bcc && { bcc: formatRecipients(options.bcc) }),
      ...(options.replyTo && { replyTo: options.replyTo }),
      ...(options.attachments && { attachments: options.attachments }),
    }

    const info = await transporter.sendMail(mailOptions)

    console.log(`Email sent successfully: ${info.messageId}`, {
      to: options.to,
      subject: options.subject,
    })

    return {
      success: true,
      messageId: info.messageId,
    }
  } catch (error: any) {
    const errorMessage = error?.message || 'Unknown error occurred'
    console.error('Error sending email:', {
      error: errorMessage,
      to: options.to,
      subject: options.subject,
      stack: error?.stack,
    })

    return {
      success: false,
      error: errorMessage,
    }
  }
}

/**
 * Sends an email and throws an error if it fails
 * Use this when you want email failures to propagate up
 */
export async function sendEmailOrThrow(options: EmailOptions): Promise<EmailResult> {
  const result = await sendEmail(options)
  
  if (!result.success) {
    throw new Error(`Failed to send email: ${result.error}`)
  }

  return result
}

/**
 * Helper function to strip HTML tags for plain text fallback
 */
function stripHtml(html: string): string {
  return html
    .replace(/<style[^>]*>.*?<\/style>/gi, '') // Remove style tags
    .replace(/<script[^>]*>.*?<\/script>/gi, '') // Remove script tags
    .replace(/<[^>]+>/g, '') // Remove all HTML tags
    .replace(/&nbsp;/g, ' ') // Replace &nbsp; with space
    .replace(/&amp;/g, '&') // Replace &amp; with &
    .replace(/&lt;/g, '<') // Replace &lt; with <
    .replace(/&gt;/g, '>') // Replace &gt; with >
    .replace(/&quot;/g, '"') // Replace &quot; with "
    .replace(/&#039;/g, "'") // Replace &#039; with '
    .replace(/\s+/g, ' ') // Collapse multiple spaces
    .trim()
}

