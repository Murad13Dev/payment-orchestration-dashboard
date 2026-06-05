<template>
  <div class="w-full max-w-sm">
    <!-- Logo -->
    <div class="flex items-center gap-3 mb-8">
      <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
        <i class="pi pi-credit-card text-white text-base" />
      </div>
      <div>
        <p class="font-bold text-white text-lg leading-tight">Payment Orchestration</p>
        <p class="text-slate-400 text-xs leading-tight">Admin Dashboard</p>
      </div>
    </div>

    <!-- Card -->
    <div class="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-8 shadow-2xl">
      <h2 class="text-2xl font-bold text-white mb-1">Welcome back</h2>
      <p class="text-slate-400 text-sm mb-6">Sign in to your admin account</p>

      <div class="space-y-4">
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wide">Email</label>
          <InputText
            v-model="form.email"
            type="email"
            placeholder="admin@payment.com"
            class="w-full"
            :disabled="loading"
            @keyup.enter="handleLogin"
            style="background: rgba(255,255,255,0.08); border-color: rgba(255,255,255,0.15); color: white"
          />
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wide">Password</label>
          <Password
            v-model="form.password"
            placeholder="••••••••"
            :feedback="false"
            toggle-mask
            class="w-full"
            :disabled="loading"
            @keyup.enter="handleLogin"
            :input-style="{ background: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.15)', color: 'white', width: '100%' }"
            :pt="{ iconField: { style: 'width:100%' }, pcinputtext: { style: 'width:100%' } }"
          />
        </div>

        <Transition name="slide-up">
          <div v-if="error"
               class="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium"
               style="background: rgba(239,68,68,0.15); color: #fca5a5; border: 1px solid rgba(239,68,68,0.2)">
            <i class="pi pi-exclamation-circle text-sm flex-shrink-0" />
            {{ error }}
          </div>
        </Transition>

        <Button
          label="Sign in"
          icon="pi pi-arrow-right"
          icon-pos="right"
          class="w-full mt-2"
          :loading="loading"
          :disabled="!form.email || !form.password"
          @click="handleLogin"
          style="background: linear-gradient(135deg, #3b82f6, #2563eb); border: none; padding: 0.75rem; font-size: 0.9375rem"
        />
      </div>
    </div>

    <p class="text-center text-slate-500 text-xs mt-6">
      Protected admin area. Unauthorized access is prohibited.
    </p>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import Button from 'primevue/button'

const router = useRouter()
const auth   = useAuthStore()

const form    = reactive({ email: '', password: '' })
const loading = ref(false)
const error   = ref('')

async function handleLogin() {
  if (!form.email || !form.password || loading.value) return
  loading.value = true
  error.value   = ''
  try {
    const result = await auth.login(form)
    if (result.requiresTwoFa) {
      router.push('/2fa')
    } else if (!auth.totpEnabled) {
      router.push('/2fa/setup')
    } else {
      router.push('/dashboard')
    }
  } catch (e: any) {
    error.value = e?.response?.data?.message ?? 'Invalid credentials. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>
