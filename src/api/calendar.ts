import { api } from './client'

export interface CalendarDaySummary {
  income: number
  expense: number
  net: number
  count: number
  event_count?: number
}

export interface CalendarEventRecord {
  id: number
  ledger_id: number
  created_by: number
  title: string
  event_date: string
  event_time: string | null
  amount_hint: number | null
  status: 'pending' | 'done'
  note: string | null
  creator: { id: number; name: string; avatar?: string | null } | null
}

export interface CalendarEventPayload {
  title: string
  event_date: string
  event_time?: string | null
  amount_hint?: number | null
  note?: string | null
  status?: 'pending' | 'done'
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
    event_count?: number
  }
  days: Record<string, CalendarDaySummary>
  transactions: CalendarTransaction[]
  events?: CalendarEventRecord[]
  available_months: string[]
}

export const calendarApi = {
  get: (ledgerId: number, month?: string) =>
    api.get<CalendarResponse>(`/ledgers/${ledgerId}/calendar`, month ? { month } : undefined),

  createEvent: (ledgerId: number, payload: CalendarEventPayload) =>
    api.post<CalendarEventRecord>(`/ledgers/${ledgerId}/calendar/events`, payload),

  updateEvent: (ledgerId: number, eventId: number, payload: Partial<CalendarEventPayload>) =>
    api.put<CalendarEventRecord>(`/ledgers/${ledgerId}/calendar/events/${eventId}`, payload),

  deleteEvent: (ledgerId: number, eventId: number) =>
    api.delete<null>(`/ledgers/${ledgerId}/calendar/events/${eventId}`),
}
