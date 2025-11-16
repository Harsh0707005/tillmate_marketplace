"use client"

interface UnavailableMessageProps {
  title: string
  message: string
  subtitle?: string
  icon?: 'phone' | 'box' | 'card' | 'default'
  className?: string
}

const iconPaths = {
  phone: "M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z",
  box: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4",
  card: "M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z",
  default: "M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z",
}

export default function UnavailableMessage({
  title,
  message,
  subtitle,
  icon = 'default',
  className = '',
}: UnavailableMessageProps) {
  return (
    <div className={`max-w-2xl mx-auto text-center py-16 ${className}`}>
      <div className="bg-white rounded-lg shadow-md p-8">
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
            d={iconPaths[icon]}
          />
        </svg>
        <h2 className="text-3xl font-bold text-gray-900 mb-4">
          {title}
        </h2>
        <p className="text-lg text-gray-600 mb-6">
          {message}
        </p>
        {subtitle && (
          <p className="text-sm text-gray-500">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  )
}

