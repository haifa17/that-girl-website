import { NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/admin-auth'
import { getAdminOrders, getAdminProducts } from '@/lib/store'

export async function GET() {
  if (!await getAdminSession()) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  const [products, orders] = await Promise.all([getAdminProducts(), getAdminOrders()])
  return NextResponse.json({ products, orders }, { headers: { 'Cache-Control': 'no-store' } })
}
