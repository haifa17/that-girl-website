'use client'

import { useState } from 'react'
import { ShoppingBag } from 'lucide-react'
import { formatPrice, parseDimension, SATIN_LIMITS, satinTotal, type Product } from '@/lib/shop'
import { useShop } from './shop-provider'

export function SatinCustomizer({ product }: { product: Product }) {
    const { locale, t, addToCart } = useShop()
    const colors = [
        { id: 'Champagne', hex: '#d8b58f', labelKey: 'satinChampagne', image: null, altKey: null },
        { id: 'Blush pink', hex: '#efd1d2', labelKey: 'satinBlush', image: '/images/satin-pillowcase-blush-product.png', altKey: 'satinBlushAlt' },
        { id: 'Burgundy', hex: '#8b1238', labelKey: 'satinBurgundy', image: '/images/satin-pillowcase-burgundy-product.png', altKey: 'satinBurgundyAlt' },
        { id: 'Black', hex: '#292426', labelKey: 'satinBlack', image: null, altKey: null },
        { id: 'Ivory', hex: '#f5efe4', labelKey: 'satinIvory', image: null, altKey: null },
        { id: 'Sage', hex: '#9eaa91', labelKey: 'satinSage', image: null, altKey: null },
        { id: 'Navy', hex: '#293955', labelKey: 'satinNavy', image: null, altKey: null },
        { id: 'Mauve', hex: '#b49ba9', labelKey: 'satinMauve', image: null, altKey: null },
    ] as const
    const [colorId, setColorId] = useState<(typeof colors)[number]['id']>('Burgundy')
    const selectedColor = colors.find((color) => color.id === colorId)!
    const selectedImage = selectedColor.image ?? product.image
    const selectedImageAlt = selectedColor.altKey ? t[selectedColor.altKey] : t.satinPalettePreviewAlt
    const [customColor, setCustomColor] = useState('')
    const [width, setWidth] = useState('')
    const [length, setLength] = useState('')
    const w = parseDimension(width)
    const l = parseDimension(length)

    function submit(e: React.FormEvent) {
        e.preventDefault()
        if (w === null || l === null) return
        addToCart({ ...product, image: selectedImage }, null, { color: customColor.trim() || selectedColor.id, width: w, length: l })
    }

    return (
        <div className="satin-customizer">
            <div className="satin-customizer-gallery" role="group" aria-label={t.satinGalleryLabel}>
                <img key={selectedColor.id} src={selectedImage} alt={selectedImageAlt} />
            </div>
            <form className="satin-customizer-panel" onSubmit={submit}>
                <span className="eyebrow">THAT GIRL · SATIN SLEEP</span>
                <h3>{locale === 'fr' ? product.nameFr : product.name}</h3>
                <strong className="satin-customizer-price">{formatPrice(product.price, locale, t.comingSoon)}</strong>
                <span className="satin-pair-hint">{t.satinPairHint(formatPrice(product.price === null ? null : satinTotal(2, product.price), locale, t.comingSoon))}</span>
                <fieldset>
                    <legend>{t.satinColorLabel}</legend>
                    <div className="satin-color-options">
                        {colors.map((color) => (
                            <label className="satin-color-option" key={color.id}>
                                <input className="sr-only" type="radio" name={`satin-color-${product.id}`} value={color.id} checked={colorId === color.id} onChange={() => { setColorId(color.id); setCustomColor('') }} />
                                <span className="satin-color-swatch" style={{ backgroundColor: color.hex }} aria-hidden="true" />
                                <span>{t[color.labelKey]}</span>
                            </label>
                        ))}
                    </div>
                    <p className="satin-palette-note">{t.satinPaletteNote}</p>
                </fieldset>
                <label>{t.satinCustomColorLabel}
                    <input type="text" value={customColor} onChange={(e) => setCustomColor(e.target.value)} placeholder={t.satinCustomColorPlaceholder} maxLength={40} />
                </label>
                <fieldset>
                    <legend>{t.satinDimensionsLabel}</legend>
                    <div className="satin-dimension-fields">
                        <label>{t.satinWidthLabel}<input type="number" inputMode="decimal" {...SATIN_LIMITS} step="0.5" value={width} onChange={(e) => setWidth(e.target.value)} required /></label>
                        <label>{t.satinLengthLabel}<input type="number" inputMode="decimal" {...SATIN_LIMITS} step="0.5" value={length} onChange={(e) => setLength(e.target.value)} required /></label>
                    </div>
                </fieldset>
                <button type="submit" className="button button-dark" disabled={w === null || l === null || product.price === null}>{t.addToBag} <ShoppingBag size={16} /></button>
            </form>
        </div>
    )
}
