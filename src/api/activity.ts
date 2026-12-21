import { api } from './client'

export interface ActivityLogRecord {
  id: number
  ledger_id: number
  user_id: number | null
  action: string
  target_type: string | null
  target_id: number | null
  summary: string
  meta: Record<string, any> | null
  ip_address: string | null
  created_at: string
  user?: { id: number; name: string; avatar?: string | null } | null
}

export interface ActivityLogPage {
  current_page: number
  last_page: number
  total: number
  data: ActivityLogRecord[]
}

export const activityApi = {
  list: (ledgerId: number, action = 'all', page = 1, perPage = 15) =>
    api.get<ActivityLogPage>(`/ledgers/${ledgerId}/activity-logs`, {
      ...(action && action !== 'all' ? { action } : {}),
      page,
      per_page: perPage
    })
}
