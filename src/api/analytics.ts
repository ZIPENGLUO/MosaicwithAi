import { api } from './client'

export type AnalyticsDimension = 'month' | 'quarter' | 'year'

export interface AnalyticsCategoryItem {
  name: string
  amount: number
  percent: number
}

export interface AnalyticsKpi {
  total_income: number
  total_expense: number
  net_savings: number
  transaction_count: number
  active_months: number
  avg_monthly_expense: number
  savings_rate: number | null
  top_category: AnalyticsCategoryItem | null
}

export interface AnalyticsTrend {
  labels: string[]
  incomes: number[]
  expenses: number[]
  net: number[]
  highlight_index: number
}

export interface AnalyticsMemberDivision {
  id: number
  name: string
  role: string
  avatar: string
  amount: number
  percent: number
  count: number
  top_categories: { label: string; amount: number; percent: number }[]
}

export interface AnalyticsResponse {
  dimension: AnalyticsDimension
  year: number
  available_years: number[]
  date_range_label: string
  kpi: AnalyticsKpi
  trend: AnalyticsTrend
  categories: AnalyticsCategoryItem[]
  member_division: AnalyticsMemberDivision[]
}

export const analyticsApi = {
  get: (
    ledgerId: number,
    params?: { dimension?: AnalyticsDimension; year?: number; member_id?: number }
  ) => api.get<AnalyticsResponse>(`/ledgers/${ledgerId}/analytics`, params),
}
