import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-b from-[#F5E6D3] to-[#E8D4B8]">
      <h1 className="text-4xl font-bold text-[#3D2E1F] mb-4">404</h1>
      <p className="text-[#5D4E37] text-lg mb-8">ページが見つかりません</p>
      <Button asChild size="lg" className="bg-[#FF6B6B] hover:bg-[#FF5252] text-white">
        <Link href="/">ホームに戻る</Link>
      </Button>
    </div>
  )
}
