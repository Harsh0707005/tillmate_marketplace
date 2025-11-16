/**
 * Email Module
 * 
 * Main entry point for email functionality.
 * Exports all email-related functions and types.
 */

// Core email sending
export { sendEmail, sendEmailOrThrow, clearTransporterCache } from './client'

// Email templates
export {
  getOrderNotificationHTML,
  getOrderNotificationText,
  getGiftCardEmailTemplate,
  getTopupEmailTemplate,
  getWelcomeEmailTemplate,
  type OrderNotificationTemplateData,
  type GiftCardEmailTemplateData,
  type TopupEmailTemplateData,
  type WelcomeEmailTemplateData,
} from './templates'

// Types
export type {
  EmailOptions,
  EmailResult,
  EmailRecipient,
  EmailAttachment,
  SMTPConfig,
} from './types'

// High-level email functions
export { sendOrderNotificationEmail } from './notifications'

