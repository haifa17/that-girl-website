'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, LockKeyhole } from 'lucide-react'
import { authClient } from '@/lib/auth-client'

type Props = {
  firstAdmin: boolean
  existingAccountEmail?: string
  blocked?: boolean
  email?: string
}

export function AdminAccess({ firstAdmin, existingAccountEmail, blocked = false, email }: Props) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [accountCreated, setAccountCreated] = useState(Boolean(existingAccountEmail))
  const isBootstrap = firstAdmin && !blocked

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError('')
    const form = new FormData(event.currentTarget)
    const address = String(form.get('email') ?? '').trim().toLowerCase()
    const password = String(form.get('password') ?? '')
    const name = String(form.get('name') ?? '').trim()
    const setupPin = String(form.get('setupPin') ?? '')

    try {
      if (isBootstrap && !existingAccountEmail && !accountCreated) {
        const result = await authClient.signUp.email({ name, email: address, password })
        if (result.error) throw new Error(result.error.message || 'Could not create your account.')
        setAccountCreated(true)
      } else if (!isBootstrap) {
        const result = await authClient.signIn.email({ email: address, password })
        if (result.error) throw new Error(result.error.message || 'Check your email and password.')
      }

      if (isBootstrap) {
        const response = await fetch('/api/admin/bootstrap', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ setupPin }),
        })
        const result = await response.json()
        if (!response.ok) throw new Error(result.error || 'Admin setup could not be completed.')
      }
      window.location.assign('/admin')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Something went wrong. Please try again.')
      setPending(false)
    }
  }

  async function signOut() {
    await authClient.signOut()
    window.location.assign('/admin')
  }

  return (
    <main className="admin-access-page">
      <Link className="admin-back-link" href="/"><ArrowLeft size={16} /> Back to THAT GIRL</Link>
      <section className="admin-access-card" aria-labelledby="admin-access-title">
        <span className="admin-access-mark"><LockKeyhole size={19} /></span>
        <span className="eyebrow">THAT GIRL · STORE</span>
        <h1 id="admin-access-title">{blocked ? 'Admin access only' : isBootstrap ? 'Set up your store' : 'Welcome back'}</h1>
        <p className="admin-access-copy">
          {blocked
            ? `You’re signed in as ${email}. This account does not have store access.`
            : isBootstrap
              ? 'Create the owner account and enter the private setup code to activate the dashboard.'
              : 'Sign in with your store owner account to review orders and manage your catalog.'}
        </p>
        {blocked ? (
          <div className="admin-access-actions">
            <button className="button button-dark" type="button" onClick={signOut}>Sign out</button>
            <Link className="admin-text-link" href="/">Return to the storefront <ArrowRight size={15} /></Link>
          </div>
        ) : (
          <form className="admin-access-form" onSubmit={submit}>
            {isBootstrap && !existingAccountEmail && !accountCreated && <label>Owner name<input name="name" autoComplete="name" minLength={2} maxLength={100} required /></label>}
            {(!isBootstrap || (!existingAccountEmail && !accountCreated)) && <label>Email address<input type="email" name="email" autoComplete="email" defaultValue={email} required /></label>}
            {(!isBootstrap || (!existingAccountEmail && !accountCreated)) && <label>Password<input type="password" name="password" autoComplete={isBootstrap ? 'new-password' : 'current-password'} minLength={isBootstrap ? 10 : undefined} required /></label>}
            {isBootstrap && (
              <label>Private setup code<input name="setupPin" type="password" inputMode="numeric" autoComplete="one-time-code" required /></label>
            )}
            {error && <p className="admin-form-error" role="alert">{error}</p>}
            <button className="button button-dark admin-submit" type="submit" disabled={pending}>
              {pending ? 'Please wait…' : isBootstrap ? 'Activate admin access' : 'Sign in'} <ArrowRight size={16} />
            </button>
          </form>
        )}
        <p className="admin-access-footnote">Your account is protected with a secure session. Only the first owner can activate admin access.</p>
      </section>
    </main>
  )
}
