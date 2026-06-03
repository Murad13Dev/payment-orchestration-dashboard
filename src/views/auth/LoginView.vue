<template>
  <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
    <h2 class="text-xl font-semibold text-slate-800 mb-6">Sign in</h2>

    <form class="space-y-4" @submit.prevent="handleLogin">
      <div class="flex flex-col gap-1.5">
        <label class="text-sm font-medium text-slate-700">Email</label>
        <InputText
          v-model="form.email"
          type="email"
          placeholder="admin@payment.com"
          class="w-full"
          :disabled="loading"
        />
      </div>

      <div class="flex flex-col gap-1.5">
        <label class="text-sm font-medium text-slate-700">Password</label>
        <Password
          v-model="form.password"
          placeholder="••••••••"
          :feedback="false"
          toggle-mask
          input-class="w-full"
          class="w-full"
          :disabled="loading"
        />
      </div>

      <Message v-if="error" severity="error" :closable="false">{{ error }}</Message>

      <Button
        type="submit"
        label="Sign in"
        class="w-full"
        :loading="loading"
        icon="pi pi-sign-in"
        icon-pos="right"
      />
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import Button from 'primevue/button'
import Message from 'primevue/message'

const router = useRouter()
const auth   = useAuthStore()

const form    = reactive({ email: '', password: '' })
const loading = ref(false)
const error   = ref('')

async function handleLogin() {
  if (!form.email || !form.password) return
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
    error.value = e?.response?.data?.message ?? 'Invalid credentials'
  } finally {
    loading.value = false
  }
}
</script>
