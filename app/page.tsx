import Link from 'next/link'

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="container max-w-4xl px-4">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold mb-4 text-gray-900">Tillmate Marketplace</h1>
          <p className="text-xl text-gray-600 mb-8">Send digital gift cards to anyone, anywhere</p>
        </div>

        {/* Main Actions */}
        <div className="grid md:grid-cols-2 gap-6 mb-12">
          {/* User Section */}
          <div className="bg-white rounded-xl shadow-lg p-8 hover:shadow-xl transition-shadow">
            <div className="mb-4">
              <svg className="w-12 h-12 text-indigo-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
              </svg>
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">Browse Gift Cards</h2>
              <p className="text-gray-600 mb-6">Explore our collection of digital gift cards</p>
            </div>
            <Link 
              href="/digital" 
              className="block w-full px-6 py-3 bg-indigo-600 text-white text-center rounded-lg hover:bg-indigo-700 transition-colors font-medium"
            >
              View Gift Cards
            </Link>
          </div>

          {/* Merchant Section */}
          <div className="bg-white rounded-xl shadow-lg p-8 hover:shadow-xl transition-shadow border-2 border-indigo-100">
            <div className="mb-4">
              <svg className="w-12 h-12 text-indigo-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">Merchant Dashboard</h2>
              <p className="text-gray-600 mb-6">Manage wallet and send gift cards</p>
            </div>
            <div className="space-y-3">
              <Link 
                href="/merchant/wallet" 
                className="block w-full px-6 py-3 bg-indigo-600 text-white text-center rounded-lg hover:bg-indigo-700 transition-colors font-medium"
              >
                Merchant Dashboard
              </Link>
              <div className="flex gap-2">
                <Link 
                  href="/merchant/login" 
                  className="flex-1 px-6 py-3 bg-white border-2 border-indigo-600 text-indigo-600 text-center rounded-lg hover:bg-indigo-50 transition-colors font-medium"
                >
                  Login
                </Link>
                <Link 
                  href="/merchant/register" 
                  className="flex-1 px-6 py-3 bg-white border-2 border-indigo-600 text-indigo-600 text-center rounded-lg hover:bg-indigo-50 transition-colors font-medium"
                >
                  Register
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-6 text-center">
          <div className="bg-white rounded-lg p-6 shadow">
            <div className="text-3xl mb-2">💰</div>
            <h3 className="font-semibold text-gray-900 mb-1">Wallet System</h3>
            <p className="text-sm text-gray-600">Top up and manage your balance</p>
          </div>
          <div className="bg-white rounded-lg p-6 shadow">
            <div className="text-3xl mb-2">🎁</div>
            <h3 className="font-semibold text-gray-900 mb-1">Send Instantly</h3>
            <p className="text-sm text-gray-600">Gift cards delivered via email</p>
          </div>
          <div className="bg-white rounded-lg p-6 shadow">
            <div className="text-3xl mb-2">📊</div>
            <h3 className="font-semibold text-gray-900 mb-1">Track History</h3>
            <p className="text-sm text-gray-600">View all your transactions</p>
          </div>
        </div>
      </div>
    </main>
  )
}
