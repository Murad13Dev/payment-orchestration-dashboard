<template>
  <div class="space-y-5">

    <!-- ── Status progress bar ────────────────────────────────────────────── -->
    <div class="bg-white rounded-xl border border-slate-200 p-4">
      <h3 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Onboarding Progress</h3>
      <div class="flex items-center gap-1 flex-wrap">
        <div
          v-for="(step, i) in stages"
          :key="step.value"
          class="flex items-center gap-1"
        >
          <div :class="[
            'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all',
            currentStage === step.value
              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
              : stageIndex(currentStage) > i
                ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                : 'bg-slate-50 text-slate-400 border-slate-200'
          ]">
            <i v-if="stageIndex(currentStage) > i" class="pi pi-check text-xs" />
            {{ step.label }}
          </div>
          <i v-if="i < stages.length - 1" class="pi pi-angle-right text-slate-300 text-xs" />
        </div>
      </div>
    </div>

    <!-- ── Technical Contact ──────────────────────────────────────────────── -->
    <div class="bg-white rounded-xl border border-slate-200 p-4">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-xs font-bold text-slate-400 uppercase tracking-wider">Technical Contact</h3>
        <Button v-if="!editingContact" icon="pi pi-pencil" text rounded size="small"
                label="Edit" @click="editingContact = true" />
      </div>

      <div v-if="!editingContact" class="space-y-2 text-sm">
        <Row label="Name"  :value="merchant.technicalContactName ?? '—'" />
        <Row label="Email" :value="merchant.technicalContactEmail ?? '—'" mono />
        <Row label="Phone" :value="merchant.technicalContactPhone ?? '—'" mono />
      </div>

      <form v-else class="space-y-3" @submit.prevent="saveContact">
        <div class="grid grid-cols-2 gap-3">
          <div class="flex flex-col gap-1">
            <label class="text-xs font-medium text-slate-600">Name</label>
            <InputText v-model="contactForm.name" size="small" />
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-xs font-medium text-slate-600">Email</label>
            <InputText v-model="contactForm.email" type="email" size="small" />
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-xs font-medium text-slate-600">Phone</label>
            <InputText v-model="contactForm.phone" size="small" />
          </div>
        </div>
        <div class="flex gap-2">
          <Button label="Save" type="submit" size="small" :loading="saving" />
          <Button label="Cancel" severity="secondary" text size="small" @click="editingContact = false" />
        </div>
      </form>
    </div>

    <!-- ── Webhook Validation ─────────────────────────────────────────────── -->
    <div class="bg-white rounded-xl border border-slate-200 p-4">
      <h3 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Webhook Validation</h3>
      <div class="flex items-center justify-between">
        <div>
          <div v-if="merchant.webhookValidatedAt" class="flex items-center gap-2">
            <i class="pi pi-check-circle text-emerald-500" />
            <span class="text-sm font-medium text-emerald-700">Validated</span>
            <span class="text-xs text-slate-400">{{ fmtDate(merchant.webhookValidatedAt) }}</span>
          </div>
          <div v-else class="flex items-center gap-2">
            <i class="pi pi-times-circle text-slate-300" />
            <span class="text-sm text-slate-500">Not yet validated</span>
          </div>
        </div>
        <Button
          label="Test Webhook"
          icon="pi pi-send"
          size="small"
          severity="secondary"
          :loading="validating"
          @click="doValidateWebhook"
        />
      </div>
      <div v-if="webhookResult" :class="[
        'mt-3 p-3 rounded-lg text-xs font-medium',
        webhookResult.reachable ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
      ]">
        <i :class="['pi mr-1', webhookResult.reachable ? 'pi-check' : 'pi-times']" />
        {{ webhookResult.message }}
        <span v-if="webhookResult.httpStatus"> (HTTP {{ webhookResult.httpStatus }})</span>
      </div>
    </div>

    <!-- ── Go Live ────────────────────────────────────────────────────────── -->
    <div v-if="merchant.onboardingStatus !== 'LIVE' && merchant.onboardingStatus !== 'SUSPENDED'"
         class="bg-white rounded-xl border border-slate-200 p-4">
      <h3 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Go Live</h3>
      <p class="text-sm text-slate-500 mb-3">
        Validates merchant has shops, a validated webhook URL, and active API keys.
        Disables test mode on all shops.
      </p>
      <Button
        v-if="can('MERCHANT_CREATE')"
        label="Activate for Live Payments"
        icon="pi pi-rocket"
        severity="success"
        :loading="goLiveLoading"
        @click="confirmGoLive"
      />
    </div>

    <div v-else-if="merchant.onboardingStatus === 'LIVE'" class="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3">
      <i class="pi pi-check-circle text-emerald-500 text-2xl" />
      <div>
        <p class="font-semibold text-emerald-700">Live — processing real payments</p>
        <p v-if="merchant.goLiveAt" class="text-xs text-slate-500 mt-0.5">
          Activated: {{ fmtDate(merchant.goLiveAt) }}
        </p>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, defineComponent, h } from 'vue'
import { useToast }             from 'primevue/usetoast'
import { useConfirm }           from 'primevue/useconfirm'
import { usePermission }        from '@/composables/usePermission'
import { merchantOnboardingApi } from '@/api/merchantOnboarding'
import type { MerchantResponse, MerchantOnboardingStatus } from '@/types'

import Button    from 'primevue/button'
import InputText from 'primevue/inputtext'

const props = defineProps<{ merchant: MerchantResponse }>()
const emit  = defineEmits<{ (e: 'updated', m: MerchantResponse): void }>()

const toast   = useToast()
const confirm = useConfirm()
const { can } = usePermission()

// ── Stage progress ────────────────────────────────────────────────────────────

const stages: { value: MerchantOnboardingStatus; label: string }[] = [
  { value: 'DRAFT',               label: 'Draft'       },
  { value: 'CONFIGURED',          label: 'Configured'  },
  { value: 'TESTING',             label: 'Testing'     },
  { value: 'READY_FOR_PRODUCTION',label: 'Ready'       },
  { value: 'LIVE',                label: 'Live'        }
]

const currentStage = computed(() => props.merchant.onboardingStatus ?? 'DRAFT')
function stageIndex(s: MerchantOnboardingStatus | undefined) {
  return stages.findIndex(st => st.value === (s ?? 'DRAFT'))
}

// ── Technical contact ─────────────────────────────────────────────────────────

const editingContact = ref(false)
const saving         = ref(false)
const contactForm    = reactive({
  name:  props.merchant.technicalContactName  ?? '',
  email: props.merchant.technicalContactEmail ?? '',
  phone: props.merchant.technicalContactPhone ?? ''
})

async function saveContact() {
  saving.value = true
  try {
    const { data } = await merchantOnboardingApi.updateOnboarding(props.merchant.id, {
      technicalContactName:  contactForm.name  || undefined,
      technicalContactEmail: contactForm.email || undefined,
      technicalContactPhone: contactForm.phone || undefined
    })
    editingContact.value = false
    emit('updated', data.data)
    toast.add({ severity: 'success', summary: 'Saved', detail: 'Technical contact updated', life: 2000 })
  } catch (e: any) {
    toast.add({ severity: 'error', summary: 'Error', detail: e.response?.data?.message ?? 'Save failed', life: 4000 })
  } finally {
    saving.value = false
  }
}

// ── Webhook validation ────────────────────────────────────────────────────────

const validating    = ref(false)
const webhookResult = ref<{ reachable: boolean; httpStatus?: number; message: string } | null>(null)

async function doValidateWebhook() {
  validating.value = true
  webhookResult.value = null
  try {
    const { data } = await merchantOnboardingApi.validateWebhook(props.merchant.id)
    webhookResult.value = data.data
    if (data.data.reachable) {
      emit('updated', { ...props.merchant, webhookValidatedAt: new Date().toISOString() })
    }
    toast.add({
      severity: data.data.reachable ? 'success' : 'warn',
      summary:  data.data.reachable ? 'Webhook OK' : 'Webhook Unreachable',
      detail:   data.data.message,
      life: 4000
    })
  } catch (e: any) {
    toast.add({ severity: 'error', summary: 'Error', detail: e.response?.data?.message ?? 'Validation failed', life: 4000 })
  } finally {
    validating.value = false
  }
}

// ── Go live ───────────────────────────────────────────────────────────────────

const goLiveLoading = ref(false)

function confirmGoLive() {
  confirm.require({
    message: `Activate ${props.merchant.name} for live payment processing? This will disable test mode on all shops.`,
    header:  'Go Live',
    icon:    'pi pi-rocket',
    acceptLabel: 'Go Live',
    accept: doGoLive
  })
}

async function doGoLive() {
  goLiveLoading.value = true
  try {
    const { data } = await merchantOnboardingApi.goLive(props.merchant.id)
    emit('updated', data.data)
    toast.add({ severity: 'success', summary: 'Live!', detail: `${props.merchant.name} is now processing real payments.`, life: 4000 })
  } catch (e: any) {
    toast.add({ severity: 'error', summary: 'Go-Live Blocked', detail: e.response?.data?.message ?? 'Failed', life: 5000 })
  } finally {
    goLiveLoading.value = false
  }
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })
}

const Row = defineComponent({
  props: ['label', 'value', 'mono'],
  template: `<div class="flex justify-between items-center py-1 border-b border-slate-50 last:border-0">
    <span class="text-slate-400 text-xs">{{ label }}</span>
    <span :class="['text-xs font-medium text-slate-700', mono ? 'font-mono' : '']">{{ value }}</span>
  </div>`
})
</script>
