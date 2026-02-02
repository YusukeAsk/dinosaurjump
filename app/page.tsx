'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-b from-[#F5E6D3] to-[#E8D4B8]">
      <h1 className="text-4xl font-bold text-[#3D2E1F] mb-8">Retro Runner</h1>
      <p className="text-[#5D4E37] text-lg mb-8">恐竜ランゲームで遊ぼう！</p>
      <Button asChild size="lg" className="bg-[#FF6B6B] hover:bg-[#FF5252] text-white text-xl px-8 py-6 rounded-xl font-bold shadow-lg">
        <Link href="/dino">ゲームをプレイ</Link>
      </Button>
    </div>
  )
}
