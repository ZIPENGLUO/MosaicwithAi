import { api } from './client'

export interface CalendarDaySummary {
  income: number
  expense: number
  net: number
  count: number
}

export interface CalendarTransaction {
  id: number
  type: 'income' | 'expense'
  amount: number
  occurred_at: string
  date: string
  time: string
  merchant: string | null
  note: string | null
  source: 'manual' | 'ocr'
  account_id: number | null
  category_id: number | null
  account: { id: number; name: string; type: string } | null
  category: {
    id: number
    name: string
    parent_id: number | null
    parent_name?: string | null
    type: 'income' | 'expense'
    icon?: string | null
  } | null
  creator: { id: number; name: string; avatar?: string | null } | null
}

export interface CalendarResponse {
  month: string
  currency: string
  summary: {
    income: number
    expense: number
    net: number
    count: number
  }
  days: Record<string, CalendarDaySummary>
  transactions: CalendarTransaction[]
  available_months: string[]
}

export const calendarApi = {
  get: (ledgerId: number, month?: string) =>
    api.get<CalendarResponse>(`/ledgers/${ledgerId}/calendar`, month ? { month } : undefined),
}
