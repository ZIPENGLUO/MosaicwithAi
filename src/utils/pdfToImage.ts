import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

export interface PreparedReceiptUpload {
  uploadFile: Blob | File
  uploadName: string
  originalName: string
  originalHash: string
  isPdf: boolean
  pageCount: number
  previewUrl: string
}

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024

export async function sha256Hex(file: Blob): Promise<string> {
  const buf = await file.arrayBuffer()
  const digest = await crypto.subtle.digest('SHA-256', buf)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export function isPdfFile(file: File): boolean {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
}

export async function prepareReceiptForUpload(file: File): Promise<PreparedReceiptUpload> {
  if (file.size <= 0) {
    throw new Error('所选文件为空，请重新选择')
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('文件大小不能超过 10MB')
  }

  const isPdf = isPdfFile(file)
  const isImage = ALLOWED_IMAGE_MIME.has(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name)

  if (!isPdf && !isImage) {
    throw new Error('仅支持 JPG、PNG、WEBP 图片或 PDF 电子发票')
  }

  const originalHash = await sha256Hex(file)

  if (!isPdf) {
    return {
      uploadFile: file,
      uploadName: file.name,
      originalName: file.name,
      originalHash,
      isPdf: false,
      pageCount: 1,
      previewUrl: URL.createObjectURL(file)
    }
  }

  const buffer = await file.arrayBuffer()
  const loadingTask = pdfjsLib.getDocument({ data: buffer })
  const pdf = await loadingTask.promise

  try {
    if (pdf.numPages < 1) {
      throw new Error('PDF 文件不包含有效页面')
    }
    const page = await pdf.getPage(1)
    const viewport = page.getViewport({ scale: 2.0 })
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('浏览器不支持 Canvas 渲染，无法解析 PDF')
    }

    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)
    // 先铺白底，防止透明背景发票在部分模型下识别对比度不足
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    await page.render({
      canvas,
      canvasContext: ctx,
      viewport
    }).promise

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((res) => {
        if (res) resolve(res)
        else reject(new Error('PDF 转高清 PNG 失败'))
      }, 'image/png', 0.95)
    })

    const uploadName = file.name.replace(/\.pdf$/i, '') + '-page1.png'

    return {
      uploadFile: blob,
      uploadName,
      originalName: file.name,
      originalHash,
      isPdf: true,
      pageCount: pdf.numPages,
      previewUrl: URL.createObjectURL(blob)
    }
  } finally {
    await loadingTask.destroy()
  }
}
