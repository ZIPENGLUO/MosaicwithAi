<template>
  <div class="login-canvas">
    <main class="login-shell">
      <!-- 背景暖光 -->
      <div class="ambient ambient-1"></div>
      <div class="ambient ambient-2"></div>

      <!-- 顶部细条 -->
      <header class="login-header">
        <div class="flex items-baseline gap-3">
          <span class="wordmark">Mosic</span>
          <div class="header-divider"></div>
          <span class="text-xs tracking-wider uppercase font-semibold text-primary">家庭智能财务管家</span>
          <span class="badge-mono">AI FIN 2.4</span>
        </div>
        <div class="flex items-center gap-6 text-xs text-on-surface-variant">
          <div class="flex items-center gap-1.5 font-medium">
            <span class="material-symbols-outlined" style="font-size: 15px; color: var(--color-primary)">verified_user</span>
            <span>银行级本地零知识数据隔离</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="dot-online"></span>
            <span class="font-mono" style="font-size: 11px">系统正常运行</span>
          </div>
        </div>
      </header>

      <!-- 中间：左文案 + 右登录卡 -->
      <div class="login-body lg:grid-cols-12">
        <section class="lg:col-span-7 hero">
          <h1 class="hero-title">
            让每一笔家庭收支，<br />
            <span class="text-primary" style="display: block; margin-top: 4px">都有温度与规划。</span>
          </h1>
          <p class="hero-desc">
            在细水长流的日常里，记录柴米油盐的踏实，也照见未来的心愿与自由。Mosic 以温润科技与自主认知算法，陪伴每一个家庭从容前行。
          </p>
        </section>

        <section class="lg:col-span-5 flex justify-center">
          <div class="auth-card">
            <div style="margin-bottom: 24px">
              <div class="flex items-center justify-between" style="margin-bottom: 6px">
                <h2 class="wordmark" style="font-size: 24px">Mosic</h2>
                <span class="badge-security">Security Portal</span>
              </div>
              <p class="text-xs text-on-surface-variant">开启属于你与家人的清晰账务与资产协同</p>
            </div>

            <!-- 两个 tab -->
            <div v-if="tab !== 'reset'" class="tabs">
              <button
                type="button"
                class="tab"
                :class="tab === 'pwd' ? 'tab-active' : 'tab-idle'"
                @click="switchTab('pwd')"
              >
                密码登录
              </button>
              <button
                type="button"
                class="tab"
                :class="tab === 'sms' ? 'tab-active' : 'tab-idle'"
                @click="switchTab('sms')"
              >
                邮箱验证码登录
              </button>
            </div>

            <!-- 密码登录 -->
            <form v-if="tab === 'pwd'" class="form-stack" @submit.prevent="handleSubmit">
              <div>
                <label class="field-label" for="pwd-account">账号 / 手机号 / 邮箱</label>
                <div class="field-wrap">
                  <span class="material-symbols-outlined field-icon">account_circle</span>
                  <input
                    id="pwd-account"
                    v-model.trim="email"
                    class="field-input"
                    type="text"
                    placeholder="输入注册邮箱（演示：lin@mosaic.me）"
                    autocomplete="username"
                  />
                </div>
              </div>

              <div>
                <div class="flex items-center justify-between" style="margin-bottom: 6px">
                  <label class="field-label" for="pwd-pass" style="margin: 0">登录密码</label>
                  <button
                    type="button"
                    class="link-subtle"
                    style="background: transparent; border: 0; padding: 0; font-family: inherit"
                    @click="openResetPassword"
                  >
                    忘记密码？
                  </button>
                </div>
                <div class="field-wrap">
                  <span class="material-symbols-outlined field-icon">lock</span>
                  <input
                    id="pwd-pass"
                    v-model="password"
                    class="field-input"
                    :type="showPassword ? 'text' : 'password'"
                    placeholder="输入登录密码"
                    autocomplete="current-password"
                  />
                  <button type="button" class="field-action" @click="showPassword = !showPassword">
                    <span class="material-symbols-outlined" style="font-size: 18px">
                      {{ showPassword ? 'visibility' : 'visibility_off' }}
                    </span>
                  </button>
                </div>
              </div>

              <label class="remember">
                <input v-model="remember" type="checkbox" class="checkbox" />
                <span class="text-xs text-on-surface-variant">30 天内保持免登录</span>
              </label>

              <p v-if="infoMessage" class="info-text">{{ infoMessage }}</p>
              <p v-if="errorMessage" class="error-text">{{ errorMessage }}</p>

              <button type="submit" class="btn-primary" :disabled="loading">
                <span>{{ loading ? '登录中…' : '立即登录' }}</span>
                <span class="material-symbols-outlined" style="font-size: 16px">arrow_forward</span>
              </button>
            </form>

            <!-- 邮箱验证码登录 -->
            <form v-else-if="tab === 'sms'" class="form-stack" @submit.prevent="handleCodeLogin">
              <div>
                <label class="field-label" for="code-email">电子邮箱</label>
                <div class="field-wrap">
                  <span class="material-symbols-outlined field-icon">mail</span>
                  <input
                    id="code-email"
                    v-model.trim="codeEmail"
                    class="field-input"
                    type="email"
                    placeholder="输入邮箱（未注册验证后将自动注册）"
                    autocomplete="email"
                  />
                </div>
              </div>

              <div>
                <label class="field-label" for="code-input">6 位邮箱验证码</label>
                <div class="code-row">
                  <div class="field-wrap" style="flex: 1">
                    <span class="material-symbols-outlined field-icon">pin</span>
                    <input
                      id="code-input"
                      v-model.trim="emailCode"
                      class="field-input"
                      type="text"
                      inputmode="numeric"
                      maxlength="6"
                      placeholder="输入 6 位数字验证码"
                      autocomplete="one-time-code"
                    />
                  </div>
                  <button
                    type="button"
                    class="btn-code"
                    :disabled="sendingCode || countdown > 0"
                    @click="handleSendCode"
                  >
                    {{ sendingCode ? '发送中…' : countdown > 0 ? `${countdown}s 后重试` : '获取验证码' }}
                  </button>
                </div>
              </div>

              <div class="notice">
                <span class="material-symbols-outlined" style="font-size: 16px; color: var(--color-primary); flex-shrink: 0; margin-top: 1px">verified_user</span>
                <span>验证码 5 分钟内有效；尚未注册的邮箱验证成功后会自动创建 Mosic 账号并登录。</span>
              </div>

              <p v-if="infoMessage" class="info-text">{{ infoMessage }}</p>
              <p v-if="errorMessage" class="error-text">{{ errorMessage }}</p>

              <button type="submit" class="btn-primary" :disabled="loading">
                <span>{{ loading ? '验证登录中…' : '验证并立即登录' }}</span>
                <span class="material-symbols-outlined" style="font-size: 16px">arrow_forward</span>
              </button>
            </form>

            <!-- 忘记密码：邮箱验证码重置 -->
            <form v-else class="form-stack" @submit.prevent="handleResetPassword">
              <div class="flex items-center justify-between">
                <span class="text-sm font-bold text-on-surface">重置登录密码</span>
                <button
                  type="button"
                  class="link-subtle"
                  style="background: transparent; border: 0; padding: 0; font-family: inherit"
                  @click="switchTab('pwd')"
                >
                  ← 返回密码登录
                </button>
              </div>

              <div>
                <label class="field-label" for="reset-email">注册邮箱</label>
                <div class="field-wrap">
                  <span class="material-symbols-outlined field-icon">mail</span>
                  <input
                    id="reset-email"
                    v-model.trim="resetEmail"
                    class="field-input"
                    type="email"
                    placeholder="请输入已注册的邮箱地址"
                    autocomplete="email"
                  />
                </div>
              </div>

              <div>
                <label class="field-label" for="reset-code">6 位邮箱验证码</label>
                <div class="code-row">
                  <div class="field-wrap" style="flex: 1">
                    <span class="material-symbols-outlined field-icon">pin</span>
                    <input
                      id="reset-code"
                      v-model.trim="resetCode"
                      class="field-input"
                      type="text"
                      inputmode="numeric"
                      maxlength="6"
                      placeholder="输入 6 位数字验证码"
                      autocomplete="one-time-code"
                    />
                  </div>
                  <button
                    type="button"
                    class="btn-code"
                    :disabled="sendingResetCode || resetCountdown > 0"
                    @click="handleSendResetCode"
                  >
                    {{ sendingResetCode ? '发送中…' : resetCountdown > 0 ? `${resetCountdown}s 后重试` : '获取验证码' }}
                  </button>
                </div>
              </div>

              <div>
                <label class="field-label" for="reset-pass">新密码</label>
                <div class="field-wrap">
                  <span class="material-symbols-outlined field-icon">lock_reset</span>
                  <input
                    id="reset-pass"
                    v-model="resetNewPassword"
                    class="field-input"
                    type="password"
                    minlength="6"
                    placeholder="设置至少 6 位新密码"
                    autocomplete="new-password"
                  />
                </div>
              </div>

              <div>
                <label class="field-label" for="reset-pass-confirm">确认新密码</label>
                <div class="field-wrap">
                  <span class="material-symbols-outlined field-icon">check_circle</span>
                  <input
                    id="reset-pass-confirm"
                    v-model="resetPasswordConfirm"
                    class="field-input"
                    type="password"
                    minlength="6"
                    placeholder="再次输入新密码"
                    autocomplete="new-password"
                  />
                </div>
              </div>

              <p v-if="infoMessage" class="info-text">{{ infoMessage }}</p>
              <p v-if="errorMessage" class="error-text">{{ errorMessage }}</p>

              <button type="submit" class="btn-primary" :disabled="loading">
                <span>{{ loading ? '重置中…' : '确认重置密码' }}</span>
                <span class="material-symbols-outlined" style="font-size: 16px">arrow_forward</span>
              </button>
            </form>

            <div class="register-line">
              <span>还没有 Mosic 家庭账号？</span>
              <span class="link-primary" style="margin-left: 4px" @click="goRegister">立即注册新账本</span>
            </div>

            <div class="divider"><span>极简快捷登录</span></div>

            <div class="grid grid-cols-2" style="gap: 10px">
              <button type="button" class="btn-third" disabled title="规划功能">微信扫码登录</button>
              <button type="button" class="btn-third" disabled title="规划功能">Apple ID 登录</button>
            </div>

            <p class="disclaimer">
              继续操作即代表您已阅读并同意
              <span class="link-subtle" style="text-decoration: underline">用户服务协议</span>
              与
              <span class="link-subtle" style="text-decoration: underline">家庭财务隐私保护政策</span>
            </p>
          </div>
        </section>
      </div>

      <!-- 底部 -->
      <footer class="login-footer">
        <div class="flex items-center" style="gap: 16px">
          <span>© 2024 Mosic Financial Labs. 保留所有权利</span>
        </div>
        <div class="flex items-center" style="gap: 20px">
          <span>数据自主可控倡议</span>
          <span>SOC2 Type II 审计标准</span>
          <span>联系支持</span>
        </div>
      </footer>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import * as authApi from '../api/auth'
import { ApiError } from '../api/client'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const tab = ref<'pwd' | 'sms' | 'reset'>('pwd')
const email = ref('')
const password = ref('')
const remember = ref(true)
const showPassword = ref(false)
const loading = ref(false)
const errorMessage = ref('')

// 邮箱验证码登录状态
const codeEmail = ref('')
const emailCode = ref('')
const sendingCode = ref(false)
const countdown = ref(0)
const infoMessage = ref('')
let countdownTimer: ReturnType<typeof setInterval> | null = null

// 忘记密码重置状态
const resetEmail = ref('')
const resetCode = ref('')
const resetNewPassword = ref('')
const resetPasswordConfirm = ref('')
const sendingResetCode = ref(false)
const resetCountdown = ref(0)
let resetCountdownTimer: ReturnType<typeof setInterval> | null = null

function switchTab(next: 'pwd' | 'sms' | 'reset') {
  tab.value = next
  errorMessage.value = ''
  infoMessage.value = ''
}

function openResetPassword() {
  resetEmail.value = email.value || codeEmail.value || ''
  resetCode.value = ''
  resetNewPassword.value = ''
  resetPasswordConfirm.value = ''
  switchTab('reset')
}

function startResetCountdown(seconds = 60) {
  if (resetCountdownTimer) clearInterval(resetCountdownTimer)
  resetCountdown.value = Math.max(1, seconds)
  resetCountdownTimer = setInterval(() => {
    if (resetCountdown.value <= 1) {
      resetCountdown.value = 0
      if (resetCountdownTimer) {
        clearInterval(resetCountdownTimer)
        resetCountdownTimer = null
      }
    } else {
      resetCountdown.value -= 1
    }
  }, 1000)
}

function startCountdown(seconds = 60) {
  if (countdownTimer) clearInterval(countdownTimer)
  countdown.value = Math.max(1, seconds)
  countdownTimer = setInterval(() => {
    if (countdown.value <= 1) {
      countdown.value = 0
      if (countdownTimer) {
        clearInterval(countdownTimer)
        countdownTimer = null
      }
    } else {
      countdown.value -= 1
    }
  }, 1000)
}

/** 跳转注册页 */
function goRegister() {
  router.push('/register')
}

async function handleSubmit() {
  errorMessage.value = ''

  if (!email.value) {
    errorMessage.value = '请输入账号邮箱'
    return
  }
  if (!password.value) {
    errorMessage.value = '请输入登录密码'
    return
  }

  loading.value = true
  try {
    await authStore.login(email.value, password.value)
    // 登录成功：回到来时页面，没有就回首页
    const redirect = (route.query.redirect as string) || '/home'
    router.replace(redirect)
  } catch (e: any) {
    errorMessage.value = e instanceof ApiError ? e.message : '登录失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

async function handleSendCode() {
  errorMessage.value = ''
  infoMessage.value = ''

  if (!codeEmail.value) {
    errorMessage.value = '请先输入电子邮箱'
    return
  }

  sendingCode.value = true
  try {
    const res = await authApi.sendEmailCode(codeEmail.value)
    infoMessage.value = '验证码已发送至您的邮箱，请注意查收（5 分钟内有效）'
    startCountdown(res?.cooldown || 60)
  } catch (e: any) {
    if (e instanceof ApiError && e.status === 429) {
      const retry = Number(e.data?.data?.retry_after || 60)
      startCountdown(retry)
    }
    errorMessage.value = e instanceof ApiError ? e.message : '发送验证码失败，请稍后重试'
  } finally {
    sendingCode.value = false
  }
}

async function handleCodeLogin() {
  errorMessage.value = ''
  infoMessage.value = ''

  if (!codeEmail.value) {
    errorMessage.value = '请输入电子邮箱'
    return
  }
  if (!/^\d{6}$/.test(emailCode.value)) {
    errorMessage.value = '请输入 6 位数字验证码'
    return
  }

  loading.value = true
  try {
    const result = await authStore.loginByCode(codeEmail.value, emailCode.value)
    const redirect = (route.query.redirect as string) || '/home'
    if (result.is_new_user) {
      router.replace({
        path: '/onboarding',
        query: redirect !== '/home' ? { redirect } : undefined
      })
    } else {
      router.replace(redirect)
    }
  } catch (e: any) {
    errorMessage.value = e instanceof ApiError ? e.message : '验证码登录失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

async function handleSendResetCode() {
  errorMessage.value = ''
  infoMessage.value = ''

  if (!resetEmail.value) {
    errorMessage.value = '请先输入已注册的邮箱'
    return
  }

  sendingResetCode.value = true
  try {
    const res = await authApi.sendResetPasswordCode(resetEmail.value)
    infoMessage.value = '重置密码验证码已发送至您的邮箱，请注意查收（5 分钟内有效）'
    startResetCountdown(res?.cooldown || 60)
  } catch (e: any) {
    if (e instanceof ApiError && e.status === 429) {
      const retry = Number(e.data?.data?.retry_after || 60)
      startResetCountdown(retry)
    }
    errorMessage.value = e instanceof ApiError ? e.message : '发送重置验证码失败，请稍后重试'
  } finally {
    sendingResetCode.value = false
  }
}

async function handleResetPassword() {
  errorMessage.value = ''
  infoMessage.value = ''

  if (!resetEmail.value) {
    errorMessage.value = '请输入已注册的邮箱'
    return
  }
  if (!/^\d{6}$/.test(resetCode.value)) {
    errorMessage.value = '请输入 6 位数字验证码'
    return
  }
  if (resetNewPassword.value.length < 6) {
    errorMessage.value = '新密码长度至少为 6 位'
    return
  }
  if (resetNewPassword.value !== resetPasswordConfirm.value) {
    errorMessage.value = '两次输入的新密码不一致'
    return
  }

  loading.value = true
  try {
    await authApi.resetPassword({
      email: resetEmail.value,
      code: resetCode.value,
      password: resetNewPassword.value,
      password_confirmation: resetPasswordConfirm.value
    })
    email.value = resetEmail.value
    password.value = ''
    tab.value = 'pwd'
    infoMessage.value = '密码已重置成功，请使用新密码登录'
  } catch (e: any) {
    errorMessage.value = e instanceof ApiError ? e.message : '密码重置失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

onUnmounted(() => {
  if (countdownTimer) {
    clearInterval(countdownTimer)
    countdownTimer = null
  }
  if (resetCountdownTimer) {
    clearInterval(resetCountdownTimer)
    resetCountdownTimer = null
  }
})
</script>

<style scoped>
.login-canvas {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background-color: #fcf9f6;
}

.login-shell {
  position: relative;
  width: 100%;
  max-width: 1440px;
  min-height: 760px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
  border-radius: 28px;
  border: 1px solid rgba(231, 226, 220, 0.6);
  background-color: #fcf9f6;
  box-shadow: 0 20px 60px -15px rgba(217, 119, 87, 0.08), 0 8px 24px -6px rgba(20, 20, 19, 0.04);
}

.ambient {
  position: absolute;
  border-radius: 9999px;
  pointer-events: none;
  filter: blur(120px);
}
.ambient-1 {
  top: -160px;
  left: -80px;
  width: 540px;
  height: 540px;
  background: rgba(217, 119, 87, 0.18);
}
.ambient-2 {
  bottom: -60px;
  right: 0;
  width: 420px;
  height: 420px;
  background: rgba(229, 224, 218, 0.5);
  filter: blur(100px);
}

.login-header {
  position: relative;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px 32px;
  border-bottom: 1px solid rgba(231, 226, 220, 0.4);
}

.wordmark {
  font-weight: 700;
  letter-spacing: -0.045em;
  color: var(--color-on-surface);
}
.login-header .wordmark {
  font-size: 26px;
}

.header-divider {
  width: 1px;
  height: 14px;
  background: var(--color-outline-variant);
}

.badge-mono {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  font-weight: 500;
  padding: 2px 8px;
  border-radius: 9999px;
  border: 1px solid rgba(231, 226, 220, 0.7);
  background: var(--color-surface-container-low);
  color: var(--color-on-surface-variant);
}

.dot-online {
  width: 8px;
  height: 8px;
  border-radius: 9999px;
  background: rgba(5, 150, 105, 0.7);
}

.login-body {
  position: relative;
  z-index: 10;
  flex: 1;
  display: grid;
  grid-template-columns: repeat(1, minmax(0, 1fr));
  gap: 32px;
  /* 两栏都在垂直方向居中：align-content 管整行，align-items 管行内各项 */
  align-content: center;
  align-items: center;
  padding: 32px;
}

/* 左右两栏各自居中，避免一边贴顶、一边居中 */
.hero {
  align-self: center;
}
.auth-card {
  align-self: center;
}

.hero-title {
  font-size: 40px;
  font-weight: 700;
  line-height: 1.35;
  color: var(--color-on-surface);
  margin: 0 0 24px;
}
.hero-desc {
  max-width: 520px;
  font-size: 16px;
  line-height: 1.8;
  color: var(--color-on-surface-variant);
  margin: 0;
}

.auth-card {
  width: 100%;
  max-width: 440px;
  padding: 32px;
  border-radius: 24px;
  border: 1px solid rgba(231, 226, 220, 0.7);
  background: #ffffff;
  box-shadow: 0 16px 40px -12px rgba(45, 35, 30, 0.07), 0 2px 8px -2px rgba(20, 20, 19, 0.03);
}

.badge-security {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  padding: 2px 8px;
  border-radius: 4px;
  background: rgba(153, 70, 42, 0.1);
  color: var(--color-primary);
}

.tabs {
  display: flex;
  padding: 4px;
  margin-bottom: 24px;
  border-radius: 12px;
  border: 1px solid rgba(231, 226, 220, 0.5);
  background: var(--color-surface-container-low);
}
.tab {
  flex: 1;
  padding: 8px 0;
  border: 0;
  border-radius: 8px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
  background: transparent;
  font-family: inherit;
}
.tab-active {
  background: #ffffff;
  color: var(--color-on-surface);
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
}
.tab-idle {
  color: var(--color-on-surface-variant);
  font-weight: 500;
}

.form-stack > * + * {
  margin-top: 16px;
}

.field-label {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: var(--color-on-surface);
  margin-bottom: 6px;
}

.field-wrap {
  position: relative;
  display: flex;
  align-items: center;
}
.field-icon {
  position: absolute;
  left: 14px;
  font-size: 18px;
  color: var(--color-outline);
  pointer-events: none;
}
.field-input {
  width: 100%;
  height: 44px;
  padding-left: 40px;
  padding-right: 40px;
  font-size: 12px;
  border-radius: 12px;
  border: 1px solid rgba(231, 226, 220, 0.8);
  background: #fcf9f6;
  color: var(--color-on-surface);
  transition: all 0.15s;
  outline: none;
  font-family: inherit;
}
.field-input::placeholder {
  color: var(--color-outline);
}
.field-input:focus {
  border-color: var(--color-primary-container);
  box-shadow: 0 0 0 3px rgba(217, 119, 87, 0.14);
}
.field-action {
  position: absolute;
  right: 12px;
  padding: 4px;
  border: 0;
  background: transparent;
  color: var(--color-outline);
  cursor: pointer;
}
.field-action:hover {
  color: var(--color-on-surface);
}

.remember {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  user-select: none;
}
.checkbox {
  width: 14px;
  height: 14px;
  accent-color: var(--color-primary);
}

.error-text {
  margin: 0;
  font-size: 12px;
  color: #ba1a1a;
}
.info-text {
  margin: 0;
  font-size: 12px;
  color: #2d6a4f;
}
.code-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.btn-code {
  height: 44px;
  padding: 0 14px;
  flex-shrink: 0;
  border-radius: 12px;
  border: 1px solid rgba(217, 119, 87, 0.35);
  background: #fcf9f6;
  color: var(--color-primary);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s;
}
.btn-code:hover:not(:disabled) {
  background: rgba(217, 119, 87, 0.08);
}
.btn-code:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  width: 100%;
  height: 44px;
  margin-top: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 0;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: #ffffff;
  cursor: pointer;
  font-family: inherit;
  background: linear-gradient(to right, var(--color-primary-container), #b85d3f);
  transition: all 0.15s;
}
.btn-primary:hover:not(:disabled) {
  filter: brightness(0.95);
}
.btn-primary:active:not(:disabled) {
  transform: scale(0.99);
}
.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.notice {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 12px;
  border-radius: 12px;
  border: 1px solid rgba(217, 119, 87, 0.3);
  background: rgba(255, 219, 208, 0.3);
  font-size: 12px;
  line-height: 1.6;
  color: var(--color-on-surface-variant);
}

.register-line {
  margin-top: 16px;
  text-align: center;
  font-size: 12px;
  color: var(--color-on-surface-variant);
}
.link-primary {
  font-weight: 600;
  color: var(--color-primary);
  cursor: pointer;
}
.link-subtle {
  font-size: 12px;
  font-weight: 500;
  color: var(--color-primary);
  cursor: pointer;
}

.divider {
  position: relative;
  margin: 20px 0;
  text-align: center;
}
.divider::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  border-top: 1px solid rgba(231, 226, 220, 0.7);
}
.divider span {
  position: relative;
  padding: 0 12px;
  background: #ffffff;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-outline);
}

.btn-third {
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  border: 1px solid rgba(231, 226, 220, 0.7);
  background: #fcf9f6;
  font-size: 12px;
  font-weight: 500;
  color: var(--color-on-surface);
  font-family: inherit;
  cursor: not-allowed;
  opacity: 0.7;
}

.disclaimer {
  margin: 20px 0 0;
  text-align: center;
  font-size: 11px;
  line-height: 1.6;
  color: var(--color-outline);
}

.login-footer {
  position: relative;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 32px;
  border-top: 1px solid rgba(231, 226, 220, 0.4);
  font-size: 11px;
  color: var(--color-outline);
}

/* 响应式：宽屏下左右分栏、内边距加大 */
/* 中等宽度（≥768px）就分栏：左 7 列文案 / 右 5 列登录卡
   原来只有 ≥1024px 才分栏，窗口宽 813px 时会退化成上下堆叠 */
@media (min-width: 768px) {
  .login-body {
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 32px;
  }
  .login-body .hero {
    grid-column: span 7 / span 7;
  }
  .login-body .auth-card {
    grid-column: span 5 / span 5;
    justify-self: end;
    max-width: 440px;
    width: 100%;
  }
}

/* 宽屏：内边距与标题字号加大 */
@media (min-width: 1024px) {
  .login-header,
  .login-footer {
    padding-left: 56px;
    padding-right: 56px;
  }
  .login-body {
    padding: 40px 56px;
    gap: 48px;
    align-content: center;
  }
  .hero,
  .auth-card {
    align-self: center;
  }
  .hero-title {
    font-size: 48px;
  }
}
</style>
