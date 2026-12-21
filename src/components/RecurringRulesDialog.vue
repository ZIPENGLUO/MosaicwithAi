<template>
  <v-dialog v-model="open" max-width="820" :persistent="saving">
    <v-card class="rounded-2xl pa-5 bg-surface-container-lowest border border-outline-variant/30">
      <v-card-title class="px-0 pt-0 flex items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <span class="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <span class="material-symbols-outlined text-lg">autorenew</span>
          </span>
          <div>
            <h3 class="font-headline-sm text-base font-bold text-on-surface leading-tight">
              周期性收支规则（{{ ledgerStore.currentLedger }}）
            </h3>
            <p class="text-[11px] text-on-surface-variant font-normal mt-0.5">
              设置工资、房租、贷款或会员费规则，后端按规则编号与周期唯一约束自动定时记账防重
            </p>
          </div>
        </div>
        <button
          type="button"
          class="text-xs text-on-surface-variant hover:text-on-surface cursor-pointer"
          :disabled="saving"
          @click="open = false"
        >
          关闭
        </button>
      </v-card-title>

      <v-card-text class="px-0 pt-4 flex flex-col gap-4">
        <p v-if="bannerMsg" class="text-xs px-3 py-2 rounded-lg" :class="bannerError ? 'bg-error-container/70 text-on-error-container' : 'bg-secondary-fixed text-on-secondary-fixed'">
          {{ bannerMsg }}
        </p>

        <!-- 新建 / 编辑表单区 -->
        <div class="p-4 rounded-xl bg-surface-container-low border border-outline-variant/20 flex flex-col gap-3">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <span class="text-xs font-bold text-on-surface">
              {{ editingRuleId ? `编辑周期规则 #${editingRuleId}` : '新建周期性规则' }}
            </span>
            <div v-if="!editingRuleId" class="flex items-center gap-1.5 flex-wrap">
              <span class="text-[11px] text-on-surface-variant">常用模板：</span>
              <button
                v-for="tpl in templates"
                :key="tpl.title"
                type="button"
                class="px-2 py-0.5 rounded-full bg-white border border-outline-variant/30 hover:border-primary text-[11px] text-on-surface cursor-pointer"
                @click="applyTemplate(tpl)"
              >
                {{ tpl.title }}
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <div class="sm:col-span-2">
              <label class="text-[11px] text-on-surface-variant block mb-1">规则名称</label>
              <input
                v-model.trim="form.title"
                type="text"
                maxlength="120"
                placeholder="例如：每月工资 / 房租月付"
                class="w-full px-3 py-2 rounded-xl bg-white border border-outline-variant/40 text-xs focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label class="text-[11px] text-on-surface-variant block mb-1">收支类型</label>
              <select
                v-model="form.type"
                class="w-full px-3 py-2 rounded-xl bg-white border border-outline-variant/40 text-xs focus:outline-none focus:border-primary"
              >
                <option value="expense">支出</option>
                <option value="income">收入</option>
              </select>
            </div>
            <div>
              <label class="text-[11px] text-on-surface-variant block mb-1">周期金额 (¥)</label>
              <input
                v-model="form.amount"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                class="w-full px-3 py-2 rounded-xl bg-white border border-outline-variant/40 text-xs font-amount-table font-bold focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <div>
              <label class="text-[11px] text-on-surface-variant block mb-1">二级分类</label>
              <select
                v-model="form.category_id"
                class="w-full px-3 py-2 rounded-xl bg-white border border-outline-variant/40 text-xs focus:outline-none focus:border-primary"
              >
                <option value="" disabled>请选择分类</option>
                <optgroup v-for="grp in filteredCategoryGroups" :key="grp.id" :label="grp.name">
                  <option v-for="leaf in grp.children" :key="leaf.id" :value="String(leaf.id)">
                    {{ grp.name }} · {{ leaf.name }}
                  </option>
                </optgroup>
              </select>
            </div>
            <div>
              <label class="text-[11px] text-on-surface-variant block mb-1">支付账户</label>
              <select
                v-model="form.account_id"
                class="w-full px-3 py-2 rounded-xl bg-white border border-outline-variant/40 text-xs focus:outline-none focus:border-primary"
              >
                <option value="" disabled>请选择账户</option>
                <option v-for="acc in accounts" :key="acc.id" :value="String(acc.id)">
                  {{ acc.name }}
                </option>
              </select>
            </div>
            <div>
              <label class="text-[11px] text-on-surface-variant block mb-1">执行频率</label>
              <select
                v-model="form.frequency"
                class="w-full px-3 py-2 rounded-xl bg-white border border-outline-variant/40 text-xs focus:outline-none focus:border-primary"
              >
                <option value="monthly">每月执行</option>
                <option value="weekly">每周执行</option>
                <option value="daily">每日执行</option>
                <option value="yearly">每年执行</option>
              </select>
            </div>

            <div v-if="form.frequency === 'weekly'">
              <label class="text-[11px] text-on-surface-variant block mb-1">每周执行日</label>
              <select
                v-model.number="form.day_of_week"
                class="w-full px-3 py-2 rounded-xl bg-white border border-outline-variant/40 text-xs focus:outline-none focus:border-primary"
              >
                <option :value="1">周一</option>
                <option :value="2">周二</option>
                <option :value="3">周三</option>
                <option :value="4">周四</option>
                <option :value="5">周五</option>
                <option :value="6">周六</option>
                <option :value="7">周日</option>
              </select>
            </div>
            <div v-else-if="form.frequency === 'monthly'">
              <label class="text-[11px] text-on-surface-variant block mb-1">每月几号 (1-31)</label>
              <input
                v-model.number="form.day_of_month"
                type="number"
                min="1"
                max="31"
                class="w-full px-3 py-2 rounded-xl bg-white border border-outline-variant/40 text-xs focus:outline-none focus:border-primary"
              />
            </div>
            <div v-else-if="form.frequency === 'yearly'" class="grid grid-cols-2 gap-1.5">
              <div>
                <label class="text-[11px] text-on-surface-variant block mb-1">月</label>
                <input v-model.number="form.month_of_year" type="number" min="1" max="12" class="w-full px-2 py-2 rounded-xl bg-white border border-outline-variant/40 text-xs" />
              </div>
              <div>
                <label class="text-[11px] text-on-surface-variant block mb-1">日</label>
                <input v-model.number="form.day_of_month" type="number" min="1" max="31" class="w-full px-2 py-2 rounded-xl bg-white border border-outline-variant/40 text-xs" />
              </div>
            </div>
            <div v-else>
              <label class="text-[11px] text-on-surface-variant block mb-1">起效日期</label>
              <input
                v-model="form.start_date"
                type="date"
                class="w-full px-3 py-2 rounded-xl bg-white border border-outline-variant/40 text-xs focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
            <div v-if="form.frequency !== 'daily'">
              <label class="text-[11px] text-on-surface-variant block mb-1">起效日期</label>
              <input
                v-model="form.start_date"
                type="date"
                class="w-full px-3 py-2 rounded-xl bg-white border border-outline-variant/40 text-xs focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label class="text-[11px] text-on-surface-variant block mb-1">结束日期（可选）</label>
              <input
                v-model="form.end_date"
                type="date"
                class="w-full px-3 py-2 rounded-xl bg-white border border-outline-variant/40 text-xs focus:outline-none focus:border-primary"
              />
            </div>
            <div class="flex items-center justify-end gap-2" :class="form.frequency === 'daily' ? 'sm:col-span-2' : ''">
              <button
                v-if="editingRuleId"
                type="button"
                class="px-3 py-2 rounded-xl text-xs text-on-surface-variant hover:text-on-surface cursor-pointer"
                @click="resetForm"
              >
                取消编辑
              </button>
              <button
                type="button"
                class="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold cursor-pointer disabled:opacity-50"
                :disabled="saving"
                @click="submitRule"
              >
                {{ saving ? '保存中…' : editingRuleId ? '保存修改' : '添加周期规则' }}
              </button>
            </div>
          </div>
        </div>

        <!-- 已有规则列表 -->
        <div class="flex flex-col gap-2">
          <div class="flex items-center justify-between text-xs">
            <span class="font-bold text-on-surface">已配置的周期规则 ({{ rules.length }})</span>
            <span v-if="loading" class="text-on-surface-variant">加载中…</span>
          </div>

          <div v-if="!loading && rules.length === 0" class="py-8 text-center text-xs text-on-surface-variant bg-surface-container-low/50 rounded-xl">
            当前账本暂无周期性收支规则，上方可使用模板快速添加
          </div>

          <div v-else class="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1">
            <div
              v-for="rule in rules"
              :key="rule.id"
              class="p-3 rounded-xl border border-surface-container bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
            >
              <div class="flex flex-col gap-1 min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="font-bold text-on-surface">{{ rule.title }}</span>
                  <span
                    class="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                    :class="rule.type === 'income' ? 'bg-secondary-fixed text-on-secondary-fixed' : 'bg-primary-fixed text-on-primary-fixed-variant'"
                  >
                    {{ rule.type === 'income' ? '+' : '-' }}¥{{ rule.amount.toFixed(2) }}
                  </span>
                  <span class="px-2 py-0.5 rounded-full bg-surface-container-low text-on-surface-variant text-[10px]">
                    {{ rule.schedule_label }}
                  </span>
                  <span
                    class="px-2 py-0.5 rounded-full text-[10px] font-medium"
                    :class="rule.already_executed_this_cycle ? 'bg-secondary/15 text-secondary' : 'bg-surface-container-high text-on-surface-variant'"
                  >
                    {{ rule.already_executed_this_cycle ? `本周期(${rule.current_cycle_key})已入账` : `本周期(${rule.current_cycle_key})待执行` }}
                  </span>
                  <span v-if="!rule.is_active" class="px-2 py-0.5 rounded-full bg-error-container text-on-error-container text-[10px]">已暂停</span>
                </div>
                <div class="text-[11px] text-on-surface-variant">
                  分类：{{ rule.category?.name || '已删除' }} · 账户：{{ rule.account?.name || '已删除' }} · 起效：{{ rule.start_date }}
                </div>
              </div>

              <div class="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  class="px-2.5 py-1 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 font-semibold cursor-pointer disabled:opacity-40"
                  :disabled="busyId === rule.id || rule.already_executed_this_cycle"
                  :title="rule.already_executed_this_cycle ? '本周期已生成过流水' : '立即为当前周期记一笔并防重'"
                  @click="handleRunNow(rule)"
                >
                  {{ busyId === rule.id ? '执行中…' : '立即入账' }}
                </button>
                <button
                  type="button"
                  class="px-2 py-1 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer"
                  :disabled="busyId === rule.id"
                  @click="toggleActive(rule)"
                >
                  {{ rule.is_active ? '暂停' : '启用' }}
                </button>
                <button
                  type="button"
                  class="px-2 py-1 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer"
                  @click="startEdit(rule)"
                >
                  编辑
                </button>
                <button
                  type="button"
                  class="px-2 py-1 rounded-lg text-error hover:bg-error-container/50 cursor-pointer"
                  :disabled="busyId === rule.id"
                  @click="handleDelete(rule)"
                >
                  删除
                </button>
              </div>
            </div>
          </div>
        </div>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import { recurringApi, type RecurringFrequency, type RecurringRuleRecord } from '../api/recurring'
import { categoryApi } from '../api/category'
import { accountApi } from '../api/account'
import { useLedgerStore } from '../stores/ledger'
import { ApiError } from '../api/client'
import type { Account, CategoryGroup } from '../interfaces'

const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void }>()

const open = computed({
  get: () => props.modelValue,
  set: (v: boolean) => emit('update:modelValue', v)
})

const ledgerStore = useLedgerStore()
const rules = ref<RecurringRuleRecord[]>([])
const categoryGroups = ref<CategoryGroup[]>([])
const accounts = ref<Account[]>([])
const loading = ref(false)
const saving = ref(false)
const busyId = ref<number | null>(null)
const editingRuleId = ref<number | null>(null)
const bannerMsg = ref('')
const bannerError = ref(false)

const todayStr = new Date().toISOString().slice(0, 10)
const form = reactive({
  title: '',
  type: 'expense' as 'income' | 'expense',
  amount: '',
  category_id: '',
  account_id: '',
  frequency: 'monthly' as RecurringFrequency,
  day_of_week: 1,
  day_of_month: 1,
  month_of_year: 1,
  start_date: todayStr,
  end_date: ''
})

const filteredCategoryGroups = computed(() =>
  categoryGroups.value.filter((g) => g.type === form.type && g.children.length > 0)
)

const templates = [
  { title: '每月工资', type: 'income' as const, amount: '12000', day_of_month: 10, hintCat: '工资' },
  { title: '房租月付', type: 'expense' as const, amount: '3500', day_of_month: 1, hintCat: '房租' },
  { title: '房贷月供', type: 'expense' as const, amount: '4800', day_of_month: 15, hintCat: '贷款' },
  { title: '影音会员订阅', type: 'expense' as const, amount: '25', day_of_month: 20, hintCat: '会员' }
]

function showBanner(msg: string, isError = false) {
  bannerMsg.value = msg
  bannerError.value = isError
}

function resetForm() {
  editingRuleId.value = null
  form.title = ''
  form.type = 'expense'
  form.amount = ''
  form.category_id = ''
  form.account_id = accounts.value[0] ? String(accounts.value[0].id) : ''
  form.frequency = 'monthly'
  form.day_of_week = 1
  form.day_of_month = new Date().getDate()
  form.month_of_year = new Date().getMonth() + 1
  form.start_date = todayStr
  form.end_date = ''
}

function applyTemplate(tpl: (typeof templates)[number]) {
  form.title = tpl.title
  form.type = tpl.type
  form.amount = tpl.amount
  form.frequency = 'monthly'
  form.day_of_month = tpl.day_of_month
  const groups = categoryGroups.value.filter((g) => g.type === tpl.type)
  for (const g of groups) {
    const leaf = g.children.find((c) => c.name.includes(tpl.hintCat))
    if (leaf) {
      form.category_id = String(leaf.id)
      return
    }
  }
  form.category_id = groups[0]?.children[0] ? String(groups[0].children[0].id) : ''
}

watch(
  () => form.type,
  () => {
    const valid = filteredCategoryGroups.value.some((g) => g.children.some((c) => String(c.id) === form.category_id))
    if (!valid) form.category_id = ''
  }
)

async function loadData() {
  const ledgerId = ledgerStore.currentLedgerId
  if (!ledgerId) return
  loading.value = true
  bannerMsg.value = ''
  try {
    const [ruleList, tree, accList] = await Promise.all([
      recurringApi.list(ledgerId),
      categoryGroups.value.length ? Promise.resolve(categoryGroups.value) : categoryApi.tree(),
      accounts.value.length ? Promise.resolve(accounts.value) : accountApi.list()
    ])
    rules.value = ruleList
    categoryGroups.value = tree
    accounts.value = accList
    if (!form.account_id && accList[0]) {
      form.account_id = String(accList[0].id)
    }
  } catch (e) {
    showBanner(e instanceof Error ? e.message : '加载周期性规则失败', true)
  } finally {
    loading.value = false
  }
}

watch(open, (val) => {
  if (val) {
    resetForm()
    void loadData()
  }
})

function startEdit(rule: RecurringRuleRecord) {
  editingRuleId.value = rule.id
  form.title = rule.title
  form.type = rule.type
  form.amount = String(rule.amount)
  form.category_id = rule.category_id ? String(rule.category_id) : ''
  form.account_id = rule.account_id ? String(rule.account_id) : (accounts.value[0] ? String(accounts.value[0].id) : '')
  form.frequency = rule.frequency
  form.day_of_week = rule.day_of_week ?? 1
  form.day_of_month = rule.day_of_month ?? 1
  form.month_of_year = rule.month_of_year ?? 1
  form.start_date = rule.start_date
  form.end_date = rule.end_date || ''
  bannerMsg.value = ''
}

async function submitRule() {
  const ledgerId = ledgerStore.currentLedgerId
  if (!ledgerId || saving.value) return
  if (!form.title.trim()) { showBanner('请填写规则名称', true); return }
  const amt = Number(form.amount)
  if (!Number.isFinite(amt) || amt < 0.01) { showBanner('请输入有效金额（至少 0.01）', true); return }
  if (!form.category_id) { showBanner('请选择二级分类', true); return }
  if (!form.account_id) { showBanner('请选择支付账户', true); return }

  saving.value = true
  bannerMsg.value = ''
  try {
    const payload = {
      title: form.title.trim(),
      type: form.type,
      amount: amt,
      category_id: Number(form.category_id),
      account_id: Number(form.account_id),
      frequency: form.frequency,
      day_of_week: form.frequency === 'weekly' ? form.day_of_week : null,
      day_of_month: ['monthly', 'yearly'].includes(form.frequency) ? form.day_of_month : null,
      month_of_year: form.frequency === 'yearly' ? form.month_of_year : null,
      start_date: form.start_date,
      end_date: form.end_date || null
    }
    if (editingRuleId.value !== null) {
      const updated = await recurringApi.update(ledgerId, editingRuleId.value, payload)
      rules.value = rules.value.map((r) => (r.id === updated.id ? updated : r))
      showBanner('周期性规则已更新')
    } else {
      const created = await recurringApi.create(ledgerId, payload)
      rules.value = [created, ...rules.value]
      showBanner('已添加周期性规则')
    }
    resetForm()
  } catch (e) {
    showBanner(e instanceof Error ? e.message : '保存规则失败', true)
  } finally {
    saving.value = false
  }
}

async function toggleActive(rule: RecurringRuleRecord) {
  const ledgerId = ledgerStore.currentLedgerId
  if (!ledgerId) return
  busyId.value = rule.id
  try {
    const updated = await recurringApi.update(ledgerId, rule.id, { is_active: !rule.is_active })
    rules.value = rules.value.map((r) => (r.id === updated.id ? updated : r))
  } catch (e) {
    showBanner(e instanceof Error ? e.message : '切换状态失败', true)
  } finally {
    busyId.value = null
  }
}

async function handleRunNow(rule: RecurringRuleRecord) {
  const ledgerId = ledgerStore.currentLedgerId
  if (!ledgerId) return
  busyId.value = rule.id
  bannerMsg.value = ''
  try {
    const res = await recurringApi.runNow(ledgerId, rule.id)
    rules.value = rules.value.map((r) => (r.id === res.rule.id ? res.rule : r))
    showBanner(`已为本周期（${res.rule.current_cycle_key}）成功记入 1 笔流水`)
    window.dispatchEvent(new Event('transactions-updated'))
    window.dispatchEvent(new Event('notifications-updated'))
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) {
      showBanner(e.message, true)
      await loadData()
      return
    }
    showBanner(e instanceof Error ? e.message : '执行失败', true)
  } finally {
    busyId.value = null
  }
}

async function handleDelete(rule: RecurringRuleRecord) {
  const ledgerId = ledgerStore.currentLedgerId
  if (!ledgerId || !confirm(`确定删除周期规则「${rule.title}」吗？（已生成的历史流水保留）`)) return
  busyId.value = rule.id
  try {
    await recurringApi.remove(ledgerId, rule.id)
    rules.value = rules.value.filter((r) => r.id !== rule.id)
    if (editingRuleId.value === rule.id) resetForm()
    showBanner('周期性规则已删除（历史生成流水已保留）')
  } catch (e) {
    showBanner(e instanceof Error ? e.message : '删除失败', true)
  } finally {
    busyId.value = null
  }
}
</script>
