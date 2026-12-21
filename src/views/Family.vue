<template>
  <div class="w-full max-w-[1560px] mx-auto p-4 md:p-6 flex flex-col gap-5 min-h-full" style="background-color: #fcf9f6">
    <!-- 1. 顶部操作与欢迎卡片 -->
    <div class="bg-surface-container-lowest p-5 rounded-2xl border border-outline-variant/20 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div class="flex items-center gap-3.5">
        <div class="rounded-xl bg-primary-container text-on-primary flex items-center justify-center shadow-xs shrink-0" style="width: 48px; height: 48px; min-width: 48px; min-height: 48px;">
          <span class="material-symbols-outlined text-2xl">diversity_3</span>
        </div>
        <div>
          <div class="flex items-center gap-2 flex-wrap">
            <h2 class="text-xl font-bold font-headline-md text-on-surface">
              {{ ledgerStore.hasMultipleMembers ? '家庭协同管理中心' : '账本协同与授权共享' }}
            </h2>
            <span class="px-2 py-0.5 rounded-full text-xs font-semibold" :class="ledgerStore.hasMultipleMembers ? 'bg-primary/10 text-primary' : 'bg-secondary/10 text-secondary'">
              {{ ledgerStore.currentLedger }}
            </span>
            <span v-if="ledgerStore.hasMultipleMembers" class="px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant text-[11px] font-mono">
              全员隐私隔离生效中
            </span>
          </div>
          <p class="text-xs text-on-surface-variant mt-1">
            {{ ledgerStore.hasMultipleMembers
              ? '家庭全员分摊透明流转，智能核对共同资金池与开支权益，让家庭财务温馨有条理'
              : '管理个人账本的授权协作者、代记账权限与多端数据同步隔离偏好' }}
          </p>
        </div>
      </div>

      <!-- 顶栏快捷操作组 -->
      <div class="flex items-center gap-2.5 flex-wrap">
        <button
          type="button"
          class="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high transition-colors cursor-pointer"
          @click="openSettlementDialog"
        >
          <span class="material-symbols-outlined text-base text-secondary">balance</span>
          <span>出资对账测算</span>
        </button>
        <button
          type="button"
          class="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary-container text-on-primary text-xs font-semibold hover:bg-primary transition-all shadow-sm cursor-pointer"
          @click="openInviteDialog"
        >
          <span class="material-symbols-outlined text-base">person_add</span>
          <span>邀请新成员</span>
        </button>
      </div>
    </div>

    <!-- 2. 核心指标卡片区 (4 张精美数据微卡) -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <!-- 指标 1: 协作成员 -->
      <div class="p-4 rounded-xl bg-surface-container-lowest shadow-sm border border-outline-variant/20 flex flex-col justify-between hover:shadow-md transition-shadow">
        <div class="flex items-center justify-between mb-1">
          <span class="text-xs text-on-surface-variant font-medium">在册协同成员</span>
          <div class="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center">
            <span class="material-symbols-outlined text-sm">groups</span>
          </div>
        </div>
        <div class="flex flex-col gap-1">
          <div class="flex items-baseline gap-1">
            <span class="font-amount-display text-2xl font-bold text-on-surface">{{ memberList.length }}</span>
            <span class="text-xs text-on-surface-variant">位成员</span>
          </div>
          <span class="text-[11px] text-secondary font-medium flex items-center gap-1">
            <span class="material-symbols-outlined text-xs">verified_user</span>
            {{ memberRoleSummaryText }}
          </span>
        </div>
      </div>

      <!-- 指标 2: 共同预算池 -->
      <div class="p-4 rounded-xl bg-surface-container-lowest shadow-sm border border-outline-variant/20 flex flex-col justify-between hover:shadow-md transition-shadow">
        <div class="flex items-center justify-between mb-1">
          <span class="text-xs text-on-surface-variant font-medium">{{ ledgerStore.hasMultipleMembers ? '共同月度总预算' : '本月总预算' }}</span>
          <div class="w-7 h-7 rounded-full bg-secondary/10 text-secondary flex items-center justify-center">
            <span class="material-symbols-outlined text-sm">pie_chart</span>
          </div>
        </div>
        <div class="flex flex-col gap-1">
          <template v-if="budgetSummary?.overall">
            <div class="flex items-baseline gap-1">
              <span class="text-sm font-headline-sm text-on-surface-variant">¥</span>
              <span class="font-amount-display text-2xl font-bold text-on-surface">{{ budgetSummary.overall.amount.toLocaleString('zh-CN') }}</span>
            </div>
            <div class="flex items-center justify-between text-[11px] text-on-surface-variant">
              <span>已共同支出 {{ budgetSummary.overall.percent }}%</span>
              <span :class="budgetSummary.overall.remaining < 0 ? 'text-error font-semibold' : 'text-secondary font-semibold'">
                {{
                  budgetSummary.overall.remaining < 0
                    ? `超 ¥${Math.abs(budgetSummary.overall.remaining).toLocaleString('zh-CN')}`
                    : `余 ¥${budgetSummary.overall.remaining.toLocaleString('zh-CN')}`
                }}
              </span>
            </div>
          </template>
          <template v-else>
            <div class="text-sm font-semibold text-on-surface-variant py-1">暂未设置总预算</div>
            <router-link to="/home" class="text-[11px] text-primary hover:underline no-underline">
              前往首页概览配置预算 →
            </router-link>
          </template>
        </div>
      </div>

      <!-- 指标 3: 待对账分摊款 -->
      <div class="p-4 rounded-xl bg-surface-container-lowest shadow-sm border border-outline-variant/20 flex flex-col justify-between hover:shadow-md transition-shadow">
        <div class="flex items-center justify-between mb-1">
          <span class="text-xs text-on-surface-variant font-medium">本月 AA 待分摊差额</span>
          <div class="w-7 h-7 rounded-full bg-primary-container/20 text-primary flex items-center justify-center">
            <span class="material-symbols-outlined text-sm">currency_exchange</span>
          </div>
        </div>
        <div class="flex flex-col gap-1">
          <div class="flex items-baseline gap-1">
            <span class="text-sm font-headline-sm text-on-surface-variant">¥</span>
            <span class="font-amount-display text-2xl font-bold text-primary">{{ settlementSummary.totalSettlement.toFixed(2) }}</span>
          </div>
          <span class="text-[11px] text-on-surface-variant flex items-center gap-1 truncate">
            <span class="w-1.5 h-1.5 rounded-full shrink-0" :class="settlementSummary.totalSettlement > 0 ? 'bg-primary animate-pulse' : 'bg-secondary'"></span>
            {{ settlementSummary.headline }}
          </span>
        </div>
      </div>

      <!-- 指标 4: 本月账本净结余 -->
      <div class="p-4 rounded-xl bg-surface-container-lowest shadow-sm border border-outline-variant/20 flex flex-col justify-between hover:shadow-md transition-shadow">
        <div class="flex items-center justify-between mb-1">
          <span class="text-xs text-on-surface-variant font-medium">本月账本净结余</span>
          <div class="w-7 h-7 rounded-full bg-secondary/10 text-secondary flex items-center justify-center">
            <span class="material-symbols-outlined text-sm">account_balance_wallet</span>
          </div>
        </div>
        <div class="flex flex-col gap-1">
          <div class="flex items-baseline gap-1">
            <span class="text-sm font-headline-sm text-on-surface-variant">{{ monthlyNetSavings >= 0 ? '+¥' : '-¥' }}</span>
            <span class="font-amount-display text-2xl font-bold" :class="monthlyNetSavings >= 0 ? 'text-secondary' : 'text-primary'">
              {{ Math.abs(monthlyNetSavings).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }}
            </span>
          </div>
          <span class="text-[11px] text-on-surface-variant font-medium truncate">
            收入 ¥{{ monthlyIncome.toLocaleString('zh-CN') }} · 支出 ¥{{ monthlyExpense.toLocaleString('zh-CN') }}
          </span>
        </div>
      </div>
    </div>

    <!-- 3. 主工作区两栏布局 -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <!-- 左栏 (7列): 家庭成员角色权益与个人配额卡片列表 -->
      <div class="lg:col-span-7 flex flex-col gap-4">
        <div class="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant/20 shadow-sm flex flex-col gap-4">
          <div class="flex items-center justify-between pb-3 border-b border-surface-container-high/60">
            <div>
              <h3 class="font-headline-sm text-base text-on-surface font-bold">
                {{ ledgerStore.hasMultipleMembers ? '家庭成员角色与出资配额' : '成员权限与协作列表' }}
              </h3>
              <p class="text-xs text-on-surface-variant mt-0.5">
                实时追踪每个成员的专属额度、责任领域与记账权限
              </p>
            </div>
            <span class="text-xs px-2.5 py-1 rounded-full bg-surface-container text-on-surface font-medium">
              共 {{ memberList.length }} 位成员
            </span>
          </div>

          <!-- 成员卡片流 -->
          <div class="flex flex-col gap-3.5">
            <div
              v-for="member in memberList"
              :key="member.id"
              class="p-4 rounded-xl bg-surface-container-low border border-outline-variant/20 hover:border-primary/40 transition-all flex flex-col gap-3"
            >
              <!-- 成员基本信息栏 -->
              <div class="flex items-center justify-between flex-wrap gap-2">
                <div class="flex items-center gap-3">
                  <div class="relative shrink-0" style="width: 48px; height: 48px; min-width: 48px;">
                    <img
                      :src="member.avatar"
                      :alt="member.name"
                      class="rounded-full object-cover border-2 border-white shadow-xs"
                      style="width: 48px; height: 48px; min-width: 48px; max-width: 48px; min-height: 48px; max-height: 48px; object-fit: cover; display: block;"
                    />
                    <span
                      class="absolute -bottom-0.5 -right-0.5 rounded-full border-2 border-white"
                      :style="{ backgroundColor: member.themeColor, width: '14px', height: '14px' }"
                    ></span>
                  </div>
                  <div class="flex flex-col">
                    <div class="flex items-center gap-2">
                      <span class="font-bold text-sm text-on-surface">{{ member.name }}</span>
                      <span
                        class="px-2 py-0.5 rounded text-[11px] font-medium"
                        :class="member.roleBadgeClass"
                      >
                        {{ member.role }}
                      </span>
                      <button v-if="isOwner && Number(member.id) !== authStore.user?.id" type="button" :disabled="changingRole" class="text-xs text-primary" @click="changeRole(member.id, member.role)">{{ member.role === '管理员' ? '取消管理员' : '设为管理员' }}</button>
                      <span v-if="member.isCurrentUser" class="text-[10px] text-primary font-semibold">
                        (当前账号)
                      </span>
                    </div>
                    <span class="text-xs text-on-surface-variant mt-0.5 flex items-center gap-1">
                      <span class="material-symbols-outlined text-xs text-primary">{{ member.dutyIcon }}</span>
                      <span>{{ member.dutyDesc }}</span>
                    </span>
                  </div>
                </div>

                <!-- 金额与操作 -->
                <div class="flex items-center gap-3">
                  <div class="flex flex-col items-end">
                    <span class="text-xs text-on-surface-variant">本月已支出</span>
                    <span class="font-amount-table font-bold text-base text-on-surface">
                      ¥{{ member.spentAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }}
                    </span>
                  </div>
                  <router-link
                    to="/analytics"
                    class="px-2.5 py-1 rounded-lg text-xs font-medium bg-surface-container hover:bg-surface-container-high text-on-surface transition-colors no-underline"
                  >
                    消费分析
                  </router-link>
                </div>
              </div>

              <!-- 支出占比进度条 -->
              <div class="flex flex-col gap-1.5 pt-2 border-t border-outline-variant/15">
                <div class="flex items-center justify-between text-xs">
                  <span class="text-on-surface-variant">
                    占本月总支出比例（共 <b>{{ member.count }}</b> 笔）
                  </span>
                  <span class="font-semibold text-on-surface">
                    {{ member.percentUsed }}%
                  </span>
                </div>
                <div class="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
                  <div
                    class="h-full rounded-full transition-all duration-500"
                    :style="{ width: Math.min(member.percentUsed, 100) + '%', backgroundColor: member.themeColor }"
                  ></div>
                </div>
              </div>

              <!-- 负责核心领域微标 -->
              <div class="flex items-center justify-between text-[11px] text-on-surface-variant flex-wrap gap-2 pt-1">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-on-surface-variant">主要支出:</span>
                  <template v-if="member.categories.length > 0">
                    <span
                      v-for="cat in member.categories"
                      :key="cat"
                      class="px-2 py-0.5 rounded bg-surface-container-lowest text-on-surface border border-outline-variant/20 font-medium"
                    >
                      {{ cat }}
                    </span>
                  </template>
                  <span v-else class="text-on-surface-variant/70">本月暂无支出</span>
                </div>

                <div class="flex items-center gap-2">
                  <span class="material-symbols-outlined text-xs text-secondary">lock</span>
                  <span class="text-[11px]">{{ member.permissionLevel }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 右栏 (5列): 共同出资清算中心 & 协同动态时光轴 -->
      <div class="lg:col-span-5 flex flex-col gap-5">
        <!-- 板块 1: 共同开支分摊与清算中心 -->
        <div class="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant/20 shadow-sm flex flex-col gap-3.5">
          <div class="flex items-center justify-between pb-2 border-b border-surface-container-high/60">
            <div>
              <h3 class="font-headline-sm text-base text-on-surface font-bold">
                {{ ledgerStore.hasMultipleMembers ? '家庭出资对账与清算' : '个人账户结算中心' }}
              </h3>
              <p class="text-xs text-on-surface-variant mt-0.5">
                自动核算垫付与应付差额，一键完成对账结清
              </p>
            </div>
            <span class="text-xs px-2 py-0.5 rounded-full bg-secondary/10 text-secondary font-medium">
              智能分摊引擎
            </span>
          </div>

          <!-- 真实成员出资比例条 -->
          <div class="p-3 bg-surface-container-low rounded-xl border border-outline-variant/20 flex flex-col gap-2">
            <div class="flex items-center justify-between text-xs gap-2">
              <span class="font-semibold text-on-surface shrink-0">本月成员实际出资占比</span>
              <span class="text-primary font-bold truncate">
                {{ monthlyExpense > 0 ? `总支出 ¥${monthlyExpense.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '暂无支出' }}
              </span>
            </div>
            <div v-if="monthlyExpense > 0" class="w-full h-2.5 rounded-full flex overflow-hidden bg-surface-container-highest">
              <div
                v-for="m in memberList"
                :key="m.id"
                class="h-full transition-all duration-500"
                :style="{ width: `${m.percentUsed}%`, backgroundColor: m.themeColor }"
                :title="`${m.name} ¥${m.spentAmount.toFixed(2)} (${m.percentUsed}%)`"
              ></div>
            </div>
            <div v-else class="w-full h-2.5 rounded-full bg-surface-container-highest"></div>
            <div class="flex items-center justify-between flex-wrap gap-x-3 gap-y-1 text-[11px] text-on-surface-variant">
              <span v-for="m in memberList" :key="m.id" class="inline-flex items-center gap-1">
                <span class="w-2 h-2 rounded-full shrink-0" :style="{ backgroundColor: m.themeColor }"></span>
                <span>{{ m.name }} {{ m.percentUsed }}%（¥{{ m.spentAmount.toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) }}）</span>
              </span>
            </div>
          </div>

          <!-- 真实 AA 均摊清算建议 -->
          <div
            v-if="settlementSummary.transfers.length > 0"
            class="p-3.5 rounded-xl bg-primary/5 border border-primary/20 flex flex-col gap-2.5"
          >
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-primary text-base">payments</span>
                <span class="font-bold text-xs text-on-surface">本月 AA 均摊测算（人均 ¥{{ settlementSummary.avg.toFixed(2) }}）</span>
              </div>
              <span class="font-amount-table font-bold text-primary text-sm">¥{{ settlementSummary.totalSettlement.toFixed(2) }}</span>
            </div>
            <div class="flex flex-col gap-1.5">
              <div
                v-for="(t, idx) in settlementSummary.transfers"
                :key="idx"
                class="px-2.5 py-2 rounded-lg bg-white border border-primary/15 flex items-center justify-between text-xs"
              >
                <span class="text-on-surface">
                  <strong>{{ t.from }}</strong> 应转给 <strong>{{ t.to }}</strong>
                </span>
                <span class="font-amount-table font-bold text-primary">¥{{ t.amount.toFixed(2) }}</span>
              </div>
            </div>
            <p class="text-[11px] text-on-surface-variant leading-relaxed">
              以上金额按当前账本本月真实支出在 {{ memberList.length }} 位成员间等额测算，仅供参考对账。
            </p>
          </div>

          <div
            v-else
            class="p-4 rounded-xl bg-surface-container-low border border-outline-variant/20 flex items-center justify-center gap-2 text-secondary text-xs font-medium"
          >
            <span class="material-symbols-outlined text-sm">check_circle</span>
            <span>{{ memberList.length < 2 ? '单人账本无需成员间分摊结算' : '本月暂无待分摊支出，各成员出资已均衡！' }}</span>
          </div>
        </div>

        <!-- 板块 2: 实时协同动态时光轴 -->
        <div class="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant/20 shadow-sm flex flex-col gap-3.5">
          <div class="flex items-center justify-between gap-2 pb-2 border-b border-surface-container-high/60 flex-wrap">
            <div>
              <h3 class="font-headline-sm text-base text-on-surface font-bold">关键操作审计记录</h3>
              <p class="text-xs text-on-surface-variant mt-0.5">流水增删改、OCR 入账、预算、周期规则与权限变更真实留痕</p>
            </div>
            <div class="flex items-center gap-1.5 flex-wrap">
              <button
                v-for="tab in activityFilters"
                :key="tab.value"
                type="button"
                class="px-2 py-0.5 rounded-full text-[11px] font-medium cursor-pointer transition-colors"
                :class="activityFilter === tab.value
                  ? 'bg-primary text-on-primary font-semibold'
                  : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'"
                @click="activityFilter = tab.value; void loadActivityLogs()"
              >
                {{ tab.label }}
              </button>
              <button
                type="button"
                class="p-1 rounded-lg hover:bg-surface-container-low text-on-surface-variant hover:text-primary cursor-pointer"
                title="刷新审计日志"
                @click="loadActivityLogs()"
              >
                <span class="material-symbols-outlined text-base" :class="{ 'animate-spin': loadingLogs }">refresh</span>
              </button>
            </div>
          </div>

          <div v-if="loadingLogs && activityLogs.length === 0" class="py-8 text-center text-xs text-on-surface-variant">
            正在加载账本审计记录…
          </div>
          <div v-else-if="activityLogs.length === 0" class="py-8 text-center text-xs text-on-surface-variant">
            当前筛选条件下暂无操作记录
          </div>
          <div v-else class="flex flex-col gap-3 max-h-80 overflow-y-auto pr-1">
            <div
              v-for="act in activityLogs"
              :key="act.id"
              class="flex items-start gap-3 text-xs pb-3 border-b border-surface-container-high/50 last:border-0 last:pb-0"
            >
              <span
                class="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                :class="actionIconMeta(act.action).bg"
              >
                <span class="material-symbols-outlined text-sm" :class="actionIconMeta(act.action).color">{{ actionIconMeta(act.action).icon }}</span>
              </span>
              <div class="flex flex-col flex-1 min-w-0">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-semibold text-on-surface truncate">{{ act.summary }}</span>
                  <span class="text-[11px] text-on-surface-variant shrink-0 font-mono">{{ formatLogTime(act.created_at) }}</span>
                </div>
                <p class="text-on-surface-variant text-[11px] mt-0.5 leading-relaxed">
                  操作人：{{ act.user?.name || '系统任务' }}
                  <span class="mx-1">·</span>
                  动作：<span class="font-mono">{{ act.action }}</span>
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- 板块 3: 隐私与权限安全保障卡片 -->
        <div class="p-4 rounded-xl bg-surface-container-low border border-outline-variant/20 flex flex-col gap-2 text-xs">
          <div class="flex items-center gap-2 text-on-surface font-bold">
            <span class="material-symbols-outlined text-base text-primary">security</span>
            <span>端侧家庭隐私安全护盾</span>
          </div>
          <p class="text-on-surface-variant text-[11px] leading-relaxed">
            账本数据经本地安全加解密，私密支出仅本人可见。共同账户的每一笔收支流转均具备防篡改操作痕迹。
          </p>
        </div>
      </div>
    </div>

    <!-- 4. 邀请新成员模态弹窗 -->
    <div
      v-if="showInviteModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
    >
      <div class="bg-surface-container-lowest rounded-2xl max-w-md w-full p-6 shadow-xl border border-outline-variant/30 flex flex-col gap-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2 text-primary font-bold">
            <span class="material-symbols-outlined text-xl">group_add</span>
            <span class="text-base">邀请新成员加入「{{ ledgerStore.currentLedger }}」</span>
          </div>
          <button class="text-on-surface-variant hover:text-on-surface cursor-pointer" type="button" @click="showInviteModal = false">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>

        <div class="flex flex-col gap-3 text-xs">
          <div class="flex flex-col gap-1">
            <label class="font-semibold">对方的注册邮箱</label>
            <input v-model="newMemberForm.email" type="email" placeholder="请输入已注册的邮箱" class="w-full h-10 px-3 rounded-lg border border-outline-variant/40" :disabled="inviting" />
            <p class="text-on-surface-variant">对方将在顶部通知中收到邀请，接受后以成员身份加入。邀请 7 天有效。</p>
            <p v-if="!isOwner" class="text-red-600">只有账本所有者可以发送邀请。</p>
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 pt-2 border-t border-surface-container">
          <button
            type="button"
            class="px-4 py-2 rounded-lg text-xs font-semibold text-on-surface-variant hover:bg-surface-container"
            @click="showInviteModal = false"
          >
            取消
          </button>
          <button
            type="button"
            class="px-4 py-2 rounded-lg text-xs font-semibold bg-primary-container text-on-primary hover:bg-primary shadow-xs"
            :disabled="inviting || !isOwner"
            @click="submitInviteMember"
          >
            确认发送邀请
          </button>
        </div>
      </div>
    </div>

    <!-- 5. 成功提示 Toast 浮层 -->
    <div
      class="fixed bottom-6 right-6 z-50 transition-all duration-300 flex items-center gap-3 bg-inverse-surface text-inverse-on-surface px-4 py-3 rounded-xl shadow-xl border border-outline/20"
      :class="toastVisible ? 'translate-y-0 opacity-100' : 'translate-y-20 opacity-0 pointer-events-none'"
    >
      <span class="material-symbols-outlined text-secondary text-base">check_circle</span>
      <span class="text-xs font-medium">{{ toastMsg }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useLedgerStore } from '../stores/ledger'
import { useAuthStore } from '../stores/auth'
import { notificationApi } from '../api/notification'
import { ledgerApi } from '../api/ledger'
import { budgetApi, type BudgetSummary } from '../api/budget'
import { activityApi, type ActivityLogRecord } from '../api/activity'
import { analyticsApi, type AnalyticsResponse } from '../api/analytics'

const ledgerStore = useLedgerStore()
const authStore = useAuthStore()
const isOwner = computed(() => ledgerStore.currentLedgerConfig?.owner_id === authStore.user?.id)
const budgetSummary = ref<BudgetSummary | null>(null)
const monthAnalytics = ref<AnalyticsResponse | null>(null)

async function loadFamilyBudget() {
  const id = ledgerStore.currentLedgerId
  if (!id) { budgetSummary.value = null; return }
  try {
    budgetSummary.value = await budgetApi.get(id)
  } catch {
    budgetSummary.value = null
  }
}

async function loadFamilyAnalytics() {
  const id = ledgerStore.currentLedgerId
  if (!id) { monthAnalytics.value = null; return }
  try {
    monthAnalytics.value = await analyticsApi.get(id, { dimension: 'month' })
  } catch {
    monthAnalytics.value = null
  }
}

const refreshFamilyOnEvent = () => {
  void loadFamilyBudget()
  void loadFamilyAnalytics()
  void loadActivityLogs()
}

watch(() => ledgerStore.currentLedgerId, () => {
  void loadFamilyBudget()
  void loadFamilyAnalytics()
  void loadActivityLogs()
})
onMounted(() => {
  void loadFamilyBudget()
  void loadFamilyAnalytics()
  void loadActivityLogs()
  window.addEventListener('transactions-updated', refreshFamilyOnEvent)
  window.addEventListener('budgets-updated', refreshFamilyOnEvent)
  window.addEventListener('notifications-updated', refreshFamilyOnEvent)
})
onUnmounted(() => {
  window.removeEventListener('transactions-updated', refreshFamilyOnEvent)
  window.removeEventListener('budgets-updated', refreshFamilyOnEvent)
  window.removeEventListener('notifications-updated', refreshFamilyOnEvent)
})
const inviting = ref(false)
const changingRole = ref(false)
async function changeRole(userId: string, role: string) {
  const id = ledgerStore.currentLedgerId
  if (!id || !isOwner.value || changingRole.value) return
  changingRole.value = true
  try {
    const members = await ledgerApi.members(id)
    const member = members.find(m => m.user_id === Number(userId))
    if (!member) throw new Error('成员不存在')
    await notificationApi.role(id, member.id, role === '管理员' ? 'member' : 'admin')
    await ledgerStore.loadMembers()
    showToast('角色已更新')
  } catch (e) { showToast(e instanceof Error ? e.message : '角色更新失败') }
  finally { changingRole.value = false }
}

interface MemberItem {
  id: string
  name: string
  role: string
  roleBadgeClass: string
  avatar: string
  themeColor: string
  dutyIcon: string
  dutyDesc: string
  spentAmount: number
  count: number
  percentUsed: number
  categories: string[]
  permissionLevel: string
  isCurrentUser?: boolean
}

const MEMBER_THEME_COLORS = ['#d97757', '#41674c', '#e29578', '#88726c', '#5b7c99', '#a66b4c']

const memberList = computed<MemberItem[]>(() => {
  const divisions = monthAnalytics.value?.member_division ?? []
  const byId = new Map(divisions.map(d => [d.id, d]))
  return ledgerStore.currentMembers.map((m, idx) => {
    const div = byId.get(m.id)
    const isOwnerRole = m.role === 'owner'
    const isAdminRole = m.role === 'admin'
    return {
      id: String(m.id),
      name: m.name,
      avatar: m.avatar,
      role: m.roleLabel,
      roleBadgeClass: isOwnerRole
        ? 'bg-primary/10 text-primary'
        : isAdminRole
          ? 'bg-secondary/15 text-secondary'
          : 'bg-surface-container-highest text-on-surface-variant',
      themeColor: MEMBER_THEME_COLORS[idx % MEMBER_THEME_COLORS.length]!,
      dutyIcon: isOwnerRole ? 'home' : isAdminRole ? 'shield_person' : 'person',
      dutyDesc: isOwnerRole ? '账本所有者 · 全权限管理' : isAdminRole ? '账本管理员 · 可协同审核' : '普通成员 · 日常协同记账',
      spentAmount: Number(div?.amount ?? 0),
      count: Number(div?.count ?? 0),
      percentUsed: Math.round(Number(div?.percent ?? 0)),
      categories: (div?.top_categories ?? []).slice(0, 3).map(c => c.label),
      permissionLevel: m.role === 'member' ? '可管理自己的流水' : '可管理账本内流水',
      isCurrentUser: m.id === authStore.user?.id,
    }
  })
})

const memberRoleSummaryText = computed(() => {
  const members = ledgerStore.currentMembers
  if (members.length <= 1) return '当前为单人独立主账号'
  const owners = members.filter(m => m.role === 'owner').length
  const admins = members.filter(m => m.role === 'admin').length
  const normals = members.length - owners - admins
  const parts: string[] = []
  if (owners) parts.push(`${owners}位所有者`)
  if (admins) parts.push(`${admins}位管理员`)
  if (normals) parts.push(`${normals}位成员`)
  return parts.join(' · ')
})

const monthlyIncome = computed(() => Number(monthAnalytics.value?.kpi?.total_income ?? 0))
const monthlyExpense = computed(() => Number(monthAnalytics.value?.kpi?.total_expense ?? 0))
const monthlyNetSavings = computed(() => Number(monthAnalytics.value?.kpi?.net_savings ?? 0))

// 基于当月真实支出的 AA 等额均摊清算计算
const settlementSummary = computed(() => {
  const members = memberList.value
  const total = monthlyExpense.value
  if (members.length < 2 || total <= 0) {
    return {
      avg: members.length > 0 ? Math.round((total / members.length) * 100) / 100 : 0,
      totalSettlement: 0,
      transfers: [] as Array<{ from: string; to: string; amount: number }>,
      headline: members.length < 2 ? '单人账本无需分摊' : '本月暂无待分摊支出',
    }
  }
  const avg = total / members.length
  const creditors: Array<{ name: string; diff: number }> = []
  const debtors: Array<{ name: string; diff: number }> = []
  for (const m of members) {
    const delta = m.spentAmount - avg
    if (delta > 0.01) creditors.push({ name: m.name, diff: delta })
    else if (delta < -0.01) debtors.push({ name: m.name, diff: -delta })
  }
  creditors.sort((a, b) => b.diff - a.diff)
  debtors.sort((a, b) => b.diff - a.diff)

  const transfers: Array<{ from: string; to: string; amount: number }> = []
  let i = 0
  let j = 0
  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i]!
    const creditor = creditors[j]!
    const amt = Math.min(debtor.diff, creditor.diff)
    if (amt >= 0.01) {
      transfers.push({
        from: debtor.name,
        to: creditor.name,
        amount: Math.round(amt * 100) / 100,
      })
    }
    debtor.diff -= amt
    creditor.diff -= amt
    if (debtor.diff < 0.01) i++
    if (creditor.diff < 0.01) j++
  }

  const totalSettlement = Math.round(transfers.reduce((s, t) => s + t.amount, 0) * 100) / 100
  const headline = transfers.length > 0
    ? `${transfers[0]!.from} 应分摊给 ${transfers[0]!.to}`
    : '各成员出资已均衡'

  return {
    avg: Math.round(avg * 100) / 100,
    totalSettlement,
    transfers,
    headline,
  }
})

// 真实账本操作审计日志
const activityLogs = ref<ActivityLogRecord[]>([])
const loadingLogs = ref(false)
const activityFilter = ref('all')
const activityFilters = [
  { label: '全部', value: 'all' },
  { label: '记账', value: 'transaction' },
  { label: 'OCR', value: 'ocr' },
  { label: '预算', value: 'budget' },
  { label: '周期', value: 'recurring' },
  { label: '协作', value: 'member' }
]

async function loadActivityLogs() {
  const id = ledgerStore.currentLedgerId
  if (!id) { activityLogs.value = []; return }
  loadingLogs.value = true
  try {
    const res = await activityApi.list(id, activityFilter.value, 1, 20)
    activityLogs.value = res.data ?? []
  } catch {
    activityLogs.value = []
  } finally {
    loadingLogs.value = false
  }
}

function formatLogTime(raw: string): string {
  if (!raw) return ''
  return new Date(raw).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

function actionIconMeta(action: string) {
  if (action.startsWith('budget')) return { icon: 'track_changes', bg: 'bg-secondary/15', color: 'text-secondary' }
  if (action.startsWith('ocr')) return { icon: 'document_scanner', bg: 'bg-primary/10', color: 'text-primary' }
  if (action.startsWith('recurring')) return { icon: 'autorenew', bg: 'bg-primary-container/20', color: 'text-primary' }
  if (action.startsWith('member')) return { icon: 'group', bg: 'bg-secondary/15', color: 'text-secondary' }
  if (action.includes('delete')) return { icon: 'delete', bg: 'bg-error-container/60', color: 'text-error' }
  if (action.includes('export')) return { icon: 'file_download', bg: 'bg-surface-container-high', color: 'text-on-surface' }
  return { icon: 'receipt_long', bg: 'bg-primary/10', color: 'text-primary' }
}

// 弹窗与表单状态
const showInviteModal = ref(false)
const toastVisible = ref(false)
const toastMsg = ref('')

const newMemberForm = ref({ email: '' })

const showToast = (msg: string) => {
  toastMsg.value = msg
  toastVisible.value = true
  setTimeout(() => {
    toastVisible.value = false
  }, 3000)
}

const openInviteDialog = () => {
  newMemberForm.value = { email: '' }
  showInviteModal.value = true
}

const submitInviteMember = async () => {
  const id = ledgerStore.currentLedgerId
  if (!id || !isOwner.value || inviting.value) return
  const email = newMemberForm.value.email.trim()
  if (!email) { showToast('请输入对方的注册邮箱'); return }
  inviting.value = true
  try {
    await notificationApi.invite(id, email)
    showInviteModal.value = false
    showToast('邀请已发送，请对方查看顶部通知')
  } catch (e) { showToast(e instanceof Error ? e.message : '邀请失败') }
  finally { inviting.value = false }
}

const openSettlementDialog = async () => {
  await loadFamilyAnalytics()
  if (settlementSummary.value.transfers.length > 0) {
    showToast(`已重算本月 AA 均摊：人均 ¥${settlementSummary.value.avg.toFixed(2)}，共 ${settlementSummary.value.transfers.length} 笔待核对`)
  } else {
    showToast(`已对齐本月真实支出：${settlementSummary.value.headline}`)
  }
}
</script>
