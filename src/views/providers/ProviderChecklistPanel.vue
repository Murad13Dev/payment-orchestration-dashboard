<template>
  <div>
    <!-- Header with summary stats -->
    <div v-if="summary" class="flex items-center gap-4 mb-5 p-4 rounded-xl border"
         :class="summary.readyForProduction ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'">
      <i :class="['pi text-2xl flex-shrink-0',
                   summary.readyForProduction ? 'pi-shield text-emerald-500' : 'pi-exclamation-triangle text-amber-500']" />
      <div class="flex-1">
        <p :class="['font-bold', summary.readyForProduction ? 'text-emerald-700' : 'text-amber-700']">
          {{ summary.readyForProduction ? 'Ready for production' : 'Not ready — ' + summary.blockers.length + ' blocker(s)' }}
        </p>
        <p class="text-sm text-slate-500 mt-0.5">
          {{ summary.passed }}/{{ summary.totalItems }} passed ·
          {{ summary.notChecked }} not checked ·
          {{ summary.failed }} failed ·
          {{ summary.na }} N/A
        </p>
      </div>
      <Button
        v-if="summary.readyForProduction && can('PROVIDER_CREATE')"
        label="Go Live"
        icon="pi pi-rocket"
        severity="success"
        :loading="goLiveLoading"
        @click="confirmGoLive"
      />
    </div>

    <!-- Blockers -->
    <div v-if="summary && !summary.readyForProduction && summary.blockers.length" class="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl">
      <p class="text-xs font-bold text-red-600 uppercase mb-2">Blockers (required items not passed)</p>
      <ul class="space-y-1">
        <li v-for="b in summary.blockers" :key="b" class="flex items-start gap-1.5 text-xs text-red-700">
          <i class="pi pi-times-circle flex-shrink-0 mt-0.5 text-red-400" />
          {{ b }}
        </li>
      </ul>
    </div>

    <!-- Checklist items grouped by required/optional -->
    <div v-if="summary">
      <ChecklistGroup
        title="Required for Go-Live"
        :items="summary.items.filter(i => i.required)"
        @update="updateItem"
        :can-edit="can('PROVIDER_UPDATE')"
      />
      <ChecklistGroup
        title="Recommended"
        :items="summary.items.filter(i => !i.required)"
        @update="updateItem"
        :can-edit="can('PROVIDER_UPDATE')"
        class="mt-4"
      />
    </div>

    <div v-else-if="loading" class="py-12 text-center text-slate-400">
      <i class="pi pi-spin pi-spinner text-2xl" />
    </div>

    <!-- Update dialog -->
    <Dialog v-model:visible="showUpdate" header="Update Checklist Item" :modal="true" :style="{ width: '420px' }">
      <form v-if="editItem" class="pt-2 flex flex-col gap-4" @submit.prevent="doUpdate">
        <div>
          <p class="text-sm font-semibold text-slate-700">{{ editItem.item }}</p>
          <p class="text-xs text-slate-500 mt-0.5">{{ editItem.description }}</p>
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Status *</label>
          <Select v-model="updateStatus" :options="statusOptions" option-label="label" option-value="value" required />
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Notes</label>
          <Textarea v-model="updateNotes" rows="2" class="w-full resize-none"
                    placeholder="Optional notes about the test performed" />
        </div>
        <div class="flex justify-end gap-2 pt-1">
          <Button label="Cancel" severity="secondary" text @click="showUpdate = false" />
          <Button label="Save" type="submit" :loading="updating" />
        </div>
      </form>
    </Dialog>

  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, defineComponent, h } from 'vue'
import { useToast }            from 'primevue/usetoast'
import { useConfirm }          from 'primevue/useconfirm'
import { usePermission }       from '@/composables/usePermission'
import { providerChecklistApi } from '@/api/providerChecklist'
import type { ChecklistSummaryResponse, ChecklistItemResponse, ChecklistItemStatus } from '@/types'

import Button   from 'primevue/button'
import Dialog   from 'primevue/dialog'
import Select   from 'primevue/select'
import Textarea from 'primevue/textarea'

const props = defineProps<{ providerId: string }>()
const emit  = defineEmits<{ (e: 'provider-updated'): void }>()

const toast   = useToast()
const confirm = useConfirm()
const { can } = usePermission()

const summary      = ref<ChecklistSummaryResponse | null>(null)
const loading      = ref(false)
const goLiveLoading = ref(false)

// ── Load ──────────────────────────────────────────────────────────────────────

async function loadSummary() {
  loading.value = true
  try {
    const { data } = await providerChecklistApi.summary(props.providerId)
    summary.value = data.data
  } catch {
    toast.add({ severity: 'error', summary: 'Error', detail: 'Failed to load checklist', life: 3000 })
  } finally {
    loading.value = false
  }
}

// ── Update item ───────────────────────────────────────────────────────────────

const showUpdate   = ref(false)
const editItem     = ref<ChecklistItemResponse | null>(null)
const updateStatus = ref<ChecklistItemStatus>('PASSED')
const updateNotes  = ref('')
const updating     = ref(false)

function updateItem(item: ChecklistItemResponse) {
  editItem.value     = item
  updateStatus.value = item.status === 'NOT_CHECKED' ? 'PASSED' : item.status
  updateNotes.value  = item.notes ?? ''
  showUpdate.value   = true
}

async function doUpdate() {
  if (!editItem.value) return
  updating.value = true
  try {
    await providerChecklistApi.updateItem(
      props.providerId, editItem.value.item,
      updateStatus.value, updateNotes.value || undefined
    )
    showUpdate.value = false
    toast.add({ severity: 'success', summary: 'Updated', detail: editItem.value.item, life: 2000 })
    await loadSummary()
  } catch (e: any) {
    toast.add({ severity: 'error', summary: 'Error', detail: e.response?.data?.message ?? 'Update failed', life: 4000 })
  } finally {
    updating.value = false
  }
}

// ── Go Live ───────────────────────────────────────────────────────────────────

function confirmGoLive() {
  confirm.require({
    message: 'This will activate the provider for live payment processing. All required checklist items are confirmed.',
    header:  'Activate Provider for Production',
    icon:    'pi pi-rocket',
    acceptLabel: 'Go Live',
    accept: doGoLive
  })
}

async function doGoLive() {
  goLiveLoading.value = true
  try {
    await providerChecklistApi.goLive(props.providerId)
    toast.add({ severity: 'success', summary: 'Provider Live!', detail: 'Provider activated for production.', life: 4000 })
    emit('provider-updated')
    await loadSummary()
  } catch (e: any) {
    toast.add({ severity: 'error', summary: 'Go-Live Blocked', detail: e.response?.data?.message ?? 'Blocked', life: 5000 })
  } finally {
    goLiveLoading.value = false
  }
}

onMounted(loadSummary)

// ── Status options ────────────────────────────────────────────────────────────

const statusOptions = [
  { label: '✅ Passed',      value: 'PASSED'     },
  { label: '❌ Failed',      value: 'FAILED'     },
  { label: '➖ N/A',         value: 'NA'         },
  { label: '⬜ Not Checked', value: 'NOT_CHECKED' }
]

// ── ChecklistGroup inline component ──────────────────────────────────────────

const ChecklistGroup = defineComponent({
  props: ['title', 'items', 'canEdit'],
  emits: ['update'],
  setup(props, { emit }) {
    const statusIcon = (s: ChecklistItemStatus) =>
      ({ PASSED: 'pi-check-circle text-emerald-500', FAILED: 'pi-times-circle text-red-500',
         NA: 'pi-minus-circle text-slate-300', NOT_CHECKED: 'pi-circle text-slate-300' }[s] ?? 'pi-circle text-slate-300')

    return () => h('div', { class: 'border border-slate-200 rounded-xl overflow-hidden' }, [
      h('div', { class: 'bg-slate-50 px-4 py-2.5 border-b border-slate-200' },
        [h('p', { class: 'text-xs font-bold text-slate-600 uppercase tracking-wider' }, props.title)]),
      h('div', { class: 'divide-y divide-slate-100' },
        props.items.map((item: ChecklistItemResponse) =>
          h('div', { key: item.item, class: 'flex items-start gap-3 px-4 py-3 hover:bg-slate-50/50 transition-colors' }, [
            h('i', { class: `pi ${statusIcon(item.status)} text-base flex-shrink-0 mt-0.5` }),
            h('div', { class: 'flex-1 min-w-0' }, [
              h('div', { class: 'flex items-center gap-2 flex-wrap' }, [
                h('p', { class: 'text-sm font-medium text-slate-700 truncate' }, item.item.replace(/_/g, ' ')),
                item.required && h('span', { class: 'text-xs text-red-500 font-semibold flex-shrink-0' }, 'REQUIRED')
              ]),
              h('p', { class: 'text-xs text-slate-400 mt-0.5 line-clamp-1' }, item.description),
              item.notes && h('p', { class: 'text-xs text-slate-500 mt-0.5 italic' }, '📝 ' + item.notes)
            ]),
            props.canEdit && h('button', {
              class: 'flex-shrink-0 text-xs text-blue-500 hover:text-blue-700 font-medium mt-0.5',
              onClick: () => emit('update', item)
            }, 'Edit')
          ])
        ))
    ])
  }
})
</script>
