import { api } from './client'
import type { TransactionRecord } from './transaction'

export interface OcrParsedItem {
  name: string
  qty: number
  price: number
}

export interface OcrParsedFields {
  type: 'expense' | 'income'
  merchant: string | null
  amount: number | null
  occurred_at: string | null
  category_id: number | null
  category_name: string | null
  payment_method_hint: string | null
  items: OcrParsedItem[]
  note: string
  confidence: number
  llm_model?: string
  llm_provider?: string
}

export interface OcrResultPayload {
  engine?: string
  model?: string
  raw_ocr?: string
  redacted_ocr?: string
  redactions?: Record<string, number>
  parsed?: OcrParsedFields | null
  confidence?: number
  elapsed_ms?: number
  confirmed?: Record<string, any>
}

export interface OcrAttachmentRecord {
  id: number
  ledger_id: number
  transaction_id: number | null
  uploaded_by: number
  uploader?: { id: number; name: string; avatar?: string | null } | null
  original_name: string | null
  mime_type: string | null
  size: number | null
  file_hash: string | null
  ocr_status: 'pending' | 'processing' | 'completed' | 'failed' | 'skipped'
  ocr_error: string | null
  ocr_result: OcrResultPayload | null
  created_at?: string | null
  updated_at?: string | null
}

export interface OcrDraftStats {
  pending_count: number
  completed_draft_count: number
  failed_draft_count: number
  confirmed_today_count: number
  confirmed_total_count: number
}

export interface OcrDraftsResponse {
  drafts: OcrAttachmentRecord[]
  stats: OcrDraftStats
}

export interface OcrConfirmPayload {
  type: 'income' | 'expense'
  amount: number
  account_id: number
  category_id: number
  occurred_at: string
  merchant?: string | null
  note?: string | null
  force_duplicate?: boolean
}

export const ocrApi = {
  drafts: (ledgerId: number) =>
    api.get<OcrDraftsResponse>(`/ledgers/${ledgerId}/ocr/drafts`),

  upload: (
    ledgerId: number,
    file: File | Blob,
    options?: { force?: boolean; originalHash?: string; originalName?: string }
  ) => {
    const form = new FormData()
    form.append('file', file, options?.originalName || (file instanceof File ? file.name : 'receipt.png'))
    if (options?.force) form.append('force', '1')
    if (options?.originalHash) form.append('original_hash', options.originalHash)
    if (options?.originalName) form.append('original_name', options.originalName)
    return api.upload<OcrAttachmentRecord>(`/ledgers/${ledgerId}/ocr/upload`, form, 75000)
  },

  reparse: (ledgerId: number, attachmentId: number, forceVision = false) =>
    api.post<OcrAttachmentRecord>(
      `/ledgers/${ledgerId}/ocr/${attachmentId}/reparse`,
      { force_vision: forceVision },
      true,
      75000
    ),

  confirm: (ledgerId: number, attachmentId: number, payload: OcrConfirmPayload) =>
    api.post<{ transaction: TransactionRecord; attachment: OcrAttachmentRecord }>(
      `/ledgers/${ledgerId}/ocr/${attachmentId}/confirm`,
      payload
    ),

  remove: (ledgerId: number, attachmentId: number) =>
    api.delete<null>(`/ledgers/${ledgerId}/ocr/${attachmentId}`),

  fetchFileBlobUrl: async (ledgerId: number, attachmentId: number): Promise<string> => {
    const blob = await api.blob(`/ledgers/${ledgerId}/attachments/${attachmentId}/file`)
    return URL.createObjectURL(blob)
  }
}
