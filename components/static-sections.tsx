// Server components: no 'use client', no hooks, no event handlers. `t` is passed from app/page.tsx.
import { ArrowRight } from 'lucide-react'
import { formatPrice, Locale, ORDER_EMAIL, Product, satinTotal } from '@/lib/shop'
import Link from 'next/link'
import { ProductCard } from './product-card'

type T = Record<string, any>

export function Hero({ t }: { t: T }) {
    return (
        <section className="hero hero-banner" id="top">
            <Link className="hero-banner-link" href="#shop" aria-label={t.heroLink}>
                <img src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Univers%20rose%20poudr%C3%A9%20That%20Girl-gg9aNkhCEVW3e65SD4bu6fxLEakLc3.png" alt={t.heroAlt} />
            </Link>
        </section>
    )
}

export function PromiseStrip({ t }: { t: T }) {
    const group = (hidden = false) => (
        <div className="marquee-group" aria-hidden={hidden || undefined}>
            {[t.promiseOne, t.promiseTwo, t.promiseThree, t.promiseOne].map((text, i) => (
                <span key={i} style={{ display: 'contents' }}><span>{text}</span><i>✳</i></span>
            ))}
        </div>
    )
    return (
        <section className="promise-strip" aria-label={t.promiseOne}>
            <div className="marquee-track">{group()}{group(true)}</div>
        </section>
    )
}

export function SatinGallery({ t, locale, product }: { t: T; locale: Locale; product: Product }) {
    const unit = product.price
    const pair = unit === null ? null : satinTotal(2, unit)
    const price = (value: number | null) => formatPrice(value, locale, t.comingSoon)
    const alternateImage = product.gallery?.[0] ?? product.image
    return (
        <div className="satin-offer-grid" aria-label={t.satinOffersLabel}>
            <figure className="satin-image-card"><img src={alternateImage} alt={t.satinPromoAlt} loading="lazy" /><figcaption>{t.satinOfferOne} <strong className="satin-price">{price(pair)}</strong></figcaption></figure>
            <figure className="satin-image-card"><img src={product.image} alt={t.satinChampagneAlt} loading="lazy" /><figcaption>{t.satinOfferTwo} <strong className="satin-price">{price(unit)}</strong></figcaption></figure>
        </div>
    )
}

export function SatinAccessories({ t, products }: { t: T; products: Product[] }) {
    if (products.length === 0) return null
    return (
        <section className="satin-accessories-feature" aria-labelledby="satin-accessories-heading">
            <h3 id="satin-accessories-heading" className="satin-accessories-title">{t.satinAccessoriesTitle}</h3>
            <div className="satin-accessory-grid">
                {products.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
        </section>
    )
}

export function SatinInfo({ t }: { t: T }) {
    return (
        <div className="satin-info-grid" aria-label={t.satinDetailsLabel}>
            <figure className="satin-image-card"><img src="/images/satin-benefits-arabic.jpeg" alt={t.satinBenefitsAlt} loading="lazy" /></figure>
            <figure className="satin-image-card"><img src="/images/satin-benefits-french.jpeg" alt={t.satinBenefitsAlt} loading="lazy" /></figure>
            <figure className="satin-image-card"><img src="/images/satin-pillowcase-texture.jpeg" alt={t.satinTextureAlt} loading="lazy" /></figure>
        </div>
    )
}

export function Story({ t }: { t: T }) {
    return (
        <section className="story-section" id="story">
            <div className="story-image">
                <img src="/images/story-concept.png" alt={t.storyImageAlt} loading="lazy" />
                <div className="story-photo-caption"><span>{t.ourStoryLabel}</span><strong>{t.storyCaption}</strong></div>
            </div>
            <div className="story-copy">
                <span className="eyebrow">{t.storyNote}</span>
                <h2>{t.storyTitle}<br /><em>{t.storyTitleYou}</em> {t.storyTitleEnd}</h2>
                <p>{t.storyBody}</p>
                <div className="story-values"><span>{t.valueOne}</span><span>{t.valueTwo}</span><span>{t.valueThree}</span></div>
                <a href="#shop" className="text-link">{t.storyLink} <ArrowRight size={15} /></a>
                <span className="story-signature">{t.storySignature}</span>
            </div>
        </section>
    )
}

export function Newsletter({ t }: { t: T }) {
    return (
        <section className="newsletter">
            <span className="eyebrow">{t.newsletterLabel}</span>
            <h2>{t.newsletterTitle}<br /><em>{t.newsletterTitleEnd}</em></h2>
            <span className="newsletter-spark">✳</span>
        </section>
    )
}

export function Footer({ t }: { t: T }) {
    return (
        <footer className="site-footer">
            <Link href="#top" className="footer-mark">THAT GIRL <span>♡</span></Link>
            <span>ACTIVE · LIFESTYLE</span>
            <Link href="https://instagram.com/that________giirl" target="_blank" rel="noreferrer" aria-label={t.followInstagram}>
                Instagram
            </Link>
            <Link href={`mailto:${ORDER_EMAIL}`}>{t.sayHello}</Link>
            <Link href="/admin">Store admin</Link>
            <small>{t.copyright}</small>
        </footer>
    )
}
