<template>
  <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
    <div class="flex items-center gap-3 mb-6">
      <button class="text-slate-400 hover:text-slate-600" @click="router.push('/login')">
        <i class="pi pi-arrow-left" />
      </button>
      <h2 class="text-xl font-semibold text-slate-800">Two-factor authentication</h2>
    </div>

    <p class="text-sm text-slate-500 mb-6">
      Enter the 6-digit code from your authenticator app.
    </p>

    <form class="space-y-4" @submit.prevent="handleVerify">
      <div class="flex flex-col gap-1.5">
        <label class="text-sm font-medium text-slate-700">OTP Code</label>
        <InputText
          v-model="otpCode"
          placeholder="000000"
          maxlength="6"
          class="w-full text-center text-2xl tracking-widest font-mono"
          :disabled="loading"
          autofocus
        />
      </div>

      <Message v-if="error" severity="error" :closable="false">{{ error }}</Message>

      <Button
        type="submit"
        label="Verify"
        class="w-full"
        :loading="loading"
        :disabled="otpCode.length !== 6"
        icon="pi pi-shield"
        icon-pos="right"
      />
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import Message from 'primevue/message'

const router  = useRouter()
const auth    = useAuthStore()
const otpCode = ref('')
const loading = ref(false)
const error   = ref('')

async function handleVerify() {
  loading.value = true
  error.value   = ''
  try {
    await auth.verifyTwoFa(otpCode.value)
    router.push('/merchants')
  } catch (e: any) {
    error.value = e?.response?.data?.message ?? 'Invalid OTP code'
    otpCode.value = ''
  } finally {
    loading.value = false
  }
}
</script>
