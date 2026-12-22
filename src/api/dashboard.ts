import { api } from './client'
import type { BudgetSummary } from './budget'

export interface TrendMeta {
  mode: 'window' | 'from_first_day' | 'historical_fallback' | 'empty'
  requested_days: number
  actual_days: number
  start_date: string | null
  end_date: string | null
}

export interface Dashboard {
  currency: string
  summary: { income: number; expense: number; net: number }
  today?: { count: number; expense: number; income: number }
  trend: { date: string; income: number; expense: number }[]
  trend_meta?: TrendMeta
  categories: { name: string; value: number }[]
  recent: { id: number; merchant: string | null; note: string | null; type: string; amount: string; occurred_at: string; creator: { name: string } | null }[]
  budget?: BudgetSummary
}
export const dashboardApi = {
  get: (id: number, days: number) => api.get<Dashboard>(`/ledgers/${id}/dashboard`, { days })
}
