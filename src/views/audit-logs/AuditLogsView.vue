<template>
  <div>
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-slate-800">Audit Logs</h1>
      <p class="text-slate-500 text-sm mt-0.5">{{ total }} events total</p>
    </div>

    <!-- Filters -->
    <div class="flex flex-wrap gap-3 mb-4">
      <Select v-model="filters.entityType" :options="entityTypeOptions" option-label="label" option-value="value"
              placeholder="Entity type" class="w-44" @change="load(0)" show-clear />
      <Select v-model="filters.action" :options="actionOptions" option-label="label" option-value="value"
              placeholder="Action" class="w-48" @change="load(0)" show-clear />
      <InputText v-model="filters.entityId" placeholder="Entity ID (UUID)" class="w-72" @keyup.enter="load(0)" />
      <Button icon="pi pi-search" @click="load(0)" />
      <Button icon="pi pi-refresh" text @click="clearFilters" />
    </div>

    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <DataTable :value="items" :loading="loading" :rows="pageSize" :total-records="total"
                 lazy paginator @page="onPage">
        <Column header="Time" style="width: 160px">
          <template #body="{ data }">{{ formatDateTime(data.createdAt) }}</template>
        </Column>
        <Column field="actorEmail" header="Actor" style="width: 220px" />
        <Column header="Entity" style="width: 180px">
          <template #body="{ data }">
            <div class="flex flex-col">
              <span class="text-xs font-medium text-slate-600">{{ data.entityType }}</span>
              <code class="text-xs text-slate-400 font-mono">{{ data.entityId.substring(0, 8) }}…</code>
            </div>
          </template>
        </Column>
        <Column header="Action" style="width: 160px">
          <template #body="{ data }">
            <Tag :value="data.action" :severity="actionSeverity(data.action)" />
          </template>
        </Column>
        <Column field="description" header="Description" />
        <template #empty><div class="text-center py-12 text-slate-400">No logs found</div></template>
      </DataTable>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { auditLogApi } from '@/api/auditLogs'
import type { AuditLogResponse, AuditAction } from '@/types'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

const items  = ref<AuditLogResponse[]>([])
const total  = ref(0)
const loading= ref(false)
const page   = ref(0)
const pageSize = ref(50)

const filters = reactive({ entityType: null as string|null, action: null as string|null, entityId: '' })

const entityTypeOptions = [
  { label: 'Admin User',      value: 'ADMIN_USER'      },
  { label: 'Merchant',        value: 'MERCHANT'        },
  { label: 'Provider',        value: 'PROVIDER'        },
  { label: 'PSP Terminal',    value: 'PSP_TERMINAL'    },
  { label: 'Shop',            value: 'SHOP'            },
  { label: 'Connector',       value: 'CONNECTOR'       },
  { label: 'Checkout Option', value: 'CHECKOUT_OPTION' },
  { label: 'API Key',         value: 'API_KEY'         }
]

const actionOptions = [
  { label: 'Login',              value: 'LOGIN'                    },
  { label: 'Create',             value: 'CREATE'                   },
  { label: 'Update',             value: 'UPDATE'                   },
  { label: 'Status Changed',     value: 'STATUS_CHANGED'           },
  { label: 'Signing Key Regen',  value: 'SIGNING_KEY_REGENERATED'  },
  { label: 'Filters Updated',    value: 'FILTERS_UPDATED'          },
  { label: 'Fields Updated',     value: 'ADDITIONAL_FIELDS_UPDATED'}
]

async function load(p = page.value) {
  page.value = p
  loading.value = true
  try {
    const { data } = await auditLogApi.list({
      page: p, size: pageSize.value,
      entityType: filters.entityType || undefined,
      action:     filters.action     || undefined,
      entityId:   filters.entityId   || undefined
    })
    items.value = data.data.content
    total.value = data.data.totalElements
  } finally { loading.value = false }
}

function onPage(e: any) { pageSize.value = e.rows; load(e.page) }

function clearFilters() {
  filters.entityType = null
  filters.action     = null
  filters.entityId   = ''
  load(0)
}

function formatDateTime(d: string) {
  return new Date(d).toLocaleString()
}

function actionSeverity(action: AuditAction) {
  const map: Record<AuditAction, string> = {
    LOGIN: 'info', LOGOUT: 'secondary',
    CREATE: 'success', UPDATE: 'info',
    STATUS_CHANGED: 'warn',
    SIGNING_KEY_REGENERATED: 'warn',
    FILTERS_UPDATED: 'info',
    ADDITIONAL_FIELDS_UPDATED: 'info'
  }
  return map[action] ?? 'secondary'
}

onMounted(() => load())
</script>
