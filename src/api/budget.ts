import { api } from './client'

export type BudgetStatus = 'none' | 'safe' | 'warning' | 'exceeded'

export interface BudgetOverall {
  id: number
  amount: number
  spent: number
  remaining: number
  percent: number
  alert_threshold: number
  status: BudgetStatus
}

export interface BudgetCategoryItem {
  id: number
  category_id: number
  name: string
  amount: number
  spent: number
  remaining: number
  percent: number
  alert_threshold: number
  status: BudgetStatus
}

export interface BudgetPeaceScore {
  score: number | null
  label: string
  level: 'calm' | 'steady' | 'warn' | 'danger' | 'unset'
}

export interface BudgetSummary {
  month: string
  days_in_month: number
  days_remaining: number
  total_spent: number
  overall: BudgetOverall | null
  categories: BudgetCategoryItem[]
  peace_score: BudgetPeaceScore
  tip: string
}

export interface BudgetUpsertPayload {
  month: string
  category_id?: number | null
  amount: number
  alert_threshold?: number
}

export const budgetApi = {
  get: (ledgerId: number, month?: string) =>
    api.get<BudgetSummary>(`/ledgers/${ledgerId}/budgets`, month ? { month } : undefined),

  upsert: (ledgerId: number, payload: BudgetUpsertPayload) =>
    api.post<BudgetSummary>(`/ledgers/${ledgerId}/budgets`, payload),

  remove: (ledgerId: number, budgetId: number) =>
    api.delete<BudgetSummary>(`/ledgers/${ledgerId}/budgets/${budgetId}`)
}
