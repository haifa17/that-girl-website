import { randomUUID } from 'node:crypto'
import { put } from '@vercel/blob'
import { NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/admin-auth'

const allowedTypes = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['image/gif', 'gif'],
  ['image/avif', 'avif'],
])
const maxFileSize = 8 * 1024 * 1024

async function matchesImageType(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end))
  switch (file.type) {
    case 'image/jpeg': return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    case 'image/png': return ascii(0, 8) === '\x89PNG\r\n\x1a\n'
    case 'image/webp': return ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP'
    case 'image/gif': return ['GIF87a', 'GIF89a'].includes(ascii(0, 6))
    case 'image/avif': return ascii(4, 8) === 'ftyp' && ['avif', 'avis'].includes(ascii(8, 12))
    default: return false
  }
}

export async function POST(request: Request) {
  if (!await getAdminSession()) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: 'Choose an image file to upload.' }, { status: 400 })
  }

  const file = formData.get('file')
  if (!(file instanceof File)) return NextResponse.json({ error: 'Choose an image file to upload.' }, { status: 400 })
  const extension = allowedTypes.get(file.type)
  if (!extension) return NextResponse.json({ error: 'Use a JPG, PNG, WebP, GIF, or AVIF image.' }, { status: 400 })
  if (file.size === 0 || file.size > maxFileSize) return NextResponse.json({ error: 'Images must be smaller than 8 MB.' }, { status: 400 })

  try {
    const blob = await put(`product-images/${randomUUID()}.${extension}`, file, {
      access: 'public',
      addRandomSuffix: false,
      contentType: file.type,
      cacheControlMaxAge: 31536000,
    })
    return NextResponse.json({ url: blob.url }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Image upload failed. Please try again.' }, { status: 500 })
  }
}
