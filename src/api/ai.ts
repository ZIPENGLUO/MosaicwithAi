import { api } from './client'

export interface AiHomeTip {
  tag: string
  icon: string
  content: string
}

export interface AiInsightsData {
  analyzed_month: string
  headline: string
  health_level: string
  home_tips: AiHomeTip[]
  fluctuation_analysis: string
  fixed_expense_review: string
  savings_forecast: string
  action_items: string[]
  source: 'llm' | 'fallback_rule' | 'rule_empty'
  model: string | null
  provider: string | null
  cached: boolean
  generated_at: string
}

export const aiApi = {
  insights: (ledgerId: number, options?: { month?: string; refresh?: boolean }) =>
    api.get<AiInsightsData>(
      `/ledgers/${ledgerId}/ai/insights`,
      {
        ...(options?.month ? { month: options.month } : {}),
        ...(options?.refresh ? { refresh: 1 } : {})
      },
      true,
      65000
    )
}
