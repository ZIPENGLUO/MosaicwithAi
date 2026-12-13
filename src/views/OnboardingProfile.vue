<template>
  <div class="login-canvas">
    <main class="login-shell">
      <div class="ambient ambient-1"></div>
      <div class="ambient ambient-2"></div>

      <!-- 顶部栏 -->
      <header class="login-header">
        <div class="flex items-baseline gap-3">
          <span class="wordmark">Mosic</span>
          <div class="header-divider"></div>
          <span class="text-xs tracking-wider uppercase font-semibold text-primary">家庭智能财务管家</span>
          <span class="badge-mono">WELCOME</span>
        </div>
        <div class="flex items-center gap-6 text-xs text-on-surface-variant">
          <div class="flex items-center gap-1.5 font-medium">
            <span class="material-symbols-outlined" style="font-size: 15px; color: var(--color-primary)">verified_user</span>
            <span>仅差一步，完善你的个人资料</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="dot-online"></span>
            <span class="font-mono" style="font-size: 11px">Step 2 / 2</span>
          </div>
        </div>
      </header>

      <!-- 主体：左引导说明 + 右昵称头像配置卡 -->
      <div class="login-body lg:grid-cols-12">
        <section class="lg:col-span-5 hero">
          <h1 class="hero-title">
            设置你的称呼与头像，<br />
            <span class="text-primary" style="display: block; margin-top: 4px">让家人一眼认出你。</span>
          </h1>
          <p class="hero-desc">
            在家庭协作账本与收支明细中，成员的昵称和头像会用于区分每一笔记录的发起人与分摊人。之后你也可以随时在「个人设置」中修改。
          </p>

          <!-- 实时名片预览 -->
          <div class="preview-card">
            <img :src="selectedAvatar" alt="当前选择的头像" class="preview-avatar" />
            <div class="min-w-0">
              <div class="text-sm font-bold text-on-surface truncate">
                {{ name.trim() || authStore.user?.name || 'Mosic 用户' }}
              </div>
              <div class="text-xs text-on-surface-variant truncate mt-0.5">
                {{ authStore.user?.email || '已完成邮箱验证' }}
              </div>
              <span class="preview-tag">账本成员名片预览</span>
            </div>
          </div>
        </section>

        <section class="lg:col-span-7 flex justify-center">
          <div class="auth-card">
            <div style="margin-bottom: 20px">
              <div class="flex items-center justify-between" style="margin-bottom: 6px">
                <h2 class="wordmark" style="font-size: 22px">完善基础资料</h2>
                <span class="badge-security">Profile Setup</span>
              </div>
              <p class="text-xs text-on-surface-variant">
                请确认显示用户名并挑选一个喜欢的头像，保存后即可进入财务工作台。
              </p>
            </div>

            <form class="form-stack" @submit.prevent="handleSave(false)">
              <div>
                <label class="field-label" for="onboarding-name">用户名 / 家庭称呼</label>
                <div class="field-wrap">
                  <span class="material-symbols-outlined field-icon">badge</span>
                  <input
                    id="onboarding-name"
                    v-model="name"
                    class="field-input"
                    type="text"
                    maxlength="32"
                    placeholder="例如：林知栖 / 爸爸 / 小陈"
                    autocomplete="nickname"
                    :disabled="saving"
                  />
                </div>
                <p class="field-hint">
                  系统已为你预填初始称呼（邮箱首登默认为邮箱前缀），建议改成家人熟悉的称呼。
                </p>
              </div>

              <div>
                <div class="flex items-center justify-between" style="margin-bottom: 8px">
                  <label class="field-label" style="margin: 0">选择头像</label>
                  <span class="text-xs text-on-surface-variant">共 {{ AVATAR_OPTIONS.length }} 款可选</span>
                </div>
                <div class="avatar-grid">
                  <button
                    v-for="(avatar, idx) in AVATAR_OPTIONS"
                    :key="avatar"
                    type="button"
                    class="avatar-item"
                    :class="{ 'avatar-item-active': selectedAvatar === avatar }"
                    :aria-label="`头像 ${idx + 1}`"
                    :aria-pressed="selectedAvatar === avatar"
                    :disabled="saving"
                    @click="selectedAvatar = avatar"
                  >
                    <img :src="avatar" alt="" />
                    <span v-if="selectedAvatar === avatar" class="avatar-check material-symbols-outlined">check</span>
                  </button>
                </div>
              </div>

              <p v-if="errorMessage" class="error-text">{{ errorMessage }}</p>

              <div class="actions-row">
                <button type="submit" class="btn-primary" :disabled="saving">
                  <span>{{ saving ? '正在保存并进入…' : '完成设置并进入' }}</span>
                  <span class="material-symbols-outlined" style="font-size: 16px">arrow_forward</span>
                </button>
                <button
                  type="button"
                  class="btn-secondary"
                  :disabled="saving"
                  @click="handleSave(true)"
                >
                  先用默认资料进入
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>

      <footer class="login-footer">
        <div>© 2024 Mosic Financial Labs. 保留所有权利</div>
        <div>可随时前往「个人设置」修改昵称与头像</div>
      </footer>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { updateProfile } from '../api/auth'
import { ApiError } from '../api/client'
import { AVATAR_OPTIONS, DEFAULT_AVATAR } from '../constants/avatars'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const name = ref(authStore.user?.name || '')
const selectedAvatar = ref(
  authStore.user?.avatar && AVATAR_OPTIONS.includes(authStore.user.avatar)
    ? authStore.user.avatar
    : DEFAULT_AVATAR
)
const saving = ref(false)
const errorMessage = ref('')

function targetRedirect(): string {
  const raw = route.query.redirect
  return typeof raw === 'string' && raw.startsWith('/') ? raw : '/home'
}

async function handleSave(useDefault: boolean) {
  if (saving.value) return
  errorMessage.value = ''

  const finalName = useDefault
    ? (name.value.trim() || authStore.user?.name || 'Mosic用户')
    : name.value.trim()

  if (!finalName) {
    errorMessage.value = '请输入你的用户名或称呼'
    return
  }

  saving.value = true
  try {
    const updatedUser = await updateProfile({
      name: finalName,
      avatar: selectedAvatar.value
    })
    authStore.setUser(updatedUser)
    authStore.clearNeedsOnboarding()
    router.replace(targetRedirect())
  } catch (e: any) {
    errorMessage.value = e instanceof ApiError ? e.message : '保存失败，请稍后重试'
  } finally {
    saving.value = false
  }
}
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
  width: 460px;
  height: 460px;
  background: rgba(141, 180, 142, 0.16);
}

.login-header {
  position: relative;
  z-index: 10;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 24px 32px;
}
.wordmark {
  font-family: Georgia, 'Noto Serif SC', serif;
  font-weight: 700;
  font-size: 20px;
  color: var(--color-on-surface);
  letter-spacing: -0.02em;
}
.header-divider {
  width: 1px;
  height: 16px;
  background: rgba(231, 226, 220, 0.8);
}
.badge-mono {
  padding: 2px 8px;
  border-radius: 9999px;
  font-size: 10px;
  font-family: monospace;
  background: #f1eee9;
  color: var(--color-on-surface-variant);
}
.dot-online {
  width: 8px;
  height: 8px;
  border-radius: 9999px;
  background: #2f7d4b;
}

.login-body {
  position: relative;
  z-index: 10;
  display: grid;
  gap: 40px;
  align-items: center;
  padding: 24px 32px 32px;
}
.hero {
  padding: 16px 8px;
}
.hero-title {
  margin: 0;
  font-family: Georgia, 'Noto Serif SC', serif;
  font-weight: 700;
  line-height: 1.25;
  color: var(--color-on-surface);
  font-size: clamp(28px, 3vw, 40px);
}
.hero-desc {
  margin-top: 16px;
  font-size: 14px;
  line-height: 1.75;
  color: var(--color-on-surface-variant);
  max-width: 460px;
}

.preview-card {
  margin-top: 28px;
  max-width: 380px;
  padding: 16px 18px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid rgba(231, 226, 220, 0.8);
  display: flex;
  align-items: center;
  gap: 14px;
  box-shadow: 0 10px 28px -10px rgba(20, 20, 19, 0.08);
}
.preview-avatar {
  width: 60px;
  height: 60px;
  border-radius: 18px;
  object-fit: contain;
  background: #fcf9f6;
  border: 1px solid rgba(231, 226, 220, 0.9);
  padding: 4px;
  flex-shrink: 0;
}
.preview-tag {
  display: inline-block;
  margin-top: 6px;
  padding: 2px 8px;
  border-radius: 9999px;
  background: rgba(217, 119, 87, 0.12);
  color: var(--color-primary);
  font-size: 11px;
  font-weight: 600;
}

.auth-card {
  width: 100%;
  max-width: 560px;
  border-radius: 24px;
  background: #ffffff;
  border: 1px solid rgba(231, 226, 220, 0.7);
  padding: 32px;
  box-shadow: 0 24px 50px -12px rgba(20, 20, 19, 0.07);
}
.badge-security {
  padding: 4px 10px;
  border-radius: 9999px;
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  background: #fcf9f6;
  color: var(--color-primary);
  border: 1px solid rgba(217, 119, 87, 0.25);
}

.form-stack {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.field-label {
  display: block;
  margin-bottom: 6px;
  font-size: 12px;
  font-weight: 500;
  color: var(--color-on-surface-variant);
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
  padding-right: 16px;
  font-size: 13px;
  border-radius: 12px;
  border: 1px solid rgba(231, 226, 220, 0.8);
  background: #fcf9f6;
  color: var(--color-on-surface);
  transition: all 0.15s;
  outline: none;
  font-family: inherit;
}
.field-input:focus {
  border-color: var(--color-primary-container);
  box-shadow: 0 0 0 3px rgba(217, 119, 87, 0.14);
}
.field-hint {
  margin: 6px 0 0;
  font-size: 11px;
  color: var(--color-on-surface-variant);
  line-height: 1.5;
}

.avatar-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 10px;
  max-height: 256px;
  overflow-y: auto;
  padding: 4px;
}
.avatar-item {
  position: relative;
  aspect-ratio: 1;
  border-radius: 16px;
  border: 2px solid transparent;
  background: #f6f2ed;
  padding: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s;
}
.avatar-item:hover:not(:disabled) {
  background: #efe8e0;
}
.avatar-item-active {
  border-color: var(--color-primary-container);
  background: rgba(217, 119, 87, 0.12);
}
.avatar-item img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: 10px;
}
.avatar-check {
  position: absolute;
  bottom: 3px;
  right: 3px;
  width: 18px;
  height: 18px;
  border-radius: 9999px;
  background: var(--color-primary);
  color: #ffffff;
  font-size: 13px;
  display: grid;
  place-items: center;
}

.error-text {
  margin: 0;
  font-size: 12px;
  color: #ba1a1a;
}

.actions-row {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 4px;
}
.btn-primary {
  width: 100%;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 0;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 600;
  color: #ffffff;
  cursor: pointer;
  font-family: inherit;
  background: linear-gradient(to right, var(--color-primary-container), #b85d3f);
  transition: all 0.15s;
}
.btn-primary:hover:not(:disabled) {
  filter: brightness(0.95);
}
.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.btn-secondary {
  width: 100%;
  height: 40px;
  border-radius: 12px;
  border: 1px solid rgba(231, 226, 220, 0.9);
  background: #fcf9f6;
  color: var(--color-on-surface-variant);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s;
}
.btn-secondary:hover:not(:disabled) {
  color: var(--color-on-surface);
  background: #f4efe9;
}

.login-footer {
  position: relative;
  z-index: 10;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 32px;
  border-top: 1px solid rgba(231, 226, 220, 0.45);
  font-size: 11px;
  color: var(--color-outline);
}

@media (max-width: 640px) {
  .avatar-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .auth-card {
    padding: 22px;
  }
}
</style>
