import { NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/admin-auth'
import { getAdminCategories, getAdminOrders, getAdminProducts } from '@/lib/store'

export async function GET() {
  if (!await getAdminSession()) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  const [products, orders, categories] = await Promise.all([getAdminProducts(), getAdminOrders(), getAdminCategories()])
  return NextResponse.json({ products, orders, categories }, { headers: { 'Cache-Control': 'no-store' } })
}
