import { timingSafeEqual } from 'node:crypto'
import { and, eq, sql } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { users } from '@/lib/db/schema'

function pinMatches(candidate: unknown, expected: string | undefined) {
  if (typeof candidate !== 'string' || !expected) return false
  const a = Buffer.from(candidate)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })

  let body: { setupPin?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }
  if (!pinMatches(body.setupPin, process.env.ORDER_ALERTS_PIN)) {
    return NextResponse.json({ error: 'The setup code is not valid.' }, { status: 403 })
  }

  try {
    const promoted = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(482913567)`)
      const existing = await tx.select({ id: users.id }).from(users).where(eq(users.role, 'admin')).limit(1)
      if (existing.length) return false
      await tx.update(users).set({ role: 'admin', updatedAt: new Date() }).where(and(eq(users.id, session.user.id), eq(users.role, 'customer')))
      return true
    })
    if (!promoted) return NextResponse.json({ error: 'Admin setup has already been completed.' }, { status: 409 })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Unable to finish admin setup right now.' }, { status: 500 })
  }
}
