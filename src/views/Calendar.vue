<template>
  <div class="w-full max-w-[1560px] mx-auto p-4 md:p-6 flex flex-col gap-5 min-h-full" style="background-color: #fcf9f6">
    <!-- 1. 顶部操作与汇总栏 -->
    <div class="bg-surface-container-lowest px-5 py-4 rounded-2xl border border-outline-variant/30 shadow-sm flex flex-wrap items-center justify-between gap-3">
      <div class="min-w-0">
        <div class="flex items-center gap-2.5 flex-wrap">
          <span class="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <span class="material-symbols-outlined text-lg">calendar_month</span>
          </span>
          <h2 class="text-lg font-bold font-headline-md text-on-surface whitespace-nowrap">财务日历</h2>
          <span class="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold whitespace-nowrap">
            {{ ledgerStore.currentLedger || '未选择账本' }}
          </span>
        </div>
        <p class="text-xs text-on-surface-variant mt-1">按月查看每日收支汇总与日程提醒，点选日期即可快速记账</p>
      </div>

      <!-- 顶栏汇总微标与操作组 -->
      <div class="flex items-center gap-2.5 flex-wrap">
        <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary text-on-primary font-amount-table text-xs font-bold whitespace-nowrap shadow-xs">
          <span class="w-1.5 h-1.5 rounded-full bg-white"></span>
          本月支出 ¥ {{ money(monthSummary.expense) }}
        </span>

        <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary text-on-secondary font-amount-table text-xs font-bold whitespace-nowrap shadow-xs">
          <span class="w-1.5 h-1.5 rounded-full bg-white"></span>
          本月收入 ¥ {{ money(monthSummary.income) }}
        </span>

        <button
          type="button"
          class="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-primary-container text-on-primary text-xs font-semibold hover:bg-primary transition-colors shadow-xs cursor-pointer whitespace-nowrap"
          @click="openAddDialog"
        >
          <span class="material-symbols-outlined text-sm font-bold">add</span>
          <span>新增记账</span>
        </button>
      </div>
    </div>

    <p v-if="loadError" role="alert" class="text-red-600 text-xs px-1">
      {{ loadError }}
      <button type="button" class="underline ml-1 cursor-pointer" @click="loadCalendar">重试</button>
    </p>
    <div
      v-if="!loading && monthSummary.count === 0 && availableMonths.length > 0"
      class="px-4 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/30 flex items-center justify-between flex-wrap gap-2 text-xs"
    >
      <span class="text-on-surface-variant">当前月份（{{ activeMonthStr }}）暂无流水记录，可快速跳转至有记录的月份：</span>
      <div class="flex items-center gap-1.5 flex-wrap">
        <button
          v-for="ym in availableMonths.slice(0, 6)"
          :key="ym"
          type="button"
          class="px-2.5 py-1 rounded-lg bg-primary/10 text-primary font-semibold hover:bg-primary/20 transition-colors cursor-pointer"
          @click="jumpToMonth(ym)"
        >
          {{ ym }}
        </button>
      </div>
    </div>

    <!-- 2. 核心双栏日历工作台 -->
    <div class="grid grid-cols-12 gap-5 items-start">
      <!-- 左侧：原生 7 列中文月历面板 -->
      <div class="col-span-12 lg:col-span-7 xl:col-span-8">
        <div class="bg-surface-container-lowest p-5 rounded-2xl border border-outline-variant/30 shadow-sm flex flex-col gap-4">
          <!-- 日历头部控制器 -->
          <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pb-3 border-b border-surface-container-low">
            <div class="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                class="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors cursor-pointer"
                title="上一月"
                @click="prevMonth"
              >
                <span class="material-symbols-outlined text-lg">chevron_left</span>
              </button>

              <div class="flex items-baseline gap-2 px-1 select-none">
                <span class="text-base font-bold text-on-surface font-headline-sm whitespace-nowrap">{{ displayYearMonth }}</span>
                <span v-if="loading" class="text-[11px] text-on-surface-variant whitespace-nowrap">加载中…</span>
              </div>

              <button
                type="button"
                class="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors cursor-pointer"
                title="下一月"
                @click="nextMonth"
              >
                <span class="material-symbols-outlined text-lg">chevron_right</span>
              </button>

              <button
                type="button"
                class="px-2.5 py-1 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 text-[11px] font-semibold transition-colors cursor-pointer ml-1 whitespace-nowrap"
                @click="goToday"
              >
                今天
              </button>
            </div>

            <!-- 收支类型微指标 -->
            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-on-surface-variant">
              <div class="flex items-center gap-1 whitespace-nowrap">
                <span class="w-2 h-2 rounded-full bg-primary shrink-0"></span>
                <span>日常消费</span>
              </div>
              <div class="flex items-center gap-1 whitespace-nowrap">
                <span class="w-2 h-2 rounded-full bg-secondary shrink-0"></span>
                <span>收入入账</span>
              </div>
              <div class="flex items-center gap-1 whitespace-nowrap">
                <span class="w-2 h-2 rounded-full bg-tertiary shrink-0"></span>
                <span>大额支出 ≥¥500</span>
              </div>
              <div class="flex items-center gap-1 whitespace-nowrap">
                <span class="w-2 h-2 rounded-full bg-amber-600 shrink-0"></span>
                <span>日程提醒</span>
              </div>
            </div>
          </div>

          <!-- 原生 7 列星期表头与日期网格（周一为首日） -->
          <div class="w-full">
            <div class="grid grid-cols-7 gap-2 mb-1.5">
              <div
                v-for="(label, idx) in weekdayLabels"
                :key="label"
                class="text-center text-xs font-semibold py-1 select-none"
                :class="idx >= 5 ? 'text-primary/75' : 'text-on-surface-variant'"
              >
                {{ label }}
              </div>
            </div>

            <div class="grid grid-cols-7 gap-2">
              <button
                v-for="cell in calendarCells"
                :key="cell.isoDate"
                type="button"
                class="calendar-day-tile min-h-[72px] rounded-xl p-2 flex flex-col justify-between text-left border transition-all cursor-pointer select-none overflow-hidden"
                :class="getDayTileClass(cell)"
                @click="selectDay(cell)"
              >
                <!-- 顶部：日期数字 + 日程角标/今天或节日标签 -->
                <div class="flex items-center justify-between w-full gap-1">
                  <span
                    class="font-amount-table text-xs font-bold leading-none"
                    :class="!cell.isAdjacent
                      ? (cell.isToday ? 'text-primary' : 'text-on-surface')
                      : 'text-on-surface-variant/45'"
                  >
                    {{ cell.dayNumber }}
                  </span>
                  <div class="flex items-center gap-1 shrink-0 min-w-0">
                    <span
                      v-if="getDayEventCount(cell.isoDate) > 0"
                      class="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold leading-none"
                      :title="`${getDayEventCount(cell.isoDate)} 项日程提醒`"
                    >
                      <span class="w-1 h-1 rounded-full bg-amber-600"></span>
                      {{ getDayEventCount(cell.isoDate) }}
                    </span>
                    <span
                      v-if="getDayTag(cell.isoDate, cell.isToday)"
                      class="text-[10px] leading-none whitespace-nowrap"
                      :class="getDayTagClass(cell.isoDate, cell.isToday)"
                    >
                      {{ getDayTag(cell.isoDate, cell.isToday) }}
                    </span>
                  </div>
                </div>

                <!-- 底部：当日收入/支出摘要（若同时存在则分两行完整显示） -->
                <div v-if="getDayMetrics(cell.isoDate)" class="flex flex-col gap-0.5 w-full mt-1">
                  <span
                    v-if="getDayMetrics(cell.isoDate)!.income > 0"
                    class="font-amount-table text-[10px] font-bold leading-tight text-secondary truncate"
                  >
                    +{{ formatCompactAmount(getDayMetrics(cell.isoDate)!.income) }}
                  </span>
                  <div
                    v-if="getDayMetrics(cell.isoDate)!.expense > 0"
                    class="flex items-center justify-between gap-1 w-full"
                  >
                    <span class="font-amount-table text-[10px] font-bold leading-tight text-primary truncate">
                      -{{ formatCompactAmount(getDayMetrics(cell.isoDate)!.expense) }}
                    </span>
                    <span
                      class="w-1.5 h-1.5 rounded-full shrink-0"
                      :class="getDayMetrics(cell.isoDate)!.expense >= 500 ? 'bg-tertiary' : 'bg-primary'"
                    ></span>
                  </div>
                </div>
                <div v-else-if="!cell.isAdjacent" class="text-right">
                  <span class="font-amount-table text-[10px] text-on-surface-variant/30 leading-none">-</span>
                </div>
              </button>
            </div>
          </div>

          <!-- 底部本月收支比进度条 -->
          <div class="pt-3 border-t border-surface-container-low flex flex-col gap-2">
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span class="text-on-surface-variant font-medium">
                {{ displayYearMonth }} 收支占用 ({{ monthExpenseRatioText }})
              </span>
              <span class="font-bold font-amount-table whitespace-nowrap" :class="monthSummary.net >= 0 ? 'text-secondary' : 'text-primary'">
                本月净结余 {{ monthSummary.net >= 0 ? '+' : '-' }}¥ {{ money(Math.abs(monthSummary.net)) }}
              </span>
            </div>
            <div class="w-full h-2 rounded-full bg-surface-container-highest overflow-hidden">
              <div
                class="h-full rounded-full bg-primary transition-all duration-300"
                :style="{ width: monthExpenseRatio + '%' }"
              ></div>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-on-surface-variant">
              <span>本月共记录 {{ monthSummary.count }} 笔流水 · {{ monthSummary.event_count || 0 }} 项日程</span>
              <span class="font-amount-table whitespace-nowrap">收入 ¥{{ money(monthSummary.income) }} · 支出 ¥{{ money(monthSummary.expense) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧：选定日期详情与快速录入 -->
      <div class="col-span-12 lg:col-span-5 xl:col-span-4 flex flex-col gap-4">
        <div class="bg-surface-container-lowest p-5 rounded-2xl border border-outline-variant/30 shadow-sm flex flex-col gap-3">
          <!-- 选定日期标头 -->
          <div class="flex items-start justify-between gap-2 pb-2.5 border-b border-surface-container-low">
            <div class="flex flex-col min-w-0">
              <div class="flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-primary shrink-0"></span>
                <h3 class="text-sm font-bold text-on-surface font-headline-sm truncate">{{ formattedSelectedDate }}</h3>
              </div>
              <span class="text-[11px] text-on-surface-variant mt-1">账目明细 ({{ activeDayTransactions.length }} 笔流水 · {{ activeDayEvents.length }} 项日程)</span>
            </div>
            <span class="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-semibold whitespace-nowrap shrink-0">
              真实数据
            </span>
          </div>

          <!-- 当日收支小卡片 -->
          <div class="grid grid-cols-2 gap-3 p-3 bg-surface-container-low rounded-xl border border-outline-variant/20">
            <div class="flex flex-col">
              <span class="text-[11px] text-on-surface-variant">当日支出</span>
              <span class="font-amount-table text-base text-primary font-bold mt-0.5 whitespace-nowrap">¥ {{ money(activeDayExpense) }}</span>
            </div>
            <div class="flex flex-col border-l border-surface-container-high pl-3">
              <span class="text-[11px] text-on-surface-variant">当日收入</span>
              <span class="font-amount-table text-base text-secondary font-bold mt-0.5 whitespace-nowrap">¥ {{ money(activeDayIncome) }}</span>
            </div>
          </div>

          <!-- 当日日程提醒板块 -->
          <div class="p-3 rounded-xl bg-amber-50/75 border border-amber-200/70 flex flex-col gap-2">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                <span class="material-symbols-outlined text-sm text-amber-700">event_available</span>
                <span class="whitespace-nowrap">当日日程提醒 ({{ activeDayEvents.length }})</span>
              </div>
              <button
                type="button"
                class="text-[11px] font-semibold text-amber-800 hover:text-amber-950 flex items-center gap-0.5 cursor-pointer whitespace-nowrap shrink-0"
                @click="toggleEventForm"
              >
                <span class="material-symbols-outlined text-xs">{{ showEventForm ? 'close' : 'add' }}</span>
                <span>{{ showEventForm ? '收起' : '新增日程' }}</span>
              </button>
            </div>

            <!-- 内联新增日程表单 -->
            <form v-if="showEventForm" class="flex flex-col gap-1.5 p-2.5 rounded-lg bg-white border border-amber-200" @submit.prevent="submitEvent">
              <input
                v-model.trim="eventForm.title"
                type="text"
                maxlength="120"
                required
                placeholder="日程标题，如：缴纳本月房贷 / 水电抄表"
                class="w-full px-2.5 py-1.5 rounded-md border border-outline-variant/40 text-xs focus:outline-none focus:border-primary"
              />
              <div class="grid grid-cols-2 gap-1.5">
                <input
                  v-model="eventForm.event_time"
                  type="time"
                  class="w-full px-2 py-1 rounded-md border border-outline-variant/40 text-[11px] font-mono focus:outline-none focus:border-primary"
                  title="提醒时间（可选）"
                />
                <input
                  v-model="eventForm.amount_hint"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="预计金额 ¥ (可选)"
                  class="w-full px-2 py-1 rounded-md border border-outline-variant/40 text-[11px] font-amount-table focus:outline-none focus:border-primary"
                />
              </div>
              <input
                v-model.trim="eventForm.note"
                type="text"
                maxlength="500"
                placeholder="备注说明（可选）"
                class="w-full px-2.5 py-1 rounded-md border border-outline-variant/40 text-[11px] focus:outline-none focus:border-primary"
              />
              <div class="flex items-center justify-between gap-2 pt-0.5">
                <span v-if="eventError" class="text-[10px] text-red-600 truncate">{{ eventError }}</span>
                <span v-else class="text-[10px] text-on-surface-variant">日期：{{ selectedDateStr }}</span>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    class="px-2 py-1 rounded text-[11px] text-on-surface-variant hover:bg-surface-container cursor-pointer"
                    @click="showEventForm = false"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    :disabled="eventSubmitting"
                    class="px-2.5 py-1 rounded bg-primary text-on-primary text-[11px] font-semibold hover:bg-primary/90 cursor-pointer disabled:opacity-60"
                  >
                    {{ eventSubmitting ? '保存中…' : '保存日程' }}
                  </button>
                </div>
              </div>
            </form>

            <!-- 当日日程列表 -->
            <div v-if="activeDayEvents.length > 0" class="flex flex-col gap-1.5 max-h-36 overflow-y-auto pr-0.5">
              <div
                v-for="ev in activeDayEvents"
                :key="ev.id"
                class="flex items-start justify-between gap-2 p-2 rounded-lg bg-white/90 border border-amber-200/70"
              >
                <button
                  type="button"
                  class="flex items-start gap-2 min-w-0 text-left flex-1 cursor-pointer"
                  :disabled="busyEventId === ev.id"
                  @click="toggleEventStatus(ev)"
                >
                  <span
                    class="material-symbols-outlined text-base shrink-0 mt-0.5"
                    :class="ev.status === 'done' ? 'text-secondary' : 'text-amber-700'"
                  >
                    {{ ev.status === 'done' ? 'check_circle' : 'radio_button_unchecked' }}
                  </span>
                  <div class="min-w-0 flex-1">
                    <div
                      class="text-xs font-semibold truncate"
                      :class="ev.status === 'done' ? 'line-through text-on-surface-variant' : 'text-on-surface'"
                    >
                      {{ ev.title }}
                    </div>
                    <div class="flex items-center gap-1.5 flex-wrap text-[10px] text-on-surface-variant mt-0.5">
                      <span v-if="ev.event_time" class="font-mono">{{ ev.event_time }}</span>
                      <span v-if="ev.amount_hint != null" class="font-amount-table font-semibold text-amber-800">预计 ¥{{ money(ev.amount_hint) }}</span>
                      <span v-if="ev.creator?.name">{{ ev.creator.name }}</span>
                      <span v-if="ev.note" class="truncate max-w-[140px]">· {{ ev.note }}</span>
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  class="p-0.5 rounded text-on-surface-variant/70 hover:text-error hover:bg-error-container/40 shrink-0 cursor-pointer"
                  title="删除日程"
                  :disabled="busyEventId === ev.id"
                  @click="removeEvent(ev)"
                >
                  <span class="material-symbols-outlined text-sm">delete</span>
                </button>
              </div>
            </div>
            <div v-else-if="!showEventForm" class="text-[11px] text-amber-900/70 text-center py-1 leading-relaxed">
              当日暂无日程，点击右上角「新增日程」添加缴费或记账提醒
            </div>
          </div>

          <!-- 流水列表 -->
          <div class="max-h-[260px] overflow-y-auto flex flex-col gap-1.5 pr-0.5">
            <div
              v-for="bill in activeDayTransactions"
              :key="bill.id"
              class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface-container-low/50 hover:bg-surface-container-low transition-colors group cursor-pointer border border-transparent hover:border-outline-variant/20"
              @click="showBillDetail(bill)"
            >
              <div class="flex items-center gap-2.5 min-w-0">
                <div
                  class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  :class="bill.type === 'income' ? 'bg-secondary-fixed text-secondary' : 'bg-primary-fixed text-primary'"
                >
                  <span class="material-symbols-outlined text-sm">{{ getBillIcon(bill) }}</span>
                </div>
                <div class="flex flex-col min-w-0">
                  <span class="text-xs font-semibold text-on-surface truncate group-hover:text-primary transition-colors">
                    {{ bill.merchant || bill.note || bill.category?.name || '收支记录' }}
                  </span>
                  <div class="flex items-center gap-1 text-[10px] text-on-surface-variant truncate mt-0.5">
                    <span>{{ bill.time }}</span>
                    <span>· {{ bill.category?.name || '未分类' }}</span>
                    <span v-if="bill.creator?.name">· {{ bill.creator.name }}</span>
                    <span v-if="bill.source === 'ocr'" class="material-symbols-outlined text-[10px] text-primary shrink-0" title="OCR识别">document_scanner</span>
                  </div>
                </div>
              </div>
              <span
                class="font-amount-table text-xs font-bold shrink-0 whitespace-nowrap"
                :class="bill.type === 'income' ? 'text-secondary' : 'text-primary'"
              >
                {{ bill.type === 'income' ? '+' : '-' }}¥{{ money(bill.amount) }}
              </span>
            </div>

            <div
              v-if="!activeDayTransactions.length"
              class="flex flex-col items-center justify-center text-center py-6 text-on-surface-variant"
            >
              <span class="material-symbols-outlined text-3xl text-outline-variant mb-1">event_note</span>
              <span class="text-xs">当日暂无收支流水</span>
              <span class="text-[11px] text-on-surface-variant/70 mt-0.5">可在下方快速录入或点击右上角“新增记账”</span>
            </div>
          </div>

          <!-- 原生快速录入栏 -->
          <form class="flex items-center gap-2 pt-3 border-t border-surface-container-low" @submit.prevent="handleQuickSubmit">
            <div class="flex-1 min-w-0 flex items-center gap-2 px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/30 focus-within:border-primary focus-within:bg-white transition-colors">
              <span class="material-symbols-outlined text-sm text-on-surface-variant shrink-0">add_circle_outline</span>
              <input
                v-model="quickInput"
                type="text"
                :disabled="quickSubmitting"
                placeholder="快速记一笔，如：晚餐 68"
                class="flex-1 min-w-0 bg-transparent text-xs text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              :disabled="quickSubmitting"
              class="px-3.5 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary/90 transition-colors cursor-pointer shrink-0 whitespace-nowrap disabled:opacity-60"
            >
              {{ quickSubmitting ? '录入中…' : '录入' }}
            </button>
          </form>
        </div>

        <!-- 日历记账小贴士 -->
        <div class="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30 shadow-sm flex items-start gap-3">
          <div class="w-9 h-9 rounded-xl bg-primary-container text-on-primary flex items-center justify-center shrink-0">
            <span class="material-symbols-outlined text-lg">spa</span>
          </div>
          <div class="flex flex-col min-w-0">
            <span class="text-xs font-bold text-on-surface font-headline-sm">日历记账小贴士</span>
            <p class="text-[11px] text-on-surface-variant mt-1 leading-relaxed">
              选中任意日期后，上方快捷输入框会直接将流水记入该日期；如需选择分类和账户请点击「新增记账」。
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- 3. 新增记账弹窗 -->
    <v-dialog v-model="addDialogOpen" max-width="480" :persistent="modalSubmitting">
      <v-card class="rounded-2xl bg-surface-container-lowest border border-outline-variant/30">
        <div class="p-5 flex flex-col gap-3">
          <div class="pb-2.5 text-base font-bold text-on-surface flex items-center justify-between border-b border-outline-variant/20">
            <div class="flex items-center gap-1.5">
              <span class="material-symbols-outlined text-primary">calendar_today</span>
              <span>为 {{ selectedDateStr }} 新增记账</span>
            </div>
            <v-btn icon variant="text" size="small" density="comfortable" :disabled="modalSubmitting" @click="addDialogOpen = false">
              <span class="material-symbols-outlined text-xs">close</span>
            </v-btn>
          </div>

          <div class="py-1 flex flex-col gap-3">
            <v-btn-toggle
              v-model="modalType"
              mandatory
              color="primary"
              variant="outlined"
              density="compact"
              class="w-full rounded-lg"
            >
              <v-btn value="expense" class="w-1/2 text-xs font-bold">支出记账</v-btn>
              <v-btn value="income" class="w-1/2 text-xs font-bold">收入入账</v-btn>
            </v-btn-toggle>

            <v-text-field
              v-model="modalAmount"
              type="number"
              step="0.01"
              label="金额 *"
              prefix="¥"
              placeholder="0.00"
              variant="outlined"
              density="compact"
              color="primary"
              hide-details
              class="font-amount-display"
            />

            <v-text-field
              v-model="modalTitle"
              label="商户或用途说明"
              placeholder="例如：早市水果采买、咖啡简餐"
              variant="outlined"
              density="compact"
              color="primary"
              hide-details
            />

            <div class="grid grid-cols-2 gap-2.5">
              <v-select
                v-model="modalCategoryId"
                :items="modalCategoryOptions"
                item-title="label"
                item-value="value"
                label="分类 *"
                variant="outlined"
                density="compact"
                color="primary"
                hide-details
              />
              <v-select
                v-model="modalAccountId"
                :items="accountOptions"
                item-title="label"
                item-value="value"
                label="支付账户 *"
                variant="outlined"
                density="compact"
                color="primary"
                no-data-text="暂无账户，请先去设置添加"
                hide-details
              />
            </div>

            <p v-if="modalError" role="alert" class="text-red-600 text-xs">{{ modalError }}</p>
            <router-link v-if="!accountOptions.length" to="/settings" class="text-primary text-xs">
              暂无支付方式，前往设置添加 →
            </router-link>
          </div>

          <div class="pt-3 border-t border-outline-variant/20 flex items-center justify-end gap-2">
            <v-btn variant="text" size="small" class="rounded-lg text-xs" :disabled="modalSubmitting" @click="addDialogOpen = false">取消</v-btn>
            <v-btn
              color="primary"
              variant="flat"
              size="small"
              class="rounded-lg text-xs font-bold px-4"
              :loading="modalSubmitting"
              :disabled="modalSubmitting"
              @click="submitModal"
            >
              确认记入
            </v-btn>
          </div>
        </div>
      </v-card>
    </v-dialog>

    <!-- 4. 轻量提示 Toast -->
    <v-snackbar
      v-model="toastVisible"
      :timeout="2600"
      color="inverse-surface"
      location="bottom right"
      rounded="lg"
    >
      <div class="flex items-center gap-2 text-xs">
        <span class="material-symbols-outlined text-sm text-primary">check_circle</span>
        <span>{{ toastText }}</span>
      </div>
    </v-snackbar>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useLedgerStore } from '../stores/ledger'
import { calendarApi, type CalendarResponse, type CalendarTransaction, type CalendarEventRecord } from '../api/calendar'
import { categoryApi, flattenLeaves } from '../api/category'
import { accountApi } from '../api/account'
import { transactionApi } from '../api/transaction'
import type { CategoryGroup, CategoryType, Account } from '../interfaces'

const ledgerStore = useLedgerStore()

const money = (value: number) =>
  Number(value || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const toIsoDate = (d: Date) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const today = new Date()
const todayIso = toIsoDate(today)
const pickerDate = ref<any>(new Date(today.getFullYear(), today.getMonth(), today.getDate()))

const selectedDateObj = computed(() => {
  const d = pickerDate.value ? new Date(pickerDate.value) : new Date()
  return Number.isNaN(d.getTime()) ? new Date() : d
})

const selectedDateStr = computed(() => toIsoDate(selectedDateObj.value))
const activeMonthStr = computed(() => selectedDateStr.value.slice(0, 7))
const displayYearMonth = computed(() => {
  const d = selectedDateObj.value
  return `${d.getFullYear()}年 ${d.getMonth() + 1}月`
})

const calendarData = ref<CalendarResponse | null>(null)
const loading = ref(false)
const loadError = ref('')
let requestVersion = 0

const monthSummary = computed(() => calendarData.value?.summary ?? { income: 0, expense: 0, net: 0, count: 0, event_count: 0 })
const availableMonths = computed(() => calendarData.value?.available_months ?? [])

const monthExpenseRatio = computed(() => {
  if (monthSummary.value.income <= 0) return monthSummary.value.expense > 0 ? 100 : 0
  return Math.min(100, Math.round((monthSummary.value.expense / monthSummary.value.income) * 1000) / 10)
})
const monthExpenseRatioText = computed(() => {
  if (monthSummary.value.income <= 0) return monthSummary.value.expense > 0 ? '暂无本月收入' : '暂无收支'
  return `支出占收入 ${monthExpenseRatio.value}%`
})

const categoryGroups = ref<CategoryGroup[]>([])
const accounts = ref<Account[]>([])

async function loadRefs() {
  try {
    const [tree, list] = await Promise.all([categoryApi.tree(), accountApi.list()])
    categoryGroups.value = tree
    accounts.value = list
  } catch {
    // 忽略预加载失败，打开弹窗时会再尝试拉取
  }
}

async function loadCalendar() {
  const version = ++requestVersion
  const ledgerId = ledgerStore.currentLedgerId
  if (!ledgerId) {
    calendarData.value = null
    loading.value = false
    return
  }
  loading.value = true
  loadError.value = ''
  try {
    const res = await calendarApi.get(ledgerId, activeMonthStr.value)
    if (version !== requestVersion) return
    calendarData.value = res
  } catch (e) {
    if (version !== requestVersion) return
    loadError.value = e instanceof Error ? e.message : '日历数据加载失败'
  } finally {
    if (version === requestVersion) loading.value = false
  }
}

watch([() => ledgerStore.currentLedgerId, activeMonthStr], () => {
  void loadCalendar()
})

const shiftMonth = (delta: number) => {
  const d = selectedDateObj.value
  const target = new Date(d.getFullYear(), d.getMonth() + delta, 1)
  pickerDate.value = target
}
const prevMonth = () => shiftMonth(-1)
const nextMonth = () => shiftMonth(1)
const goToday = () => {
  pickerDate.value = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  showToast('已定位至今天')
}
const jumpToMonth = (ym: string) => {
  const [y, m] = ym.split('-').map(Number)
  if (!y || !m) return
  pickerDate.value = new Date(y, m - 1, 1)
}

const formattedSelectedDate = computed(() => {
  const d = selectedDateObj.value
  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${weekdays[d.getDay()] || ''}`
})

const fixedSolarHolidays: Record<string, string> = {
  '01-01': '元旦',
  '05-01': '劳动节',
  '10-01': '国庆',
}

const getDayTag = (isoDate: string, isTodayFlag?: boolean) => {
  if (isTodayFlag || isoDate === todayIso) return '今天'
  return fixedSolarHolidays[isoDate.slice(5)] || ''
}

const getDayTagClass = (isoDate: string, isTodayFlag?: boolean) => {
  if (isTodayFlag || isoDate === todayIso) return 'text-primary font-bold'
  return 'text-tertiary font-semibold'
}

const formatCompactAmount = (val: number) => {
  if (val >= 10000) return `${(val / 1000).toFixed(1)}k`
  if (val >= 1000) return `${(val / 1000).toFixed(1)}k`
  return `¥${Math.round(val * 10) / 10}`
}

const weekdayLabels = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']

interface CalendarCell {
  dateObj: Date
  isoDate: string
  dayNumber: number
  isAdjacent: boolean
  isToday: boolean
  isSelected: boolean
}

const calendarCells = computed<CalendarCell[]>(() => {
  const current = selectedDateObj.value
  const year = current.getFullYear()
  const month = current.getMonth()
  const firstDay = new Date(year, month, 1)
  const leadingDays = (firstDay.getDay() + 6) % 7 // 周一为 0
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const totalCells = Math.ceil((leadingDays + daysInMonth) / 7) * 7
  const selectedIso = selectedDateStr.value

  const cells: CalendarCell[] = []
  for (let i = 0; i < totalCells; i++) {
    const d = new Date(year, month, 1 - leadingDays + i)
    const iso = toIsoDate(d)
    cells.push({
      dateObj: d,
      isoDate: iso,
      dayNumber: d.getDate(),
      isAdjacent: d.getMonth() !== month,
      isToday: iso === todayIso,
      isSelected: iso === selectedIso,
    })
  }
  return cells
})

const getDayMetrics = (isoDate: string) => {
  const day = calendarData.value?.days?.[isoDate]
  if (!day || day.count === 0) return null
  return day
}

const getDayTileClass = (cell: CalendarCell) => {
  if (cell.isSelected) {
    return 'bg-primary-fixed/55 border-primary border-2 shadow-xs'
  }
  if (cell.isToday) {
    return 'bg-primary-fixed/20 border-primary/50 border-2 hover:bg-primary-fixed/35'
  }
  if (cell.isAdjacent) {
    return 'bg-surface-container-low/40 opacity-45 hover:opacity-80 border-transparent'
  }
  return 'bg-surface-container-low hover:bg-surface-container border-transparent'
}

const selectDay = (cell: CalendarCell) => {
  pickerDate.value = new Date(cell.dateObj.getFullYear(), cell.dateObj.getMonth(), cell.dateObj.getDate())
}

const getDayEventCount = (isoDate: string) =>
  calendarData.value?.days?.[isoDate]?.event_count ?? 0

const activeDayTransactions = computed<CalendarTransaction[]>(() => {
  const list = calendarData.value?.transactions ?? []
  return list.filter(tx => tx.date === selectedDateStr.value)
})

const activeDayEvents = computed<CalendarEventRecord[]>(() => {
  const list = calendarData.value?.events ?? []
  return list.filter(ev => ev.event_date === selectedDateStr.value)
})

// 当日日程增删改
const showEventForm = ref(false)
const eventSubmitting = ref(false)
const eventError = ref('')
const busyEventId = ref<number | null>(null)
const eventForm = ref({
  title: '',
  event_time: '',
  amount_hint: '',
  note: '',
})

const toggleEventForm = () => {
  eventError.value = ''
  showEventForm.value = !showEventForm.value
}

const submitEvent = async () => {
  const ledgerId = ledgerStore.currentLedgerId
  if (!ledgerId || eventSubmitting.value) return
  eventError.value = ''
  const title = eventForm.value.title.trim()
  if (!title) { eventError.value = '请输入日程标题'; return }

  const rawHint = eventForm.value.amount_hint.trim()
  const amountHint = rawHint === '' ? null : Number(rawHint)
  if (amountHint !== null && (!Number.isFinite(amountHint) || amountHint < 0)) {
    eventError.value = '预计金额不能为负数'
    return
  }

  eventSubmitting.value = true
  try {
    await calendarApi.createEvent(ledgerId, {
      title,
      event_date: selectedDateStr.value,
      event_time: eventForm.value.event_time || null,
      amount_hint: amountHint,
      note: eventForm.value.note.trim() || null,
    })
    eventForm.value = { title: '', event_time: '', amount_hint: '', note: '' }
    showEventForm.value = false
    await loadCalendar()
    showToast(`已添加日程「${title}」`)
  } catch (e) {
    eventError.value = e instanceof Error ? e.message : '添加日程失败'
  } finally {
    eventSubmitting.value = false
  }
}

const toggleEventStatus = async (ev: CalendarEventRecord) => {
  const ledgerId = ledgerStore.currentLedgerId
  if (!ledgerId || busyEventId.value !== null) return
  busyEventId.value = ev.id
  const nextStatus = ev.status === 'done' ? 'pending' : 'done'
  try {
    await calendarApi.updateEvent(ledgerId, ev.id, { status: nextStatus })
    await loadCalendar()
    showToast(nextStatus === 'done' ? `已完成「${ev.title}」` : `已恢复待办「${ev.title}」`)
  } catch (e) {
    showToast(e instanceof Error ? e.message : '更新日程状态失败')
  } finally {
    busyEventId.value = null
  }
}

const removeEvent = async (ev: CalendarEventRecord) => {
  const ledgerId = ledgerStore.currentLedgerId
  if (!ledgerId || busyEventId.value !== null) return
  busyEventId.value = ev.id
  try {
    await calendarApi.deleteEvent(ledgerId, ev.id)
    await loadCalendar()
    showToast(`已删除日程「${ev.title}」`)
  } catch (e) {
    showToast(e instanceof Error ? e.message : '删除日程失败')
  } finally {
    busyEventId.value = null
  }
}

const activeDayExpense = computed(() =>
  activeDayTransactions.value.filter(b => b.type === 'expense').reduce((acc, b) => acc + b.amount, 0)
)
const activeDayIncome = computed(() =>
  activeDayTransactions.value.filter(b => b.type === 'income').reduce((acc, b) => acc + b.amount, 0)
)

const getBillIcon = (bill: CalendarTransaction) => {
  if (bill.type === 'income') return 'payments'
  const catName = bill.category?.parent_name || bill.category?.name || ''
  if (catName.includes('餐') || catName.includes('食')) return 'restaurant'
  if (catName.includes('生鲜') || catName.includes('买')) return 'shopping_basket'
  if (catName.includes('交通') || catName.includes('车')) return 'directions_car'
  if (catName.includes('医')) return 'medical_services'
  if (catName.includes('居') || catName.includes('水电')) return 'bolt'
  return 'receipt_long'
}

const buildOccurredAtForSelectedDate = () => {
  const now = new Date()
  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  const ss = String(now.getSeconds()).padStart(2, '0')
  return `${selectedDateStr.value} ${hh}:${mm}:${ss}`
}

// 快速添加单笔（直接写入后端）
const quickInput = ref('')
const quickSubmitting = ref(false)
const handleQuickSubmit = async () => {
  const txt = quickInput.value.trim()
  if (!txt || quickSubmitting.value) return
  const ledgerId = ledgerStore.currentLedgerId
  if (!ledgerId) { showToast('请先选择账本'); return }

  const match = txt.match(/\d+(\.\d{1,2})?/)
  if (!match) { showToast('请包含金额数字，例如：晚餐 68'); return }
  const amt = parseFloat(match[0])
  if (!Number.isFinite(amt) || amt < 0.01) { showToast('金额必须大于等于 0.01'); return }
  const title = txt.replace(match[0], '').trim() || '日常消费'

  quickSubmitting.value = true
  try {
    if (!categoryGroups.value.length || !accounts.value.length) {
      await loadRefs()
    }
    const defaultCategory = flattenLeaves(categoryGroups.value.filter(g => g.type === 'expense'))[0]
    const defaultAccount = accounts.value[0]
    if (!defaultCategory) { showToast('分类尚未加载完成，请稍后重试'); return }
    if (!defaultAccount) { showToast('暂无支付账户，请先前往“个人设置”添加支付方式'); return }

    await transactionApi.create(ledgerId, {
      type: 'expense',
      amount: amt,
      category_id: defaultCategory.id,
      account_id: defaultAccount.id,
      occurred_at: buildOccurredAtForSelectedDate(),
      merchant: title,
      source: 'manual',
    })
    quickInput.value = ''
    window.dispatchEvent(new Event('transactions-updated'))
    showToast(`已为 ${selectedDateStr.value} 记入「${title}」¥${money(amt)}`)
  } catch (e) {
    showToast(e instanceof Error ? e.message : '快速记账失败')
  } finally {
    quickSubmitting.value = false
  }
}

// 新增弹窗
const addDialogOpen = ref(false)
const modalType = ref<CategoryType>('expense')
const modalAmount = ref('')
const modalTitle = ref('')
const modalCategoryId = ref<number | null>(null)
const modalAccountId = ref<number | null>(null)
const modalSubmitting = ref(false)
const modalError = ref('')

const modalCategoryOptions = computed(() =>
  flattenLeaves(categoryGroups.value.filter(g => g.type === modalType.value)).map(leaf => ({
    label: `${leaf.parentName} · ${leaf.name}`,
    value: leaf.id,
  }))
)
const accountOptions = computed(() => accounts.value.map(a => ({ label: a.name, value: a.id })))

watch(modalType, () => {
  modalCategoryId.value = modalCategoryOptions.value[0]?.value ?? null
})

const openAddDialog = async () => {
  modalAmount.value = ''
  modalTitle.value = ''
  modalType.value = 'expense'
  modalError.value = ''
  addDialogOpen.value = true
  await loadRefs()
  modalCategoryId.value = modalCategoryOptions.value[0]?.value ?? null
  modalAccountId.value = accountOptions.value[0]?.value ?? null
}

const submitModal = async () => {
  if (modalSubmitting.value) return
  const ledgerId = ledgerStore.currentLedgerId
  modalError.value = ''
  if (!ledgerId) { modalError.value = '请先选择账本'; return }
  const amt = parseFloat(modalAmount.value)
  if (!Number.isFinite(amt) || amt < 0.01) { modalError.value = '请输入有效金额（至少 0.01）'; return }
  if (!modalCategoryId.value) { modalError.value = '请选择分类'; return }
  if (!modalAccountId.value) { modalError.value = '请选择支付账户'; return }

  modalSubmitting.value = true
  try {
    await transactionApi.create(ledgerId, {
      type: modalType.value,
      amount: amt,
      category_id: modalCategoryId.value,
      account_id: modalAccountId.value,
      occurred_at: buildOccurredAtForSelectedDate(),
      merchant: modalTitle.value.trim() || undefined,
      source: 'manual',
    })
    addDialogOpen.value = false
    window.dispatchEvent(new Event('transactions-updated'))
    showToast(`已成功为 ${selectedDateStr.value} 记入 ¥${money(amt)}`)
  } catch (e) {
    modalError.value = e instanceof Error ? e.message : '记账失败，请重试'
  } finally {
    modalSubmitting.value = false
  }
}

const showBillDetail = (bill: CalendarTransaction) => {
  const title = bill.merchant || bill.note || bill.category?.name || '收支记录'
  const acc = bill.account?.name || '已删除账户'
  showToast(`${title} · ¥${money(bill.amount)} · ${acc}`)
}

const toastVisible = ref(false)
const toastText = ref('')
const showToast = (msg: string) => {
  toastText.value = msg
  toastVisible.value = true
}

onMounted(() => {
  void loadRefs()
  void loadCalendar()
  window.addEventListener('transactions-updated', loadCalendar)
  window.addEventListener('payment-accounts-updated', loadRefs)
})

onUnmounted(() => {
  requestVersion++
  window.removeEventListener('transactions-updated', loadCalendar)
  window.removeEventListener('payment-accounts-updated', loadRefs)
})
</script>

<style scoped>
.calendar-day-tile {
  position: relative;
  transition: transform 0.16s ease, box-shadow 0.16s ease, background-color 0.16s ease, border-color 0.16s ease;
}

.calendar-day-tile:hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
}
</style>
