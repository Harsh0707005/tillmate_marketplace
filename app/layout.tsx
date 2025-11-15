import './globals.css'
import { ReactNode } from 'react'

export const metadata = {
  title: 'PPN Marketplace',
  description: 'Digital gift cards marketplace',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-background text-foreground">
        {children}
      </body>
    </html>
  )
}
