import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/admin-auth'
import { db } from '@/lib/db'
import { storeProducts } from '@/lib/db/schema'
import { isStoreCategory, mapStoreProduct } from '@/lib/store'

function safeImage(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 1200) return false
  if (value.startsWith('/images/')) return true
  try { return new URL(value).protocol === 'https:' } catch { return false }
}

function textList(value: unknown, maxItems = 20): string[] | null {
  if (!Array.isArray(value) || value.length > maxItems || value.some((item) => typeof item !== 'string' || item.trim().length > 250)) return null
  return value.map((item: string) => item.trim()).filter(Boolean)
}

function validate(body: Record<string, unknown>) {
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const nameFr = typeof body.nameFr === 'string' ? body.nameFr.trim() : ''
  const category = typeof body.category === 'string' ? body.category : ''
  const image = body.image
  const price = body.price === '' || body.price === null ? null : Number(body.price)
  const gallery = textList(body.gallery, 8)
  const details = textList(body.details)
  const detailsFr = textList(body.detailsFr)
  const tone = typeof body.tone === 'string' ? body.tone.trim() : ''
  const tag = typeof body.tag === 'string' ? body.tag.trim().slice(0, 50) : ''
  if (name.length < 2 || name.length > 120 || nameFr.length < 2 || nameFr.length > 120) return null
  if (category.trim().length < 2 || category.length > 80 || !safeImage(image) || !gallery || gallery.some((url) => !safeImage(url)) || !details || !detailsFr) return null
  if (!/^[a-z-]{2,24}$/.test(tone) || (price !== null && (!Number.isFinite(price) || price < 0 || price > 100000))) return null
  if (typeof body.active !== 'boolean' || typeof body.hasSizeOptions !== 'boolean') return null
  return {
    name,
    nameFr,
    category,
    price: price === null ? null : price.toFixed(3),
    tag: tag || null,
    tone,
    image,
    gallery,
    details,
    detailsFr,
    hasSizeOptions: body.hasSizeOptions,
    active: body.active,
    updatedAt: new Date(),
  }
}

function slugify(value: string) {
  return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export async function POST(request: Request) {
  if (!await getAdminSession()) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  let body: Record<string, unknown>
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid product details.' }, { status: 400 }) }
  const product = validate(body)
  if (!product) return NextResponse.json({ error: 'Please check the product fields and image URLs.' }, { status: 400 })
  if (!await isStoreCategory(product.category)) return NextResponse.json({ error: 'Choose a category that exists in your store.' }, { status: 400 })
  try {
    const [created] = await db.insert(storeProducts).values({
      ...product,
      storeId: 'that-girl',
      slug: `${slugify(product.name) || 'product'}-${randomUUID()}`,
    }).returning()
    return NextResponse.json({ ok: true, product: mapStoreProduct(created) }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Unable to save this product.' }, { status: 500 })
  }
}
