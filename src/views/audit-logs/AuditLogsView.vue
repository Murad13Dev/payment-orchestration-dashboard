<template>
  <div>
    <PageHeader icon="pi-history" title="Audit Logs"
                :subtitle="`Every administrative action, immutably recorded · ${total} events`">
      <button class="ph-btn" @click="load(0)"><i class="pi pi-refresh" :class="{ spin: loading }" /> Refresh</button>
    </PageHeader>

    <!-- Filters -->
    <div class="filter-bar">
      <Select v-model="filters.entityType" :options="entityTypeOptions" option-label="label" option-value="value"
              placeholder="Entity type" class="w-44" @change="load(0)" show-clear />
      <Select v-model="filters.action" :options="actionOptions" option-label="label" option-value="value"
              placeholder="Action" class="w-48" @change="load(0)" show-clear />
      <InputText v-model="filters.entityId" placeholder="Entity ID (UUID)" class="w-72" @keyup.enter="load(0)" />
      <Button icon="pi pi-search" label="Search" @click="load(0)" />
      <Button v-if="filters.entityType || filters.action || filters.entityId"
              icon="pi pi-times" label="Clear" severity="secondary" text @click="clearFilters" />
    </div>

    <div class="table-card">
      <DataTable :value="items" :loading="loading" :rows="pageSize" :total-records="total"
                 lazy paginator @page="onPage">
        <Column header="Time" style="width: 170px">
          <template #body="{ data }">
            <div class="flex flex-col">
              <span style="color:#cbd5e1;font-weight:600;font-size:0.8rem">{{ formatDate(data.createdAt) }}</span>
              <span style="color:#475569;font-size:0.72rem">{{ formatTime(data.createdAt) }}</span>
            </div>
          </template>
        </Column>
        <Column header="Actor" style="width: 240px">
          <template #body="{ data }">
            <div class="flex items-center gap-2.5">
              <span class="actor-avatar">{{ initials(data.actorEmail) }}</span>
              <span style="color:#cbd5e1;font-size:0.82rem;font-weight:500" class="truncate">{{ data.actorEmail }}</span>
            </div>
          </template>
        </Column>
        <Column header="Entity" style="width: 190px">
          <template #body="{ data }">
            <div class="flex items-center gap-2.5">
              <span class="entity-ic"><i :class="['pi', entityIcon(data.entityType)]" /></span>
              <div class="flex flex-col min-w-0">
                <span style="color:#cbd5e1;font-size:0.78rem;font-weight:600">{{ entityLabel(data.entityType) }}</span>
                <code style="color:#475569;font-size:0.68rem;font-family:monospace">{{ data.entityId.substring(0, 8) }}…</code>
              </div>
            </div>
          </template>
        </Column>
        <Column header="Action" style="width: 170px">
          <template #body="{ data }">
            <span class="pill" :class="actionPill(data.action)">
              <i :class="['pi', actionIcon(data.action)]" style="font-size:9px" /> {{ actionLabel(data.action) }}
            </span>
          </template>
        </Column>
        <Column field="description" header="Description">
          <template #body="{ data }"><span style="color:#94a3b8;font-size:0.82rem">{{ data.description }}</span></template>
        </Column>
        <template #empty>
          <div class="empty-state">
            <i class="pi pi-inbox" />
            <p>No audit events found</p>
          </div>
        </template>
      </DataTable>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { auditLogApi } from '@/api/auditLogs'
import type { AuditLogResponse, AuditAction } from '@/types'
import PageHeader from '@/components/ui/PageHeader.vue'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'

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

function formatDate(d: string) { return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) }
function formatTime(d: string) { return new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) }

function initials(email: string) { return (email || '?').substring(0, 2).toUpperCase() }

const ENTITY_ICONS: Record<string, string> = {
  ADMIN_USER: 'pi-user', MERCHANT: 'pi-building', PROVIDER: 'pi-server',
  PSP_TERMINAL: 'pi-tablet', SHOP: 'pi-shop', CONNECTOR: 'pi-link',
  CHECKOUT_OPTION: 'pi-credit-card', API_KEY: 'pi-key',
}
function entityIcon(t: string) { return ENTITY_ICONS[t] ?? 'pi-box' }
function entityLabel(t: string) { return t.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) }

function actionLabel(a: string) { return a.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) }

const ACTION_PILL: Record<string, string> = {
  LOGIN: 'p-blue', LOGOUT: 'p-slate', CREATE: 'p-green', UPDATE: 'p-blue',
  STATUS_CHANGED: 'p-amber', SIGNING_KEY_REGENERATED: 'p-amber',
  FILTERS_UPDATED: 'p-purple', ADDITIONAL_FIELDS_UPDATED: 'p-purple',
}
function actionPill(a: AuditAction) { return ACTION_PILL[a] ?? 'p-slate' }

const ACTION_ICONS: Record<string, string> = {
  LOGIN: 'pi-sign-in', LOGOUT: 'pi-sign-out', CREATE: 'pi-plus-circle', UPDATE: 'pi-pencil',
  STATUS_CHANGED: 'pi-sync', SIGNING_KEY_REGENERATED: 'pi-refresh',
  FILTERS_UPDATED: 'pi-filter', ADDITIONAL_FIELDS_UPDATED: 'pi-list',
}
function actionIcon(a: AuditAction) { return ACTION_ICONS[a] ?? 'pi-circle' }

onMounted(() => load())
</script>

<style scoped>
.ph-btn {
  display: inline-flex; align-items: center; gap: 7px; height: 38px; padding: 0 15px;
  border-radius: 9px; font-size: 12.5px; font-weight: 600; cursor: pointer;
  background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: #cbd5e1;
  transition: background 0.15s, border-color 0.15s;
}
.ph-btn:hover { background: rgba(255,255,255,0.09); border-color: rgba(255,255,255,0.18); }
.ph-btn i.spin { animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.actor-avatar {
  width: 30px; height: 30px; border-radius: 8px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  font-size: 11px; font-weight: 700; color: #fff;
  background: linear-gradient(135deg, #3b82f6, #6366f1);
}
.entity-ic {
  width: 30px; height: 30px; border-radius: 8px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center; font-size: 13px;
  color: #94a3b8; background: rgba(255,255,255,0.05);
}
.empty-state { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 50px 0; color: #475569; }
.empty-state i { font-size: 30px; }
.empty-state p { font-size: 13px; }
</style>
