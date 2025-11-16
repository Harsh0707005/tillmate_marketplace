"use client"

import React, { useState, useEffect } from 'react';
import { GiftCard } from '../lib/types/giftcard';
import { Elements, useStripe, useElements, PaymentElement } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { getStripeClient } from '@/lib/stripe';

// Stripe Elements Wrapper
const CheckoutForm = ({
  amount,
  onSuccess,
  onError,
  card,
  onClose,
  clientSecret
}: {

  amount: number;
  onSuccess: () => void;
  onError: (message: string) => void;
  card: GiftCard;
  onClose: () => void;
  clientSecret: string;
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!stripe || !elements) {
      setMessage('Payment system is not ready. Please try again.');
      return;
    }

    setIsProcessing(true);
    setMessage(null);

    try {
      const result = await stripe.confirmPayment({
        elements,
        confirmParams: {
          // PaymentElement is initialized with clientSecret; just provide return URL
          return_url: `${window.location.origin}/payment/success`,
        },
        redirect: 'if_required',
      });

      const { error, paymentIntent } = result as any;
      if (error) throw error;

      if (paymentIntent && paymentIntent.status === 'succeeded') {
        // Payment succeeded - handle gracefully without page reload
        setPaymentStatus('success')
        // Trigger wallet balance refresh in header
        window.dispatchEvent(new CustomEvent('refreshWalletBalance'))
        onSuccess()
        return;
      } else {
        setMessage('Payment is being processed...');
      }
    } catch (err: any) {
      console.error('Payment error:', err);
      const errorMessage = err.message || 'An error occurred during payment';
      setMessage(errorMessage);
      onError(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <PaymentElement />
      </div>
      
      {message && (
        <div className="text-red-500 text-sm">{message}</div>
      )}
      
      <div className="flex justify-end space-x-3 pt-4">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
          disabled={isProcessing}
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
          disabled={!stripe || isProcessing}
        >
          {isProcessing ? 'Processing...' : `Pay $${amount.toFixed(2)}`}
        </button>
      </div>
    </form>
  );
};

// Main BuyModal Component
export default function BuyModal({ 
  card, 
  isOpen, 
  onClose 
}: { 
  card: GiftCard | null; 
  isOpen: boolean; 
  onClose: () => void 
}) {
  const [amount, setAmount] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');

  if (!isOpen || !card) return null;

  const minAmount = card?.min?.faceValue ?? 0;
  const maxAmount = card?.max?.faceValue ?? minAmount;
  const isFixed = minAmount === maxAmount;
  const amountValue = parseFloat(amount) || 0;

  // Initialize amount for fixed-price cards when card changes
  useEffect(() => {
    if (card && isFixed) {
      setAmount(card.min.faceValue.toString());
    }
  }, [card, isFixed]);

  const handleAmountChange = (value: string) => {
    setAmount(value);
    setError('');

    if (!value) {
      setError('Amount is required');
      return;
    }

    const numValue = parseFloat(value);

    if (isNaN(numValue)) {
      setError('Please enter a valid number');
      return;
    }

    if (!card.allowDecimal && !Number.isInteger(numValue)) {
      setError('Decimal values are not allowed');
      return;
    }

    if (numValue < card.min.faceValue) {
      setError(`Minimum amount is $${card.min.faceValue.toFixed(2)}`);
      return;
    }

    if (numValue > card.max.faceValue) {
      setError(`Maximum amount is $${card.max.faceValue.toFixed(2)}`);
      return;
    }
  };

  const [stripePromise, setStripePromise] = useState<Promise<any> | null>(null)

  useEffect(() => {
    getStripeClient().then(setStripePromise).catch(console.error)
  }, [])
  
  useEffect(() => {
    if (!card) return;
    // Only create a PaymentIntent when there's a valid, positive amount and no validation error
    if (amountValue <= 0 || !!error) {
      setClientSecret(null);
      return;
    }

    let aborted = false;
    const createPaymentIntent = async () => {
      try {
        const response = await fetch('/api/payment/create-payment-intent', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            // Send amount in dollars; server will convert to smallest unit
            amount: amountValue,
            currency: 'usd',
            metadata: {
              giftCardSkuId: card.skuId,
              giftCardSkuName: card.skuName,
            },
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || 'Failed to create payment intent');
        }

        const data = await response.json();
        if (!data.clientSecret) {
          throw new Error('No client secret received from server');
        }
        if (!aborted) setClientSecret(data.clientSecret);
      } catch (err: any) {
        if (aborted) return;
        console.error('Error creating payment intent:', err);
        setError(err.message || 'Failed to initialize payment');
      }
    };

    createPaymentIntent();
    return () => { aborted = true; };
  }, [amountValue, error, card?.skuId, card?.skuName, card]);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 transition-opacity" aria-hidden="true">
          <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
        </div>

        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
        
        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
          <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
            <div className="sm:flex sm:items-start">
              <div className="mt-3 text-center sm:mt-0 sm:text-left w-full">
                <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                  Purchase {card.skuName} Gift Card
                </h3>
                
                {paymentStatus === 'success' ? (
                  <div className="text-green-600 mb-4 text-center">
                    <svg
                      className="h-12 w-12 text-green-600 mx-auto mb-2"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.707a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 10-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <p className="font-semibold">Payment successful!</p>
                    <p className="text-sm text-gray-600 mt-1">
                      Your gift card will be delivered shortly.
                    </p>
                    <button
                      onClick={onClose}
                      className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-md text-sm font-medium hover:bg-indigo-700"
                    >
                      Close
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="mb-4">
                      <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">
                        Amount (${minAmount.toFixed(2)} - ${maxAmount.toFixed(2)})
                      </label>
                      <input
                        type="number"
                        id="amount"
                        min={minAmount}
                        max={maxAmount}
                        step={card.allowDecimal ? '0.01' : '1'}
                        value={amount}
                        onChange={(e) => !isFixed && handleAmountChange(e.target.value)}
                        className={`w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
                          isFixed ? 'bg-gray-100 cursor-not-allowed' : ''
                        }`}
                        readOnly={isFixed}
                        aria-readonly={isFixed}
                        aria-label={isFixed ? `Fixed amount: $${amount}` : 'Enter amount'}
                      />
                      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
                    </div>

                    {amountValue > 0 && !error && clientSecret && (
                      <div className="mt-4">
                          <Elements 
                            key={clientSecret}
                            stripe={stripePromise}
                            options={{
                              // Provide the clientSecret so PaymentElement knows the intent
                              clientSecret,
                              appearance: { theme: 'stripe' },
                            }}
                          >
                          <CheckoutForm 
                            amount={amountValue} 
                            onSuccess={() => {}}
                            onError={(message) => setError(message)}
                            card={card}
                            onClose={onClose}
                            clientSecret={clientSecret}
                          />
                        </Elements>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
          
          <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
            <button
              type="button"
              onClick={onClose}
              className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-indigo-600 text-base font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:ml-3 sm:w-auto sm:text-sm"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
