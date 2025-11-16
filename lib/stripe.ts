import { loadStripe, Stripe } from '@stripe/stripe-js';
import { getStripeConfig } from './stripe-config';

let stripePromise: Promise<Stripe | null>;
let cachedPublishableKey: string | null = null;

// Server-side: Get Stripe instance using database config
export const getStripe = async () => {
  try {
    const config = await getStripeConfig();
    
    // Only recreate promise if key changed
    if (!stripePromise || cachedPublishableKey !== config.publishableKey) {
      cachedPublishableKey = config.publishableKey;
      stripePromise = loadStripe(config.publishableKey);
    }
    return stripePromise;
  } catch (error) {
    console.error('Error getting Stripe config:', error);
    throw new Error('Stripe configuration is not set up. Please contact the administrator.');
  }
};

// Client-side: Get Stripe instance by fetching publishable key from API
export const getStripeClient = async () => {
  try {
    const res = await fetch('/api/stripe/publishable-key');
    if (!res.ok) {
      throw new Error('Failed to fetch Stripe publishable key');
    }
    const data = await res.json();
    const publishableKey = data.publishableKey;
    
    if (!publishableKey) {
      throw new Error('Stripe publishable key not available');
    }
    
    // Only recreate promise if key changed
    if (!stripePromise || cachedPublishableKey !== publishableKey) {
      cachedPublishableKey = publishableKey;
      stripePromise = loadStripe(publishableKey);
  }
  return stripePromise;
  } catch (error) {
    console.error('Error getting Stripe client:', error);
    throw new Error('Stripe configuration is not set up. Please contact the administrator.');
  }
};

export const getStripeServer = async () => {
  try {
    const config = await getStripeConfig();
    const stripe = require('stripe')(config.secretKey);
    return stripe;
  } catch (error) {
    console.error('Error getting Stripe config:', error);
    throw new Error('Stripe configuration is not set up. Please contact the administrator.');
  }
};

export const getStripeWebhookSecret = async () => {
  try {
    const config = await getStripeConfig();
    return config.webhookSecret;
  } catch (error) {
    console.error('Error getting Stripe config:', error);
    throw new Error('Stripe configuration is not set up. Please contact the administrator.');
  }
};
