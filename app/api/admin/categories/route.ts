import { and, eq, sql } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/admin-auth'
import { db } from '@/lib/db'
import { storeCategories } from '@/lib/db/schema'

const STORE_ID = 'that-girl'

export async function GET() {
  if (!await getAdminSession()) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  const categories = await db.select({ name: storeCategories.name, nameFr: storeCategories.nameFr })
    .from(storeCategories)
    .where(eq(storeCategories.storeId, STORE_ID))
    .orderBy(storeCategories.name)
  return NextResponse.json({ categories }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: Request) {
  if (!await getAdminSession()) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  let body: Record<string, unknown>
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid category details.' }, { status: 400 }) }

  const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : ''
  const nameFr = typeof body.nameFr === 'string' ? body.nameFr.trim().replace(/\s+/g, ' ') : ''
  if (name.length < 2 || name.length > 80 || nameFr.length < 2 || nameFr.length > 80) {
    return NextResponse.json({ error: 'Enter an English and French category name between 2 and 80 characters.' }, { status: 400 })
  }

  const [duplicate] = await db.select({ name: storeCategories.name })
    .from(storeCategories)
    .where(and(eq(storeCategories.storeId, STORE_ID), sql`lower(${storeCategories.name}) = lower(${name})`))
    .limit(1)
  if (duplicate) return NextResponse.json({ error: 'A category with that English name already exists.' }, { status: 409 })

  try {
    const [category] = await db.insert(storeCategories).values({ storeId: STORE_ID, name, nameFr }).returning({ name: storeCategories.name, nameFr: storeCategories.nameFr })
    return NextResponse.json({ category }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not save this category.' }, { status: 500 })
  }
}
