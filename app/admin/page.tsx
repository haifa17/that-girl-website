import type { Metadata } from 'next'
import { count, eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { db } from '@/lib/db'
import { users } from '@/lib/db/schema'
import { getAdminCategories, getAdminOrders, getAdminProducts } from '@/lib/store'
import { AdminAccess } from '@/components/admin/admin-access'
import { AdminDashboard } from '@/components/admin/admin-dashboard'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Store Admin · THAT GIRL', robots: { index: false, follow: false } }

export default async function AdminPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  const [adminCountRow] = await db.select({ value: count() }).from(users).where(eq(users.role, 'admin'))
  const firstAdmin = Number(adminCountRow.value) === 0

  if (!session?.user) return <AdminAccess firstAdmin={firstAdmin} />
  if (session.user.role !== 'admin') {
    return firstAdmin
      ? <AdminAccess firstAdmin existingAccountEmail={session.user.email} email={session.user.email} />
      : <AdminAccess firstAdmin={false} blocked email={session.user.email} />
  }

  const [initialProducts, initialOrders, initialCategories] = await Promise.all([getAdminProducts(), getAdminOrders(), getAdminCategories()])
  return <AdminDashboard initialProducts={initialProducts} initialOrders={initialOrders} initialCategories={initialCategories} ownerName={session.user.name} />
}
