'use client'

import { useEffect, useState, type Dispatch, type FormEvent } from 'react'
import { ArrowRight, Check, Minus, Plus, X } from 'lucide-react'
import { CartAction, CartLine, CATEGORY_KEY, DELIVERY_PRICE, formatPrice, isSatin, Locale, satinTotal, unitPrice } from '@/lib/shop'

type Props = {
    lines: CartLine[]; count: number; total: number
    locale: Locale; t: Record<string, any>; offerExpired: boolean
    submitted: boolean
    orderError: string
    isSubmitting: boolean
    orderId: number | null
    dispatch: Dispatch<CartAction>
    onClose: () => void
    onSubmit: (form: FormData) => Promise<void>
}

export function CartDrawer({ lines, count, total, locale, t, offerExpired, submitted, orderError, isSubmitting, orderId, dispatch, onClose, onSubmit }: Props) {
    const money = (n: number | null) => formatPrice(n, locale, t.comingSoon)
    const [checkoutOpen, setCheckoutOpen] = useState(false)

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [onClose])

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        onSubmit(new FormData(e.currentTarget))
    }

    return (
        <div className="drawer-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <aside className="cart-drawer" aria-label={t.yourBag}>
                <div className="drawer-header">
                    <div><span className="eyebrow">{t.yourFinds}</span><h2>{t.yourBag} <span>({count})</span></h2></div>
                    <button className="icon-button" onClick={onClose} aria-label={t.closeBag}><X /></button>
                </div>

                {submitted ? (
                    <div className="order-success" role="status">
                        <span className="order-success-icon"><Check size={22} /></span>
                        <h3>{t.orderReceived}</h3>
                        <strong>{t.orderReference(orderId ?? 0)}</strong>
                        <p>{t.checkoutHint}</p>
                        <button className="button button-dark" onClick={onClose}>{t.keepExploring} <ArrowRight size={16} /></button>
                    </div>
                ) : lines.length === 0 ? (
                    <div className="empty-cart">
                        <span className="empty-bow">୨୧</span>
                        <h3>{t.emptyBagLine1}<br />{t.emptyBagLine2}</h3>
                        <button className="button button-dark" onClick={onClose}>{t.keepExploring} <ArrowRight size={16} /></button>
                    </div>
                ) : (
                    <>
                        <div className="cart-lines">
                            {lines.map(({ key, product, size, quantity, customization }) => {
                                const name = locale === 'fr' ? product.nameFr : product.name
                                return (
                                    <div className="cart-line" key={key}>
                                        <img src={product.image} alt="" />
                                        <div className="line-detail">
                                            <span className="product-category">{locale === 'fr' && product.categoryFr ? product.categoryFr : CATEGORY_KEY[product.category as keyof typeof CATEGORY_KEY] ? t[CATEGORY_KEY[product.category as keyof typeof CATEGORY_KEY]] : product.category}</span>
                                            <h3>{name}</h3>
                                            {size && <span className="cart-line-size">{t.sizeLabel(size)}</span>}
                                            {customization && <span className="cart-line-size">{t.satinColorLabel}: {customization.color} · {t.satinWidthLabel} × {t.satinLengthLabel}: {customization.width} × {customization.length} cm</span>}
                                            <strong>{money(unitPrice(product, offerExpired))}</strong>
                                            {isSatin(product) && <span className="cart-line-size">{t.satinPairHint(money(product.price === null ? null : satinTotal(2, product.price)))}</span>}
                                            <div className="quantity">
                                                <button aria-label={t.removeProduct(name)} onClick={() => dispatch({ type: 'change', key, delta: -1 })}><Minus size={13} /></button>
                                                <span>{quantity}</span>
                                                <button aria-label={t.addProduct(name)} onClick={() => dispatch({ type: 'change', key, delta: 1 })}><Plus size={13} /></button>
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>

                        <div className="order-area">
                            <div className="total-line"><span>{t.subtotal}</span><strong>{money(total)}</strong></div>
                            <div className="total-line"><span>{t.delivery}</span><strong>{money(DELIVERY_PRICE)}</strong></div>
                            <div className="total-line order-grand-total"><span>{t.total}</span><strong>{money(total + DELIVERY_PRICE)}</strong></div>
                            <p className="order-note">{t.deliveryNote}</p>
                            {checkoutOpen ? (
                                <>
                                    <h3 className="checkout-title">{t.checkoutTitle}</h3>
                                    <p className="checkout-hint">{t.checkoutHint}</p>
                                    <form className="order-form" onSubmit={handleSubmit}>
                                        <label>{t.yourName}<input name="name" autoComplete="name" minLength={2} maxLength={120} required /></label>
                                        <label>{t.phone}<input type="tel" name="phone" autoComplete="tel" minLength={5} maxLength={40} required /></label>
                                        <label>{t.address}<textarea name="address" autoComplete="street-address" rows={2} minLength={5} maxLength={500} required /></label>
                                        <label>{t.anythingElse} <span className="optional">{t.optional}</span><textarea name="note" rows={2} maxLength={800} /></label>
                                        {orderError && <p className="admin-form-error" role="alert">{orderError || t.orderError}</p>}
                                        <button className="button button-dark submit-order" type="submit" disabled={isSubmitting}>
                                            {isSubmitting ? t.submittingOrder : <>{t.placeOrder} <ArrowRight size={16} /></>}
                                        </button>
                                    </form>
                                </>
                            ) : <button className="button button-dark submit-order" type="button" onClick={() => setCheckoutOpen(true)}>{t.checkout} <ArrowRight size={16} /></button>}
                        </div>
                    </>
                )}
            </aside>
        </div>
    )
}
