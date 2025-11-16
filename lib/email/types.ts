/**
 * Email Types
 * 
 * Type definitions for email-related functionality
 */

export interface EmailRecipient {
  email: string
  name?: string
}

export interface EmailOptions {
  to: string | string[] | EmailRecipient[]
  subject: string
  html: string
  text?: string
  cc?: string | string[]
  bcc?: string | string[]
  replyTo?: string
  attachments?: EmailAttachment[]
}

export interface EmailAttachment {
  filename: string
  content?: string | Buffer
  path?: string
  contentType?: string
}

export interface EmailResult {
  success: boolean
  messageId?: string
  error?: string
}

export interface SMTPConfig {
  host: string
  port: number
  user: string
  password: string
  from: string
  fromName: string
  secure?: boolean
  requireTLS?: boolean
}

