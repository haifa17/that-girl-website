import { boolean, bigserial, integer, jsonb, numeric, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core'

export const users = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  role: text('role').notNull().default('customer'),
})

export const sessions = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId').notNull().references(() => users.id, { onDelete: 'cascade' }),
})

export const accounts = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId').notNull().references(() => users.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const verifications = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

export type OrderItemSnapshot = {
  id: number
  name: string
  nameFr: string
  category: string
  quantity: number
  size: string | null
  unitPrice: number
  customization?: { color: string; width: number; length: number }
}

export const storeProducts = pgTable('store_products', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  storeId: text('store_id').notNull().default('that-girl'),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  nameFr: text('name_fr').notNull(),
  category: text('category').notNull(),
  price: numeric('price', { precision: 10, scale: 3 }),
  tag: text('tag'),
  tone: text('tone').notNull().default('rose'),
  image: text('image').notNull(),
  gallery: jsonb('gallery').$type<string[]>().notNull().default([]),
  details: jsonb('details').$type<string[]>().notNull().default([]),
  detailsFr: jsonb('details_fr').$type<string[]>().notNull().default([]),
  hasSizeOptions: boolean('has_size_options').notNull().default(false),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const storeOrders = pgTable('store_orders', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  storeId: text('store_id').notNull().default('that-girl'),
  customerName: text('customer_name').notNull(),
  phone: text('phone').notNull(),
  address: text('address').notNull(),
  note: text('note').notNull().default(''),
  items: jsonb('items').$type<OrderItemSnapshot[]>().notNull(),
  subtotal: numeric('subtotal', { precision: 12, scale: 3 }).notNull(),
  delivery: numeric('delivery', { precision: 12, scale: 3 }).notNull().default('9'),
  total: numeric('total', { precision: 12, scale: 3 }).notNull(),
  status: text('status').notNull().default('new'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const storeCategories = pgTable('store_categories', {
  storeId: text('store_id').notNull().default('that-girl'),
  name: text('name').notNull(),
  nameFr: text('name_fr').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [primaryKey({ columns: [table.storeId, table.name] })])
