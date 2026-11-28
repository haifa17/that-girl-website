import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/admin-auth'
import { db } from '@/lib/db'
import { storeProducts } from '@/lib/db/schema'
import { mapStoreProduct } from '@/lib/store'
import type { Category } from '@/lib/shop'

const CATEGORIES: Category[] = ['Coco Set', 'Elora Set', 'Fit Set', 'Leggings', 'Satin Pillowcases', 'Satin Accessories']

function validImage(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 1200) return false
  if (value.startsWith('/images/')) return true
  try { return new URL(value).protocol === 'https:' } catch { return false }
}

function stringArray(value: unknown, limit: number): string[] | null {
  if (!Array.isArray(value) || value.length > limit || value.some((entry) => typeof entry !== 'string' || entry.trim().length > 250)) return null
  return value.map((entry: string) => entry.trim()).filter(Boolean)
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!await getAdminSession()) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  const id = Number((await context.params).id)
  if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ error: 'Invalid product.' }, { status: 400 })
  let body: Record<string, unknown>
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid product details.' }, { status: 400 }) }

  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const nameFr = typeof body.nameFr === 'string' ? body.nameFr.trim() : ''
  const category = typeof body.category === 'string' ? body.category : ''
  const tone = typeof body.tone === 'string' ? body.tone.trim() : ''
  const price = body.price === '' || body.price === null ? null : Number(body.price)
  const gallery = stringArray(body.gallery, 8)
  const details = stringArray(body.details, 20)
  const detailsFr = stringArray(body.detailsFr, 20)
  if (name.length < 2 || name.length > 120 || nameFr.length < 2 || nameFr.length > 120 || !CATEGORIES.includes(category as Category)) return NextResponse.json({ error: 'Please check the product names and category.' }, { status: 400 })
  if (!validImage(body.image) || !gallery || gallery.some((url) => !validImage(url)) || !details || !detailsFr || !/^[a-z-]{2,24}$/.test(tone)) return NextResponse.json({ error: 'Please check the product images and details.' }, { status: 400 })
  if (price !== null && (!Number.isFinite(price) || price < 0 || price > 100000)) return NextResponse.json({ error: 'Please enter a valid price.' }, { status: 400 })
  if (typeof body.active !== 'boolean' || typeof body.hasSizeOptions !== 'boolean') return NextResponse.json({ error: 'Invalid product settings.' }, { status: 400 })

  try {
    const [updated] = await db.update(storeProducts).set({
      name,
      nameFr,
      category,
      price: price === null ? null : price.toFixed(3),
      tag: typeof body.tag === 'string' ? body.tag.trim().slice(0, 50) || null : null,
      tone,
      image: body.image,
      gallery,
      details,
      detailsFr,
      hasSizeOptions: body.hasSizeOptions,
      active: body.active,
      updatedAt: new Date(),
    }).where(and(eq(storeProducts.id, id), eq(storeProducts.storeId, 'that-girl'))).returning()
    if (!updated) return NextResponse.json({ error: 'Product not found.' }, { status: 404 })
    return NextResponse.json({ ok: true, product: mapStoreProduct(updated) })
  } catch {
    return NextResponse.json({ error: 'Unable to update this product.' }, { status: 500 })
  }
}
