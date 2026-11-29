'use client'

import { ArrowRight } from 'lucide-react'
import OpeningOfferCountdown from '@/components/opening-offer-countdown'
import { formatPrice, unitPrice } from '@/lib/shop'
import type { StoreCategory } from '@/lib/shop'
import { useShop } from './shop-provider'
import { ProductCard } from './product-card'

export function ShopSection({ products, categories }: { products: import('@/lib/shop').Product[]; categories: StoreCategory[] }) {
    const { t, locale, offerExpired, expireOffer, filter, setFilter } = useShop()
    const visible = filter === 'Everything' ? products : products.filter((p) => p.category === filter)
    const groupedCategories = filter === 'Everything'
        ? [...categories, ...products
            .filter((product) => !categories.some((category) => category.name === product.category))
            .map((product) => ({ name: product.category, nameFr: product.categoryFr ?? product.category }))
            .filter((category, index, all) => all.findIndex((item) => item.name === category.name) === index)]
            .map((category) => ({
                ...category,
                products: visible.filter((product) => product.category === category.name),
            }))
            .filter((category) => category.products.length > 0)
        : []

    return (
        <section className="shop-section" id="shop">
            <div className="section-heading">
                <div>
                    <span className="eyebrow">THAT GIRL · FIT EDITION</span>
                    <h2>{t.fitTitle} <em>{t.fitTitleEmphasis}</em></h2>
                    <p className="collection-intro">{offerExpired ? t.introExpired : t.introOpening}</p>
                </div>
                <a className="text-link" href="#satin">{t.discoverSatin} <ArrowRight size={15} /></a>
            </div>
            <OpeningOfferCountdown onExpired={expireOffer} locale={locale} />
            <div className="shop-toolbar">
                <div className="filters" role="group" aria-label={t.filterLabel}>
                    {['Everything', ...categories.map((category) => category.name)].map((name) => {
                        const category = categories.find((item) => item.name === name)
                        return <button key={name} className={filter === name ? 'filter active' : 'filter'} aria-pressed={filter === name} onClick={() => setFilter(name)}>
                            {name === 'Everything' ? t.everything : locale === 'fr' ? category?.nameFr ?? name : name}
                        </button>
                    })}
                </div>
                <span className="product-count">{t.productCount(visible.length)}</span>
            </div>
            {filter === 'Everything' ? (
                <div className="fit-category-groups">
                    {groupedCategories.map((category) => (
                        <section className="fit-category-group" key={category.name} aria-labelledby={`category-${category.name}`}>
                            <header className="fit-category-heading">
                                <h3 id={`category-${category.name}`}>{locale === 'fr' ? category.nameFr : category.name}</h3>
                                <span>{t.productCount(category.products.length)}</span>
                            </header>
                            <div className="product-grid fit-product-grid">
                                {category.products.map((product) => <ProductCard key={product.id} product={product} />)}
                            </div>
                        </section>
                    ))}
                </div>
            ) : (
                <div className="product-grid fit-product-grid">
                    {visible.map((product) => <ProductCard key={product.id} product={product} />)}
                </div>
            )}
        </section>
    )
}
