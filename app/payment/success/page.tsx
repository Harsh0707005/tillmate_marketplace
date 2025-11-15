'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

type OrderView = {
  status: 'pending' | 'ordering' | 'succeeded' | 'failed' | 'not_found'
  amount?: string | number
  currency?: string
  productName?: string | null
  cardNumber?: string | null
  pin?: string | null
  expirationDate?: string | null
  certificateLink?: string | null
}

export default function PaymentSuccess() {
  const searchParams = useSearchParams();
  const [paymentStatus, setPaymentStatus] = useState<'success' | 'processing' | 'failed' | null>(null);
  const [message, setMessage] = useState('Processing your payment...');
  const [order, setOrder] = useState<OrderView | null>(null)
  const [isPolling, setIsPolling] = useState(false)

  useEffect(() => {
    const paymentIntent = searchParams.get('payment_intent');
    const paymentIntentClientSecret = searchParams.get('payment_intent_client_secret');
    const redirectStatus = searchParams.get('redirect_status');

    if (redirectStatus === 'succeeded') {
      setPaymentStatus('success');
      setMessage('Payment successful! Your gift card will be delivered shortly.');
    } else if (redirectStatus === 'processing') {
      setPaymentStatus('processing');
      setMessage('Your payment is processing. We\'ll update you when it\'s complete.');
    } else if (redirectStatus === 'failed') {
      setPaymentStatus('failed');
      setMessage('Payment failed. Please try again or contact support.');
    } else if (paymentIntent && paymentIntentClientSecret) {
      // If we have the payment intent, we can check its status
      // In a real app, you might want to verify this with your backend
      setPaymentStatus('success');
      setMessage('Payment successful! Your gift card will be delivered shortly.');
    } else {
      // Default to success for now, but you might want to handle this differently
      setPaymentStatus('success');
      setMessage('Payment successful! Your gift card will be delivered shortly.');
    }
  }, [searchParams]);

  useEffect(() => {
    const pi = searchParams.get('payment_intent');
    if (!pi) return;
    let stop = false;
    setIsPolling(true)

    const poll = async () => {
      try {
        const res = await fetch(`/api/orders?payment_intent=${encodeURIComponent(pi)}`, { cache: 'no-store' })
        if (res.status === 404) {
          if (!stop) setOrder({ status: 'pending' } as any)
          return;
        }
        const data = await res.json()
        if (!stop) setOrder(data)
        if (data.status === 'succeeded') {
          setPaymentStatus('success')
          setMessage('Payment successful! Your gift card is ready.')
          setIsPolling(false)
          return true
        }
        if (data.status === 'failed') {
          setPaymentStatus('failed')
          setMessage('Payment failed during fulfillment.')
          setIsPolling(false)
          return true
        }
      } catch (e) {
        // ignore and keep polling
      }
      return false
    }

    const interval = setInterval(async () => {
      const done = await poll()
      if (done) clearInterval(interval)
    }, 2000)
    // initial
    poll()
    return () => { stop = true; clearInterval(interval) }
  }, [searchParams])

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
  <div className="max-w-xl w-full bg-white p-8 rounded-lg shadow-md text-center">
        {paymentStatus === 'success' && (
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100">
            <svg className="h-8 w-8 text-green-600" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.707a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 10-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          </div>
        )}
        {paymentStatus === 'failed' && (
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-red-100">
            <svg className="h-8 w-8 text-red-600" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
          </div>
        )}
        
        <h2 className="mt-4 text-2xl font-bold text-gray-900">
          {paymentStatus === 'success' ? 'Payment Successful!' : 
           paymentStatus === 'failed' ? 'Payment Failed' : 'Processing Payment...'}
        </h2>
        
        <p className="mt-2 text-gray-600">{message}</p>

        {/* Order details */}
        {order && (
          <div className="mt-6 text-left">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 border rounded-lg bg-gray-50">
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Product</h3>
                <p className="text-gray-900">{order.productName || 'Gift Card'}</p>
                <p className="text-gray-600 mt-1">Amount: {order.amount} {order.currency}</p>
                <p className="text-xs text-gray-500 mt-2">Status: {order.status}</p>
              </div>
              <div className="p-4 border rounded-lg bg-gray-50">
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Card Details</h3>
                <div className="space-y-2">
                  <div>
                    <span className="block text-xs text-gray-500">Card Number</span>
                    <span className="font-mono text-gray-900 text-sm">{order.cardNumber || '—'}</span>
                  </div>
                  <div>
                    <span className="block text-xs text-gray-500">PIN</span>
                    <span className="font-mono text-gray-900 text-sm">{order.pin || '—'}</span>
                  </div>
                  <div>
                    <span className="block text-xs text-gray-500">Expiration</span>
                    <span className="font-mono text-gray-900 text-sm">{order.expirationDate || '—'}</span>
                  </div>
                  {order.certificateLink && (
                    <a className="text-indigo-600 text-sm underline" href={order.certificateLink} target="_blank" rel="noreferrer">View Certificate</a>
                  )}
                </div>
              </div>
            </div>
            {isPolling && (
              <p className="mt-3 text-xs text-gray-500">Waiting for your gift card to be issued...</p>
            )}
          </div>
        )}
        
        <div className="mt-6 space-x-3">
          <Link
            href="/digital"
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Back to Digital Gift Cards
          </Link>
          {paymentStatus === 'failed' && (
            <button
              onClick={() => window.history.back()}
              className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Try Again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
