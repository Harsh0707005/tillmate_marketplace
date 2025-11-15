import Link from 'next/link'

export default function Header() {
  return (
    <header className="w-full border-b bg-white">
      <div className="container flex items-center justify-between py-4">
        <Link href="/" className="text-xl font-semibold">Tillmate Marketplace</Link>
        <nav>
          <Link href="/digital" className="mr-4">Digital</Link>
        </nav>
      </div>
    </header>
  )
}
