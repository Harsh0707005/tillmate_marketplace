import Link from 'next/link'
import Header from '@/components/Header'

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <Header />
      <main className="flex flex-col items-center justify-center min-h-[calc(100vh-80px)]">
      <div className="container max-w-4xl px-4">
        <div className="text-center mb-12">
          <div className="mb-4">
            <img 
              src="https://usetillmate.com/landlord/images/logo/tillmate.png" 
              alt="Tillmate Marketplace" 
              className="h-16 w-auto mx-auto"
            />
          </div>
          <p className="text-xl text-gray-600 mb-8">Send digital gift cards to anyone, anywhere</p>
        </div>

        {/* Main Actions */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Digital Items */}
          <div className="bg-white rounded-xl shadow-lg p-8 hover:shadow-xl transition-shadow">
            <div className="mb-4">
              <svg className="w-12 h-12 text-indigo-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
              </svg>
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">Browse Digital Items</h2>
              <p className="text-gray-600 mb-6">Explore our collection of digital gift cards and mobile topups</p>
            </div>
            <Link 
              href="/digital" 
              className="block w-full px-6 py-3 bg-indigo-600 text-white text-center rounded-lg hover:bg-indigo-700 transition-colors font-medium"
            >
              View Digital Items
            </Link>
          </div>

          {/* Physical Items */}
          <div className="bg-white rounded-xl shadow-lg p-8 hover:shadow-xl transition-shadow">
            <div className="mb-4">
              <svg className="w-12 h-12 text-indigo-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">Browse Physical Items</h2>
              <p className="text-gray-600 mb-6">Discover our range of physical products</p>
            </div>
            <Link 
              href="/physical" 
              className="block w-full px-6 py-3 bg-indigo-600 text-white text-center rounded-lg hover:bg-indigo-700 transition-colors font-medium"
            >
              View Physical Items
            </Link>
          </div>
        </div>
      </div>
      </main>
    </div>
  )
}
