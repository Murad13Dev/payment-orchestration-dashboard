<template>
  <div>
    <!-- ── Header ──────────────────────────────────────────────────────────── -->
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold" style="color:#f1f5f9">Admin Users</h1>
        <p class="text-sm mt-0.5" style="color:#64748b">{{ total }} user(s) · role-based access control</p>
      </div>
      <Button v-if="can('ADMIN_USER_MANAGE')" label="New User" icon="pi pi-plus" @click="openCreate" />
    </div>

    <!-- ── Table ───────────────────────────────────────────────────────────── -->
    <div class="overflow-hidden" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:14px">
      <DataTable :value="items" :loading="loading" :rows="pageSize" :total-records="total"
                 lazy paginator @page="e => load(e.page)">

        <Column header="User" style="min-width:220px">
          <template #body="{ data }">
            <div class="flex items-center gap-3">
              <div class="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                   :style="{ background: roleColor(data.role) }">
                {{ data.fullName.charAt(0).toUpperCase() }}
              </div>
              <div>
                <p class="font-semibold text-sm leading-tight" style="color:#f1f5f9">{{ data.fullName }}</p>
                <p class="text-xs" style="color:#475569">{{ data.email }}</p>
              </div>
            </div>
          </template>
        </Column>

        <Column header="Role" style="width:180px">
          <template #body="{ data }">
            <Select v-if="can('ADMIN_USER_MANAGE')"
                    :model-value="data.role" :options="roleOptions"
                    option-label="label" option-value="value"
                    size="small" class="w-40 text-xs"
                    @change="e => changeRole(data, e.value)" />
            <Tag v-else :value="roleLabel(data.role)" :severity="roleSeverity(data.role)" />
          </template>
        </Column>

        <Column header="Permissions" style="width:140px">
          <template #body="{ data }">
            <button class="flex items-center gap-1.5 text-xs hover:text-blue-400 transition-colors" style="color:#64748b"
                    @click="openPermissions(data)">
              <i class="pi pi-shield text-[11px]" />
              <span>{{ data.permissions?.length ?? 0 }} granted</span>
              <i v-if="data.customPermissions?.length" class="pi pi-plus-circle text-[10px] text-blue-500" />
            </button>
          </template>
        </Column>

        <Column header="Status" style="width:100px">
          <template #body="{ data }">
            <Tag :value="data.status" :severity="data.status === 'ACTIVE' ? 'success' : 'danger'" />
          </template>
        </Column>

        <Column header="2FA" style="width:60px">
          <template #body="{ data }">
            <i :class="['pi text-base', data.totpEnabled ? 'pi-shield text-emerald-500' : 'pi-times-circle text-slate-200']" />
          </template>
        </Column>

        <Column header="Last Login" style="width:150px">
          <template #body="{ data }">
            <span class="text-xs" style="color:#475569">{{ data.lastLoginAt ? fmtDate(data.lastLoginAt) : '—' }}</span>
          </template>
        </Column>

        <Column v-if="can('ADMIN_USER_MANAGE')" header="" style="width:110px">
          <template #body="{ data }">
            <div class="flex items-center gap-1">
              <Button v-if="data.status === 'ACTIVE'" icon="pi pi-ban" severity="danger"
                      text rounded size="small" v-tooltip="'Disable'"
                      :loading="actionId === data.id + ':disable'"
                      @click="confirmDisable(data)" />
              <Button v-else icon="pi pi-check-circle" severity="success"
                      text rounded size="small" v-tooltip="'Enable'"
                      :loading="actionId === data.id + ':enable'"
                      @click="doEnable(data)" />
              <Button icon="pi pi-ellipsis-v" text rounded size="small" v-tooltip="'More'"
                      @click="e => { activeUser = data; menu.toggle(e) }" />
              <Button icon="pi pi-trash" severity="danger" text rounded size="small" v-tooltip="'Delete'"
                      @click="confirmDelete(data)" />
            </div>
          </template>
        </Column>

        <template #empty>
          <div class="text-center py-12" style="color:#475569">No admin users found</div>
        </template>
      </DataTable>
    </div>

    <!-- ── Context menu ───────────────────────────────────────────────────── -->
    <Menu ref="menu" :model="menuItems" :popup="true" />

    <!-- ── Create user ────────────────────────────────────────────────────── -->
    <Dialog v-model:visible="showCreate" header="New User" :modal="true" :style="{ width: '440px' }">
      <form class="pt-2 flex flex-col gap-4" @submit.prevent="doCreate">
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Full Name *</label>
          <InputText v-model="createForm.fullName" required placeholder="Jane Smith" />
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Email *</label>
          <InputText v-model="createForm.email" type="email" required placeholder="jane@company.com" />
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">Role *</label>
          <Select v-model="createForm.role" :options="roleOptions" option-label="label" option-value="value"
                  required placeholder="Select role" />
        </div>
        <div v-if="createForm.role" class="rounded-xl p-3 text-xs space-y-1" style="background:rgba(59,130,246,0.1);border:1px solid rgba(59,130,246,0.2);color:#93c5fd">
          <p class="font-semibold">{{ roleLabel(createForm.role) }} — default permissions:</p>
          <div class="flex flex-wrap gap-1 mt-1">
            <span v-for="p in roleDefaultPermissions(createForm.role)" :key="p"
                  class="px-1.5 py-0.5 rounded text-[10px] font-mono" style="background:rgba(59,130,246,0.2);color:#93c5fd">{{ p }}</span>
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <Button label="Cancel" severity="secondary" text @click="showCreate = false" />
          <Button label="Create User" type="submit" :loading="saving" />
        </div>
      </form>
    </Dialog>

    <!-- ── Temp password (shown once) ─────────────────────────────────────── -->
    <Dialog v-model:visible="showTempPass" header="User Created" :modal="true"
            :closable="false" :style="{ width: '480px' }">
      <div class="flex flex-col gap-4 pt-2">
        <Message severity="warn" :closable="false">
          <strong>Save this password</strong> — it will not be shown again.
        </Message>
        <div>
          <label class="text-sm font-medium block mb-1" style="color:#cbd5e1">
            Temporary password for <strong>{{ createdUser?.email }}</strong>
          </label>
          <div class="flex gap-2">
            <InputText :model-value="createdUser?.temporaryPassword" readonly class="flex-1 font-mono text-sm" />
            <Button icon="pi pi-copy" v-tooltip="'Copy'" @click="copyPassword" />
          </div>
        </div>
        <div class="flex justify-end">
          <Button label="I've saved it" @click="showTempPass = false" />
        </div>
      </div>
    </Dialog>

    <!-- ── Reset password ─────────────────────────────────────────────────── -->
    <Dialog v-model:visible="showResetPass" header="Reset Password" :modal="true" :style="{ width: '400px' }">
      <form class="pt-2 flex flex-col gap-4" @submit.prevent="doResetPassword">
        <p class="text-sm" style="color:#94a3b8">Set a new password for <strong>{{ activeUser?.email }}</strong>.</p>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-700">New Password *</label>
          <Password v-model="newPassword" :feedback="false" required toggle-mask class="w-full"
                    input-class="w-full" :min-length="8" />
        </div>
        <div class="flex justify-end gap-2">
          <Button label="Cancel" severity="secondary" text @click="showResetPass = false" />
          <Button label="Reset Password" type="submit" :loading="saving" />
        </div>
      </form>
    </Dialog>

    <!-- ── Permissions dialog ─────────────────────────────────────────────── -->
    <Dialog v-model:visible="showPermissions"
            :header="permUser ? `Permissions — ${permUser.fullName}` : 'Permissions'"
            :modal="true" :style="{ width: '600px' }">
      <div v-if="permUser" class="pt-2">

        <!-- Role badge -->
        <div class="flex items-center gap-2 mb-4 p-3 rounded-xl" style="background:rgba(255,255,255,0.05)">
          <div class="w-6 h-6 rounded flex items-center justify-center text-white text-xs font-bold"
               :style="{ background: roleColor(permUser.role) }">
            {{ permUser.fullName.charAt(0) }}
          </div>
          <span class="text-sm font-semibold" style="color:#cbd5e1">{{ permUser.email }}</span>
          <Tag :value="roleLabel(permUser.role)" :severity="roleSeverity(permUser.role)" class="ml-auto" />
        </div>

        <!-- Permission groups -->
        <div class="space-y-4 max-h-[440px] overflow-auto pr-1">
          <div v-for="group in permissionGroups" :key="group.label">
            <p class="text-xs font-bold uppercase tracking-wider mb-2" style="color:#475569">{{ group.label }}</p>
            <div class="grid grid-cols-2 gap-1.5">
              <div v-for="perm in group.perms" :key="perm"
                   class="flex items-center gap-2 p-2 rounded-lg border transition-all"
                   :style="isPermActive(perm)
                     ? isCustomPerm(perm) ? 'border-color:rgba(59,130,246,0.3);background:rgba(59,130,246,0.1)' : 'border-color:rgba(16,185,129,0.3);background:rgba(16,185,129,0.1)'
                     : 'border-color:rgba(255,255,255,0.06);background:rgba(255,255,255,0.02);opacity:0.7'">
                <Checkbox v-model="permSelections[perm]" :binary="true"
                          :disabled="isRolePerm(perm) || !can('ADMIN_USER_MANAGE')" />
                <div class="min-w-0">
                  <p class="text-xs font-mono truncate" style="color:#cbd5e1">{{ perm }}</p>
                  <p v-if="isRolePerm(perm)" class="text-[10px] text-emerald-400">from role</p>
                  <p v-else-if="isCustomPerm(perm)" class="text-[10px] text-blue-400">custom</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="flex items-center justify-between pt-4 mt-3" style="border-top:1px solid rgba(255,255,255,0.07)">
          <p class="text-xs" style="color:#475569">
            {{ permUser.permissions?.length ?? 0 }} total ·
            <span class="text-blue-400">{{ Object.values(permSelections).filter(Boolean).length - rolePerms.size }} custom</span>
          </p>
          <div class="flex gap-2">
            <Button label="Cancel" severity="secondary" text @click="showPermissions = false" />
            <Button v-if="can('ADMIN_USER_MANAGE')" label="Save Permissions" :loading="savingPerms"
                    @click="savePermissions" />
          </div>
        </div>
      </div>
    </Dialog>

  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast }      from 'primevue/usetoast'
import { useConfirm }    from 'primevue/useconfirm'
import { usePermission } from '@/composables/usePermission'
import { adminUsersApi } from '@/api/adminUsers'
import type { AdminUserResponse, AdminRole, Permission } from '@/types'

import DataTable  from 'primevue/datatable'
import Column     from 'primevue/column'
import Button     from 'primevue/button'
import InputText  from 'primevue/inputtext'
import Password   from 'primevue/password'
import Select     from 'primevue/select'
import Dialog     from 'primevue/dialog'
import Tag        from 'primevue/tag'
import Message    from 'primevue/message'
import Menu       from 'primevue/menu'
import Checkbox   from 'primevue/checkbox'

const toast   = useToast()
const confirm = useConfirm()
const { can } = usePermission()

// ── List ──────────────────────────────────────────────────────────────────────

const items    = ref<AdminUserResponse[]>([])
const total    = ref(0)
const loading  = ref(false)
const page     = ref(0)
const pageSize = ref(20)
const actionId = ref('')

async function load(p = page.value) {
  page.value = p; loading.value = true
  try {
    const { data } = await adminUsersApi.list({ page: p, size: pageSize.value })
    items.value = data.data.content
    total.value = data.data.totalElements
  } catch {
    toast.add({ severity: 'error', summary: 'Error loading users', life: 3000 })
  } finally { loading.value = false }
}

onMounted(() => load())

// ── Create ────────────────────────────────────────────────────────────────────

const showCreate   = ref(false)
const saving       = ref(false)
const createForm   = reactive({ email: '', fullName: '', role: '' as AdminRole })
const createdUser  = ref<AdminUserResponse | null>(null)
const showTempPass = ref(false)

function openCreate() {
  Object.assign(createForm, { email: '', fullName: '', role: '' as AdminRole })
  showCreate.value = true
}

async function doCreate() {
  if (!createForm.email || !createForm.fullName || !createForm.role) return
  saving.value = true
  try {
    const { data } = await adminUsersApi.create({ email: createForm.email, fullName: createForm.fullName, role: createForm.role })
    createdUser.value  = data.data
    showCreate.value   = false
    showTempPass.value = true
    await load()
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e.response?.data?.message ?? 'Create failed', life: 4000 })
  } finally { saving.value = false }
}

async function copyPassword() {
  if (createdUser.value?.temporaryPassword) {
    await navigator.clipboard.writeText(createdUser.value.temporaryPassword)
    toast.add({ severity: 'success', summary: 'Copied', life: 2000 })
  }
}

// ── Context menu ──────────────────────────────────────────────────────────────

const menu       = ref()
const activeUser = ref<AdminUserResponse | null>(null)

const menuItems = computed(() => [
  { label: 'Reset 2FA',      icon: 'pi pi-shield', command: () => confirmReset2fa(activeUser.value!) },
  { label: 'Reset Password', icon: 'pi pi-key',    command: () => { showResetPass.value = true } }
])

// ── Disable / Enable / Delete ─────────────────────────────────────────────────

function confirmDisable(user: AdminUserResponse) {
  confirm.require({
    message: `Disable ${user.email}?`,
    header: 'Disable User', icon: 'pi pi-ban',
    acceptSeverity: 'danger', acceptLabel: 'Disable',
    accept: () => doDisable(user)
  })
}

async function doDisable(user: AdminUserResponse) {
  actionId.value = user.id + ':disable'
  try {
    await adminUsersApi.disable(user.id); await load()
    toast.add({ severity: 'success', summary: 'User disabled', life: 2000 })
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e.response?.data?.message ?? 'Error', life: 4000 })
  } finally { actionId.value = '' }
}

async function doEnable(user: AdminUserResponse) {
  actionId.value = user.id + ':enable'
  try {
    await adminUsersApi.enable(user.id); await load()
    toast.add({ severity: 'success', summary: 'User enabled', life: 2000 })
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e.response?.data?.message ?? 'Error', life: 4000 })
  } finally { actionId.value = '' }
}

function confirmDelete(user: AdminUserResponse) {
  confirm.require({
    message: `Permanently delete ${user.email}? This cannot be undone.`,
    header: 'Delete User', icon: 'pi pi-trash',
    acceptSeverity: 'danger', acceptLabel: 'Delete',
    accept: async () => {
      try {
        await adminUsersApi.delete(user.id); await load()
        toast.add({ severity: 'success', summary: 'User deleted', life: 2000 })
      } catch (e: any) {
        toast.add({ severity: 'error', summary: e.response?.data?.message ?? 'Delete failed', life: 4000 })
      }
    }
  })
}

// ── Role change ───────────────────────────────────────────────────────────────

async function changeRole(user: AdminUserResponse, role: AdminRole) {
  if (role === user.role) return
  confirm.require({
    message: `Change ${user.email} role to ${roleLabel(role)}?`,
    header: 'Change Role', icon: 'pi pi-user-edit',
    acceptLabel: 'Change',
    accept: async () => {
      try {
        await adminUsersApi.updateRole(user.id, role); await load()
        toast.add({ severity: 'success', summary: `Role → ${roleLabel(role)}`, life: 2000 })
      } catch (e: any) {
        toast.add({ severity: 'error', summary: e.response?.data?.message ?? 'Error', life: 4000 })
      }
    }
  })
}

// ── Reset 2FA / password ──────────────────────────────────────────────────────

function confirmReset2fa(user: AdminUserResponse) {
  confirm.require({
    message: `Reset 2FA for ${user.email}?`,
    header: 'Reset 2FA', icon: 'pi pi-shield',
    acceptSeverity: 'warn', acceptLabel: 'Reset',
    accept: async () => {
      try {
        await adminUsersApi.resetTwoFa(user.id); await load()
        toast.add({ severity: 'success', summary: '2FA reset', life: 2000 })
      } catch (e: any) {
        toast.add({ severity: 'error', summary: e.response?.data?.message ?? 'Error', life: 4000 })
      }
    }
  })
}

const showResetPass = ref(false)
const newPassword   = ref('')

async function doResetPassword() {
  if (!activeUser.value || newPassword.value.length < 8) return
  saving.value = true
  try {
    await adminUsersApi.resetPassword(activeUser.value.id, newPassword.value)
    showResetPass.value = false; newPassword.value = ''
    toast.add({ severity: 'success', summary: 'Password reset', life: 2000 })
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e.response?.data?.message ?? 'Error', life: 4000 })
  } finally { saving.value = false }
}

// ── Permissions ───────────────────────────────────────────────────────────────

const showPermissions = ref(false)
const savingPerms     = ref(false)
const permUser        = ref<AdminUserResponse | null>(null)
const permSelections  = reactive<Record<string, boolean>>({})
const rolePerms       = ref<Set<string>>(new Set())

const permissionGroups = [
  { label: 'Merchants & Providers', perms: ['MERCHANT_VIEW','MERCHANT_CREATE','MERCHANT_UPDATE','PROVIDER_VIEW','PROVIDER_CREATE','PROVIDER_UPDATE'] },
  { label: 'Payments',              perms: ['PAYMENT_VIEW','PAYMENT_REFUND','PAYMENT_MANAGE'] },
  { label: 'Finance',               perms: ['SETTLEMENT_VIEW','SETTLEMENT_CONFIRM','SETTLEMENT_EXPORT','COMPLIANCE_VIEW'] },
  { label: 'Risk & Disputes',       perms: ['RISK_RULE_VIEW','RISK_RULE_UPDATE','DISPUTE_VIEW','DISPUTE_UPDATE'] },
  { label: 'System',                perms: ['REPORT_VIEW','AUDIT_VIEW','ADMIN_USER_MANAGE'] },
]

function openPermissions(user: AdminUserResponse) {
  permUser.value = user
  rolePerms.value = new Set(roleDefaultPermissions(user.role))
  // Init selections: role perms always true, custom perms also true
  const allPerms = permissionGroups.flatMap(g => g.perms)
  for (const p of allPerms) {
    permSelections[p] = (user.permissions ?? []).includes(p as Permission)
  }
  showPermissions.value = true
}

function isRolePerm(p: string)   { return rolePerms.value.has(p) }
function isCustomPerm(p: string) { return !isRolePerm(p) && permSelections[p] }
function isPermActive(p: string) { return permSelections[p] }

async function savePermissions() {
  if (!permUser.value) return
  savingPerms.value = true
  try {
    const custom = (Object.entries(permSelections)
      .filter(([p, checked]) => checked && !isRolePerm(p))
      .map(([p]) => p)) as Permission[]
    const { data } = await adminUsersApi.updatePermissions(permUser.value.id, custom)
    // Update in list
    const idx = items.value.findIndex(u => u.id === permUser.value!.id)
    if (idx !== -1) items.value[idx] = data.data
    permUser.value = data.data
    toast.add({ severity: 'success', summary: 'Permissions saved', life: 2000 })
    showPermissions.value = false
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e.response?.data?.message ?? 'Error', life: 4000 })
  } finally { savingPerms.value = false }
}

// ── Role helpers ──────────────────────────────────────────────────────────────

const ROLE_PERMISSIONS: Record<string, string[]> = {
  SUPER_ADMIN:      ['MERCHANT_VIEW','MERCHANT_CREATE','MERCHANT_UPDATE','PROVIDER_VIEW','PROVIDER_CREATE','PROVIDER_UPDATE','PAYMENT_VIEW','PAYMENT_REFUND','PAYMENT_MANAGE','SETTLEMENT_VIEW','SETTLEMENT_CONFIRM','SETTLEMENT_EXPORT','RISK_RULE_VIEW','RISK_RULE_UPDATE','DISPUTE_VIEW','DISPUTE_UPDATE','REPORT_VIEW','AUDIT_VIEW','COMPLIANCE_VIEW','ADMIN_USER_MANAGE'],
  OPERATIONS_ADMIN: ['MERCHANT_VIEW','MERCHANT_CREATE','MERCHANT_UPDATE','PROVIDER_VIEW','PROVIDER_CREATE','PROVIDER_UPDATE','PAYMENT_VIEW','PAYMENT_MANAGE','DISPUTE_VIEW','DISPUTE_UPDATE','RISK_RULE_VIEW','REPORT_VIEW','AUDIT_VIEW'],
  FINANCE_ADMIN:    ['PAYMENT_VIEW','SETTLEMENT_VIEW','SETTLEMENT_CONFIRM','SETTLEMENT_EXPORT','REPORT_VIEW','AUDIT_VIEW','COMPLIANCE_VIEW'],
  SUPPORT_ADMIN:    ['MERCHANT_VIEW','PAYMENT_VIEW','PAYMENT_REFUND','DISPUTE_VIEW','AUDIT_VIEW'],
  RISK_ADMIN:       ['PAYMENT_VIEW','RISK_RULE_VIEW','RISK_RULE_UPDATE','DISPUTE_VIEW','AUDIT_VIEW'],
  READ_ONLY_ADMIN:  ['MERCHANT_VIEW','PROVIDER_VIEW','PAYMENT_VIEW','SETTLEMENT_VIEW','RISK_RULE_VIEW','DISPUTE_VIEW','REPORT_VIEW','AUDIT_VIEW'],
}

function roleDefaultPermissions(role: string): string[] {
  return ROLE_PERMISSIONS[role] ?? []
}

const roleOptions = [
  { label: 'Super Admin',  value: 'SUPER_ADMIN',      desc: 'Full access including user management' },
  { label: 'Operations',   value: 'OPERATIONS_ADMIN', desc: 'Manage merchants, providers, payments' },
  { label: 'Finance',      value: 'FINANCE_ADMIN',    desc: 'Settlements, reconciliation, reports' },
  { label: 'Support',      value: 'SUPPORT_ADMIN',    desc: 'View payments and process refunds' },
  { label: 'Risk',         value: 'RISK_ADMIN',       desc: 'Manage risk rules and disputes' },
  { label: 'Read Only',    value: 'READ_ONLY_ADMIN',  desc: 'Read-only access to all sections' },
]

function roleLabel(role: string) { return roleOptions.find(r => r.value === role)?.label ?? role }

function roleColor(role: string): string {
  const m: Record<string, string> = {
    SUPER_ADMIN: '#dc2626', OPERATIONS_ADMIN: '#2563eb', FINANCE_ADMIN: '#059669',
    SUPPORT_ADMIN: '#7c3aed', RISK_ADMIN: '#d97706', READ_ONLY_ADMIN: '#64748b'
  }
  return m[role] ?? '#64748b'
}

function roleSeverity(role: string) {
  const m: Record<string, string> = {
    SUPER_ADMIN: 'danger', OPERATIONS_ADMIN: 'info', FINANCE_ADMIN: 'success',
    SUPPORT_ADMIN: 'secondary', RISK_ADMIN: 'warn', READ_ONLY_ADMIN: 'secondary'
  }
  return m[role] ?? 'secondary'
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}
</script>
