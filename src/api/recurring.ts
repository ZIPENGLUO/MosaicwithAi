import { api } from './client'
import type { TransactionRecord } from './transaction'

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly'

export interface RecurringRuleRecord {
  id: number
  ledger_id: number
  created_by: number
  account_id: number | null
  category_id: number | null
  title: string
  type: 'income' | 'expense'
  amount: number
  frequency: RecurringFrequency
  day_of_week: number | null
  day_of_month: number | null
  month_of_year: number | null
  start_date: string
  end_date: string | null
  note: string | null
  is_active: boolean
  last_run_at: string | null
  schedule_label: string
  current_cycle_key: string
  already_executed_this_cycle: boolean
  creator: { id: number; name: string; avatar?: string | null } | null
  account: { id: number; name: string; type?: string } | null
  category: { id: number; name: string; parent_id: number; type: string } | null
}

export interface RecurringRulePayload {
  title: string
  type: 'income' | 'expense'
  amount: number
  account_id: number
  category_id: number
  frequency: RecurringFrequency
  day_of_week?: number | null
  day_of_month?: number | null
  month_of_year?: number | null
  start_date: string
  end_date?: string | null
  note?: string | null
  is_active?: boolean
}

export const recurringApi = {
  list: (ledgerId: number) =>
    api.get<RecurringRuleRecord[]>(`/ledgers/${ledgerId}/recurring-rules`),

  create: (ledgerId: number, payload: RecurringRulePayload) =>
    api.post<RecurringRuleRecord>(`/ledgers/${ledgerId}/recurring-rules`, payload),

  update: (ledgerId: number, ruleId: number, payload: Partial<RecurringRulePayload>) =>
    api.put<RecurringRuleRecord>(`/ledgers/${ledgerId}/recurring-rules/${ruleId}`, payload),

  remove: (ledgerId: number, ruleId: number) =>
    api.delete<null>(`/ledgers/${ledgerId}/recurring-rules/${ruleId}`),

  runNow: (ledgerId: number, ruleId: number) =>
    api.post<{ transaction: TransactionRecord; rule: RecurringRuleRecord }>(
      `/ledgers/${ledgerId}/recurring-rules/${ruleId}/run-now`
    )
}
