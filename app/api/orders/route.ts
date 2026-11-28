import { and, eq, inArray } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { storeProducts, storeOrders, type OrderItemSnapshot } from '@/lib/db/schema'
import { DELIVERY_PRICE, EXPIRED_OFFER_SURCHARGE, OPENING_OFFER_ENDS_AT, SATIN_PAIR_SAVING, SATIN_LIMITS } from '@/lib/shop'
import type { Category } from '@/lib/shop'

const STORE_ID = 'that-girl'
const SIZES = new Set(['S', 'M', 'L'])
const SPORT_CATEGORIES = new Set<Category>(['Coco Set', 'Elora Set', 'Fit Set'])
type RequestLine = {
  id?: unknown
  quantity?: unknown
  size?: unknown
  customization?: { color?: unknown; width?: unknown; length?: unknown }
}

function cleanText(value: unknown, maxLength: number) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : ''
}

export async function POST(request: Request) {
  let body: { name?: unknown; phone?: unknown; address?: unknown; note?: unknown; items?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid order details.' }, { status: 400 })
  }

  const name = cleanText(body.name, 120)
  const phone = cleanText(body.phone, 40)
  const address = cleanText(body.address, 500)
  const note = cleanText(body.note, 800)
  if (name.length < 2 || phone.length < 5 || address.length < 5 || !Array.isArray(body.items) || body.items.length < 1 || body.items.length > 20) {
    return NextResponse.json({ error: 'Please review the required order details.' }, { status: 400 })
  }

  const lines = body.items as RequestLine[]
  if (lines.some((line) => !line || typeof line !== 'object' || Array.isArray(line))) {
    return NextResponse.json({ error: 'One or more items are invalid.' }, { status: 400 })
  }
  const productIds = [...new Set(lines.map((line) => line.id).filter((id): id is number => Number.isInteger(id) && Number(id) > 0).map(Number))]
  if (!productIds.length || productIds.length !== new Set(lines.map((line) => line.id)).size) {
    return NextResponse.json({ error: 'One or more items are invalid.' }, { status: 400 })
  }

  const rows = await db.select().from(storeProducts).where(and(
    eq(storeProducts.storeId, STORE_ID),
    eq(storeProducts.active, true),
    inArray(storeProducts.id, productIds),
  ))
  const byId = new Map(rows.map((row) => [row.id, row]))
  if (byId.size !== productIds.length) return NextResponse.json({ error: 'A product is no longer available.' }, { status: 409 })

  let quantityTotal = 0
  let sportSubtotal = 0
  let satinBaseSubtotal = 0
  let satinQuantity = 0
  const snapshots: OrderItemSnapshot[] = []
  const offerExpired = Date.now() >= OPENING_OFFER_ENDS_AT

  for (const line of lines) {
    const productId = Number(line.id)
    const product = byId.get(productId)
    const quantity = line.quantity
    if (!product || !Number.isInteger(quantity) || Number(quantity) < 1 || Number(quantity) > 10) {
      return NextResponse.json({ error: 'One or more item quantities are invalid.' }, { status: 400 })
    }
    quantityTotal += Number(quantity)
    if (quantityTotal > 40) return NextResponse.json({ error: 'Your cart exceeds the order quantity limit.' }, { status: 400 })
    if (product.price === null || !Number.isFinite(Number(product.price)) || Number(product.price) < 0) {
      return NextResponse.json({ error: 'A product is not currently available to order.' }, { status: 409 })
    }

    const size = line.size === null || line.size === undefined ? null : String(line.size)
    if ((product.hasSizeOptions && (!size || !SIZES.has(size))) || (!product.hasSizeOptions && size !== null)) {
      return NextResponse.json({ error: 'Please choose a valid product size.' }, { status: 400 })
    }

    let customization: OrderItemSnapshot['customization']
    if (product.category === 'Satin Pillowcases') {
      const value = line.customization
      const width = Number(value?.width)
      const length = Number(value?.length)
      const color = cleanText(value?.color, 40)
      if (!value || !color || !Number.isFinite(width) || !Number.isFinite(length) || width < SATIN_LIMITS.min || width > SATIN_LIMITS.max || length < SATIN_LIMITS.min || length > SATIN_LIMITS.max) {
        return NextResponse.json({ error: 'Please review your satin dimensions and color.' }, { status: 400 })
      }
      customization = { color, width, length }
      satinQuantity += Number(quantity)
    } else if (line.customization) {
      return NextResponse.json({ error: 'This item does not accept custom dimensions.' }, { status: 400 })
    }

    const unitPrice = Number(product.price) + (offerExpired && SPORT_CATEGORIES.has(product.category as Category) ? EXPIRED_OFFER_SURCHARGE : 0)
    if (product.category === 'Satin Pillowcases') satinBaseSubtotal += unitPrice * Number(quantity)
    else sportSubtotal += unitPrice * Number(quantity)
    snapshots.push({
      id: product.id,
      name: product.name,
      nameFr: product.nameFr,
      category: product.category,
      quantity: Number(quantity),
      size,
      unitPrice,
      ...(customization ? { customization } : {}),
    })
  }

  const satinDiscount = Math.min(Math.floor(satinQuantity / 2) * SATIN_PAIR_SAVING, satinBaseSubtotal)
  const subtotal = sportSubtotal + satinBaseSubtotal - satinDiscount
  const total = subtotal + DELIVERY_PRICE
  const [order] = await db.insert(storeOrders).values({
    storeId: STORE_ID,
    customerName: name,
    phone,
    address,
    note,
    items: snapshots,
    subtotal: subtotal.toFixed(3),
    delivery: DELIVERY_PRICE.toFixed(3),
    total: total.toFixed(3),
  }).returning({ id: storeOrders.id })

  return NextResponse.json({ ok: true, orderId: order.id, subtotal, delivery: DELIVERY_PRICE, total }, { status: 201 })
}
