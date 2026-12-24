import { api } from './client'
export interface TransactionPayload {
  type: 'income' | 'expense'
  amount: string | number
  account_id: number
  category_id: number
  occurred_at: string
  merchant?: string
  note?: string
  source?: 'manual' | 'ocr' | 'recurring'
}
export interface TransactionAttachmentBrief {
  id: number
  transaction_id: number | null
  original_name: string | null
  mime_type: string | null
  ocr_status?: string | null
}

export interface TransactionRecord extends TransactionPayload {
  id: number
  created_by: number
  source?: 'manual' | 'ocr' | 'recurring'
  account: { id: number; name: string } | null
  category: { id: number; name: string; parent_id: number } | null
  creator: { id: number; name: string; avatar?: string | null } | null
  attachments?: TransactionAttachmentBrief[]
  /** 共享团队账本中，来自成员个人账本的授权同步流水（只读） */
  from_personal_sync?: boolean
}
export interface TransactionExportFilters {
  from?: string
  to?: string
  type?: 'income' | 'expense'
  category_id?: number
  created_by?: number
  keyword?: string
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const transactionApi = {
  create: (ledgerId: number, payload: TransactionPayload) => api.post<TransactionRecord>(`/ledgers/${ledgerId}/transactions`, payload),
  update: (ledgerId: number, id: number, payload: Partial<TransactionPayload>) => api.put<TransactionRecord>(`/ledgers/${ledgerId}/transactions/${id}`, payload),
  list: (ledgerId: number, page = 1) => api.get<{ data: TransactionRecord[]; last_page: number }>(`/ledgers/${ledgerId}/transactions`, { page, per_page: 100 }),
  remove: (ledgerId: number, id: number) => api.delete(`/ledgers/${ledgerId}/transactions/${id}`),
  batchRemove: (ledgerId: number, ids: number[]) => api.post(`/ledgers/${ledgerId}/transactions/batch-delete`, { ids }),
  exportCsv: (ledgerId: number, filters?: TransactionExportFilters) =>
    api.blob(`/ledgers/${ledgerId}/transactions/export`, filters)
}
export function localDateTime(date = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}
