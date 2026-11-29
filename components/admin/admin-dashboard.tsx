'use client'

import { useMemo, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ArrowDownRight, ArrowRight, ExternalLink, LogOut, PackagePlus, Plus, RefreshCw, ShoppingBag, X } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import type { Product, StoreCategory } from '@/lib/shop'
import { formatPrice } from '@/lib/shop'

type Order = {
  id: number
  customerName: string
  phone: string
  address: string
  note: string
  items: { id: number; name: string; nameFr: string; category: string; quantity: number; size: string | null; unitPrice: number; customization?: { color: string; width: number; length: number } }[]
  subtotal: number
  delivery: number
  total: number
  status: string
  createdAt: string
}

type Props = { initialProducts: Product[]; initialOrders: Order[]; initialCategories: StoreCategory[]; ownerName: string }
type ProductDraft = Product & { tag: string; active: boolean }

const STATUSES = ['new', 'confirmed', 'shipped', 'completed', 'cancelled']
const amount = (value: number) => formatPrice(value, 'en', '—')

function toDraft(product?: Product): ProductDraft {
  return product
    ? { ...product, tag: product.tag ?? '', active: product.active !== false }
    : { id: 0, name: '', nameFr: '', category: 'Coco Set', price: 0, image: '', gallery: [], tag: '', tone: 'rose', details: [], detailsFr: [], hasSizeOptions: true, active: true }
}

function ProductEditor({ product, categories, onClose, onSave }: { product?: Product; categories: StoreCategory[]; onClose: () => void; onSave: (draft: ProductDraft) => Promise<void> }) {
  const [draft, setDraft] = useState<ProductDraft>(() => toDraft(product))
  const [pending, setPending] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [uploadError, setUploadError] = useState('')
  const mainImageInput = useRef<HTMLInputElement>(null)
  const galleryInput = useRef<HTMLInputElement>(null)
  const update = <K extends keyof ProductDraft>(key: K, value: ProductDraft[K]) => setDraft((current) => ({ ...current, [key]: value }))

  async function uploadImage(file: File) {
    if (!file.type.startsWith('image/')) throw new Error('Choose an image file.')
    if (file.size > 8 * 1024 * 1024) throw new Error('Each image must be smaller than 8 MB.')
    const formData = new FormData()
    formData.set('file', file)
    const response = await fetch('/api/admin/upload', { method: 'POST', body: formData })
    const result = await response.json()
    if (!response.ok) throw new Error(result.error || 'Could not upload this image.')
    return result.url as string
  }

  async function handleMainImage(file?: File) {
    if (!file) return
    setUploading(true)
    setUploadError('')
    try { update('image', await uploadImage(file)) }
    catch (cause) { setUploadError(cause instanceof Error ? cause.message : 'Could not upload this image.') }
    finally { setUploading(false) }
  }

  async function handleGalleryImages(files: FileList | null) {
    if (!files?.length) return
    const remaining = 8 - (draft.gallery?.length ?? 0)
    if (files.length > remaining) {
      setUploadError(`You can add up to ${remaining} more ${remaining === 1 ? 'image' : 'images'}.`)
      return
    }
    setUploading(true)
    setUploadError('')
    try {
      const uploaded = await Promise.all(Array.from(files, uploadImage))
      update('gallery', [...(draft.gallery ?? []), ...uploaded])
    } catch (cause) {
      setUploadError(cause instanceof Error ? cause.message : 'Could not upload these images.')
    } finally {
      setUploading(false)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft.image) {
      setError('Choose a product image before saving.')
      return
    }
    setPending(true)
    setError('')
    try {
      await onSave(draft)
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save this product.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="admin-editor" role="dialog" aria-modal="true" aria-labelledby="product-editor-title" onKeyDown={(event) => event.key === 'Escape' && onClose()}>
        <div className="admin-editor-heading">
          <div><span className="eyebrow">CATALOG · PRODUCT</span><h2 id="product-editor-title">{product ? 'Edit product' : 'Add product'}</h2></div>
          <button type="button" className="admin-icon-button" onClick={onClose} aria-label="Close product editor"><X size={19} /></button>
        </div>
        <form className="admin-product-form" onSubmit={submit}>
          <div className="admin-form-grid">
            <label>Product name<input value={draft.name} onChange={(e) => update('name', e.target.value)} required maxLength={120} /></label>
            <label>French name<input value={draft.nameFr} onChange={(e) => update('nameFr', e.target.value)} required maxLength={120} /></label>
            <label>Category<select value={draft.category} onChange={(e) => update('category', e.target.value)} required>{categories.map((category) => <option key={category.name} value={category.name}>{category.name}</option>)}</select></label>
            <label>Price (DT)<input type="number" min="0" max="100000" step="0.001" value={draft.price ?? ''} onChange={(e) => update('price', e.target.value === '' ? null : Number(e.target.value))} /></label>
            <div className="admin-upload-field">
              <span className="admin-upload-label">Product image <span className="admin-field-hint">Required · JPG, PNG, WebP, or GIF · max 8 MB</span></span>
              <input ref={mainImageInput} className="admin-file-input" type="file" tabIndex={-1} accept="image/jpeg,image/png,image/webp,image/gif,image/avif" aria-label="Choose product image" onChange={(event) => { void handleMainImage(event.target.files?.[0]); event.currentTarget.value = '' }} />
              <button type="button" className="admin-upload-button" onClick={() => mainImageInput.current?.click()} disabled={uploading}>
                {draft.image ? <img className="admin-upload-preview" src={draft.image} alt="Selected product" /> : <span className="admin-upload-placeholder">+</span>}
                <span>{uploading ? 'Uploading image…' : draft.image ? 'Choose a different image' : 'Choose product image'}</span>
              </button>
            </div>
            <label>Accent tone<input value={draft.tone} onChange={(e) => update('tone', e.target.value)} required pattern="[a-z-]{2,24}" maxLength={24} /></label>
            <div className="admin-upload-field admin-gallery-upload">
              <span className="admin-upload-label">Gallery images <span className="admin-field-hint">Up to 8 images</span></span>
              <input ref={galleryInput} className="admin-file-input" type="file" tabIndex={-1} accept="image/jpeg,image/png,image/webp,image/gif,image/avif" multiple aria-label="Choose gallery images" onChange={(event) => { void handleGalleryImages(event.target.files); event.currentTarget.value = '' }} />
              <div className="admin-gallery-grid">
                {(draft.gallery ?? []).map((image, index) => <div className="admin-gallery-item" key={`${image}-${index}`}><img src={image} alt={`Gallery image ${index + 1}`} /><button type="button" onClick={() => update('gallery', (draft.gallery ?? []).filter((_, itemIndex) => itemIndex !== index))} aria-label={`Remove gallery image ${index + 1}`}><X size={14} /></button></div>)}
                {(draft.gallery?.length ?? 0) < 8 && <button type="button" className="admin-gallery-add" onClick={() => galleryInput.current?.click()} disabled={uploading}>{uploading ? 'Uploading…' : '+ Add images'}</button>}
              </div>
            </div>
            {uploadError && <p className="admin-form-error" role="alert">{uploadError}</p>}
            <label>English details <span className="admin-field-hint">One feature per line</span><textarea value={draft.details.join('\n')} onChange={(e) => update('details', e.target.value.split('\n').map((line) => line.trim()).filter(Boolean))} rows={3} /></label>
            <label>French details <span className="admin-field-hint">One feature per line</span><textarea value={draft.detailsFr.join('\n')} onChange={(e) => update('detailsFr', e.target.value.split('\n').map((line) => line.trim()).filter(Boolean))} rows={3} /></label>
            <label>Badge<input value={draft.tag} onChange={(e) => update('tag', e.target.value)} maxLength={50} placeholder="Optional" /></label>
          </div>
          <div className="admin-check-row">
            <label><input type="checkbox" checked={draft.hasSizeOptions !== false} onChange={(e) => update('hasSizeOptions', e.target.checked)} /> Offers S / M / L sizing</label>
            <label><input type="checkbox" checked={draft.active} onChange={(e) => update('active', e.target.checked)} /> Visible in storefront</label>
          </div>
          {error && <p className="admin-form-error" role="alert">{error}</p>}
          <div className="admin-editor-actions"><button type="button" className="admin-secondary-button" onClick={onClose}>Cancel</button><button className="button button-dark" disabled={pending}>{pending ? 'Saving…' : 'Save product'} <ArrowRight size={15} /></button></div>
        </form>
      </section>
    </div>
  )
}

export function AdminDashboard({ initialProducts, initialOrders, initialCategories, ownerName }: Props) {
  const [products, setProducts] = useState(initialProducts)
  const [orders, setOrders] = useState(initialOrders)
  const [categories, setCategories] = useState(initialCategories)
  const [addingCategory, setAddingCategory] = useState(false)
  const [categoryPending, setCategoryPending] = useState(false)
  const [categoryError, setCategoryError] = useState('')
  const [tab, setTab] = useState<'orders' | 'products'>('orders')
  const [editing, setEditing] = useState<Product | null | undefined>(undefined)
  const [refreshing, setRefreshing] = useState(false)
  const [notice, setNotice] = useState('')
  const activeOrders = useMemo(() => orders.filter((order) => !['completed', 'cancelled'].includes(order.status)), [orders])
  const revenue = useMemo(() => orders.filter((order) => order.status !== 'cancelled').reduce((sum, order) => sum + order.total, 0), [orders])

  async function saveProduct(draft: ProductDraft) {
    const isNew = draft.id === 0
    const url = isNew ? '/api/admin/products' : `/api/admin/products/${draft.id}`
    const response = await fetch(url, {
      method: isNew ? 'POST' : 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draft),
    })
    const result = await response.json()
    if (!response.ok) throw new Error(result.error || 'Could not save this product.')
    setProducts((current) => isNew ? [...current, result.product] : current.map((item) => item.id === result.product.id ? result.product : item))
    setNotice(isNew ? 'Product added to your catalog.' : 'Product changes saved.')
  }

  async function createCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    setCategoryPending(true)
    setCategoryError('')
    try {
      const response = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: formData.get('name'), nameFr: formData.get('nameFr') }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Could not add this category.')
      setCategories((current) => [...current, result.category].sort((a, b) => a.name.localeCompare(b.name)))
      setNotice(`${result.category.name} category added.`)
      form.reset()
      setAddingCategory(false)
    } catch (cause) {
      setCategoryError(cause instanceof Error ? cause.message : 'Could not add this category.')
    } finally {
      setCategoryPending(false)
    }
  }

  async function updateStatus(order: Order, status: string) {
    const response = await fetch(`/api/admin/orders/${order.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    const result = await response.json()
    if (!response.ok) throw new Error(result.error || 'Could not update order status.')
    setOrders((current) => current.map((item) => item.id === order.id ? { ...item, status } : item))
  }

  async function refreshData() {
    setRefreshing(true)
    try {
      const response = await fetch('/api/admin/data', { cache: 'no-store' })
      if (!response.ok) throw new Error('Refresh failed. Please try again.')
      const result = await response.json()
      setProducts(result.products)
      setOrders(result.orders)
      setCategories(result.categories)
      setNotice('Orders, catalog, and categories are up to date.')
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : 'Refresh failed.')
    } finally {
      setRefreshing(false)
    }
  }

  async function signOut() {
    await authClient.signOut()
    window.location.assign('/admin')
  }

  return (
    <main className="admin-shell">
      <header className="admin-topbar">
        <Link href="/" className="admin-wordmark">THAT GIRL <span>STORE ADMIN</span></Link>
        <div className="admin-top-actions"><span className="admin-owner-label">{ownerName}</span><Link className="admin-store-link" href="/" target="_blank" rel="noreferrer">View storefront <ExternalLink size={14} /></Link><button className="admin-signout" type="button" onClick={signOut}><LogOut size={15} /><span>Sign out</span></button></div>
      </header>
      <div className="admin-content">
        <div className="admin-page-heading"><div><span className="eyebrow">THAT GIRL · CONTROL ROOM</span><h1>Store overview</h1><p>Orders, products, and the details that keep your store moving.</p></div><button className="admin-secondary-button" onClick={refreshData} disabled={refreshing}><RefreshCw size={15} className={refreshing ? 'admin-spin' : ''} /> {refreshing ? 'Refreshing…' : 'Refresh data'}</button></div>
        {notice && <p className="admin-notice" role="status">{notice}</p>}
        <section className="admin-metrics" aria-label="Store summary">
          <article className="admin-metric"><span>Active orders</span><strong>{activeOrders.length}</strong><small>Awaiting completion</small><ShoppingBag size={18} aria-hidden="true" /></article>
          <article className="admin-metric"><span>Orders received</span><strong>{orders.length}</strong><small>Latest 200 orders</small><ArrowDownRight size={18} aria-hidden="true" /></article>
          <article className="admin-metric"><span>Order value</span><strong>{amount(revenue)}</strong><small>Excludes cancelled orders</small><span className="admin-metric-currency">DT</span></article>
          <article className="admin-metric"><span>Live products</span><strong>{products.filter((product) => product.active !== false).length}</strong><small>Across your catalog</small><PackagePlus size={18} aria-hidden="true" /></article>
        </section>
        <div className="admin-tabs" role="tablist" aria-label="Store management">
          <button type="button" role="tab" aria-selected={tab === 'orders'} onClick={() => setTab('orders')}>Orders <span>{orders.length}</span></button>
          <button type="button" role="tab" aria-selected={tab === 'products'} onClick={() => setTab('products')}>Products <span>{products.length}</span></button>
        </div>
        {tab === 'orders' ? (
          <section className="admin-panel" role="tabpanel" aria-label="Orders">
            <div className="admin-panel-heading"><div><h2>Recent orders</h2><p>Customer details and order status stay private to your account.</p></div></div>
            {orders.length === 0 ? <div className="admin-empty"><ShoppingBag size={24} /><h3>No orders yet</h3><p>Submitted customer orders will appear here.</p><Link href="/" className="admin-text-link">Visit the storefront <ArrowRight size={15} /></Link></div> : <div className="admin-order-list">{orders.map((order) => <OrderCard key={order.id} order={order} onStatusChange={updateStatus} />)}</div>}
          </section>
        ) : (
          <section className="admin-panel" role="tabpanel" aria-label="Products">
            <div className="admin-panel-heading"><div><h2>Product catalog</h2><p>Update names, prices, product details, and storefront visibility.</p></div><button type="button" className="button button-dark admin-add-product" onClick={() => setEditing(null)}><PackagePlus size={16} /> Add product</button></div>
            <section className="admin-category-manager" aria-labelledby="admin-categories-title">
              <div className="admin-category-heading"><div><h3 id="admin-categories-title">Categories</h3><p>Categories are available for products and storefront filters.</p></div><button className="admin-secondary-button" type="button" onClick={() => { setAddingCategory((open) => !open); setCategoryError('') }}><Plus size={15} /> {addingCategory ? 'Cancel' : 'Add category'}</button></div>
              <div className="admin-category-list">{categories.map((category) => <span className="admin-category-chip" key={category.name}>{category.name}<small>{category.nameFr}</small></span>)}</div>
              {addingCategory && <form className="admin-category-form" onSubmit={createCategory}>
                <label>English category name<input name="name" required minLength={2} maxLength={80} /></label>
                <label>French category name<input name="nameFr" required minLength={2} maxLength={80} /></label>
                {categoryError && <p className="admin-form-error" role="alert">{categoryError}</p>}
                <button className="button button-dark" type="submit" disabled={categoryPending}>{categoryPending ? 'Adding…' : 'Save category'} <ArrowRight size={15} /></button>
              </form>}
            </section>
            {products.length === 0 ? <div className="admin-empty"><PackagePlus size={24} /><h3>Your catalog is empty</h3><p>Add products to make them available in the storefront.</p></div> : <div className="admin-product-list">{products.map((product) => {
              const active = product.active !== false
              return <article className="admin-product-row" key={product.id}><img src={product.image} alt="" /><div className="admin-product-copy"><span>{product.category} · #{product.id}</span><h3>{product.name}</h3><small>{product.nameFr}</small></div><strong>{amount(product.price ?? 0)}</strong><span className={active ? 'admin-product-state is-live' : 'admin-product-state'}>{active ? 'Live' : 'Hidden'}</span><button className="admin-secondary-button" onClick={() => setEditing(product)}>Edit</button></article>
            })}</div>}
          </section>
        )}
      </div>
      {editing !== undefined && <ProductEditor key={editing?.id ?? 'new'} product={editing ?? undefined} categories={categories} onClose={() => setEditing(undefined)} onSave={saveProduct} />}
    </main>
  )
}

function OrderCard({ order, onStatusChange }: { order: Order; onStatusChange: (order: Order, status: string) => Promise<void> }) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const date = new Date(order.createdAt).toLocaleString('en-TN', { dateStyle: 'medium', timeStyle: 'short' })
  async function changeStatus(value: string) {
    setPending(true)
    setError('')
    try { await onStatusChange(order, value) } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update status.') } finally { setPending(false) }
  }
  return (
    <article className="admin-order-card">
      <div className="admin-order-main"><div><span className="admin-order-id">ORDER #{String(order.id).padStart(4, '0')}</span><h3>{order.customerName}</h3><span className="admin-order-date">{date}</span></div><div className="admin-order-total"><strong>{amount(order.total)}</strong><span>{order.items.reduce((sum, item) => sum + item.quantity, 0)} items</span></div></div>
      <div className="admin-order-meta"><a href={`tel:${order.phone.replace(/[^+\d]/g, '')}`}>{order.phone}</a><span>{order.address}</span></div>
      {order.note && <p className="admin-order-note">Note: {order.note}</p>}
      <details className="admin-order-details"><summary>View items <ArrowRight size={14} /></summary><ul>{order.items.map((item, index) => <li key={`${item.id}-${index}`}><span><strong>{item.quantity} × {item.name}</strong>{item.size && ` · Size ${item.size}`}{item.customization && ` · ${item.customization.color}, ${item.customization.width} × ${item.customization.length} cm`}</span><small>{item.category}</small></li>)}</ul><div className="admin-order-breakdown"><span>Subtotal <strong>{amount(order.subtotal)}</strong></span><span>Delivery <strong>{amount(order.delivery)}</strong></span><span>Total <strong>{amount(order.total)}</strong></span></div></details>
      <div className="admin-order-footer"><label>Update status<select aria-label={`Status for order ${order.id}`} value={order.status} disabled={pending} onChange={(event) => changeStatus(event.target.value)}>{STATUSES.map((status) => <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1)}</option>)}</select></label><span className={`admin-status-pill status-${order.status}`}>{order.status}</span></div>
      {error && <p className="admin-form-error" role="alert">{error}</p>}
    </article>
  )
}
