<template>
  <div class="w-full max-w-[1560px] mx-auto px-4 sm:px-6 py-5 flex flex-col gap-5">
    <p v-if="loadError" role="alert" class="text-red-600 text-xs">
      {{ loadError }}
      <button type="button" class="underline ml-1 cursor-pointer" @click="loadAnalytics">重试</button>
    </p>

    <!-- 1. 顶部工具栏与协同控制 -->
    <section class="flex flex-wrap items-center justify-between gap-3 bg-surface-container-lowest px-5 py-3 rounded-xl shadow-sm border border-outline-variant/20">
      <div class="flex flex-wrap items-center gap-3">
        <!-- 走势周期维度切换 -->
        <div class="flex items-center gap-1 bg-surface-container-low p-1 rounded-xl">
          <button
            v-for="tab in timeTabs"
            :key="tab.id"
            class="px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer"
            :class="activeTab === tab.id
              ? 'bg-primary-container text-on-primary font-semibold shadow-sm'
              : 'text-on-surface-variant hover:text-on-surface'"
            type="button"
            @click="switchTimeTab(tab.id)"
          >
            {{ tab.label }}
          </button>
        </div>

        <!-- 年份选择器（月度/季度维度生效） -->
        <div v-if="activeTab !== 'year' && availableYears.length" class="relative flex items-center">
          <select
            v-model="selectedYear"
            class="h-8 bg-surface-container-low text-on-surface rounded-xl pl-3 pr-7 text-xs font-semibold appearance-none cursor-pointer border border-outline-variant/20 focus:outline-none"
          >
            <option v-for="y in availableYears" :key="y" :value="y">{{ y }} 年</option>
          </select>
          <span class="material-symbols-outlined absolute right-2 pointer-events-none text-on-surface-variant text-sm">expand_more</span>
        </div>

        <!-- 成员筛选 (仅在账本有多位成员时显示) -->
        <div v-if="ledgerStore.hasMultipleMembers" class="h-4 w-px bg-outline-variant/60 hidden sm:block"></div>
        <div v-if="ledgerStore.hasMultipleMembers" class="flex items-center gap-1.5 text-xs flex-wrap">
          <span class="text-on-surface-variant text-label-sm font-medium">账本成员:</span>
          <button
            class="px-2.5 py-1 rounded-lg text-xs transition-all cursor-pointer flex items-center gap-1"
            :class="activeMemberId === 'all'
              ? 'bg-primary-fixed text-on-primary-fixed-variant font-semibold'
              : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'"
            type="button"
            @click="switchMember('all')"
          >
            <span v-if="activeMemberId === 'all'" class="w-1.5 h-1.5 rounded-full bg-primary"></span>
            全部
          </button>
          <button
            v-for="m in ledgerStore.currentMembers"
            :key="m.id"
            class="px-2.5 py-1 rounded-lg text-xs transition-all cursor-pointer flex items-center gap-1"
            :class="activeMemberId === m.id
              ? 'bg-primary-fixed text-on-primary-fixed-variant font-semibold'
              : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'"
            type="button"
            @click="switchMember(m.id)"
          >
            <span v-if="activeMemberId === m.id" class="w-1.5 h-1.5 rounded-full bg-primary"></span>
            {{ m.name }}
          </button>
        </div>
      </div>

      <!-- 右侧统计周期与报表提示 -->
      <div class="flex items-center gap-3">
        <div class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container-low text-on-surface text-xs font-medium">
          <span class="material-symbols-outlined text-sm text-on-surface-variant">date_range</span>
          <span>{{ analytics?.date_range_label || (loading ? '加载中…' : '暂无范围') }}</span>
        </div>

        <button
          id="exportBtn"
          class="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary-container text-on-primary text-xs font-semibold hover:bg-primary transition-colors shadow-sm cursor-pointer"
          type="button"
          @click="triggerExport"
        >
          <span class="material-symbols-outlined text-sm">file_download</span>
          <span>导出年度账目报表</span>
        </button>
      </div>
    </section>

    <!-- 2. 核心 KPI 指标卡片 (全部来自后端真实聚合) -->
    <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <!-- KPI 1: 活跃月均支出 -->
      <div class="p-4 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden border border-outline-variant/20">
        <div class="flex items-center justify-between mb-1">
          <span class="text-label-md text-xs text-on-surface-variant">{{ ledgerStore.hasMultipleMembers ? '活跃月均支出' : '个人月均支出' }}</span>
          <div class="w-7 h-7 rounded-full bg-secondary-container/40 flex items-center justify-center text-secondary">
            <span class="material-symbols-outlined text-sm">trending_down</span>
          </div>
        </div>
        <div class="flex flex-col gap-1">
          <div class="flex items-baseline gap-1">
            <span class="font-headline-sm text-sm text-on-surface-variant">¥</span>
            <span class="font-amount-display text-2xl font-bold text-on-surface tracking-tight">{{ money(kpi.avg_monthly_expense) }}</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] bg-secondary-container text-secondary font-semibold">
              {{ kpi.active_months }} 个活跃月
            </span>
            <span class="text-on-surface-variant text-[11px]">周期总支出 ¥{{ money(kpi.total_expense) }}</span>
          </div>
        </div>
      </div>

      <!-- KPI 2: 实际储蓄率 -->
      <div class="p-4 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden border border-outline-variant/20">
        <div class="flex items-center justify-between mb-1">
          <span class="text-label-md text-xs text-on-surface-variant">实际储蓄率</span>
          <div class="w-7 h-7 rounded-full bg-primary-container/40 flex items-center justify-center text-primary">
            <span class="material-symbols-outlined text-sm">savings</span>
          </div>
        </div>
        <div class="flex flex-col gap-1">
          <div class="flex items-baseline gap-1">
            <span class="font-amount-display text-2xl font-bold text-on-surface tracking-tight">
              {{ kpi.savings_rate !== null ? kpi.savings_rate.toFixed(1) : '--' }}
            </span>
            <span v-if="kpi.savings_rate !== null" class="text-headline-sm text-primary font-semibold">%</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] bg-secondary-fixed text-on-secondary-fixed font-semibold">
              {{ savingsGrade }}
            </span>
            <span class="text-on-surface-variant text-[11px]">
              净结余 {{ kpi.net_savings >= 0 ? '+' : '-' }}¥{{ money(Math.abs(kpi.net_savings)) }}
            </span>
          </div>
        </div>
      </div>

      <!-- KPI 3: 最大单项支出分类 -->
      <div class="p-4 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden border border-outline-variant/20">
        <div class="flex items-center justify-between mb-1">
          <span class="text-label-md text-xs text-on-surface-variant">最大单项支出分类</span>
          <div class="w-7 h-7 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant">
            <span class="material-symbols-outlined text-sm">category</span>
          </div>
        </div>
        <div class="flex flex-col gap-1">
          <div class="flex items-baseline justify-between">
            <span class="text-base font-semibold text-on-surface truncate">{{ kpi.top_category?.name || '暂无支出' }}</span>
            <span class="font-amount-table text-xs text-on-primary-container bg-primary-fixed px-2 py-0.5 rounded-full font-semibold">
              {{ kpi.top_category ? `${kpi.top_category.percent}%` : '0%' }}
            </span>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-on-surface-variant text-[11px]">
              {{ kpi.top_category ? `累计 ¥${money(kpi.top_category.amount)}` : '暂无消费记录' }}
            </span>
          </div>
        </div>
      </div>

      <!-- KPI 4: 当期总收入与记录数 -->
      <div class="p-4 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden border border-outline-variant/20">
        <div class="flex items-center justify-between mb-1">
          <span class="text-label-md text-xs text-on-surface-variant">周期累计总收入</span>
          <div class="w-7 h-7 rounded-full bg-secondary-container/40 flex items-center justify-center text-secondary">
            <span class="material-symbols-outlined text-sm">account_balance_wallet</span>
          </div>
        </div>
        <div class="flex flex-col gap-1">
          <div class="flex items-baseline gap-1">
            <span class="font-headline-sm text-sm text-on-surface-variant">¥</span>
            <span class="font-amount-display text-2xl font-bold text-secondary tracking-tight">{{ money(kpi.total_income) }}</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-on-surface-variant text-[11px]">共 {{ kpi.transaction_count }} 笔有效流水</span>
          </div>
        </div>
      </div>
    </section>

    <!-- 3. 收支走势与储蓄复合可视化 -->
    <section class="p-5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col gap-4 border border-outline-variant/20">
      <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-2 border-b border-surface-container-high/60">
        <div>
          <h2 class="font-headline-sm text-base text-on-surface font-bold tracking-tight">
            {{ chartTitle }}
          </h2>
          <p class="text-xs text-on-surface-variant mt-0.5">
            柱状反映周期总流入与总支出，折线反映各期实际留存结余
          </p>
        </div>

        <div class="flex items-center gap-4 flex-wrap text-xs select-none">
          <div
            class="flex items-center gap-1.5 cursor-pointer transition-opacity"
            :class="{ 'opacity-40': !showIncome }"
            @click="toggleSeries('收入')"
          >
            <span class="w-3 h-3 rounded-sm bg-[#41674c]"></span>
            <span class="text-on-surface-variant">总流入 (收入)</span>
          </div>
          <div
            class="flex items-center gap-1.5 cursor-pointer transition-opacity"
            :class="{ 'opacity-40': !showExpense }"
            @click="toggleSeries('支出')"
          >
            <span class="w-3 h-3 rounded-sm bg-[#d97757]"></span>
            <span class="text-on-surface-variant">总支出</span>
          </div>
          <div
            class="flex items-center gap-1.5 cursor-pointer transition-opacity"
            :class="{ 'opacity-40': !showSavings }"
            @click="toggleSeries('净结余')"
          >
            <span class="w-3 h-0.5 bg-[#99462a]"></span>
            <span class="w-2 h-2 rounded-full bg-[#99462a] -ml-2.5"></span>
            <span class="text-on-surface-variant">当期留存结余 (储蓄)</span>
          </div>
        </div>
      </div>

      <div class="w-full relative overflow-x-auto">
        <div
          ref="trendChartRef"
          style="width: 100%; min-width: 760px; height: 320px; min-height: 320px;"
        ></div>
      </div>
    </section>

    <!-- 4. 深度穿透双栏分析：支出构成 vs 成员分工 / 个人支出结构 -->
    <section class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      <!-- 左栏 (7列)：多层级支出分类构成 -->
      <div class="lg:col-span-7 bg-surface-container-lowest p-5 rounded-xl shadow-sm flex flex-col justify-between gap-4 border border-outline-variant/20 h-full">
        <div class="flex items-center justify-between pb-2 border-b border-surface-container-high/60">
          <div>
            <h3 class="font-headline-sm text-base text-on-surface font-bold">支出分类构成</h3>
            <p class="text-xs text-on-surface-variant mt-0.5">{{ analytics?.date_range_label || '' }} 一级分类穿透分析</p>
          </div>
          <span class="text-xs px-2.5 py-1 rounded-full bg-surface-container-high text-on-surface font-medium">
            共计 {{ currentExpenseBreakdown.length }} 类支出
          </span>
        </div>

        <div v-if="currentExpenseBreakdown.length" class="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          <div class="sm:col-span-5 flex flex-col items-center justify-center relative py-2">
            <div
              ref="pieChartRef"
              style="width: 176px; height: 176px; min-width: 176px; min-height: 176px;"
            ></div>
            <div class="absolute flex flex-col items-center justify-center pointer-events-none text-center select-none" style="width: 100px;">
              <span class="text-[11px] text-on-surface-variant truncate max-w-[90px]">{{ donutCenterInfo.label }}</span>
              <span class="font-amount-table text-base sm:text-lg text-on-surface font-bold mt-0.5">{{ donutCenterInfo.value }}</span>
              <span v-if="donutCenterInfo.sub" class="text-[10px] text-primary font-semibold">{{ donutCenterInfo.sub }}</span>
            </div>
          </div>

          <div class="sm:col-span-7 flex flex-col gap-2.5 max-h-[260px] overflow-y-auto pr-1">
            <div
              v-for="item in currentExpenseBreakdown"
              :key="item.name"
              class="flex flex-col gap-1 p-1 rounded-lg transition-colors cursor-pointer"
              :class="{ 'bg-surface-container-low': activeCategoryName === item.name }"
              @mouseenter="onCategoryHover(item)"
              @mouseleave="onCategoryLeave"
            >
              <div class="flex items-center justify-between text-xs">
                <div class="flex items-center gap-1.5">
                  <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: item.color }"></span>
                  <span class="font-medium text-on-surface text-xs truncate max-w-[140px]">{{ item.name }}</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="font-amount-table text-xs text-on-surface font-semibold">¥{{ money(item.amount) }}</span>
                  <span class="text-on-surface-variant text-[11px]">{{ item.percent }}%</span>
                </div>
              </div>
              <div class="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
                <div
                  class="h-full rounded-full transition-all duration-500"
                  :style="{ width: item.percent + '%', backgroundColor: item.color }"
                ></div>
              </div>
            </div>
          </div>
        </div>
        <div v-else class="flex-1 flex flex-col items-center justify-center py-12 text-xs text-on-surface-variant">
          <span class="material-symbols-outlined text-3xl text-outline-variant mb-1">pie_chart</span>
          <span>当前筛选周期内暂无支出记录</span>
        </div>
      </div>

      <!-- 右栏 (5列)：成员支出分工 (多人账本) -->
      <div v-if="ledgerStore.hasMultipleMembers" class="lg:col-span-5 bg-surface-container-lowest p-5 rounded-xl shadow-sm flex flex-col gap-3.5 border border-outline-variant/20 justify-between h-full">
        <div class="flex items-center justify-between pb-2 border-b border-surface-container-high/60">
          <div>
            <h3 class="font-headline-sm text-base text-on-surface font-bold">账本成员支出分工</h3>
            <p class="text-xs text-on-surface-variant mt-0.5">当前统计周期各成员真实支出汇总</p>
          </div>
          <span class="text-xs px-2.5 py-1 rounded-full bg-surface-container-high text-on-surface font-medium flex items-center gap-1">
            <span class="material-symbols-outlined text-xs text-secondary">diversity_3</span>
            <span>共 {{ currentDivisionList.length }} 位成员</span>
          </span>
        </div>

        <template v-if="currentDivisionList.length">
          <div class="flex flex-col gap-1.5 bg-surface-container-low p-2.5 rounded-xl border border-outline-variant/20">
            <div class="w-full h-2.5 rounded-full flex overflow-hidden bg-surface-container-highest">
              <div
                v-for="m in currentDivisionList"
                :key="m.id"
                class="h-full transition-all duration-300 cursor-pointer relative"
                :style="{ width: m.percent + '%', backgroundColor: m.color }"
                :class="{ 'opacity-100 ring-2 ring-white z-10': activeDivisionMemberId === m.id, 'opacity-85 hover:opacity-100': activeDivisionMemberId !== m.id }"
                :title="`${m.name}: ¥${money(m.amount)} (${m.percent}%)`"
                @click="activeDivisionMemberId = m.id"
              ></div>
            </div>
            <div class="flex items-center justify-between text-[11px] text-on-surface-variant pt-0.5 px-0.5 flex-wrap gap-x-2">
              <div
                v-for="m in currentDivisionList"
                :key="m.id"
                class="flex items-center gap-1 cursor-pointer transition-opacity"
                :class="activeDivisionMemberId === m.id ? 'opacity-100 font-semibold text-on-surface' : 'opacity-75 hover:opacity-100'"
                @click="activeDivisionMemberId = m.id"
              >
                <span class="w-2 h-2 rounded-full" :style="{ backgroundColor: m.color }"></span>
                <span>{{ m.name }}</span>
                <span class="font-amount-table text-[10px]">¥{{ money(m.amount) }} ({{ m.percent }}%)</span>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2 overflow-x-auto py-0.5">
            <button
              v-for="m in currentDivisionList"
              :key="m.id"
              type="button"
              class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs transition-all cursor-pointer shrink-0 border"
              :class="activeDivisionMemberId === m.id
                ? 'bg-primary/10 border-primary text-primary font-bold shadow-sm'
                : 'bg-surface-container-low border-outline-variant/20 text-on-surface-variant hover:bg-surface-container'"
              @click="activeDivisionMemberId = m.id"
            >
              <img :src="m.avatar" :alt="m.name" class="w-5 h-5 rounded-full object-cover" />
              <span>{{ m.name }}</span>
              <span class="text-[10px] font-amount-table opacity-80">{{ m.percent }}%</span>
            </button>
          </div>

          <div v-if="focusedDivisionMember" class="p-3.5 rounded-xl bg-surface-container-low flex flex-col gap-2.5 border border-outline-variant/20 transition-all">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2.5">
                <img
                  :src="focusedDivisionMember.avatar"
                  :alt="focusedDivisionMember.name"
                  class="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm shrink-0"
                />
                <div class="flex flex-col">
                  <div class="flex items-center gap-1.5">
                    <span class="text-sm text-on-surface font-bold">{{ focusedDivisionMember.name }}</span>
                    <span class="px-1.5 py-0.2 rounded bg-primary/10 text-primary text-[10px] font-medium">
                      {{ focusedDivisionMember.role }}
                    </span>
                  </div>
                  <span class="text-[11px] text-on-surface-variant mt-0.5">共记支出 {{ focusedDivisionMember.count }} 笔</span>
                </div>
              </div>

              <div class="flex flex-col items-end">
                <span class="font-amount-table text-base font-bold text-on-surface">¥{{ money(focusedDivisionMember.amount) }}</span>
                <span class="text-[10px] text-secondary font-semibold">占账本支出 {{ focusedDivisionMember.percent }}%</span>
              </div>
            </div>

            <div v-if="focusedDivisionMember.top_categories.length" class="grid grid-cols-3 gap-2 pt-1 border-t border-outline-variant/20">
              <div v-for="item in focusedDivisionMember.top_categories" :key="item.label" class="flex flex-col gap-1">
                <div class="flex items-center justify-between text-[11px]">
                  <span class="text-on-surface-variant truncate max-w-[65px]">{{ item.label }}</span>
                  <span class="font-amount-table font-semibold text-on-surface text-[10px]">{{ item.percent }}%</span>
                </div>
                <div class="w-full bg-surface-container-high h-1.5 rounded-full overflow-hidden">
                  <div
                    class="h-full rounded-full transition-all duration-500"
                    :style="{ width: item.percent + '%', backgroundColor: focusedDivisionMember.color }"
                  ></div>
                </div>
              </div>
            </div>
            <p v-else class="text-[11px] text-on-surface-variant pt-1 border-t border-outline-variant/20">该成员在当前周期暂无支出</p>
          </div>

          <div class="flex items-center justify-between px-3 py-2 rounded-lg bg-surface-container-high/50 text-on-surface-variant text-xs border border-outline-variant/20">
            <span class="text-[11px]">周期统计：{{ analytics?.date_range_label }}</span>
            <button
              v-if="currentDivisionList.length > 1"
              type="button"
              class="text-[11px] text-primary hover:underline font-semibold cursor-pointer shrink-0 ml-2"
              @click="nextDivisionMember"
            >
              看下一位 →
            </button>
          </div>
        </template>
      </div>

      <!-- 右栏 (5列)：个人消费结构画像 (单人账本，基于真实流水计算) -->
      <div v-else class="lg:col-span-5 bg-surface-container-lowest p-5 rounded-xl shadow-sm flex flex-col gap-3.5 border border-outline-variant/20 justify-between h-full">
        <div class="flex items-center justify-between pb-2 border-b border-surface-container-high/60">
          <div>
            <h3 class="font-headline-sm text-base text-on-surface font-bold">个人消费结构概览</h3>
            <p class="text-xs text-on-surface-variant mt-0.5">基于当前统计周期真实流水的收入支出比与高频分类</p>
          </div>
          <span class="text-xs px-2.5 py-1 rounded-full bg-secondary/10 text-secondary font-medium flex items-center gap-1">
            <span class="material-symbols-outlined text-xs text-secondary">insights</span>
            <span>个人收支</span>
          </span>
        </div>

        <div class="flex flex-col gap-2 bg-surface-container-low p-3 rounded-xl border border-outline-variant/20">
          <div class="flex items-center justify-between text-xs">
            <span class="font-medium text-on-surface">周期收支比例</span>
            <span class="text-[11px] text-on-surface-variant">
              {{ kpi.total_income > 0 ? `支出占收入 ${Math.min(100, Math.round(kpi.total_expense / kpi.total_income * 100))}%` : '暂无收入基准' }}
            </span>
          </div>
          <div class="w-full h-2.5 rounded-full flex overflow-hidden bg-surface-container-highest">
            <div class="h-full bg-primary transition-all duration-300" :style="{ width: personalExpenseBarPercent + '%' }"></div>
            <div class="h-full bg-secondary transition-all duration-300" :style="{ width: (100 - personalExpenseBarPercent) + '%' }"></div>
          </div>
          <div class="flex items-center justify-between text-[11px] text-on-surface-variant">
            <span>支出 ¥{{ money(kpi.total_expense) }}</span>
            <span>收入 ¥{{ money(kpi.total_income) }}</span>
          </div>
        </div>

        <div class="flex flex-col gap-2.5 flex-1">
          <div class="text-xs font-semibold text-on-surface">支出前 3 大分类</div>
          <div v-if="currentExpenseBreakdown.length" class="flex flex-col gap-2">
            <div v-for="cat in currentExpenseBreakdown.slice(0, 3)" :key="cat.name" class="p-2.5 rounded-xl bg-surface-container-low border border-outline-variant/20 flex items-center justify-between text-xs">
              <div class="flex items-center gap-2">
                <span class="w-2.5 h-2.5 rounded-full" :style="{ backgroundColor: cat.color }"></span>
                <span class="font-semibold text-on-surface">{{ cat.name }}</span>
              </div>
              <div class="flex items-center gap-2 font-amount-table">
                <span class="font-bold text-on-surface">¥{{ money(cat.amount) }}</span>
                <span class="text-[11px] text-on-surface-variant">{{ cat.percent }}%</span>
              </div>
            </div>
          </div>
          <div v-else class="p-4 rounded-xl bg-surface-container-low text-center text-xs text-on-surface-variant">
            当前周期暂无个人支出记录
          </div>
        </div>

        <div class="flex items-center justify-between px-3 py-2 rounded-lg bg-surface-container-high/50 text-on-surface-variant text-xs border border-outline-variant/20">
          <span class="text-[11px]">周期净结余：{{ kpi.net_savings >= 0 ? '+' : '-' }}¥{{ money(Math.abs(kpi.net_savings)) }}</span>
          <span class="text-[11px] text-primary font-semibold">共 {{ kpi.transaction_count }} 笔</span>
        </div>
      </div>
    </section>

    <!-- 5. 知栖 AI 财务健康与节流规划 -->
    <section class="bg-surface-container-lowest p-5 rounded-xl shadow-sm flex flex-col gap-4 relative overflow-hidden mb-4 border border-outline-variant/20">
      <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 relative z-10">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-xl bg-primary-container flex items-center justify-center text-on-primary shadow-sm shrink-0">
            <span class="material-symbols-outlined text-lg">psychology</span>
          </div>
          <div>
            <div class="flex items-center gap-2 flex-wrap">
              <h3 class="font-headline-sm text-base text-on-surface font-bold">知栖 AI 财务健康与节流规划</h3>
              <span class="px-2 py-0.5 rounded-full text-[11px] bg-primary-fixed text-on-primary-fixed-variant font-bold">
                {{ aiInsights ? `健康度：${aiInsights.health_level}` : (aiLoading ? 'AI 诊断中…' : '待分析') }}
              </span>
              <span v-if="aiInsights" class="text-[11px] text-on-surface-variant font-mono">
                分析月份 {{ aiInsights.analyzed_month }} · {{ aiInsights.source === 'llm' ? (aiInsights.model || 'LLM') : '规则兜底' }}
              </span>
            </div>
            <p class="text-xs text-on-surface-variant mt-0.5">
              {{ aiInsights?.headline || aiError || '结合当前账本脱敏聚合流水、高频商户与预算配置生成诊断结论' }}
            </p>
          </div>
        </div>

        <button
          type="button"
          class="px-3 py-1.5 rounded-lg bg-surface-container-high hover:bg-surface-container text-xs font-semibold text-on-surface flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
          :disabled="aiLoading || !ledgerStore.currentLedgerId"
          @click="loadAiInsights(true)"
        >
          <span class="material-symbols-outlined text-sm text-primary" :class="{ 'animate-spin': aiLoading }">refresh</span>
          <span>{{ aiLoading ? '诊断生成中…' : '刷新 AI 诊断' }}</span>
        </button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 relative z-10">
        <div class="p-4 rounded-xl bg-surface-container-low flex flex-col justify-between gap-2 border border-outline-variant/20">
          <div class="flex items-center gap-1.5 text-primary">
            <span class="material-symbols-outlined text-base">sunny</span>
            <span class="text-xs font-semibold">消费波动分析</span>
          </div>
          <p class="text-xs text-on-surface leading-relaxed">
            {{ aiInsights?.fluctuation_analysis || (aiLoading ? '正在分析近 3 个月收支环比波动…' : '暂无消费波动数据') }}
          </p>
        </div>
        <div class="p-4 rounded-xl bg-surface-container-low flex flex-col justify-between gap-2 border border-outline-variant/20">
          <div class="flex items-center gap-1.5 text-tertiary">
            <span class="material-symbols-outlined text-base">subscriptions</span>
            <span class="text-xs font-semibold">固定与高频支出识别</span>
          </div>
          <p class="text-xs text-on-surface leading-relaxed">
            {{ aiInsights?.fixed_expense_review || (aiLoading ? '正在排查周期性高频商户支出…' : '暂无固定支出分析') }}
          </p>
        </div>
        <div class="p-4 rounded-xl bg-surface-container-low flex flex-col justify-between gap-2 border border-outline-variant/20">
          <div class="flex items-center gap-1.5 text-secondary">
            <span class="material-symbols-outlined text-base">flag_circle</span>
            <span class="text-xs font-semibold">储蓄与预算目标预测</span>
          </div>
          <p class="text-xs text-on-surface leading-relaxed">
            {{ aiInsights?.savings_forecast || (aiLoading ? '正在结合预算与储蓄率测算结余趋势…' : '暂无储蓄趋势预测') }}
          </p>
        </div>
      </div>

      <div v-if="aiInsights?.action_items?.length" class="flex flex-wrap items-center gap-2 pt-1 relative z-10">
        <span class="text-[11px] text-on-surface-variant font-semibold">建议行动：</span>
        <span
          v-for="(act, idx) in aiInsights.action_items"
          :key="idx"
          class="px-2.5 py-1 rounded-full bg-surface-container-low border border-outline-variant/30 text-[11px] text-on-surface"
        >
          {{ idx + 1 }}. {{ act }}
        </span>
      </div>
    </section>

    <v-snackbar v-model="toastVisible" :timeout="2500" color="inverse-surface" location="bottom right" rounded="lg">
      <div class="flex items-center gap-2 text-xs">
        <span class="material-symbols-outlined text-sm text-primary">info</span>
        <span>{{ toastMsg }}</span>
      </div>
    </v-snackbar>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import { useLedgerStore } from '../stores/ledger'
import { analyticsApi, type AnalyticsDimension, type AnalyticsResponse } from '../api/analytics'
import { transactionApi, triggerBlobDownload } from '../api/transaction'
import { aiApi, type AiInsightsData } from '../api/ai'

const ledgerStore = useLedgerStore()

const money = (v: number) => Number(v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const timeTabs: { id: AnalyticsDimension; label: string }[] = [
  { id: 'month', label: '按月度走势' },
  { id: 'quarter', label: '按季度' },
  { id: 'year', label: '按年度全局' },
]

const activeTab = ref<AnalyticsDimension>('month')
const selectedYear = ref<number | undefined>(undefined)
const activeMemberId = ref<'all' | number>('all')

const analytics = ref<AnalyticsResponse | null>(null)
const loading = ref(false)
const loadError = ref('')
let requestVersion = 0

const aiInsights = ref<AiInsightsData | null>(null)
const aiLoading = ref(false)
const aiError = ref('')
let aiVersion = 0

async function loadAiInsights(refresh = false) {
  const version = ++aiVersion
  const ledgerId = ledgerStore.currentLedgerId
  if (!ledgerId) { aiInsights.value = null; aiLoading.value = false; return }
  aiLoading.value = true
  aiError.value = ''
  try {
    const res = await aiApi.insights(ledgerId, refresh ? { refresh: true } : undefined)
    if (version !== aiVersion) return
    aiInsights.value = res
  } catch (e) {
    if (version !== aiVersion) return
    aiError.value = e instanceof Error ? e.message : 'AI 诊断加载失败'
  } finally {
    if (version === aiVersion) aiLoading.value = false
  }
}

const availableYears = computed(() => analytics.value?.available_years ?? [])

const kpi = computed(() => analytics.value?.kpi ?? {
  total_income: 0,
  total_expense: 0,
  net_savings: 0,
  transaction_count: 0,
  active_months: 0,
  avg_monthly_expense: 0,
  savings_rate: null,
  top_category: null,
})

const savingsGrade = computed(() => {
  const rate = kpi.value.savings_rate
  if (rate === null) return '暂无收入'
  if (rate >= 50) return '极优级'
  if (rate >= 30) return '稳健级'
  if (rate >= 0) return '偏低'
  return '入不敷出'
})

const personalExpenseBarPercent = computed(() => {
  if (kpi.value.total_income <= 0) return kpi.value.total_expense > 0 ? 100 : 0
  return Math.min(100, Math.round((kpi.value.total_expense / kpi.value.total_income) * 100))
})

const chartTitle = computed(() => {
  const member = ledgerStore.currentMembers.find(m => m.id === activeMemberId.value)
  const memberSuffix = ledgerStore.hasMultipleMembers && member ? ` (${member.name})` : ''
  const range = analytics.value?.date_range_label ?? ''
  if (activeTab.value === 'month') return `${range} 月度收支与储蓄走势${memberSuffix}`
  if (activeTab.value === 'quarter') return `${range} 季度收支与储蓄走势${memberSuffix}`
  return `${range} 年度收支与储蓄沉淀${memberSuffix}`
})

const colors = ['#d97757', '#99462a', '#41674c', '#a7d1b0', '#88726c', '#e29578']

interface CategoryExpenseView {
  name: string
  amount: number
  percent: number
  color: string
}

const currentExpenseBreakdown = computed<CategoryExpenseView[]>(() =>
  (analytics.value?.categories ?? []).map((c, idx) => ({
    ...c,
    color: colors[idx % colors.length],
  }))
)

const currentDivisionList = computed(() =>
  (analytics.value?.member_division ?? []).map((m, idx) => ({
    ...m,
    color: colors[idx % colors.length],
  }))
)

const activeDivisionMemberId = ref<number>(0)

const focusedDivisionMember = computed(() =>
  currentDivisionList.value.find(m => m.id === activeDivisionMemberId.value) || currentDivisionList.value[0] || null
)

const nextDivisionMember = () => {
  if (currentDivisionList.value.length <= 1 || !focusedDivisionMember.value) return
  const idx = currentDivisionList.value.findIndex(m => m.id === focusedDivisionMember.value!.id)
  activeDivisionMemberId.value = currentDivisionList.value[(idx + 1) % currentDivisionList.value.length].id
}

async function loadAnalytics() {
  const version = ++requestVersion
  const ledgerId = ledgerStore.currentLedgerId
  if (!ledgerId) {
    analytics.value = null
    loading.value = false
    await nextTick()
    updateTrendChart()
    updatePieChart()
    return
  }
  loading.value = true
  loadError.value = ''
  try {
    const res = await analyticsApi.get(ledgerId, {
      dimension: activeTab.value,
      year: selectedYear.value,
      member_id: activeMemberId.value === 'all' ? undefined : activeMemberId.value,
    })
    if (version !== requestVersion) return
    analytics.value = res
    if (selectedYear.value !== res.year) {
      selectedYear.value = res.year
    }
    if (
      res.member_division.length > 0 &&
      !res.member_division.some(m => m.id === activeDivisionMemberId.value)
    ) {
      activeDivisionMemberId.value = res.member_division[0].id
    }
  } catch (e) {
    if (version !== requestVersion) return
    loadError.value = e instanceof Error ? e.message : '统计数据加载失败'
  } finally {
    if (version === requestVersion) {
      loading.value = false
      await nextTick()
      updateTrendChart()
      updatePieChart()
    }
  }
}

watch([() => ledgerStore.currentLedgerId, activeTab, selectedYear, activeMemberId], () => {
  void loadAnalytics()
})

watch(() => ledgerStore.currentLedgerId, () => {
  selectedYear.value = undefined
  activeMemberId.value = 'all'
})

const switchTimeTab = (tabId: AnalyticsDimension) => {
  activeTab.value = tabId
}

const switchMember = (memberId: 'all' | number) => {
  activeMemberId.value = memberId
  if (memberId !== 'all') {
    activeDivisionMemberId.value = memberId
  }
}

// ECharts
const trendChartRef = ref<HTMLDivElement | null>(null)
const pieChartRef = ref<HTMLDivElement | null>(null)
let trendChart: echarts.ECharts | null = null
let pieChart: echarts.ECharts | null = null
let resizeObserver: ResizeObserver | null = null

const showIncome = ref(true)
const showExpense = ref(true)
const showSavings = ref(true)

const toggleSeries = (name: '收入' | '支出' | '净结余') => {
  if (name === '收入') showIncome.value = !showIncome.value
  if (name === '支出') showExpense.value = !showExpense.value
  if (name === '净结余') showSavings.value = !showSavings.value
  updateTrendChart()
}

const donutCenterInfo = ref({ label: '周期总支出', value: '¥0.00', sub: '' })
const activeCategoryName = ref('')

const resetDonutCenter = () => {
  const total = currentExpenseBreakdown.value.reduce((acc, cur) => acc + cur.amount, 0)
  donutCenterInfo.value = {
    label: '周期总支出',
    value: `¥${money(total)}`,
    sub: '',
  }
  activeCategoryName.value = ''
}

const setDonutCenter = (item: CategoryExpenseView) => {
  donutCenterInfo.value = {
    label: item.name,
    value: `¥${money(item.amount)}`,
    sub: `${item.percent}%`,
  }
  activeCategoryName.value = item.name
}

const onCategoryHover = (item: CategoryExpenseView) => {
  setDonutCenter(item)
  pieChart?.dispatchAction({ type: 'highlight', name: item.name })
}

const onCategoryLeave = () => {
  resetDonutCenter()
  pieChart?.dispatchAction({ type: 'downplay' })
}

const updateTrendChart = () => {
  if (!trendChart) return
  const trend = analytics.value?.trend ?? { labels: [], incomes: [], expenses: [], net: [], highlight_index: 0 }
  const hi = trend.highlight_index ?? 0
  const hasHighlight = trend.labels.length > 0 && ((trend.incomes[hi] ?? 0) > 0 || (trend.expenses[hi] ?? 0) > 0)

  const seriesList: any[] = []

  if (showIncome.value) {
    seriesList.push({
      name: '总流入 (收入)',
      type: 'bar',
      barWidth: 16,
      barGap: '20%',
      itemStyle: {
        borderRadius: [3, 3, 0, 0],
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(65, 103, 76, 0.95)' },
          { offset: 1, color: 'rgba(65, 103, 76, 0.65)' },
        ]),
      },
      data: trend.incomes,
      z: 2,
    })
  }

  if (showExpense.value) {
    seriesList.push({
      name: '总支出',
      type: 'bar',
      barWidth: 16,
      itemStyle: {
        borderRadius: [3, 3, 0, 0],
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(217, 119, 87, 0.95)' },
          { offset: 1, color: 'rgba(217, 119, 87, 0.70)' },
        ]),
      },
      data: trend.expenses,
      z: 2,
    })
  }

  if (showSavings.value) {
    seriesList.push({
      name: '当期留存结余 (储蓄)',
      type: 'line',
      smooth: 0.35,
      showSymbol: true,
      symbol: 'circle',
      symbolSize: (_val: number, params: any) => (hasHighlight && params.dataIndex === hi ? 9 : 6),
      itemStyle: { color: '#99462a', borderColor: '#ffffff', borderWidth: 2 },
      lineStyle: { width: 2.5, color: '#99462a' },
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(153, 70, 42, 0.22)' },
          { offset: 1, color: 'rgba(153, 70, 42, 0.0)' },
        ]),
      },
      markPoint: hasHighlight
        ? {
            symbol: 'roundRect',
            symbolSize: [128, 28],
            symbolOffset: [0, -22],
            itemStyle: { color: '#1c1c1a', shadowColor: 'rgba(0,0,0,0.15)', shadowBlur: 6, shadowOffsetY: 3 },
            label: {
              color: '#fcf9f6',
              fontSize: 11,
              fontWeight: 'bold',
              fontFamily: "'Manrope', sans-serif",
              formatter: `结余 ¥${Number(trend.net[hi] ?? 0).toLocaleString()}`,
            },
            data: [{ name: '当期留存结余', coord: [hi, trend.net[hi]] }],
          }
        : undefined,
      data: trend.net,
      z: 3,
    })
  }

  trendChart.setOption(
    {
      backgroundColor: 'transparent',
      grid: { top: 36, right: 25, bottom: 28, left: 60, containLabel: false },
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#ffffff',
        borderColor: '#dbc1b9',
        borderWidth: 1,
        borderRadius: 10,
        padding: [10, 14],
        textStyle: { color: '#1c1c1a', fontSize: 12, fontFamily: "'Manrope', sans-serif" },
        axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(153, 70, 42, 0.04)' } },
        formatter: (params: any) => {
          if (!Array.isArray(params) || params.length === 0) return ''
          const title = params[0].axisValue || ''
          let html = `<div style="font-weight:700;font-size:13px;color:#1c1c1a;margin-bottom:6px;border-bottom:1px solid #f0edeb;padding-bottom:4px;">${title} 财务明细</div>`
          let incomeVal = 0
          let expenseVal = 0
          params.forEach((item: any) => {
            let dotColor = '#55433d'
            let sign = ''
            if (item.seriesName.includes('收入')) {
              dotColor = '#41674c'
              sign = '+'
              incomeVal = item.value
            } else if (item.seriesName.includes('支出')) {
              dotColor = '#d97757'
              sign = '-'
              expenseVal = item.value
            } else {
              dotColor = '#99462a'
              sign = item.value >= 0 ? '+' : ''
            }
            html += `<div style="display:flex;justify-content:space-between;align-items:center;gap:18px;font-size:12px;margin-top:4px;">
              <span style="display:flex;align-items:center;gap:6px;color:#55433d;">
                <span style="width:7px;height:7px;border-radius:50%;background:${dotColor};display:inline-block;"></span>
                ${item.seriesName}
              </span>
              <span style="font-family:'JetBrains Mono',monospace;font-weight:600;color:#1c1c1a;">${sign}¥ ${Number(item.value).toLocaleString()}</span>
            </div>`
          })
          if (incomeVal > 0) {
            const rate = (((incomeVal - expenseVal) / incomeVal) * 100).toFixed(1)
            html += `<div style="margin-top:6px;padding-top:4px;border-top:1px dashed #f0edeb;display:flex;justify-content:space-between;font-size:11px;color:#88726c;">
              <span>当期实际储蓄率:</span>
              <strong style="color:#41674c;font-family:'JetBrains Mono';">${rate}%</strong>
            </div>`
          }
          return html
        },
      },
      xAxis: {
        type: 'category',
        data: trend.labels,
        axisLine: { lineStyle: { color: '#88726c', width: 1 } },
        axisTick: { show: false },
        axisLabel: { color: '#55433d', fontSize: 12, fontFamily: "'Manrope', sans-serif" },
      },
      yAxis: {
        type: 'value',
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: '#dbc1b9', type: 'dashed', opacity: 0.5 } },
        axisLabel: {
          color: '#88726c',
          fontSize: 11,
          fontFamily: "'JetBrains Mono', monospace",
          formatter: (val: number) => (val === 0 ? '¥0' : Math.abs(val) >= 1000 ? `¥${(val / 1000).toFixed(1)}k` : `¥${val}`),
        },
      },
      series: seriesList,
    },
    true
  )
}

const updatePieChart = () => {
  if (!pieChartRef.value) return
  if (!pieChart) {
    pieChart = echarts.init(pieChartRef.value)
  }
  const items = currentExpenseBreakdown.value
  resetDonutCenter()

  pieChart.setOption(
    {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: '#ffffff',
        borderColor: '#dbc1b9',
        borderWidth: 1,
        borderRadius: 8,
        padding: [8, 12],
        textStyle: { color: '#1c1c1a', fontSize: 12, fontFamily: "'Manrope', sans-serif" },
        formatter: (params: any) =>
          `<div style="font-weight:700;font-size:12px;color:#1c1c1a;margin-bottom:3px;">${params.name}</div>
           <div style="font-family:'JetBrains Mono',monospace;font-size:12px;color:#99462a;">¥ ${Number(params.value).toLocaleString()} (${params.percent}%)</div>`,
      },
      series: [
        {
          name: '支出分类',
          type: 'pie',
          radius: ['58%', '82%'],
          center: ['50%', '50%'],
          avoidLabelOverlap: false,
          itemStyle: { borderRadius: 3, borderColor: '#ffffff', borderWidth: 2 },
          label: { show: false },
          emphasis: { scale: true, scaleSize: 4, label: { show: false } },
          data: items.map(c => ({ name: c.name, value: c.amount, itemStyle: { color: c.color } })),
        },
      ],
    },
    true
  )

  pieChart.off('mouseover')
  pieChart.off('mouseout')
  pieChart.on('mouseover', (params: any) => {
    const match = items.find(i => i.name === params.name)
    if (match) setDonutCenter(match)
  })
  pieChart.on('mouseout', () => {
    resetDonutCenter()
  })
}

const toastVisible = ref(false)
const toastMsg = ref('')
const exportingReport = ref(false)
const triggerExport = async () => {
  const ledgerId = ledgerStore.currentLedgerId
  if (!ledgerId || exportingReport.value) return
  exportingReport.value = true
  try {
    const year = selectedYear.value || analytics.value?.year || new Date().getFullYear()
    const blob = await transactionApi.exportCsv(ledgerId, {
      from: `${year}-01-01`,
      to: `${year}-12-31`,
      ...(activeMemberId.value !== 'all' ? { created_by: Number(activeMemberId.value) } : {})
    })
    triggerBlobDownload(blob, `统计对账明细_${ledgerStore.currentLedger}_${year}.csv`)
    toastMsg.value = `已导出 ${year} 年账目统计明细 (CSV/Excel 可打开)`
    toastVisible.value = true
  } catch (e) {
    toastMsg.value = e instanceof Error ? e.message : '报表导出失败'
    toastVisible.value = true
  } finally {
    exportingReport.value = false
  }
}

const handleResize = () => {
  trendChart?.resize()
  pieChart?.resize()
}

const refreshAll = () => { void loadAnalytics(); void loadAiInsights() }
const onBudgetsUpdated = () => { void loadAiInsights() }

watch(() => ledgerStore.currentLedgerId, () => {
  aiInsights.value = null
  void loadAiInsights()
})

onMounted(() => {
  nextTick(() => {
    if (trendChartRef.value) {
      trendChart = echarts.init(trendChartRef.value)
    }
    if (pieChartRef.value) {
      pieChart = echarts.init(pieChartRef.value)
    }
    void loadAnalytics()
    void loadAiInsights()

    if (window.ResizeObserver && trendChartRef.value) {
      resizeObserver = new ResizeObserver(() => {
        trendChart?.resize()
        pieChart?.resize()
      })
      resizeObserver.observe(trendChartRef.value)
    }
  })

  window.addEventListener('resize', handleResize)
  window.addEventListener('transactions-updated', refreshAll)
  window.addEventListener('budgets-updated', onBudgetsUpdated)
})

onUnmounted(() => {
  requestVersion++
  aiVersion++
  window.removeEventListener('resize', handleResize)
  window.removeEventListener('transactions-updated', refreshAll)
  window.removeEventListener('budgets-updated', onBudgetsUpdated)
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
  trendChart?.dispose()
  pieChart?.dispose()
})
</script>
