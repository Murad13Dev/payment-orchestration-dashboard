<template>
  <div>
    <!-- ── Header ──────────────────────────────────────────────────────────── -->
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Admin Users</h1>
        <p class="text-slate-500 text-sm mt-0.5">{{ total }} admin account(s)</p>
      </div>
      <Button
        v-if="can('ADMIN_USER_MANAGE')"
        label="Create Admin"
        icon="pi pi-plus"
        @click="openCreate"
      />
    </div>

    <!-- ── Table ───────────────────────────────────────────────────────────── -->
    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <DataTable
        :value="items"
        :loading="loading"
        :rows="pageSize"
        :total-records="total"
        lazy paginator
        @page="e => load(e.page)"
      >

        <Column header="User" style="min-width:220px">
          <template #body="{ data }">
            <div>
              <p class="font-semibold text-slate-800 text-sm">{{ data.fullName }}</p>
              <p class="text-xs text-slate-500">{{ data.email }}</p>
            </div>
          </template>
        </Column>

        <Column header="Role" style="width:160px">
          <template #body="{ data }">
            <Tag :value="roleLabel(data.role)" :severity="roleSeverity(data.role)" />
          </template>
        </Column>

        <Column header="Status" style="width:100px">
          <template #body="{ data }">
            <Tag :value="data.status" :severity="data.status === 'ACTIVE' ? 'success' : 'danger'" />
          </template>
        </Column>

        <Column header="2FA" style="width:70px">
          <template #body="{ data }">
            <i :class="['pi text-base', data.totpEnabled ? 'pi-shield text-green-500' : 'pi-times-circle text-slate-300']" />
          </template>
        </Column>

        <Column header="Last Login" style="width:160px">
          <template #body="{ data }">
            <span class="text-xs text-slate-500">{{ data.lastLoginAt ? fmtDate(data.lastLoginAt) : 'Never' }}</span>
          </template>
        </Column>

        <Column header="Created" style="width:130px">
          <template #body="{ data }">
            <span class="text-xs text-slate-500">{{ fmtDate(data.createdAt) }}</span>
          </template>
        </Column>

        <Column v-if="can('ADMIN_USER_MANAGE')" header="Actions" style="width:200px">
          <template #body="{ data }">
            <div class="flex items-center gap-1">

              <!-- Change role -->
              <Select
                :model-value="data.role"
                :options="roleOptions"
                option-label="label"
                option-value="value"
                size="small"
                class="w-36 text-xs"
                @change="e => changeRole(data, e.value)"
              />

              <!-- Disable / Enable -->
              <Button
                v-if="data.status === 'ACTIVE'"
                icon="pi pi-ban"
                severity="danger"
                text rounded size="small"
                v-tooltip="'Disable'"
                :loading="actionId === data.id + ':disable'"
                @click="confirmDisable(data)"
              />
              <Button
                v-else
                icon="pi pi-check-circle"
                severity="success"
                text rounded size="small"
                v-tooltip="'Enable'"
                :loading="actionId === data.id + ':enable'"
                @click="doEnable(data)"
              />

              <!-- More actions menu -->
              <Button
                icon="pi pi-ellipsis-v"
                text rounded size="small"
                v-tooltip="'More'"
                @click="e => { activeUser = data; menu.toggle(e) }"
              />
            </div>
          </template>
        </Column>

        <template #empty>
          <div class="text-center py-12 text-slate-400">No admin users found</div>
        </template>
      </DataTable>
    </div>

    <!-- ── Context menu (reset 2FA / reset password) ──────────────────────── -->
    <Menu ref="menu" :model="menuItems" :popup="true" />

    <!-- ── Create admin dialog ────────────────────────────────────────────── -->
    <Dialog
      v-model:visible="showCreate"
      header="Create Admin User"
      :modal="true"
      :style="{ width: '420px' }"
    >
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
          <Select
            v-model="createForm.role"
            :options="roleOptions"
            option-label="label"
            option-value="value"
            required
            placeholder="Select role"
          />
        </div>
        <Message v-if="createForm.role" severity="info" :closable="false" class="text-xs">
          {{ roleDescription(createForm.role) }}
        </Message>
        <div class="flex justify-end gap-2 pt-2">
          <Button label="Cancel" severity="secondary" text @click="showCreate = false" />
          <Button label="Create" type="submit" :loading="saving" />
        </div>
      </form>
    </Dialog>

    <!-- ── Temporary password dialog (shown once after create) ────────────── -->
    <Dialog
      v-model:visible="showTempPass"
      header="Admin User Created"
      :modal="true"
      :closable="false"
      :style="{ width: '480px' }"
    >
      <div class="flex flex-col gap-4 pt-2">
        <Message severity="warn" :closable="false">
          <strong>Store this password now</strong> — it will not be shown again.
          Share it with the new admin securely.
        </Message>
        <div>
          <label class="text-sm font-medium text-slate-700 block mb-1">
            Temporary password for <strong>{{ createdUser?.email }}</strong>
          </label>
          <div class="flex gap-2">
            <InputText
              :model-value="createdUser?.temporaryPassword"
              readonly
              class="flex-1 font-mono text-sm"
            />
            <Button icon="pi pi-copy" v-tooltip="'Copy'" @click="copyPassword" />
          </div>
        </div>
        <div class="flex justify-end">
          <Button label="I've saved it" @click="showTempPass = false" />
        </div>
      </div>
    </Dialog>

    <!-- ── Reset password dialog ──────────────────────────────────────────── -->
    <Dialog
      v-model:visible="showResetPass"
      header="Reset Password"
      :modal="true"
      :style="{ width: '400px' }"
    >
      <form class="pt-2 flex flex-col gap-4" @submit.prevent="doResetPassword">
        <p class="text-sm text-slate-600">
          Set a new password for <strong>{{ activeUser?.email }}</strong>.
        </p>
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

  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast }         from 'primevue/usetoast'
import { useConfirm }       from 'primevue/useconfirm'
import { usePermission }    from '@/composables/usePermission'
import { adminUsersApi }    from '@/api/adminUsers'
import type { AdminUserResponse, AdminRole } from '@/types'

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

const toast   = useToast()
const confirm = useConfirm()
const { can } = usePermission()

// ── List state ────────────────────────────────────────────────────────────────

const items    = ref<AdminUserResponse[]>([])
const total    = ref(0)
const loading  = ref(false)
const page     = ref(0)
const pageSize = ref(20)
const actionId = ref<string>('')

// ── Context menu ──────────────────────────────────────────────────────────────

const menu       = ref()
const activeUser = ref<AdminUserResponse | null>(null)

const menuItems = computed(() => [
  {
    label: 'Reset 2FA',
    icon:  'pi pi-shield',
    command: () => confirmReset2fa(activeUser.value!)
  },
  {
    label: 'Reset Password',
    icon:  'pi pi-key',
    command: () => { showResetPass.value = true }
  }
])

// ── Create dialog ─────────────────────────────────────────────────────────────

const showCreate  = ref(false)
const saving      = ref(false)
const createForm  = reactive({ email: '', fullName: '', role: '' as AdminRole })
const createdUser = ref<AdminUserResponse | null>(null)
const showTempPass = ref(false)

// ── Reset password dialog ─────────────────────────────────────────────────────

const showResetPass = ref(false)
const newPassword   = ref('')

// ── Role options ──────────────────────────────────────────────────────────────

const roleOptions = [
  { label: 'Super Admin',     value: 'SUPER_ADMIN'      },
  { label: 'Operations',      value: 'OPERATIONS_ADMIN' },
  { label: 'Finance',         value: 'FINANCE_ADMIN'    },
  { label: 'Support',         value: 'SUPPORT_ADMIN'    },
  { label: 'Risk',            value: 'RISK_ADMIN'       },
  { label: 'Read Only',       value: 'READ_ONLY_ADMIN'  }
]

const roleDescriptions: Record<AdminRole, string> = {
  SUPER_ADMIN:      'Full access to all features including admin user management.',
  OPERATIONS_ADMIN: 'Manage merchants, providers, payments, disputes and risk.',
  FINANCE_ADMIN:    'View payments and manage settlements, reconciliation and reports.',
  SUPPORT_ADMIN:    'View payments and merchants, process refunds.',
  RISK_ADMIN:       'Manage risk rules, view payments and disputes.',
  READ_ONLY_ADMIN:  'Read-only access to payments, merchants, settlements and reports.'
}

function roleDescription(role: string) {
  return roleDescriptions[role as AdminRole] ?? ''
}

function roleLabel(role: string) {
  return roleOptions.find(r => r.value === role)?.label ?? role
}

function roleSeverity(role: string) {
  const map: Record<string, string> = {
    SUPER_ADMIN: 'danger', OPERATIONS_ADMIN: 'info', FINANCE_ADMIN: 'success',
    SUPPORT_ADMIN: 'secondary', RISK_ADMIN: 'warn', READ_ONLY_ADMIN: 'secondary'
  }
  return map[role] ?? 'secondary'
}

// ── Load ──────────────────────────────────────────────────────────────────────

async function load(p = page.value) {
  page.value  = p
  loading.value = true
  try {
    const { data } = await adminUsersApi.list({ page: p, size: pageSize.value })
    items.value = data.data.content
    total.value = data.data.totalElements
  } catch {
    toast.add({ severity: 'error', summary: 'Error', detail: 'Failed to load admin users', life: 3000 })
  } finally {
    loading.value = false
  }
}

onMounted(() => load())

// ── Create ────────────────────────────────────────────────────────────────────

function openCreate() {
  Object.assign(createForm, { email: '', fullName: '', role: '' as AdminRole })
  showCreate.value = true
}

async function doCreate() {
  if (!createForm.email || !createForm.fullName || !createForm.role) return
  saving.value = true
  try {
    const { data } = await adminUsersApi.create({
      email: createForm.email, fullName: createForm.fullName, role: createForm.role
    })
    createdUser.value = data.data
    showCreate.value  = false
    showTempPass.value = true
    await load()
    toast.add({ severity: 'success', summary: 'Admin Created', detail: `${createForm.email} created.`, life: 3000 })
  } catch (e: any) {
    toast.add({ severity: 'error', summary: 'Error', detail: e.response?.data?.message ?? 'Create failed', life: 4000 })
  } finally {
    saving.value = false
  }
}

async function copyPassword() {
  if (createdUser.value?.temporaryPassword) {
    await navigator.clipboard.writeText(createdUser.value.temporaryPassword)
    toast.add({ severity: 'success', summary: 'Copied', detail: 'Password copied to clipboard', life: 2000 })
  }
}

// ── Disable / Enable ──────────────────────────────────────────────────────────

function confirmDisable(user: AdminUserResponse) {
  confirm.require({
    message: `Disable ${user.email}? They will not be able to log in.`,
    header:  'Disable Admin',
    icon:    'pi pi-ban',
    acceptSeverity: 'danger',
    acceptLabel: 'Disable',
    accept: () => doDisable(user)
  })
}

async function doDisable(user: AdminUserResponse) {
  actionId.value = user.id + ':disable'
  try {
    await adminUsersApi.disable(user.id)
    await load()
    toast.add({ severity: 'success', summary: 'Disabled', detail: `${user.email} disabled.`, life: 3000 })
  } catch (e: any) {
    toast.add({ severity: 'error', summary: 'Error', detail: e.response?.data?.message ?? 'Disable failed', life: 4000 })
  } finally {
    actionId.value = ''
  }
}

async function doEnable(user: AdminUserResponse) {
  actionId.value = user.id + ':enable'
  try {
    await adminUsersApi.enable(user.id)
    await load()
    toast.add({ severity: 'success', summary: 'Enabled', detail: `${user.email} enabled.`, life: 3000 })
  } catch (e: any) {
    toast.add({ severity: 'error', summary: 'Error', detail: e.response?.data?.message ?? 'Enable failed', life: 4000 })
  } finally {
    actionId.value = ''
  }
}

// ── Change Role ───────────────────────────────────────────────────────────────

async function changeRole(user: AdminUserResponse, role: AdminRole) {
  if (role === user.role) return
  confirm.require({
    message: `Change ${user.email}'s role from ${roleLabel(user.role)} to ${roleLabel(role)}?`,
    header:  'Change Role',
    icon:    'pi pi-user-edit',
    acceptLabel: 'Change',
    accept: async () => {
      try {
        await adminUsersApi.updateRole(user.id, role)
        await load()
        toast.add({ severity: 'success', summary: 'Role Changed', detail: `Role updated to ${roleLabel(role)}`, life: 3000 })
      } catch (e: any) {
        toast.add({ severity: 'error', summary: 'Error', detail: e.response?.data?.message ?? 'Role change failed', life: 4000 })
      }
    }
  })
}

// ── Reset 2FA ─────────────────────────────────────────────────────────────────

function confirmReset2fa(user: AdminUserResponse) {
  confirm.require({
    message: `Reset 2FA for ${user.email}? They will need to re-enroll on next login.`,
    header:  'Reset 2FA',
    icon:    'pi pi-shield',
    acceptSeverity: 'warn',
    acceptLabel: 'Reset 2FA',
    accept: async () => {
      try {
        await adminUsersApi.resetTwoFa(user.id)
        await load()
        toast.add({ severity: 'success', summary: '2FA Reset', detail: `2FA cleared for ${user.email}`, life: 3000 })
      } catch (e: any) {
        toast.add({ severity: 'error', summary: 'Error', detail: e.response?.data?.message ?? '2FA reset failed', life: 4000 })
      }
    }
  })
}

// ── Reset Password ────────────────────────────────────────────────────────────

async function doResetPassword() {
  if (!activeUser.value || !newPassword.value || newPassword.value.length < 8) return
  saving.value = true
  try {
    await adminUsersApi.resetPassword(activeUser.value.id, newPassword.value)
    showResetPass.value = false
    newPassword.value   = ''
    toast.add({ severity: 'success', summary: 'Password Reset', detail: 'Password updated successfully.', life: 3000 })
  } catch (e: any) {
    toast.add({ severity: 'error', summary: 'Error', detail: e.response?.data?.message ?? 'Reset failed', life: 4000 })
  } finally {
    saving.value = false
  }
}

// ── Utils ─────────────────────────────────────────────────────────────────────

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  })
}
</script>
