<template>
  <div class="p-4 sm:p-6 max-w-[1440px] mx-auto flex flex-col gap-5 text-on-surface">
    <!-- 1. 顶部标题与操作栏 -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-2.5 flex-wrap">
          <h1 class="font-headline-sm text-2xl font-bold text-on-surface tracking-tight whitespace-nowrap">智能票据识别</h1>
          <span class="px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-fixed text-on-primary-fixed-variant whitespace-nowrap">
            OCR + Qwen4 大模型
          </span>
        </div>
        <p class="text-xs text-on-surface-variant mt-1 leading-relaxed">
          支持消费小票、支付截图及 PDF 电子发票：本地完成敏感信息脱敏后，由视觉与语义大模型提取并经人工确认入账。
        </p>
      </div>

      <div class="flex items-center gap-2.5 shrink-0 flex-wrap">
        <input
          ref="fileInputRef"
          type="file"
          class="hidden"
          accept="image/jpeg,image/png,image/webp,.pdf,application/pdf"
          @change="onFileSelected"
        />
        <button
          type="button"
          class="px-3.5 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container text-on-surface text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
          :disabled="loadingDrafts"
          @click="loadDrafts"
        >
          <span class="material-symbols-outlined text-base shrink-0" :class="{ 'animate-spin': loadingDrafts }">refresh</span>
          <span>刷新队列</span>
        </button>
        <button
          type="button"
          class="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-on-primary text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
          :disabled="uploading || !ledgerStore.currentLedgerId"
          @click="triggerFilePicker"
        >
          <span class="material-symbols-outlined text-base shrink-0">upload_file</span>
          <span>{{ uploading ? '识别处理中...' : '上传票据 / PDF 发票' }}</span>
        </button>
      </div>
    </div>

    <!-- 2. 顶部真实统计 KPI 栏 -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
      <div class="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 shadow-xs flex items-center justify-between gap-3">
        <div class="min-w-0">
          <span class="text-xs text-on-surface-variant block whitespace-nowrap">待核对草稿</span>
          <span class="font-amount-display text-2xl font-bold text-on-surface mt-0.5 block leading-tight">{{ stats.pending_count }}</span>
        </div>
        <div class="w-10 h-10 rounded-xl bg-primary-fixed text-on-primary-fixed flex items-center justify-center shrink-0">
          <span class="material-symbols-outlined">pending_actions</span>
        </div>
      </div>

      <div class="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 shadow-xs flex items-center justify-between gap-3">
        <div class="min-w-0">
          <span class="text-xs text-on-surface-variant block whitespace-nowrap">今日确认入账</span>
          <span class="font-amount-display text-2xl font-bold text-secondary mt-0.5 block leading-tight">{{ stats.confirmed_today_count }}</span>
        </div>
        <div class="w-10 h-10 rounded-xl bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center shrink-0">
          <span class="material-symbols-outlined">task_alt</span>
        </div>
      </div>

      <div class="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 shadow-xs flex items-center justify-between gap-3">
        <div class="min-w-0">
          <span class="text-xs text-on-surface-variant block whitespace-nowrap">累计 OCR 入账</span>
          <span class="font-amount-display text-2xl font-bold text-on-surface mt-0.5 block leading-tight">{{ stats.confirmed_total_count }}</span>
        </div>
        <div class="w-10 h-10 rounded-xl bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center shrink-0">
          <span class="material-symbols-outlined">receipt_long</span>
        </div>
      </div>

      <div class="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 shadow-xs flex items-center justify-between gap-3">
        <div class="min-w-0">
          <span class="text-xs text-on-surface-variant block whitespace-nowrap">本地隐私脱敏保护</span>
          <span class="text-base font-bold text-primary mt-0.5 block leading-tight whitespace-nowrap">
            {{ totalRedactedFields > 0 ? `已拦截 ${totalRedactedFields} 处敏感信息` : '自动脱敏已开启' }}
          </span>
          <span class="text-[11px] text-on-surface-variant mt-0.5 block truncate">过滤手机 / 卡号 / 邮箱</span>
        </div>
        <div class="w-10 h-10 rounded-xl bg-surface-container-high text-primary flex items-center justify-center shrink-0">
          <span class="material-symbols-outlined">shield_lock</span>
        </div>
      </div>
    </div>

    <!-- 3. 拖拽上传与状态反馈区 -->
    <div
      class="rounded-2xl border-2 border-dashed transition-all p-5 flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4 cursor-pointer"
      :class="isDragging
        ? 'border-primary bg-primary-fixed/30'
        : 'border-surface-container-highest bg-surface-container-lowest hover:border-primary/60'"
      @dragover.prevent="isDragging = true"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="onFileDrop"
      @click="triggerFilePicker"
    >
      <div class="flex items-center gap-3.5 min-w-0 flex-1">
        <div class="w-12 h-12 rounded-2xl bg-primary-fixed text-on-primary-fixed flex items-center justify-center shrink-0">
          <span class="material-symbols-outlined text-2xl">
            {{ uploading ? 'progress_activity' : 'document_scanner' }}
          </span>
        </div>
        <div class="min-w-0">
          <div class="text-sm font-semibold text-on-surface">
            <template v-if="uploading">{{ uploadStageText || '正在识别票据内容...' }}</template>
            <template v-else>点击或将小票截图、购物清单、PDF 电子发票拖入此处</template>
          </div>
          <div class="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
            支持 JPG / PNG / WEBP / PDF（首页自动转为高清 PNG），单文件 ≤ 10MB，图片分辨率 ≥ 100×100
          </div>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2 shrink-0 text-xs text-on-surface-variant">
        <span class="px-2.5 py-1 rounded-lg bg-surface-container-low whitespace-nowrap">1. 视觉识别</span>
        <span class="material-symbols-outlined text-xs shrink-0">arrow_forward</span>
        <span class="px-2.5 py-1 rounded-lg bg-surface-container-low whitespace-nowrap">2. PII 脱敏</span>
        <span class="material-symbols-outlined text-xs shrink-0">arrow_forward</span>
        <span class="px-2.5 py-1 rounded-lg bg-surface-container-low whitespace-nowrap">3. 核对入账</span>
      </div>
    </div>

    <!-- 外部视觉识别隐私告知与授权勾选栏 -->
    <div
      class="px-4 py-3 rounded-xl border flex flex-wrap sm:flex-nowrap items-start sm:items-center justify-between gap-3 sm:gap-4 text-xs transition-colors"
      :class="consentWarning
        ? 'bg-error-container/50 border-error text-on-error-container'
        : 'bg-surface-container-lowest border-outline-variant/30 text-on-surface-variant'"
    >
      <label class="flex items-start gap-2.5 cursor-pointer select-none leading-relaxed min-w-0 flex-1">
        <input
          v-model="uploadConsent"
          type="checkbox"
          class="mt-0.5 w-4 h-4 accent-primary shrink-0 cursor-pointer"
          @change="consentWarning = false; if (uploadConsent && pageError.includes('隐私告知')) pageError = ''"
        />
        <span>
          我已知悉并同意：上传的票据图像将发送至外部视觉识别服务进行文字转写（后续文本会在本地完成手机号/卡号/邮箱脱敏后再送入大模型结构化解析）。
        </span>
      </label>
      <router-link
        to="/bills"
        class="shrink-0 font-semibold text-primary hover:underline no-underline whitespace-nowrap"
      >
        不愿上传？前往手动记账 →
      </router-link>
    </div>

    <!-- 重复票据 409 拦截提醒 -->
    <div
      v-if="duplicateNotice"
      class="p-4 rounded-2xl bg-tertiary-fixed/40 border border-tertiary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div class="flex items-start gap-2.5">
        <span class="material-symbols-outlined text-tertiary mt-0.5">content_copy</span>
        <div class="text-xs">
          <div class="font-semibold text-on-surface">{{ duplicateNotice.message }}</div>
          <div class="text-on-surface-variant mt-0.5">
            匹配票据：<span class="font-medium text-on-surface">{{ duplicateNotice.attachment?.original_name || '已存在附件' }}</span>
            <span v-if="duplicateNotice.alreadyConfirmed">（已关联流水 #{{ duplicateNotice.transactionId }}）</span>
          </div>
        </div>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <button
          v-if="!duplicateNotice.alreadyConfirmed && duplicateNotice.attachment"
          type="button"
          class="px-3 py-1.5 rounded-xl bg-surface-container-lowest border border-surface-container text-xs font-medium hover:border-primary cursor-pointer"
          @click="locateDuplicateDraft"
        >
          查看已有草稿
        </button>
        <button
          v-if="duplicateNotice.alreadyConfirmed"
          type="button"
          class="px-3 py-1.5 rounded-xl bg-surface-container-lowest border border-surface-container text-xs font-medium hover:border-primary cursor-pointer"
          @click="router.push('/bills')"
        >
          去账目明细查看
        </button>
        <button
          type="button"
          class="px-3 py-1.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary/90 cursor-pointer"
          :disabled="uploading"
          @click="forceReuploadDuplicate"
        >
          强制重新识别
        </button>
        <button
          type="button"
          class="px-2.5 py-1.5 rounded-xl text-xs text-on-surface-variant hover:text-on-surface cursor-pointer"
          @click="clearDuplicateNotice"
        >
          关闭
        </button>
      </div>
    </div>

    <!-- 通用错误提示 -->
    <div
      v-if="pageError"
      class="p-3.5 rounded-xl bg-error-container/70 text-on-error-container text-xs flex items-center justify-between gap-3"
    >
      <div class="flex items-center gap-2">
        <span class="material-symbols-outlined text-base">error</span>
        <span>{{ pageError }}</span>
      </div>
      <button type="button" class="underline cursor-pointer" @click="pageError = ''">关闭</button>
    </div>

    <!-- 4. 主工作区：左侧队列 + 中间凭证/OCR检查 + 右侧核对表单 -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      <!-- 左侧：待确认票据草稿队列 -->
      <div class="lg:col-span-3 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 shadow-xs p-5 flex flex-col gap-3.5 min-h-[360px] h-full">
        <div class="pb-3 border-b border-surface-container-low flex items-center justify-between gap-2 shrink-0 min-h-[32px]">
          <h2 class="text-sm font-bold text-on-surface whitespace-nowrap">待确认草稿队列</h2>
          <span class="px-2 py-0.5 rounded-full bg-surface-container-low text-[11px] font-semibold text-on-surface-variant whitespace-nowrap shrink-0">{{ drafts.length }} 条</span>
        </div>

        <div v-if="loadingDrafts" class="flex-1 flex items-center justify-center py-8 text-xs text-on-surface-variant">
          正在加载待确认票据...
        </div>

        <div v-else-if="drafts.length === 0" class="flex-1 flex flex-col items-center justify-center text-center px-3 py-8 gap-2 text-on-surface-variant">
          <span class="material-symbols-outlined text-3xl text-outline-variant">inbox</span>
          <span class="text-xs font-medium text-on-surface-variant">暂无待确认草稿</span>
          <span class="text-[11px] text-outline leading-relaxed">上传图片或 PDF 后自动加入队列</span>
        </div>

        <div v-else class="flex flex-col gap-2 max-h-[620px] overflow-y-auto pr-0.5">
          <div
            v-for="item in drafts"
            :key="item.id"
            class="p-3 rounded-xl border transition-all cursor-pointer flex flex-col gap-1.5"
            :class="activeDraftId === item.id
              ? 'border-primary bg-primary-fixed/25'
              : 'border-surface-container bg-surface-container-low/50 hover:border-primary/40'"
            @click="selectDraft(item)"
          >
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="text-xs font-semibold text-on-surface truncate">
                  {{ item.ocr_result?.parsed?.merchant || item.original_name || `票据 #${item.id}` }}
                </div>
                <div class="text-[11px] text-on-surface-variant truncate mt-0.5">
                  {{ item.original_name || 'receipt' }}
                </div>
              </div>
              <span
                class="px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0"
                :class="statusBadgeClass(item.ocr_status)"
              >
                {{ statusLabel(item.ocr_status) }}
              </span>
            </div>

            <div class="flex items-center justify-between text-xs mt-1">
              <span class="font-amount-table font-bold" :class="item.ocr_result?.parsed?.type === 'income' ? 'text-secondary' : 'text-on-surface'">
                <template v-if="item.ocr_result?.parsed?.amount != null">
                  {{ item.ocr_result.parsed.type === 'income' ? '+' : '-' }}¥{{ Number(item.ocr_result.parsed.amount).toFixed(2) }}
                </template>
                <template v-else>待核对金额</template>
              </span>
              <span v-if="item.ocr_result?.confidence" class="text-[11px] text-on-surface-variant font-mono">
                {{ Math.round(item.ocr_result.confidence * 100) }}%
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- 中间：凭证原图预览 & 脱敏/OCR 检验 -->
      <div class="lg:col-span-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 shadow-xs p-5 flex flex-col gap-3.5 min-h-[360px] h-full">
        <div class="pb-3 border-b border-surface-container-low flex items-center justify-between gap-2 shrink-0 min-h-[32px]">
          <h2 class="text-sm font-bold text-on-surface whitespace-nowrap">凭证预览与脱敏核验</h2>
          <div v-if="activeDraft" class="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              class="px-2.5 py-1 rounded-lg bg-surface-container-high hover:bg-surface-container text-[11px] font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              :disabled="reparsing"
              title="复用已有 OCR 文本重新跑大模型分类与结构化"
              @click="handleReparse(false)"
            >
              重跑 LLM
            </button>
            <button
              type="button"
              class="px-2.5 py-1 rounded-lg bg-surface-container-high hover:bg-surface-container text-[11px] font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              :disabled="reparsing"
              title="重新从图片跑视觉 OCR + 大模型"
              @click="handleReparse(true)"
            >
              重新识别原图
            </button>
          </div>
        </div>

        <div v-if="!activeDraft" class="flex-1 flex flex-col items-center justify-center text-center px-3 py-8 gap-2 text-on-surface-variant">
          <span class="material-symbols-outlined text-3xl text-outline-variant">document_scanner</span>
          <span class="text-xs font-medium text-on-surface-variant">等待选择票据凭证</span>
          <span class="text-[11px] text-outline leading-relaxed">点选左侧草稿或上方上传新票据，即可预览原图与脱敏文本</span>
        </div>

        <template v-else>
          <!-- 原图容器 -->
          <div class="relative rounded-xl bg-surface-container-low border border-surface-container overflow-hidden min-h-[240px] max-h-[360px] flex items-center justify-center">
            <div v-if="previewLoading" class="text-xs text-on-surface-variant flex items-center gap-2 py-12">
              <span class="material-symbols-outlined animate-spin text-base">progress_activity</span>
              <span>正在加载鉴权凭证原图...</span>
            </div>
            <img
              v-else-if="activePreviewUrl"
              :src="activePreviewUrl"
              :alt="activeDraft.original_name || '票据预览'"
              class="max-h-[350px] w-auto object-contain cursor-zoom-in"
              @click="zoomOpen = true"
            />
            <div v-else class="text-xs text-on-surface-variant py-12">
              {{ previewError || '暂无凭证预览图' }}
            </div>

            <button
              v-if="activePreviewUrl"
              type="button"
              class="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-inverse-surface/80 text-inverse-on-surface text-[11px] flex items-center gap-1 cursor-pointer"
              @click="zoomOpen = true"
            >
              <span class="material-symbols-outlined text-sm">zoom_in</span>
              <span>放大看细节</span>
            </button>
          </div>

          <!-- 脱敏隐私拦截统计 -->
          <div class="p-3 rounded-xl bg-surface-container-low border border-surface-container flex flex-col gap-2">
            <div class="flex items-center justify-between text-xs">
              <span class="font-semibold text-on-surface flex items-center gap-1.5">
                <span class="material-symbols-outlined text-sm text-primary">verified_user</span>
                <span>本地 PII 隐私脱敏摘要</span>
              </span>
              <span v-if="activeDraft.ocr_result?.elapsed_ms" class="text-[11px] text-on-surface-variant font-mono">
                耗时 {{ (activeDraft.ocr_result.elapsed_ms / 1000).toFixed(2) }}s
              </span>
            </div>
            <div class="flex flex-wrap gap-1.5">
              <template v-if="redactionTags.length > 0">
                <span
                  v-for="tag in redactionTags"
                  :key="tag.key"
                  class="px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-[11px] font-medium"
                >
                  {{ tag.label }} ×{{ tag.count }}
                </span>
              </template>
              <span v-else class="text-[11px] text-on-surface-variant">
                未检测到手机号、身份证号、银行卡号或邮箱等敏感信息
              </span>
            </div>
          </div>

          <!-- OCR 原文 / 脱敏后文本查看器 -->
          <div class="rounded-xl border border-surface-container overflow-hidden">
            <div class="px-3 py-2 bg-surface-container-low flex items-center justify-between border-b border-surface-container">
              <span class="text-xs font-semibold text-on-surface">OCR 提取文本对比</span>
              <div class="flex items-center gap-1 text-[11px]">
                <button
                  type="button"
                  class="px-2 py-0.5 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                  :class="ocrTextMode === 'redacted' ? 'bg-primary text-on-primary font-medium' : 'text-on-surface-variant hover:text-on-surface'"
                  @click="ocrTextMode = 'redacted'"
                >
                  脱敏文本 (送入 LLM)
                </button>
                <button
                  type="button"
                  class="px-2 py-0.5 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                  :class="ocrTextMode === 'raw' ? 'bg-primary text-on-primary font-medium' : 'text-on-surface-variant hover:text-on-surface'"
                  @click="ocrTextMode = 'raw'"
                >
                  原始 OCR
                </button>
              </div>
            </div>
            <pre class="p-3 text-[11px] leading-relaxed font-mono text-on-surface-variant whitespace-pre-wrap max-h-[190px] overflow-y-auto bg-surface-container-lowest">{{ displayedOcrText || '暂无 OCR 识别文本（可在右侧手动补全账目信息后直接入账）' }}</pre>
          </div>
        </template>
      </div>

      <!-- 右侧：结构化记账字段确认表单 -->
      <div class="lg:col-span-5 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 shadow-xs p-5 flex flex-col gap-3.5 min-h-[360px] h-full">
        <div class="pb-3 border-b border-surface-container-low flex items-center justify-between gap-2 shrink-0 min-h-[32px]">
          <h2 class="text-sm font-bold text-on-surface whitespace-nowrap">人工核对与确认入账</h2>
          <div class="flex items-center gap-1.5 shrink-0">
            <span class="px-2 py-0.5 rounded-full bg-surface-container-low text-[11px] font-medium text-on-surface-variant whitespace-nowrap">
              {{ ledgerStore.currentLedger || '未选择账本' }}
            </span>
            <span
              v-if="activeDraft?.ocr_result?.parsed?.confidence"
              class="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-primary-fixed text-on-primary-fixed-variant whitespace-nowrap"
            >
              把握度 {{ Math.round(activeDraft.ocr_result.parsed.confidence * 100) }}%
            </span>
          </div>
        </div>

        <div v-if="!activeDraft" class="flex-1 flex flex-col items-center justify-center text-center px-3 py-8 gap-2 text-on-surface-variant">
          <span class="material-symbols-outlined text-3xl text-outline-variant">fact_check</span>
          <span class="text-xs font-medium text-on-surface-variant">等待核对入账</span>
          <span class="text-[11px] text-outline leading-relaxed">选中票据后可校对金额、分类、支付账户与时间，一键生成流水</span>
        </div>

        <template v-else>
          <!-- 识别失败降级提示 -->
          <div
            v-if="activeDraft.ocr_status === 'failed'"
            class="p-3 rounded-xl bg-error-container/60 text-on-error-container text-xs flex items-start gap-2"
          >
            <span class="material-symbols-outlined text-base shrink-0 mt-0.5">warning</span>
            <div>
              <div class="font-semibold">自动识别未完全成功（支持手动核对兜底）</div>
              <div class="mt-0.5 opacity-90">{{ activeDraft.ocr_error || '请参考左侧凭证原图手动填写以下字段并确认入账。' }}</div>
            </div>
          </div>

          <!-- 表单报错 -->
          <div
            v-if="formError"
            class="p-3 rounded-xl bg-error-container/70 text-on-error-container text-xs flex items-center gap-2"
          >
            <span class="material-symbols-outlined text-base">error</span>
            <span>{{ formError }}</span>
          </div>

          <form class="flex flex-col gap-3.5" @submit.prevent="handleConfirm(false)">
            <!-- 收支类型切换 -->
            <div>
              <label class="text-xs font-medium text-on-surface-variant block mb-1.5">收支类型</label>
              <div class="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  class="py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer"
                  :class="form.type === 'expense'
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-surface-container bg-surface-container-low text-on-surface-variant hover:text-on-surface'"
                  @click="form.type = 'expense'"
                >
                  支出
                </button>
                <button
                  type="button"
                  class="py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer"
                  :class="form.type === 'income'
                    ? 'border-secondary bg-secondary text-white'
                    : 'border-surface-container bg-surface-container-low text-on-surface-variant hover:text-on-surface'"
                  @click="form.type = 'income'"
                >
                  收入 / 退款
                </button>
              </div>
            </div>

            <!-- 商户 + 金额 -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="text-xs font-medium text-on-surface-variant block mb-1">商户 / 收款方</label>
                <input
                  v-model.trim="form.merchant"
                  type="text"
                  maxlength="255"
                  placeholder="例如：盒马鲜生 / 星巴克"
                  class="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label class="text-xs font-medium text-on-surface-variant block mb-1">
                  实付金额 (¥) <span class="text-error">*</span>
                </label>
                <input
                  v-model="form.amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="0.00"
                  class="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-surface-container text-xs font-amount-table font-bold text-on-surface focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <!-- 分类 + 支付账户 -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="text-xs font-medium text-on-surface-variant block mb-1">
                  记账分类 <span class="text-error">*</span>
                </label>
                <select
                  v-model="form.category_id"
                  required
                  class="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:border-primary"
                >
                  <option value="" disabled>请选择二级分类</option>
                  <optgroup v-for="grp in filteredCategoryGroups" :key="grp.id" :label="grp.name">
                    <option v-for="leaf in grp.children" :key="leaf.id" :value="String(leaf.id)">
                      {{ grp.name }} · {{ leaf.name }}
                    </option>
                  </optgroup>
                </select>
              </div>

              <div>
                <label class="text-xs font-medium text-on-surface-variant block mb-1">
                  支付账户 <span class="text-error">*</span>
                </label>
                <select
                  v-model="form.account_id"
                  required
                  class="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:border-primary"
                >
                  <option value="" disabled>请选择个人支付账户</option>
                  <option v-for="acc in accounts" :key="acc.id" :value="String(acc.id)">
                    {{ acc.name }}
                  </option>
                </select>
                <div v-if="activeDraft.ocr_result?.parsed?.payment_method_hint" class="text-[11px] text-primary mt-1">
                  票据提示方式：{{ activeDraft.ocr_result.parsed.payment_method_hint }}
                </div>
              </div>
            </div>

            <!-- 消费时间 -->
            <div>
              <label class="text-xs font-medium text-on-surface-variant block mb-1">
                记账时间 <span class="text-error">*</span>
              </label>
              <input
                v-model="form.occurred_at"
                type="datetime-local"
                required
                class="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-surface-container text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            <!-- 提取的商品明细（若有） -->
            <div v-if="parsedItems.length > 0" class="rounded-xl border border-surface-container overflow-hidden">
              <div class="px-3 py-2 bg-surface-container-low flex items-center justify-between border-b border-surface-container">
                <span class="text-xs font-semibold text-on-surface">LLM 提取商品明细 ({{ parsedItems.length }})</span>
                <button
                  type="button"
                  class="text-[11px] text-primary hover:underline cursor-pointer"
                  @click="appendItemsToNote"
                >
                  写入备注
                </button>
              </div>
              <div class="max-h-[120px] overflow-y-auto">
                <table class="w-full text-left border-collapse text-xs">
                  <tbody class="divide-y divide-surface-container">
                    <tr v-for="(it, idx) in parsedItems" :key="idx">
                      <td class="py-1.5 px-3 text-on-surface">{{ it.name }}</td>
                      <td class="py-1.5 px-2 text-center font-mono text-on-surface-variant">×{{ it.qty }}</td>
                      <td class="py-1.5 px-3 text-right font-amount-table font-semibold">¥{{ Number(it.price).toFixed(2) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- 备注 -->
            <div>
              <label class="text-xs font-medium text-on-surface-variant block mb-1">备注说明</label>
              <textarea
                v-model="form.note"
                rows="2"
                placeholder="补充消费详情或报销说明..."
                class="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:border-primary resize-none"
              />
            </div>

            <!-- 重复入账 409 软提示 -->
            <div
              v-if="confirmDuplicateWarning"
              class="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs flex flex-col gap-2.5"
            >
              <div class="flex items-start gap-2 text-amber-900">
                <span class="material-symbols-outlined text-base text-amber-700 shrink-0 mt-0.5">warning</span>
                <div>
                  <div class="font-semibold">{{ confirmDuplicateWarning.message }}</div>
                  <div class="text-[11px] text-amber-800/90 mt-0.5">以下是当前账本中匹配到的已有流水：</div>
                </div>
              </div>
              <div class="flex flex-col gap-1.5 max-h-28 overflow-y-auto">
                <div
                  v-for="dup in confirmDuplicateWarning.transactions"
                  :key="dup.id"
                  class="px-2.5 py-1.5 rounded-lg bg-white border border-amber-200 flex items-center justify-between gap-2 text-[11px]"
                >
                  <div class="min-w-0">
                    <div class="font-semibold text-on-surface truncate">{{ dup.merchant || dup.category || '未命名流水' }}</div>
                    <div class="text-on-surface-variant font-mono">{{ dup.occurred_at.slice(0, 16) }} · {{ dup.category || '未分类' }} · {{ dup.account || '未知账户' }}</div>
                  </div>
                  <span class="font-amount-table font-bold text-primary shrink-0">¥{{ Number(dup.amount).toFixed(2) }}</span>
                </div>
              </div>
              <div class="flex items-center justify-end gap-2">
                <button
                  type="button"
                  class="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 font-medium hover:bg-amber-100/60 cursor-pointer"
                  @click="router.push('/bills')"
                >
                  去账目明细核对
                </button>
                <button
                  type="button"
                  class="px-3 py-1.5 rounded-lg bg-amber-700 text-white font-semibold hover:bg-amber-800 cursor-pointer disabled:opacity-60"
                  :disabled="confirming"
                  @click="handleConfirm(true)"
                >
                  确认非重复，仍然入账
                </button>
              </div>
            </div>

            <!-- 提交与丢弃 -->
            <div class="pt-2 border-t border-surface-container flex items-center justify-between gap-3">
              <button
                type="button"
                class="px-3 py-2 rounded-xl text-xs font-medium text-error hover:bg-error-container/50 transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                :disabled="confirming || deletingId === activeDraft.id"
                @click="handleDeleteDraft(activeDraft)"
              >
                {{ deletingId === activeDraft.id ? '正在删除...' : '丢弃此草稿' }}
              </button>

              <button
                type="submit"
                class="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-on-primary text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                :disabled="confirming"
              >
                <span class="material-symbols-outlined text-base shrink-0">check_circle</span>
                <span>{{ confirming ? '正在入账...' : '确认无误并入账' }}</span>
              </button>
            </div>
          </form>
        </template>
      </div>
    </div>

    <!-- 放大查看原图弹窗 -->
    <div
      v-if="zoomOpen && activePreviewUrl"
      class="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      @click="zoomOpen = false"
    >
      <div class="relative max-w-4xl max-h-[90vh]" @click.stop>
        <img :src="activePreviewUrl" class="max-w-full max-h-[88vh] rounded-2xl shadow-2xl object-contain bg-white" />
        <button
          type="button"
          class="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-surface text-on-surface shadow-lg flex items-center justify-center cursor-pointer"
          @click="zoomOpen = false"
        >
          <span class="material-symbols-outlined text-lg">close</span>
        </button>
      </div>
    </div>

    <!-- 全局轻量 Toast -->
    <div
      v-if="toastVisible"
      class="fixed bottom-6 right-6 z-50 px-4 py-3 bg-inverse-surface text-inverse-on-surface rounded-xl shadow-lg flex items-center gap-2.5 text-xs"
    >
      <span class="material-symbols-outlined text-primary text-base">check_circle</span>
      <span>{{ toastMessage }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ApiError } from '../api/client'
import { ocrApi, type OcrAttachmentRecord, type OcrDraftStats } from '../api/ocr'
import { categoryApi } from '../api/category'
import { accountApi } from '../api/account'
import { localDateTime } from '../api/transaction'
import { prepareReceiptForUpload, type PreparedReceiptUpload } from '../utils/pdfToImage'
import { useLedgerStore } from '../stores/ledger'
import type { CategoryGroup, Account } from '../interfaces'

const router = useRouter()
const ledgerStore = useLedgerStore()

const fileInputRef = ref<HTMLInputElement | null>(null)
const isDragging = ref(false)
const uploading = ref(false)
const uploadStageText = ref('')
const loadingDrafts = ref(false)
const reparsing = ref(false)
const confirming = ref(false)
const deletingId = ref<number | null>(null)
const pageError = ref('')
const formError = ref('')
const uploadConsent = ref(false)
const consentWarning = ref(false)
const confirmDuplicateWarning = ref<{
  message: string
  transactions: Array<{
    id: number
    amount: number
    occurred_at: string
    merchant: string | null
    category: string | null
    account: string | null
  }>
} | null>(null)

const drafts = ref<OcrAttachmentRecord[]>([])
const stats = ref<OcrDraftStats>({
  pending_count: 0,
  completed_draft_count: 0,
  failed_draft_count: 0,
  confirmed_today_count: 0,
  confirmed_total_count: 0
})
const activeDraftId = ref<number | null>(null)

const categoryGroups = ref<CategoryGroup[]>([])
const accounts = ref<Account[]>([])

// 鉴权文件预览 Blob URL 缓存（按 attachmentId 缓存，卸载或删除时统一回收）
const previewCache = reactive<Record<number, string>>({})
const previewLoading = ref(false)
const previewError = ref('')
const zoomOpen = ref(false)
const ocrTextMode = ref<'redacted' | 'raw'>('redacted')

// 409 重复票据上下文
const duplicateNotice = ref<{
  message: string
  attachment: OcrAttachmentRecord | null
  transactionId: number | null
  alreadyConfirmed: boolean
  prepared: PreparedReceiptUpload
} | null>(null)

const form = reactive({
  type: 'expense' as 'expense' | 'income',
  merchant: '',
  amount: '',
  category_id: '',
  account_id: '',
  occurred_at: '',
  note: ''
})

// Toast
const toastVisible = ref(false)
const toastMessage = ref('')
let toastTimer: any = null
function showToast(msg: string) {
  toastMessage.value = msg
  toastVisible.value = true
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastVisible.value = false
  }, 3200)
}

const activeDraft = computed(() => drafts.value.find((d) => d.id === activeDraftId.value) ?? null)
const activePreviewUrl = computed(() => (activeDraft.value ? previewCache[activeDraft.value.id] ?? '' : ''))

const filteredCategoryGroups = computed(() =>
  categoryGroups.value.filter((g) => g.type === form.type && g.children.length > 0)
)

const parsedItems = computed(() => activeDraft.value?.ocr_result?.parsed?.items ?? [])

const redactionTags = computed(() => {
  const redactions = activeDraft.value?.ocr_result?.redactions ?? {}
  const labels: Record<string, string> = {
    phone: '手机号已脱敏',
    id_card: '身份证已脱敏',
    bank_card: '银行卡已脱敏',
    email: '邮箱已脱敏'
  }
  return Object.entries(redactions)
    .filter(([, cnt]) => Number(cnt) > 0)
    .map(([key, cnt]) => ({ key, label: labels[key] || key, count: Number(cnt) }))
})

const totalRedactedFields = computed(() =>
  redactionTags.value.reduce((acc, item) => acc + item.count, 0)
)

const displayedOcrText = computed(() => {
  if (!activeDraft.value?.ocr_result) return ''
  return ocrTextMode.value === 'redacted'
    ? activeDraft.value.ocr_result.redacted_ocr || activeDraft.value.ocr_result.raw_ocr || ''
    : activeDraft.value.ocr_result.raw_ocr || ''
})

function statusLabel(status: string): string {
  if (status === 'completed') return '已解析'
  if (status === 'failed') return '待手动核对'
  if (status === 'processing') return '识别中'
  return '待处理'
}

function statusBadgeClass(status: string): string {
  if (status === 'completed') return 'bg-secondary-fixed text-on-secondary-fixed'
  if (status === 'failed') return 'bg-error-container text-on-error-container'
  return 'bg-surface-container-high text-on-surface-variant'
}

function toInputDateTime(raw?: string | null): string {
  const base = raw ? raw.replace('T', ' ').slice(0, 16) : localDateTime().slice(0, 16)
  return base.replace(' ', 'T')
}

function toApiDateTime(input: string): string {
  if (!input) return localDateTime()
  const norm = input.replace('T', ' ')
  return norm.length === 16 ? `${norm}:00` : norm
}

function matchBestAccount(hint?: string | null): string {
  if (accounts.value.length === 0) return ''
  if (hint) {
    const h = hint.toLowerCase()
    const hit = accounts.value.find((a) => h.includes(a.name.toLowerCase()) || a.name.toLowerCase().includes(h))
    if (hit) return String(hit.id)
    if (h.includes('微信')) {
      const wx = accounts.value.find((a) => a.name.includes('微信'))
      if (wx) return String(wx.id)
    }
    if (h.includes('支付宝')) {
      const ali = accounts.value.find((a) => a.name.includes('支付宝'))
      if (ali) return String(ali.id)
    }
  }
  return String(accounts.value[0].id)
}

function syncFormFromDraft(draft: OcrAttachmentRecord | null) {
  formError.value = ''
  confirmDuplicateWarning.value = null
  if (!draft) {
    form.type = 'expense'
    form.merchant = ''
    form.amount = ''
    form.category_id = ''
    form.account_id = accounts.value[0] ? String(accounts.value[0].id) : ''
    form.occurred_at = toInputDateTime()
    form.note = ''
    return
  }

  const parsed = draft.ocr_result?.parsed
  form.type = parsed?.type === 'income' ? 'income' : 'expense'
  form.merchant = parsed?.merchant || ''
  form.amount = parsed?.amount != null ? String(parsed.amount) : ''
  form.occurred_at = toInputDateTime(parsed?.occurred_at || draft.created_at)
  form.note = parsed?.note || ''
  form.account_id = matchBestAccount(parsed?.payment_method_hint)

  const candidateCatId = parsed?.category_id ? String(parsed.category_id) : ''
  const validCat = filteredCategoryGroups.value.some((g) => g.children.some((c) => String(c.id) === candidateCatId))
  form.category_id = validCat ? candidateCatId : ''
}

async function ensurePreviewLoaded(draft: OcrAttachmentRecord) {
  const ledgerId = ledgerStore.currentLedgerId
  if (!ledgerId || previewCache[draft.id]) return
  previewLoading.value = true
  previewError.value = ''
  try {
    previewCache[draft.id] = await ocrApi.fetchFileBlobUrl(ledgerId, draft.id)
  } catch (e) {
    previewError.value = e instanceof Error ? e.message : '无法加载凭证图像'
  } finally {
    previewLoading.value = false
  }
}

function selectDraft(draft: OcrAttachmentRecord) {
  activeDraftId.value = draft.id
  syncFormFromDraft(draft)
  void ensurePreviewLoaded(draft)
}

watch(
  () => [form.type, form.amount, form.merchant, form.occurred_at],
  () => {
    confirmDuplicateWarning.value = null
  }
)

watch(
  () => form.type,
  () => {
    const valid = filteredCategoryGroups.value.some((g) => g.children.some((c) => String(c.id) === form.category_id))
    if (!valid) form.category_id = ''
  }
)

function clearPreviewCache() {
  Object.values(previewCache).forEach((url) => URL.revokeObjectURL(url))
  Object.keys(previewCache).forEach((k) => delete previewCache[Number(k)])
}

function clearDuplicateNotice() {
  if (duplicateNotice.value?.prepared.previewUrl) {
    URL.revokeObjectURL(duplicateNotice.value.prepared.previewUrl)
  }
  duplicateNotice.value = null
}

async function loadMetadata() {
  const [cats, accs] = await Promise.all([categoryApi.tree(), accountApi.list()])
  categoryGroups.value = cats
  accounts.value = accs
}

async function loadDrafts() {
  const ledgerId = ledgerStore.currentLedgerId
  if (!ledgerId) return
  loadingDrafts.value = true
  pageError.value = ''
  try {
    const res = await ocrApi.drafts(ledgerId)
    drafts.value = res.drafts
    stats.value = res.stats
    const currentStillExists = res.drafts.find((d) => d.id === activeDraftId.value)
    if (currentStillExists) {
      selectDraft(currentStillExists)
    } else if (res.drafts.length > 0) {
      selectDraft(res.drafts[0])
    } else {
      activeDraftId.value = null
      syncFormFromDraft(null)
    }
  } catch (e) {
    pageError.value = e instanceof Error ? e.message : '加载待确认票据列表失败'
  } finally {
    loadingDrafts.value = false
  }
}

function ensureUploadConsent(): boolean {
  if (uploadConsent.value) return true
  consentWarning.value = true
  pageError.value = '上传票据前请先阅读并勾选下方隐私告知；若不愿上传票据图像，可直接前往手动记账。'
  return false
}

function triggerFilePicker() {
  if (uploading.value || !ledgerStore.currentLedgerId) return
  if (!ensureUploadConsent()) return
  fileInputRef.value?.click()
}

function onFileSelected(ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (file) void processSelectedFile(file)
}

function onFileDrop(ev: DragEvent) {
  isDragging.value = false
  if (!ensureUploadConsent()) return
  const file = ev.dataTransfer?.files?.[0]
  if (file) void processSelectedFile(file)
}

async function processSelectedFile(file: File, force = false, cachedPrepared?: PreparedReceiptUpload) {
  const ledgerId = ledgerStore.currentLedgerId
  if (!ledgerId) return

  pageError.value = ''
  if (!force) clearDuplicateNotice()
  uploading.value = true

  let prepared = cachedPrepared
  try {
    if (!prepared) {
      uploadStageText.value = /\.pdf$/i.test(file.name) || file.type === 'application/pdf'
        ? '正在将 PDF 电子发票首页渲染为高清 PNG...'
        : '正在计算文件指纹并校验票据...'
      prepared = await prepareReceiptForUpload(file)
    }

    uploadStageText.value = '正在执行视觉 OCR 识别 → PII 本地脱敏 → Qwen4 大模型解析...'
    const created = await ocrApi.upload(ledgerId, prepared.uploadFile, {
      force,
      originalHash: prepared.originalHash,
      originalName: prepared.originalName
    })

    // 先将本地渲染好的预览图放进缓存，无需等待第二次下载
    previewCache[created.id] = prepared.previewUrl
    clearDuplicateNotice()

    drafts.value = [created, ...drafts.value.filter((d) => d.id !== created.id)]
    stats.value.pending_count += 1
    if (created.ocr_status === 'completed') {
      stats.value.completed_draft_count += 1
      showToast('票据识别与结构化完成，请核对后入账')
    } else {
      stats.value.failed_draft_count += 1
      showToast('OCR 已保存草稿，请核对右侧表单手动补全')
    }

    selectDraft(created)
  } catch (e) {
    if (e instanceof ApiError && e.status === 409 && prepared) {
      const payloadData = e.data?.data ?? {}
      duplicateNotice.value = {
        message: e.message,
        attachment: payloadData.duplicate_attachment ?? null,
        transactionId: payloadData.transaction_id ?? null,
        alreadyConfirmed: Boolean(payloadData.already_confirmed),
        prepared
      }
      return
    }
    if (prepared && !cachedPrepared) {
      URL.revokeObjectURL(prepared.previewUrl)
    }
    pageError.value = e instanceof Error ? e.message : '票据上传或识别失败'
  } finally {
    uploading.value = false
    uploadStageText.value = ''
  }
}

function locateDuplicateDraft() {
  const dup = duplicateNotice.value?.attachment
  if (dup) {
    const found = drafts.value.find((d) => d.id === dup.id)
    if (found) selectDraft(found)
    else void loadDrafts().then(() => {
      const hit = drafts.value.find((d) => d.id === dup.id)
      if (hit) selectDraft(hit)
    })
  }
  clearDuplicateNotice()
}

async function forceReuploadDuplicate() {
  if (!duplicateNotice.value) return
  const prepared = duplicateNotice.value.prepared
  duplicateNotice.value = null
  const dummyFile = prepared.uploadFile instanceof File
    ? prepared.uploadFile
    : new File([prepared.uploadFile], prepared.originalName, { type: 'image/png' })
  await processSelectedFile(dummyFile, true, prepared)
}

async function handleReparse(forceVision: boolean) {
  const ledgerId = ledgerStore.currentLedgerId
  if (!ledgerId || !activeDraft.value) return
  reparsing.value = true
  pageError.value = ''
  try {
    const updated = await ocrApi.reparse(ledgerId, activeDraft.value.id, forceVision)
    drafts.value = drafts.value.map((d) => (d.id === updated.id ? updated : d))
    selectDraft(updated)
    showToast(updated.ocr_status === 'completed' ? '重新解析完成' : '重新解析未完全成功，可继续手动核对')
  } catch (e) {
    pageError.value = e instanceof Error ? e.message : '重新识别失败'
  } finally {
    reparsing.value = false
  }
}

function appendItemsToNote() {
  if (parsedItems.value.length === 0) return
  const lineText = parsedItems.value
    .map((it) => `${it.name}×${it.qty}(¥${Number(it.price).toFixed(2)})`)
    .join('，')
  form.note = form.note ? `${form.note}；${lineText}` : lineText
}

async function handleConfirm(forceDuplicate = false) {
  const ledgerId = ledgerStore.currentLedgerId
  if (!ledgerId || !activeDraft.value) return
  formError.value = ''
  if (!forceDuplicate) confirmDuplicateWarning.value = null

  const amt = Number(form.amount)
  if (!Number.isFinite(amt) || amt <= 0) {
    formError.value = '请输入大于 0 的有效金额'
    return
  }
  if (!form.category_id) {
    formError.value = '请选择具体的二级分类'
    return
  }
  if (!form.account_id) {
    formError.value = '请选择支付账户'
    return
  }

  confirming.value = true
  try {
    const draftId = activeDraft.value.id
    await ocrApi.confirm(ledgerId, draftId, {
      type: form.type,
      amount: amt,
      account_id: Number(form.account_id),
      category_id: Number(form.category_id),
      occurred_at: toApiDateTime(form.occurred_at),
      merchant: form.merchant || null,
      note: form.note || null,
      force_duplicate: forceDuplicate
    })

    confirmDuplicateWarning.value = null
    if (previewCache[draftId]) {
      URL.revokeObjectURL(previewCache[draftId])
      delete previewCache[draftId]
    }

    showToast('已确认入账并绑定票据凭证（账目明细可随时查看原图）')
    window.dispatchEvent(new Event('transactions-updated'))
    await loadDrafts()
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) {
      confirmDuplicateWarning.value = {
        message: e.message,
        transactions: Array.isArray(e.data?.data?.duplicate_transactions)
          ? e.data.data.duplicate_transactions
          : []
      }
      return
    }
    formError.value = e instanceof Error ? e.message : '确认入账失败'
  } finally {
    confirming.value = false
  }
}

async function handleDeleteDraft(draft: OcrAttachmentRecord) {
  const ledgerId = ledgerStore.currentLedgerId
  if (!ledgerId) return
  deletingId.value = draft.id
  pageError.value = ''
  try {
    await ocrApi.remove(ledgerId, draft.id)
    if (previewCache[draft.id]) {
      URL.revokeObjectURL(previewCache[draft.id])
      delete previewCache[draft.id]
    }
    drafts.value = drafts.value.filter((d) => d.id !== draft.id)
    if (activeDraftId.value === draft.id) {
      if (drafts.value.length > 0) selectDraft(drafts.value[0])
      else {
        activeDraftId.value = null
        syncFormFromDraft(null)
      }
    }
    stats.value.pending_count = Math.max(0, stats.value.pending_count - 1)
    showToast('已丢弃该票据草稿')
  } catch (e) {
    pageError.value = e instanceof Error ? e.message : '删除草稿失败'
  } finally {
    deletingId.value = null
  }
}

watch(
  () => ledgerStore.currentLedgerId,
  () => {
    clearPreviewCache()
    clearDuplicateNotice()
    void loadDrafts()
  }
)

onMounted(async () => {
  try {
    await loadMetadata()
  } catch (e) {
    pageError.value = e instanceof Error ? e.message : '初始化分类或账户失败'
  }
  await loadDrafts()
})

onUnmounted(() => {
  clearPreviewCache()
  clearDuplicateNotice()
  if (toastTimer) clearTimeout(toastTimer)
})
</script>
