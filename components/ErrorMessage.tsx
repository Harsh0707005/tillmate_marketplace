"use client"

interface ErrorMessageProps {
  message: string
  onRetry?: () => void
  className?: string
}

export default function ErrorMessage({
  message,
  onRetry,
  className = '',
}: ErrorMessageProps) {
  const isUnavailable = message.includes('cannot display') || 
                       message.includes('cannot process') || 
                       message.includes('try again later')

  return (
    <div className={`text-center py-10 ${className}`}>
      <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-md p-8">
        <svg
          className="mx-auto h-16 w-16 text-gray-400 mb-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
          />
        </svg>
        <p className={`text-lg ${isUnavailable ? 'text-gray-700' : 'text-red-600'} mb-4`}>
          {message}
        </p>
        {!isUnavailable && onRetry && (
          <button
            onClick={onRetry}
            className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
          >
            Retry
          </button>
        )}
      </div>
    </div>
  )
}

