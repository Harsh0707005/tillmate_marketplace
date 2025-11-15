import Image from 'next/image'
import { GiftCard } from '../lib/types/giftcard'

export default function GiftCardCard({ card, onBuy }: { card: GiftCard; onBuy?: () => void }) {
  return (
    <div className="border rounded bg-white p-4 flex flex-col">
      {card.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={card.imageUrl} alt={card.productName} className="w-full h-40 object-cover mb-3 rounded" />
      )}
      <h3 className="font-semibold">{card.productName}</h3>
      <p className="text-sm text-muted-foreground">{card.subCategory}</p>
      <div className="mt-auto pt-3">
        <button 
          className="w-full px-3 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition-colors" 
          onClick={onBuy}
        >
          Send
        </button>
      </div>
    </div>
  )
}
