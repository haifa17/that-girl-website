import 'server-only'
import { and, desc, eq, sql } from 'drizzle-orm'
import { products as initialProducts, satinEyeMask, satinPillowcase } from '@/data/products'
import type { Product, StoreCategory } from '@/lib/shop'
import { db } from '@/lib/db'
import { storeCategories, storeOrders, storeProducts, type OrderItemSnapshot } from '@/lib/db/schema'

const STORE_ID = 'that-girl'
const initialCatalog = [...initialProducts, satinPillowcase, satinEyeMask]

function slugFor(product: Product) {
  return `${product.id}-${product.name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`
}

export async function ensureCatalogSeeded() {
  await db.insert(storeProducts).values(initialCatalog.map((product) => ({
    id: product.id,
    storeId: STORE_ID,
    slug: slugFor(product),
    name: product.name,
    nameFr: product.nameFr,
    category: product.category,
    price: product.price === null ? null : product.price.toFixed(3),
    tag: product.tag ?? null,
    tone: product.tone,
    image: product.image,
    gallery: product.gallery ?? [],
    details: product.details,
    detailsFr: product.detailsFr,
    hasSizeOptions: product.hasSizeOptions !== false,
    active: true,
  }))).onConflictDoNothing()
  await db.execute(sql`SELECT setval('public.store_products_id_seq', GREATEST((SELECT COALESCE(MAX(id), 1) FROM public.store_products), (SELECT last_value FROM public.store_products_id_seq)), true)`)
}

function mapProduct(row: typeof storeProducts.$inferSelect): Product {
  return {
    id: row.id,
    name: row.name,
    nameFr: row.nameFr,
    category: row.category as Product['category'],
    price: row.price === null ? null : Number(row.price),
    tag: row.tag ?? undefined,
    tone: row.tone,
    image: row.image,
    gallery: row.gallery,
    details: row.details,
    detailsFr: row.detailsFr,
    hasSizeOptions: row.hasSizeOptions,
    active: row.active,
  }
}

export async function getAdminCategories(): Promise<StoreCategory[]> {
  return db.select({ name: storeCategories.name, nameFr: storeCategories.nameFr })
    .from(storeCategories)
    .where(eq(storeCategories.storeId, STORE_ID))
    .orderBy(storeCategories.name)
}

export async function isStoreCategory(name: string) {
  const [category] = await db.select({ name: storeCategories.name })
    .from(storeCategories)
    .where(and(eq(storeCategories.storeId, STORE_ID), eq(storeCategories.name, name)))
    .limit(1)
  return Boolean(category)
}

async function mapProductsWithCategoryNames(rows: (typeof storeProducts.$inferSelect)[]): Promise<Product[]> {
  const categories = await getAdminCategories()
  const namesFr = new Map(categories.map((category) => [category.name, category.nameFr]))
  return rows.map((row) => ({ ...mapProduct(row), categoryFr: namesFr.get(row.category) ?? row.category }))
}

export async function getActiveProducts() {
  await ensureCatalogSeeded()
  const rows = await db.select().from(storeProducts).where(eq(storeProducts.storeId, STORE_ID)).orderBy(storeProducts.id)
  return mapProductsWithCategoryNames(rows.filter((row) => row.active))
}

export async function getAdminProducts() {
  await ensureCatalogSeeded()
  const rows = await db.select().from(storeProducts).where(eq(storeProducts.storeId, STORE_ID)).orderBy(storeProducts.id)
  return mapProductsWithCategoryNames(rows)
}

export async function getAdminOrders() {
  const rows = await db.select().from(storeOrders).where(eq(storeOrders.storeId, STORE_ID)).orderBy(desc(storeOrders.createdAt)).limit(200)
  return rows.map((row) => ({
    id: row.id,
    customerName: row.customerName,
    phone: row.phone,
    address: row.address,
    note: row.note,
    items: row.items as OrderItemSnapshot[],
    subtotal: Number(row.subtotal),
    delivery: Number(row.delivery),
    total: Number(row.total),
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  }))
}

export function mapStoreProduct(row: typeof storeProducts.$inferSelect) {
  return mapProduct(row)
}
