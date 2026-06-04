<template>
  <div class="w-full max-w-sm">

    <!-- Logo -->
    <div class="flex items-center gap-3 mb-8">
      <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
        <i class="pi pi-credit-card" style="color: white; font-size: 15px" />
      </div>
      <div>
        <p class="font-bold text-white text-lg leading-tight">Payment Orchestration</p>
        <p style="color: #94a3b8; font-size: 12px" class="leading-tight">Admin Dashboard</p>
      </div>
    </div>

    <!-- Card -->
    <div style="background: rgba(255,255,255,0.08); backdrop-filter: blur(20px); border: 1px solid rgba(255,255,255,0.15)"
         class="rounded-2xl p-8 shadow-2xl">

      <!-- Shield icon -->
      <div class="flex justify-center mb-5">
        <div class="w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg"
             style="background: linear-gradient(135deg, #3b82f6, #6366f1)">
          <i class="pi pi-shield" style="color: white; font-size: 28px" />
        </div>
      </div>

      <h2 class="text-2xl font-bold text-white text-center mb-1">Verify your identity</h2>
      <p style="color: #94a3b8" class="text-sm text-center mb-7 leading-relaxed">
        Open your authenticator app and enter<br />the 6-digit verification code.
      </p>

      <!-- OTP input -->
      <div class="mb-5">
        <label class="block text-xs font-semibold mb-2 uppercase tracking-wide" style="color: #94a3b8">
          Verification Code
        </label>
        <input
          v-model="otpCode"
          type="text"
          inputmode="numeric"
          pattern="[0-9]*"
          placeholder="000 000"
          maxlength="6"
          :disabled="loading"
          autofocus
          class="w-full rounded-xl text-center font-mono outline-none transition-all"
          style="
            background: rgba(255,255,255,0.08);
            border: 1.5px solid rgba(255,255,255,0.15);
            color: white;
            font-size: 28px;
            font-weight: 700;
            letter-spacing: 0.4em;
            padding: 14px 16px;
          "
          :style="otpCode.length === 6 ? 'border-color: #3b82f6; background: rgba(59,130,246,0.1)' : ''"
          @input="onInput"
          @keyup.enter="handleVerify"
        />
        <!-- Progress dots -->
        <div class="flex justify-center gap-2 mt-3">
          <span
            v-for="i in 6"
            :key="i"
            class="w-2 h-2 rounded-full transition-all duration-200"
            :style="i <= otpCode.length
              ? 'background: #3b82f6; transform: scale(1.2)'
              : 'background: rgba(255,255,255,0.15)'"
          />
        </div>
      </div>

      <!-- Error -->
      <Transition name="slide-up">
        <div v-if="error"
             class="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium mb-4"
             style="background: rgba(239,68,68,0.15); color: #fca5a5; border: 1px solid rgba(239,68,68,0.2)">
          <i class="pi pi-exclamation-circle text-sm flex-shrink-0" />
          {{ error }}
        </div>
      </Transition>

      <!-- Submit button -->
      <button
        class="w-full rounded-xl font-semibold text-white flex items-center justify-center gap-2 transition-all duration-150"
        style="padding: 12px; font-size: 15px; background: linear-gradient(135deg, #3b82f6, #2563eb); border: none"
        :disabled="otpCode.length !== 6 || loading"
        :style="otpCode.length !== 6 || loading ? 'opacity: 0.5; cursor: not-allowed' : 'cursor: pointer'"
        @click="handleVerify"
      >
        <i v-if="loading" class="pi pi-spin pi-spinner" style="font-size: 15px" />
        <i v-else class="pi pi-shield" style="font-size: 15px" />
        {{ loading ? 'Verifying…' : 'Verify & Sign In' }}
      </button>

      <!-- Back -->
      <div class="mt-5 flex items-center justify-center">
        <button
          class="group inline-flex items-center gap-2 text-sm font-medium transition-all duration-150 px-4 py-2 rounded-xl"
          style="color: #64748b; background: transparent; border: 1.5px solid rgba(255,255,255,0.12)"
          @mouseenter="e => {
            const el = e.currentTarget as HTMLElement
            el.style.background = 'rgba(255,255,255,0.08)'
            el.style.borderColor = 'rgba(255,255,255,0.2)'
            el.style.color = '#cbd5e1'
          }"
          @mouseleave="e => {
            const el = e.currentTarget as HTMLElement
            el.style.background = 'transparent'
            el.style.borderColor = 'rgba(255,255,255,0.12)'
            el.style.color = '#64748b'
          }"
          @click="router.push('/login')"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
               style="transition: transform 0.15s; flex-shrink:0">
            <path d="M19 12H5M5 12l7 7M5 12l7-7"
                  stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          Back to login
        </button>
      </div>
    </div>

    <p class="text-center text-xs mt-6" style="color: #334155">
      Protected admin area. Unauthorized access is prohibited.
    </p>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router  = useRouter()
const auth    = useAuthStore()
const otpCode = ref('')
const loading = ref(false)
const error   = ref('')

function onInput(e: Event) {
  const val = (e.target as HTMLInputElement).value.replace(/\D/g, '')
  otpCode.value = val
  if (val.length === 6) handleVerify()
}

async function handleVerify() {
  if (otpCode.value.length !== 6 || loading.value) return
  loading.value = true
  error.value   = ''
  try {
    await auth.verifyTwoFa(otpCode.value)
    router.push('/dashboard')
  } catch (e: any) {
    error.value   = e?.response?.data?.message ?? 'Invalid code. Please try again.'
    otpCode.value = ''
  } finally {
    loading.value = false
  }
}
</script>
