<template>
  <div class="w-full max-w-[1640px] mx-auto p-6 flex flex-col gap-6 min-h-full justify-between" style="background-color: #fcf9f6">
    <p v-if="loadError" role="alert" class="text-red-600 text-sm">{{ loadError }} <button type="button" class="underline" @click="loadDashboard">重试</button></p>
    <p v-if="loading" class="text-sm text-on-surface-variant">正在加载统计…</p>
    <p v-else-if="!ledgerStore.currentLedgerId" class="text-sm">请选择或创建账本</p>
    <!-- 顶部 3 项核心财务健康度指标 (水平卡片平铺，高度扩充，字体全面加大) -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-5 shrink-0">
      <!-- 本月总支出 -->
      <div
        class="bg-surface-container-lowest rounded-2xl p-6 flex flex-col justify-between shadow-sm border border-outline-variant/30 min-h-[148px] hover:shadow-md transition-shadow relative overflow-hidden"
      >
        <div class="flex items-center justify-between">
          <span class="font-label-md text-sm text-on-surface-variant font-medium">本月总支出</span>
          <span
            class="inline-flex items-center px-2.5 py-1 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-xs font-semibold"
          >
            本月累计
          </span>
        </div>
        <div class="my-2 flex items-baseline">
          <span class="font-amount-display text-4xl lg:text-[42px] text-on-surface font-extrabold leading-none">¥ {{ money(summary.expense) }}</span>
          <span class="font-amount-table text-base text-on-surface-variant ml-0.5"></span>
        </div>
        <div class="flex items-center justify-between text-xs text-on-surface-variant pt-1 border-t border-surface-container-low">
          <span>按当前账本已记录流水汇总</span>
          <span class="font-semibold text-primary"></span>
        </div>
      </div>

      <!-- 本月总收入 -->
      <div
        class="bg-surface-container-lowest rounded-2xl p-6 flex flex-col justify-between shadow-sm border border-outline-variant/30 min-h-[148px] hover:shadow-md transition-shadow relative overflow-hidden"
      >
        <div class="flex items-center justify-between">
          <span class="font-label-md text-sm text-on-surface-variant font-medium">本月总收入</span>
          <span
            class="inline-flex items-center px-2.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant text-xs font-semibold"
          >
            本月累计
          </span>
        </div>
        <div class="my-2 flex items-baseline">
          <span class="font-amount-display text-4xl lg:text-[42px] text-on-surface font-extrabold leading-none">¥ {{ money(summary.income) }}</span>
          <span class="font-amount-table text-base text-on-surface-variant ml-0.5"></span>
        </div>
        <div class="flex items-center justify-between text-xs text-on-surface-variant pt-1 border-t border-surface-container-low">
          <span>按实际入账日期统计</span>
          <span class="font-semibold text-secondary"></span>
        </div>
      </div>

      <!-- 本月净结余 -->
      <div
        class="bg-surface-container-lowest rounded-2xl p-6 flex flex-col justify-between shadow-sm border border-outline-variant/30 min-h-[148px] hover:shadow-md transition-shadow relative overflow-hidden"
      >
        <div class="flex items-center justify-between">
          <span class="font-label-md text-sm text-on-surface-variant font-medium">本月净结余</span>
          <span
            class="inline-flex items-center px-2.5 py-1 rounded-full bg-surface-container-high text-on-surface text-xs font-semibold"
          >
            收入减支出
          </span>
        </div>
        <div class="my-2 flex items-baseline gap-1">
          <span class="font-amount-display text-4xl lg:text-[42px] text-secondary font-extrabold leading-none">¥ {{ money(summary.net) }}</span>
          <span class="font-amount-table text-base text-secondary font-semibold"></span>
        </div>
        <div class="flex items-center justify-between text-xs text-secondary font-medium pt-1 border-t border-surface-container-low">
          <span>本月收入 − 本月支出</span>
          <span class="font-bold"></span>
        </div>
      </div>
    </div>

    <!-- 中间主体：左 8 列 (ECharts趋势走势 + 预算/构成) + 右 4 列 (近期流水 + AI管家洞察) -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
      <!-- 左侧主展示区 (8列) -->
      <div class="lg:col-span-8 flex flex-col gap-6 justify-between">
        <!-- 上半部：宽幅收支动态趋势 -->
        <div
          class="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/30 flex flex-col justify-between min-h-[400px] shrink-0"
        >
          <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 mb-3 shrink-0">
            <div class="min-w-0">
              <div class="flex items-center gap-2.5 flex-wrap">
                <h3 class="font-headline-sm text-base lg:text-lg font-bold text-on-surface whitespace-nowrap">收支动态走势</h3>
                <span class="text-xs px-2 py-0.5 rounded bg-surface-container text-on-surface-variant font-mono whitespace-nowrap"
                  >Vision Analytics</span
                >
              </div>
              <span class="font-label-sm text-xs text-on-surface-variant mt-0.5 block"
                >{{ trendSubtitle }}</span
              >
            </div>

            <div class="flex flex-wrap items-center gap-2.5">
              <!-- 时间维度切换胶囊 -->
              <div class="flex items-center bg-surface-container-low p-1 rounded-xl border border-outline-variant/20 shrink-0">
                <button
                  v-for="range in rangeOptions"
                  :key="range.key"
                  class="px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap"
                  :class="
                    activeRange === range.key
                      ? 'bg-primary-container text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  "
                  type="button"
                  @click="switchRange(range.key)"
                >
                  {{ range.label }}
                </button>
              </div>

              <!-- 图例 (点击可自由切换开启/关闭折线/柱形) -->
              <div class="flex items-center gap-2 text-xs shrink-0">
                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all cursor-pointer select-none text-xs whitespace-nowrap"
                  :class="showNet ? 'bg-secondary-container/50 border-secondary/40 text-secondary font-bold' : 'bg-surface-container-low border-outline-variant/30 text-outline opacity-50 line-through'"
                  title="点击切换净收入折线与渐变投影"
                  @click="toggleSeries('净收入')"
                >
                  <span class="w-3 h-1 rounded shrink-0" :class="showNet ? 'bg-secondary' : 'bg-outline'"></span>
                  <span>净收入</span>
                </button>
                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all cursor-pointer select-none text-xs whitespace-nowrap"
                  :class="showExpense ? 'bg-primary-fixed/40 border-primary/30 text-primary font-bold' : 'bg-surface-container-low border-outline-variant/30 text-outline opacity-50 line-through'"
                  title="点击切换支出数据"
                  @click="toggleSeries('支出')"
                >
                  <span class="w-3 h-1 rounded shrink-0" :class="showExpense ? 'bg-primary' : 'bg-outline'"></span>
                  <span>支出</span>
                </button>
                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all cursor-pointer select-none text-xs whitespace-nowrap"
                  :class="showIncome ? 'bg-surface-container-high border-outline-variant/40 text-on-surface font-bold' : 'bg-surface-container-low border-outline-variant/30 text-outline opacity-50 line-through'"
                  title="点击切换收入数据"
                  @click="toggleSeries('收入')"
                >
                  <span class="w-3 h-1 border-b-2 border-dashed shrink-0" :style="{ borderColor: showIncome ? '#55433d' : '#88726c' }"></span>
                  <span>收入</span>
                </button>
              </div>
            </div>
          </div>

          <!-- ECharts 动态趋势容器（保持非零尺寸，避免空态初始化失败） -->
          <div class="relative flex-1 w-full min-h-[268px]">
            <div ref="trendChartRef" class="w-full h-full min-h-[268px]"></div>
            <div
              v-if="!loading && !hasTrendData"
              class="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-center pointer-events-none"
            >
              <span class="material-symbols-outlined text-3xl text-outline-variant">show_chart</span>
              <span class="text-sm font-medium text-on-surface-variant">暂无收支走势数据</span>
              <span class="text-xs text-outline">记下第一笔账目后，将自动从首日起绘制</span>
            </div>
          </div>
        </div>

        <!-- 下半部：同级并列的“预算执行监控”与“分类支出构成 (ECharts 环形图)” -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1">
          <!-- 预算监控卡片 -->
          <div
            class="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/30 flex flex-col justify-between h-full"
          >
            <div class="flex flex-wrap items-center justify-between shrink-0 mb-2 gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <span class="material-symbols-outlined text-primary text-lg shrink-0">track_changes</span>
                <h3 class="font-headline-sm text-base font-bold text-on-surface whitespace-nowrap">预算执行监控</h3>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <span class="font-label-md text-xs text-on-surface-variant font-medium whitespace-nowrap">
                  {{ budgetMonthLabel }} (余 {{ budgetDaysRemaining }} 天)
                </span>
                <button
                  v-if="canManageBudget"
                  type="button"
                  class="px-2.5 py-1 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  @click="openBudgetModal"
                >
                  配置预算
                </button>
              </div>
            </div>

            <!-- 宏观总额度条 -->
            <div
              class="p-3.5 rounded-xl bg-surface-container-low flex flex-col gap-2 my-2 border border-outline-variant/20"
            >
              <template v-if="budgetSummary?.overall">
                <div class="flex items-center justify-between text-sm">
                  <span class="text-on-surface-variant">月度总预算额度</span>
                  <span class="font-amount-table font-bold text-on-surface text-base">
                    ¥{{ money(budgetSummary.overall.amount) }}
                  </span>
                </div>
                <div class="relative w-full h-2.5 rounded-full bg-surface-container-highest overflow-hidden">
                  <div
                    class="absolute left-0 top-0 h-full rounded-full transition-all"
                    :style="{
                      width: Math.min(100, budgetSummary.overall.percent) + '%',
                      background: budgetStatusColor(budgetSummary.overall.status)
                    }"
                  ></div>
                </div>
                <div class="flex items-center justify-between text-xs">
                  <span class="text-on-surface-variant">
                    已用 <strong class="text-on-surface font-bold">{{ budgetSummary.overall.percent }}%</strong>
                    <span class="ml-1 text-on-surface-variant">(¥{{ money(budgetSummary.overall.spent) }})</span>
                  </span>
                  <span
                    class="font-bold"
                    :class="budgetSummary.overall.remaining < 0 ? 'text-error' : 'text-primary'"
                  >
                    {{
                      budgetSummary.overall.remaining < 0
                        ? `已超支 ¥${money(Math.abs(budgetSummary.overall.remaining))}`
                        : `剩余可用 ¥${money(budgetSummary.overall.remaining)}`
                    }}
                  </span>
                </div>
              </template>
              <template v-else>
                <div class="flex items-center justify-between text-sm">
                  <span class="text-on-surface-variant">月度总预算额度</span>
                  <span class="text-xs text-on-surface-variant">尚未配置</span>
                </div>
                <div class="flex items-center justify-between text-xs pt-1">
                  <span class="text-on-surface-variant">本月累计支出 ¥{{ money(budgetSummary?.total_spent ?? summary.expense) }}</span>
                  <button
                    v-if="canManageBudget"
                    type="button"
                    class="text-primary font-semibold hover:underline cursor-pointer"
                    @click="openBudgetModal"
                  >
                    立即设置总预算 →
                  </button>
                </div>
              </template>
            </div>

            <!-- 核心分类进度列表 -->
            <div v-if="budgetCategoryItems.length > 0" class="flex flex-col gap-3 my-auto">
              <div v-for="b in budgetCategoryItems" :key="b.id" class="flex items-center justify-between gap-3 text-sm">
                <span class="text-xs font-semibold text-on-surface w-20 truncate">{{ b.name }}</span>
                <div class="flex-1 bg-surface-container-highest h-2 rounded-full overflow-hidden">
                  <div
                    class="h-full rounded-full transition-all"
                    :style="{ width: Math.min(100, b.percent) + '%', backgroundColor: b.color }"
                  ></div>
                </div>
                <div class="flex items-center gap-1.5 w-28 justify-end shrink-0">
                  <span class="font-amount-table text-xs font-bold" :style="{ color: b.color }">{{ b.percent }}%</span>
                  <span class="font-amount-table text-[11px] text-on-surface-variant">(¥{{ Math.round(b.spent).toLocaleString('zh-CN') }})</span>
                </div>
              </div>
            </div>
            <div v-else class="py-6 text-center text-xs text-on-surface-variant my-auto">
              暂未设置一级分类预算（可点击右上角“配置预算”按餐饮、居家等大类精细控制）
            </div>

            <div class="p-2.5 rounded-xl bg-surface-container text-center mt-3">
              <span class="font-label-sm text-xs text-on-surface-variant">💡 {{ budgetSummary?.tip || '点击“配置预算”即可启用自动警戒与超支提醒' }}</span>
            </div>
          </div>

          <!-- 分类支出构成卡片 (ECharts 环形图 + 明细) -->
          <div
            class="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/30 flex flex-col justify-between h-full"
          >
            <div class="flex items-center justify-between mb-2 shrink-0">
              <h3 class="font-headline-sm text-base font-bold text-on-surface">分类支出构成</h3>
              <span class="font-label-md text-xs text-on-surface-variant font-medium">本月支出 ¥{{ money(summary.expense) }}</span>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-4 my-auto">
              <!-- ECharts 饼图容器与中间指示器 -->
              <div class="relative flex items-center justify-center shrink-0 mx-auto" style="width: 152px; height: 152px">
                <div ref="pieChartRef" style="width: 152px; height: 152px"></div>
                <!-- 环形中间动态响应指示 -->
                <div
                  class="absolute flex flex-col items-center justify-center text-center leading-tight pointer-events-none select-none"
                >
                  <span class="text-xs text-on-surface-variant font-medium">{{ activeCategory.tag }}</span>
                  <span class="text-base font-bold text-on-surface truncate max-w-[68px] mt-0.5">{{ activeCategory.name }}</span>
                  <span class="text-sm font-bold font-amount-table text-primary mt-0.5">{{
                    activeCategory.percent
                  }}</span>
                </div>
              </div>

              <!-- 分类统计明细 -->
              <div class="flex flex-col gap-2 flex-1 min-w-[160px] text-xs">
                <div
                  v-for="cat in categoryList"
                  :key="cat.name"
                  class="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-surface-container-low transition-colors cursor-pointer"
                  @mouseenter="focusCategory(cat)"
                  @mouseleave="resetCategory"
                >
                  <span class="flex items-center gap-2 min-w-0">
                    <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: cat.color }"></span>
                    <span class="truncate font-medium text-xs">{{ cat.name }}</span>
                  </span>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <span class="font-amount-table font-bold text-xs whitespace-nowrap">{{ cat.amount }}</span>
                    <span class="font-amount-table text-xs text-on-surface-variant w-auto min-w-[44px] text-right font-medium whitespace-nowrap">{{
                      cat.percent
                    }}</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="p-2.5 rounded-xl bg-surface-container text-center mt-3">
              <span class="font-label-sm text-xs text-on-surface-variant">{{ categorySavingsTip }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧辅助区 (4列)：近期流水记录 + 知栖 AI 智能管家洞察 (撑满整个右侧高度) -->
      <div class="lg:col-span-4 flex flex-col gap-6 justify-between h-full">
        <!-- 近期收支流水卡片 (定死高度 400px 与左侧折线图卡片保持一致) -->
        <div
          class="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/30 flex flex-col justify-between h-[400px] shrink-0"
        >
          <div class="flex items-center justify-between mb-2 shrink-0">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-on-surface text-lg">receipt_long</span>
              <h3 class="font-headline-sm text-base font-bold text-on-surface">近期收支流水</h3>
            </div>
            <router-link
              to="/bills"
              class="font-label-md text-xs text-primary hover:underline flex items-center gap-1 no-underline font-medium"
            >
              <span>全部明细</span>
              <span class="material-symbols-outlined text-xs">arrow_forward</span>
            </router-link>
          </div>

          <div class="flex flex-col gap-1.5 flex-1 justify-between my-1">
            <div
              v-for="tx in recentTransactions"
              :key="tx.title"
              class="flex items-center justify-between p-1.5 px-2 rounded-xl hover:bg-surface-container-low transition-colors cursor-pointer"
            >
              <div class="flex items-center gap-2.5 min-w-0">
                <div
                  class="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center shrink-0"
                  :class="tx.iconColor"
                >
                  <span class="material-symbols-outlined text-base">{{ tx.icon }}</span>
                </div>
                <div class="flex flex-col min-w-0">
                  <span class="font-body-md text-xs font-bold text-on-surface truncate">{{ tx.title }}</span>
                  <span class="font-label-sm text-[11px] text-on-surface-variant mt-0.5">{{ tx.subtitle }}</span>
                </div>
              </div>
              <div class="font-amount-table text-sm font-bold text-on-surface text-right shrink-0">
                {{ tx.amount }}
              </div>
            </div>
          </div>

          <div class="flex items-center justify-between pt-2.5 mt-auto border-t border-surface-container-low text-xs text-on-surface-variant shrink-0">
            <span>今日已记录 {{ todaySummary.count }} 笔 · 支出 ¥{{ money(todaySummary.expense) }}</span>
            <span class="text-secondary font-semibold">今日收入 ¥{{ money(todaySummary.income) }}</span>
          </div>
        </div>

        <!-- 知栖 AI 智能管家洞察卡片 -->
        <div
          class="bg-primary-fixed/20 rounded-2xl p-6 shadow-sm border border-outline-variant/30 flex flex-col justify-between relative overflow-hidden flex-1"
        >
          <div class="flex items-center justify-between mb-3 gap-2">
            <div class="flex items-center gap-2">
              <span class="w-7 h-7 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-sm">
                <span class="material-symbols-outlined text-sm">psychology</span>
              </span>
              <span class="font-headline-sm text-base text-on-surface font-bold">知栖 AI 智能财务伴侣</span>
            </div>
            <div class="flex items-center gap-1.5">
              <span
                class="text-xs px-2.5 py-0.5 rounded-full font-semibold whitespace-nowrap shrink-0"
                :class="aiBadgeClass"
              >
                {{ aiStatusBadge }}
              </span>
              <button
                type="button"
                class="p-1 rounded-lg hover:bg-primary/10 text-primary transition-colors cursor-pointer disabled:opacity-50"
                title="刷新 AI 诊断"
                :disabled="aiLoading || !ledgerStore.currentLedgerId"
                @click="loadAiInsights(true)"
              >
                <span class="material-symbols-outlined text-sm" :class="{ 'animate-spin': aiLoading }">refresh</span>
              </button>
            </div>
          </div>

          <div
            class="p-4 rounded-xl bg-surface-container-lowest/95 backdrop-blur-sm shadow-sm flex flex-col gap-3 text-xs leading-relaxed border border-outline-variant/20 my-auto"
          >
            <div v-if="aiLoading && !aiInsights" class="py-8 text-center text-on-surface-variant">
              正在结合本月真实流水与预算生成 AI 财务诊断…
            </div>
            <template v-else-if="aiInsights">
              <p class="text-on-surface font-semibold">{{ aiInsights.headline }}</p>
              <p
                v-for="(tip, idx) in aiInsights.home_tips"
                :key="idx"
                class="text-on-surface pt-2 border-t border-surface-container-high/60 flex items-start gap-1.5"
              >
                <span class="material-symbols-outlined text-sm text-primary shrink-0 mt-0.5">{{ tip.icon || 'lightbulb' }}</span>
                <span><strong>{{ tip.tag }}：</strong>{{ tip.content }}</span>
              </p>
            </template>
            <p v-else class="text-on-surface-variant py-6 text-center">
              {{ aiError || '暂无诊断数据，请稍后刷新重试' }}
            </p>
          </div>

          <div class="flex items-center justify-between pt-3 mt-1 border-t border-surface-container-low text-xs">
            <span class="text-on-surface-variant font-medium">{{ peaceScoreText }}</span>
            <span class="text-primary font-semibold truncate max-w-[170px]" :title="aiMetaLabel">
              {{ aiMetaLabel }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 配置月度预算弹窗 -->
    <v-dialog v-model="budgetDialog" max-width="580" :persistent="savingBudget">
      <v-card class="rounded-2xl pa-5 bg-surface-container-lowest border border-outline-variant/30">
        <v-card-title class="font-headline-sm text-lg font-bold text-on-surface px-0 pt-0 flex items-center justify-between">
          <span>配置月度预算（{{ budgetSummary?.month || currentMonthStr }}）</span>
          <button
            type="button"
            class="text-xs text-on-surface-variant hover:text-on-surface cursor-pointer"
            :disabled="savingBudget"
            @click="budgetDialog = false"
          >
            关闭
          </button>
        </v-card-title>
        <v-card-text class="px-0 pt-3 flex flex-col gap-4">
          <p v-if="budgetFormError" class="text-xs text-error bg-error-container/60 px-3 py-2 rounded-lg">
            {{ budgetFormError }}
          </p>

          <!-- 月度总预算设置 -->
          <div class="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/20 flex flex-col gap-3">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-on-surface">1. 月度总预算额度</span>
              <button
                v-if="budgetSummary?.overall"
                type="button"
                class="text-xs text-error hover:underline cursor-pointer"
                :disabled="savingBudget"
                @click="deleteBudgetById(budgetSummary.overall.id)"
              >
                清除总预算
              </button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center">
              <input
                v-model="overallForm.amount"
                type="number"
                min="1"
                step="0.01"
                placeholder="总预算金额 (¥)"
                class="sm:col-span-2 px-3 py-2 rounded-xl bg-white border border-outline-variant/40 text-xs font-amount-table font-bold focus:outline-none focus:border-primary"
              />
              <select
                v-model.number="overallForm.alert_threshold"
                class="px-3 py-2 rounded-xl bg-white border border-outline-variant/40 text-xs focus:outline-none focus:border-primary"
              >
                <option :value="70">70% 警戒提醒</option>
                <option :value="80">80% 警戒提醒</option>
                <option :value="90">90% 警戒提醒</option>
                <option :value="95">95% 警戒提醒</option>
              </select>
            </div>
            <div class="flex justify-end">
              <button
                type="button"
                class="px-4 py-1.5 rounded-xl bg-primary text-on-primary text-xs font-semibold cursor-pointer disabled:opacity-50"
                :disabled="savingBudget"
                @click="saveOverallBudget"
              >
                {{ savingBudget ? '保存中…' : '保存总预算' }}
              </button>
            </div>
          </div>

          <!-- 一级分类预算设置 -->
          <div class="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/20 flex flex-col gap-3">
            <span class="text-xs font-bold text-on-surface">2. 一级支出大类预算（可选）</span>

            <div v-if="budgetSummary?.categories?.length" class="flex flex-col gap-2 max-h-40 overflow-y-auto">
              <div
                v-for="cat in budgetSummary.categories"
                :key="cat.id"
                class="flex items-center justify-between px-3 py-2 rounded-lg bg-white border border-outline-variant/20 text-xs"
              >
                <div>
                  <span class="font-semibold text-on-surface">{{ cat.name }}</span>
                  <span class="text-on-surface-variant ml-2 font-mono">¥{{ money(cat.amount) }}（警戒 {{ cat.alert_threshold }}%）</span>
                </div>
                <button
                  type="button"
                  class="text-error hover:underline cursor-pointer"
                  :disabled="savingBudget"
                  @click="deleteBudgetById(cat.id)"
                >
                  删除
                </button>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center pt-1">
              <select
                v-model="catBudgetForm.category_id"
                class="px-3 py-2 rounded-xl bg-white border border-outline-variant/40 text-xs focus:outline-none focus:border-primary"
              >
                <option value="" disabled>选择支出大类</option>
                <option v-for="g in expenseTopCategories" :key="g.id" :value="String(g.id)">
                  {{ g.name }}
                </option>
              </select>
              <input
                v-model="catBudgetForm.amount"
                type="number"
                min="1"
                step="0.01"
                placeholder="预算额度 (¥)"
                class="px-3 py-2 rounded-xl bg-white border border-outline-variant/40 text-xs font-amount-table font-bold focus:outline-none focus:border-primary"
              />
              <button
                type="button"
                class="px-3 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container text-on-surface text-xs font-semibold cursor-pointer disabled:opacity-50"
                :disabled="savingBudget"
                @click="saveCategoryBudget"
              >
                添加 / 更新分类预算
              </button>
            </div>
          </div>
        </v-card-text>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted, onUnmounted, nextTick } from "vue";
import * as echarts from "echarts";
import { useLedgerStore } from '../stores/ledger';
import { useAuthStore } from '../stores/auth';
import { dashboardApi, type Dashboard } from '../api/dashboard';
import { budgetApi } from '../api/budget';
import { aiApi, type AiInsightsData } from '../api/ai';
import { categoryApi } from '../api/category';
import type { CategoryGroup } from '../interfaces';
const ledgerStore = useLedgerStore();
const authStore = useAuthStore();
const dashboard = ref<Dashboard | null>(null);
const loading = ref(false);
const loadError = ref('');
let requestVersion = 0;
const money = (value: number) => value.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const summary = computed(() => dashboard.value?.summary ?? { income: 0, expense: 0, net: 0 });
const todaySummary = computed(() => dashboard.value?.today ?? { count: 0, expense: 0, income: 0 });
const categorySavingsTip = computed(() => {
  if (summary.value.income > 0) {
    const rate = ((summary.value.income - summary.value.expense) / summary.value.income * 100).toFixed(1);
    return `本月储蓄率 ${rate}% · 净结余 ¥${money(summary.value.net)}`;
  }
  if (summary.value.expense > 0) {
    return `本月暂未录入收入 · 累计支出 ¥${money(summary.value.expense)}`;
  }
  return '本月暂无收支记录 · 点击右上角快速记账';
});

const trendChartRef = ref<HTMLDivElement | null>(null);
const pieChartRef = ref<HTMLDivElement | null>(null);

let trendChart: echarts.ECharts | null = null;
let pieChart: echarts.ECharts | null = null;
let resizeObserver: ResizeObserver | null = null;

// 时间范围切换
const rangeOptions: { key: "30d" | "14d" | "7d"; label: string }[] = [
  { key: "30d", label: "近30天" },
  { key: "14d", label: "近14天" },
  { key: "7d", label: "近7天" },
];
const activeRange = ref<"30d" | "14d" | "7d">("30d");
const hasTrendData = computed(() => (dashboard.value?.trend?.length ?? 0) > 0);
const trendSubtitle = computed(() => {
  const meta = dashboard.value?.trend_meta;
  if (!hasTrendData.value || meta?.mode === "empty") {
    return "暂无收支记录 · 记下第一笔后从首日开始绘制";
  }
  if (meta?.mode === "from_first_day" && meta.start_date) {
    return `自 ${meta.start_date.slice(5)} 首日记录起 · 共 ${meta.actual_days} 天`;
  }
  if (meta?.mode === "historical_fallback" && meta.start_date && meta.end_date) {
    return `近 ${meta.requested_days} 天无记录 · 已展示最近活跃期 (${meta.start_date} ~ ${meta.end_date})`;
  }
  if (meta?.start_date && meta.end_date) {
    return `每日收支情况（${meta.start_date.slice(5)} ~ ${meta.end_date.slice(5)}）`;
  }
  return "每日收支情况";
});

// 环形图当前激活项目指示
const activeCategory = ref({
  name: "暂无",
  percent: "0%",
  tag: "最大",
});

const budgetSummary = computed(() => dashboard.value?.budget ?? null);
const currentMonthStr = (() => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
})();
const budgetMonthLabel = computed(() => {
  const m = budgetSummary.value?.month || currentMonthStr;
  return `${Number(m.slice(5, 7))}月`;
});
const budgetDaysRemaining = computed(() => budgetSummary.value?.days_remaining ?? 0);

const canManageBudget = computed(() => {
  const uid = authStore.user?.id;
  if (!uid || !ledgerStore.currentLedgerId) return false;
  if (ledgerStore.currentLedgerConfig?.owner_id === uid) return true;
  const member = ledgerStore.currentMembers.find((m) => m.id === uid);
  return member?.role === 'owner' || member?.role === 'admin';
});

function budgetStatusColor(status: string): string {
  if (status === 'exceeded') return '#ba1a1a';
  if (status === 'warning') return '#d97757';
  return '#41674c';
}

const budgetCategoryItems = computed(() => {
  const cats = budgetSummary.value?.categories ?? [];
  return cats.slice(0, 6).map((c) => ({
    ...c,
    color: budgetStatusColor(c.status),
  }));
});

const peaceScoreText = computed(() => {
  const ps = budgetSummary.value?.peace_score;
  if (!ps || ps.score === null) return '财务平和度：暂未配置预算';
  return `财务平和度 ${ps.score}分 · ${ps.label}`;
});

// 真实 AI 财务诊断状态
const aiInsights = ref<AiInsightsData | null>(null);
const aiLoading = ref(false);
const aiError = ref('');
let aiRequestVersion = 0;

const aiStatusBadge = computed(() => {
  if (aiLoading.value) return '诊断中';
  if (!aiInsights.value) return '待分析';
  return aiInsights.value.health_level || '稳健';
});

const aiBadgeClass = computed(() => {
  const lvl = aiInsights.value?.health_level;
  if (lvl === '需节流') return 'bg-error-container text-on-error-container';
  if (lvl === '警戒') return 'bg-tertiary-fixed text-on-tertiary-fixed';
  if (lvl === '充裕') return 'bg-secondary-fixed text-on-secondary-fixed';
  return 'bg-primary/10 text-primary';
});

const aiMetaLabel = computed(() => {
  if (!aiInsights.value) return '点击右上角触发诊断';
  if (aiInsights.value.source === 'llm') {
    const modelShort = (aiInsights.value.model || 'LLM').split('/').pop();
    return `${aiInsights.value.analyzed_month} · ${modelShort}`;
  }
  if (aiInsights.value.source === 'rule_empty') return `${aiInsights.value.analyzed_month} · 暂无流水`;
  return `${aiInsights.value.analyzed_month} · 规则兜底`;
});

async function loadAiInsights(refresh = false) {
  const version = ++aiRequestVersion;
  const id = ledgerStore.currentLedgerId;
  if (!id) {
    aiInsights.value = null;
    aiLoading.value = false;
    return;
  }
  aiLoading.value = true;
  aiError.value = '';
  try {
    const res = await aiApi.insights(id, refresh ? { refresh: true } : undefined);
    if (version !== aiRequestVersion) return;
    aiInsights.value = res;
  } catch (e) {
    if (version !== aiRequestVersion) return;
    aiError.value = e instanceof Error ? e.message : 'AI 诊断加载失败';
  } finally {
    if (version === aiRequestVersion) aiLoading.value = false;
  }
}

// 配置预算弹窗状态
const budgetDialog = ref(false);
const savingBudget = ref(false);
const budgetFormError = ref('');
const expenseTopCategories = ref<CategoryGroup[]>([]);
const overallForm = reactive({ amount: '', alert_threshold: 80 });
const catBudgetForm = reactive({ category_id: '', amount: '', alert_threshold: 80 });

async function openBudgetModal() {
  budgetFormError.value = '';
  overallForm.amount = budgetSummary.value?.overall ? String(budgetSummary.value.overall.amount) : '';
  overallForm.alert_threshold = budgetSummary.value?.overall?.alert_threshold ?? 80;
  catBudgetForm.category_id = '';
  catBudgetForm.amount = '';
  budgetDialog.value = true;
  if (expenseTopCategories.value.length === 0) {
    try {
      const tree = await categoryApi.tree();
      expenseTopCategories.value = tree.filter((g) => g.type === 'expense');
    } catch (e) {
      budgetFormError.value = e instanceof Error ? e.message : '分类加载失败';
    }
  }
}

async function saveOverallBudget() {
  const ledgerId = ledgerStore.currentLedgerId;
  const amt = Number(overallForm.amount);
  if (!ledgerId || !Number.isFinite(amt) || amt < 1) {
    budgetFormError.value = '请输入至少 ¥1 的有效总预算金额';
    return;
  }
  savingBudget.value = true;
  budgetFormError.value = '';
  try {
    const summaryData = await budgetApi.upsert(ledgerId, {
      month: budgetSummary.value?.month || currentMonthStr,
      category_id: null,
      amount: amt,
      alert_threshold: overallForm.alert_threshold,
    });
    if (dashboard.value) dashboard.value.budget = summaryData;
    window.dispatchEvent(new Event('budgets-updated'));
    window.dispatchEvent(new Event('notifications-updated'));
  } catch (e) {
    budgetFormError.value = e instanceof Error ? e.message : '保存总预算失败';
  } finally {
    savingBudget.value = false;
  }
}

async function saveCategoryBudget() {
  const ledgerId = ledgerStore.currentLedgerId;
  const amt = Number(catBudgetForm.amount);
  if (!ledgerId || !catBudgetForm.category_id || !Number.isFinite(amt) || amt < 1) {
    budgetFormError.value = '请选择支出大类并填写至少 ¥1 的预算额度';
    return;
  }
  savingBudget.value = true;
  budgetFormError.value = '';
  try {
    const summaryData = await budgetApi.upsert(ledgerId, {
      month: budgetSummary.value?.month || currentMonthStr,
      category_id: Number(catBudgetForm.category_id),
      amount: amt,
      alert_threshold: overallForm.alert_threshold || 80,
    });
    if (dashboard.value) dashboard.value.budget = summaryData;
    catBudgetForm.category_id = '';
    catBudgetForm.amount = '';
    window.dispatchEvent(new Event('budgets-updated'));
    window.dispatchEvent(new Event('notifications-updated'));
  } catch (e) {
    budgetFormError.value = e instanceof Error ? e.message : '保存分类预算失败';
  } finally {
    savingBudget.value = false;
  }
}

async function deleteBudgetById(budgetId: number) {
  const ledgerId = ledgerStore.currentLedgerId;
  if (!ledgerId) return;
  savingBudget.value = true;
  budgetFormError.value = '';
  try {
    const summaryData = await budgetApi.remove(ledgerId, budgetId);
    if (dashboard.value) dashboard.value.budget = summaryData;
    if (summaryData.overall === null) overallForm.amount = '';
    window.dispatchEvent(new Event('budgets-updated'));
    window.dispatchEvent(new Event('notifications-updated'));
  } catch (e) {
    budgetFormError.value = e instanceof Error ? e.message : '删除预算失败';
  } finally {
    savingBudget.value = false;
  }
}

const colors = ['#99462a', '#d97757', '#ffb59e', '#41674c', '#a7d1b0', '#88726c'];
const categoryList = computed(() => (dashboard.value?.categories ?? []).map((c, i) => ({
  ...c, color: colors[i % colors.length], amount: `¥${money(c.value)}`,
  percent: `${summary.value.expense ? (c.value / summary.value.expense * 100).toFixed(1) : 0}%`
})));
const recentTransactions = computed(() => (dashboard.value?.recent ?? []).map(tx => ({
  title: tx.merchant || tx.note || '收支记录',
  subtitle: `${new Date(tx.occurred_at).toLocaleString('zh-CN')} · ${tx.creator?.name ?? '未知成员'}`,
  amount: `${tx.type === 'income' ? '+' : '-'} ¥ ${money(Number(tx.amount))}`,
  icon: tx.type === 'income' ? 'payments' : 'receipt_long', iconColor: tx.type === 'income' ? 'text-secondary' : 'text-primary'
})));
async function loadDashboard() {
  const version = ++requestVersion;
  const id = ledgerStore.currentLedgerId;
  dashboard.value = null;
  loadError.value = '';
  updateTrendChart();
  if (!id) { loading.value = false; await nextTick(); initCharts(); resetCategory(); return; }
  loading.value = true;
  try {
    const result = await dashboardApi.get(id, parseInt(activeRange.value));
    if (version !== requestVersion) return;
    dashboard.value = result;
  } catch (error) {
    if (version !== requestVersion) return;
    loadError.value = error instanceof Error ? error.message : '统计加载失败';
  } finally {
    if (version === requestVersion) {
      loading.value = false;
      await nextTick(); initCharts(); resetCategory();
    }
  }
}
watch([() => ledgerStore.currentLedgerId, activeRange], () => { void loadDashboard() });
watch(() => ledgerStore.currentLedgerId, () => { aiInsights.value = null; void loadAiInsights() });

const switchRange = (range: "30d" | "14d" | "7d") => {
  activeRange.value = range;
};

const focusCategory = (cat: (typeof categoryList.value)[0]) => {
  activeCategory.value = {
    name: cat.name.slice(0, 2),
    percent: cat.percent,
    tag: "聚焦",
  };
  pieChart?.dispatchAction({
    type: "highlight",
    name: cat.name,
  });
};

const resetCategory = () => {
  activeCategory.value = {
    name: categoryList.value[0]?.name.slice(0, 2) ?? "暂无",
    percent: categoryList.value[0]?.percent ?? "0%",
    tag: "最大",
  };
  pieChart?.dispatchAction({
    type: "downplay",
  });
};

// 控制净收入、支出与收入折线显示/隐藏 (调用 ECharts 原生 action)
const showNet = ref(true);
const showExpense = ref(true);
const showIncome = ref(true);

const toggleSeries = (name: "净收入" | "支出" | "收入") => {
  if (name === "净收入") {
    if (showNet.value && !showExpense.value && !showIncome.value) return;
    showNet.value = !showNet.value;
  } else if (name === "支出") {
    if (showExpense.value && !showNet.value && !showIncome.value) return;
    showExpense.value = !showExpense.value;
  } else {
    if (showIncome.value && !showNet.value && !showExpense.value) return;
    showIncome.value = !showIncome.value;
  }
  trendChart?.dispatchAction({ type: "legendToggleSelect", name });
};

// 更新动态走势图数据（1~3天自动切换柱+折线清晰视图，4天及以上平滑面积曲线）
const updateTrendChart = () => {
  if (!trendChart) return;
  const points = dashboard.value?.trend ?? [];
  if (points.length === 0) {
    trendChart.clear();
    return;
  }
  const currentData = {
    dates: points.map((p) => p.date.slice(5)),
    incomes: points.map((p) => p.income),
    expenses: points.map((p) => p.expense),
  };
  const netIncomes = currentData.incomes.map((inc, i) => Math.round((inc - currentData.expenses[i]) * 100) / 100);
  const isCompact = points.length <= 3;

  const series = isCompact
    ? [
        {
          name: "支出",
          type: "bar",
          barMaxWidth: 34,
          barGap: "24%",
          itemStyle: { color: "#d97757", borderRadius: [6, 6, 0, 0] },
          label: {
            show: true,
            position: "top",
            color: "#99462a",
            fontSize: 11,
            fontFamily: "'JetBrains Mono', monospace",
            formatter: (p: any) => (Number(p.value) > 0 ? `¥${Number(p.value).toLocaleString()}` : ""),
          },
          data: currentData.expenses,
          z: 3,
        },
        {
          name: "收入",
          type: "bar",
          barMaxWidth: 34,
          itemStyle: { color: "#55433d", borderRadius: [6, 6, 0, 0] },
          label: {
            show: true,
            position: "top",
            color: "#55433d",
            fontSize: 11,
            fontFamily: "'JetBrains Mono', monospace",
            formatter: (p: any) => (Number(p.value) > 0 ? `¥${Number(p.value).toLocaleString()}` : ""),
          },
          data: currentData.incomes,
          z: 3,
        },
        {
          name: "净收入",
          type: "line",
          smooth: 0.25,
          showSymbol: true,
          symbol: "circle",
          symbolSize: 9,
          itemStyle: { color: "#2e6945", borderColor: "#ffffff", borderWidth: 2 },
          lineStyle: { width: 2.5, color: "#2e6945" },
          data: netIncomes,
          z: 4,
        },
      ]
    : [
        {
          name: "净收入",
          type: "line",
          smooth: 0.3,
          showSymbol: points.length <= 10,
          symbolSize: 7,
          itemStyle: { color: "#2e6945" },
          lineStyle: { width: 3, color: "#2e6945" },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: "rgba(46, 105, 69, 0.32)" },
              { offset: 0.65, color: "rgba(46, 105, 69, 0.08)" },
              { offset: 1, color: "rgba(46, 105, 69, 0.0)" },
            ]),
          },
          data: netIncomes,
          z: 2,
        },
        {
          name: "支出",
          type: "line",
          smooth: 0.3,
          showSymbol: points.length <= 10,
          symbolSize: 7,
          itemStyle: { color: "#99462a" },
          lineStyle: { width: 2.6, color: "#99462a" },
          data: currentData.expenses,
          z: 3,
        },
        {
          name: "收入",
          type: "line",
          smooth: 0.3,
          showSymbol: points.length <= 10,
          itemStyle: { color: "#55433d" },
          lineStyle: {
            width: 2.2,
            color: "#55433d",
            type: "dashed",
          },
          data: currentData.incomes,
          z: 3,
        },
      ];

  trendChart.setOption(
    {
      backgroundColor: "transparent",
      legend: {
        show: false,
        selected: {
          净收入: showNet.value,
          支出: showExpense.value,
          收入: showIncome.value,
        },
      },
      grid: {
        top: 28,
        right: 20,
        bottom: 30,
        left: 56,
        containLabel: false,
      },
      tooltip: {
        trigger: "axis",
        backgroundColor: "#ffffff",
        borderColor: "#dbc1b9",
        borderWidth: 1,
        borderRadius: 8,
        padding: [8, 12],
        textStyle: {
          color: "#1c1c1a",
          fontSize: 12,
          fontFamily: "'Manrope', sans-serif",
        },
        formatter: (params: any) => {
          const date = params[0]?.axisValue || "";
          let html = `<div style="font-weight:700;margin-bottom:4px;font-size:13px;color:#1c1c1a;">${date}</div>`;
          params.forEach((item: any) => {
            let color = "#55433d";
            let prefix = "";
            if (item.seriesName === "净收入") {
              color = "#2e6945";
              prefix = item.value >= 0 ? "+" : "";
            } else if (item.seriesName === "支出") {
              color = "#99462a";
              prefix = "-";
            } else if (item.seriesName === "收入") {
              color = "#55433d";
              prefix = "+";
            }
            html += `<div style="display:flex;justify-content:space-between;gap:16px;font-size:12px;margin-top:3px;">
            <span><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${color};margin-right:5px;"></span>${item.seriesName}</span>
            <strong style="font-family:'JetBrains Mono';color:${color};font-weight:700;">${prefix}¥ ${Number(item.value).toLocaleString()}</strong>
          </div>`;
          });
          return html;
        },
      },
      xAxis: {
        type: "category",
        data: currentData.dates,
        boundaryGap: isCompact || points.length <= 6,
        axisLine: { lineStyle: { color: "#f0edeb" } },
        axisTick: { show: false },
        axisLabel: {
          fontSize: 12,
          fontFamily: "'Manrope', sans-serif",
          color: "#88726c",
          fontWeight: "normal",
        },
      },
      yAxis: {
        type: "value",
        splitLine: {
          lineStyle: {
            color: "#f0edeb",
            type: "dashed",
          },
        },
        axisLabel: {
          formatter: (val: number) => (val < 0 ? `-¥${Math.abs(val)}` : `¥${val}`),
          color: "#88726c",
          fontSize: 11,
          fontFamily: "'JetBrains Mono', monospace",
        },
      },
      series,
    },
    true,
  );
};

// 初始化 ECharts 图表
const initCharts = () => {
  // 1. 收支走势平滑双曲线面积图
  if (trendChartRef.value) {
    if (trendChart) {
      trendChart.dispose();
    }
    trendChart = echarts.init(trendChartRef.value);
    updateTrendChart();
  }

  // 2. 分类支出构成 Donut 环形图
  if (pieChartRef.value) {
    if (pieChart) {
      pieChart.dispose();
    }
    pieChart = echarts.init(pieChartRef.value);

    pieChart.setOption({
      backgroundColor: "transparent",
      tooltip: {
        trigger: "item",
        backgroundColor: "#ffffff",
        borderColor: "#dbc1b9",
        borderWidth: 1,
        borderRadius: 8,
        padding: [8, 12],
        textStyle: {
          color: "#1c1c1a",
          fontSize: 12,
          fontFamily: "'Manrope', sans-serif",
        },
        formatter: (params: any) => {
          return `<b>${params.name}</b><br/>金额: ¥ ${params.value.toLocaleString()} (${params.percent}%)`;
        },
      },
      series: [
        {
          name: "支出品类",
          type: "pie",
          radius: ["56%", "82%"],
          center: ["50%", "50%"],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 3,
            borderColor: "#ffffff",
            borderWidth: 2,
          },
          label: {
            show: false,
          },
          emphasis: {
            scale: true,
            scaleSize: 4,
          },
          data: categoryList.value.map((c) => ({
            name: c.name,
            value: c.value,
            itemStyle: { color: c.color },
          })),
        },
      ],
    });

    // 鼠标悬停环形扇区时联动中心指示
    pieChart.on("mouseover", (params: any) => {
      const match = categoryList.value.find((c) => c.name === params.name);
      if (match) {
        focusCategory(match);
      }
    });
    pieChart.on("mouseout", () => {
      resetCategory();
    });
  }
};

const handleResize = () => {
  trendChart?.resize();
  pieChart?.resize();
};

const refreshHomeOnEvent = () => { void loadDashboard(); void loadAiInsights(); }

onMounted(() => {
  void loadDashboard();
  void loadAiInsights();
  nextTick(() => {
    initCharts();
    setTimeout(() => {
      trendChart?.resize();
      pieChart?.resize();
    }, 80);

    if (window.ResizeObserver && trendChartRef.value) {
      resizeObserver = new ResizeObserver(() => {
        trendChart?.resize();
        pieChart?.resize();
      });
      resizeObserver.observe(trendChartRef.value);
    }
  });
  window.addEventListener("resize", handleResize);
  window.addEventListener("focus", loadDashboard);
  window.addEventListener("transactions-updated", refreshHomeOnEvent);
  window.addEventListener("budgets-updated", refreshHomeOnEvent);
});

onUnmounted(() => {
  window.removeEventListener("focus", loadDashboard);
  window.removeEventListener("transactions-updated", refreshHomeOnEvent);
  window.removeEventListener("budgets-updated", refreshHomeOnEvent);
  requestVersion++;
  aiRequestVersion++;
  window.removeEventListener("resize", handleResize);
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
  trendChart?.dispose();
  pieChart?.dispose();
});
</script>
