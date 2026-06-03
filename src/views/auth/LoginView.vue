<template>
  <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
    <h2 class="text-xl font-semibold text-slate-800 mb-6">Sign in</h2>

    <div class="space-y-4">
      <div class="flex flex-col gap-1.5">
        <label class="text-sm font-medium text-slate-700">Email</label>
        <InputText
          v-model="form.email"
          type="email"
          placeholder="admin@payment.com"
          class="w-full"
          :disabled="loading"
          @keyup.enter="handleLogin"
        />
      </div>

      <div class="flex flex-col gap-1.5">
        <label class="text-sm font-medium text-slate-700">Password</label>
        <InputText
          v-model="form.password"
          type="password"
          placeholder="••••••••"
          class="w-full"
          :disabled="loading"
          @keyup.enter="handleLogin"
        />
      </div>

      <Message v-if="error" severity="error" :closable="false">{{ error }}</Message>

      <Button
        label="Sign in"
        class="w-full"
        :loading="loading"
        :disabled="!form.email || !form.password"
        icon="pi pi-sign-in"
        icon-pos="right"
        @click="handleLogin"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import Message from 'primevue/message'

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
    } else {
      router.push('/merchants')
    }
  } catch (e: any) {
    const msg = e?.response?.data?.message
    error.value = msg ?? 'Login failed. Check credentials and try again.'
  } finally {
    loading.value = false
  }
}
</script>
