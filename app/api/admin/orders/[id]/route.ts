import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/admin-auth'
import { db } from '@/lib/db'
import { storeOrders } from '@/lib/db/schema'

const STATUSES = new Set(['new', 'confirmed', 'shipped', 'completed', 'cancelled'])

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!await getAdminSession()) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  const id = Number((await context.params).id)
  if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ error: 'Invalid order.' }, { status: 400 })
  let body: { status?: unknown }
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid order status.' }, { status: 400 }) }
  if (typeof body.status !== 'string' || !STATUSES.has(body.status)) return NextResponse.json({ error: 'Invalid order status.' }, { status: 400 })
  const [updated] = await db.update(storeOrders).set({ status: body.status, updatedAt: new Date() }).where(and(eq(storeOrders.id, id), eq(storeOrders.storeId, 'that-girl'))).returning({ id: storeOrders.id })
  if (!updated) return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
  return NextResponse.json({ ok: true })
}
