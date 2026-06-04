<template>
  <div>
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-slate-800">Release Management</h1>
      <p class="text-slate-500 text-sm mt-0.5">Version info, feature flags, and release process checklists</p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">

      <!-- ── Left: Version + Feature Flags ─────────────────────────────── -->
      <div class="space-y-4">

        <!-- Version info -->
        <div class="bg-white rounded-xl border border-slate-200 p-4">
          <h3 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Build Info</h3>
          <div v-if="info" class="space-y-2 text-xs">
            <div v-for="(val, key) in flatInfo" :key="key"
                 class="flex justify-between items-start py-1 border-b border-slate-50 last:border-0">
              <span class="text-slate-400 capitalize">{{ String(key).replace(/([A-Z])/g, ' $1').trim() }}</span>
              <span class="font-mono text-slate-700 text-right break-all max-w-[160px]">{{ val }}</span>
            </div>
          </div>
          <div v-else-if="infoLoading" class="py-4 text-center text-slate-400 text-xs">Loading...</div>
        </div>

        <!-- Feature Flags -->
        <div class="bg-white rounded-xl border border-slate-200 p-4">
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-xs font-bold text-slate-400 uppercase tracking-wider">Feature Flags</h3>
            <Button icon="pi pi-refresh" text rounded size="small" @click="loadFeatures" />
          </div>

          <div v-if="flagsLoading" class="py-4 text-center text-slate-400 text-xs">Loading...</div>

          <div v-else-if="Object.keys(flags).length === 0"
               class="py-4 text-center text-slate-400 text-xs">No feature flags configured</div>

          <div v-else class="space-y-2">
            <div
              v-for="(flag, name) in flags"
              :key="name"
              class="flex items-center justify-between py-1.5 border-b border-slate-50 last:border-0"
            >
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium text-slate-700 truncate">{{ name }}</p>
                <div class="flex items-center gap-2 mt-0.5">
                  <span v-if="flag.overriddenInDb" class="text-xs text-blue-500">DB override</span>
                  <span v-else class="text-xs text-slate-400">config default</span>
                  <span v-if="flag.changedBy" class="text-xs text-slate-400">· {{ flag.changedBy }}</span>
                </div>
              </div>
              <div class="flex items-center gap-2 flex-shrink-0 ml-2">
                <span :class="['text-xs font-semibold', flag.enabled ? 'text-emerald-600' : 'text-slate-400']">
                  {{ flag.enabled ? 'ON' : 'OFF' }}
                </span>
                <InputSwitch
                  v-if="can('ADMIN_USER_MANAGE')"
                  :model-value="flag.enabled"
                  @change="toggleFlag(String(name), !flag.enabled)"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ── Right: Checklists ──────────────────────────────────────────── -->
      <div class="lg:col-span-2">
        <div class="bg-white rounded-xl border border-slate-200">
          <div class="px-4 py-3 border-b border-slate-100">
            <h3 class="font-semibold text-slate-700">Release Checklists</h3>
            <p class="text-xs text-slate-400 mt-0.5">Process checklists for releases — version-controlled, not user-editable</p>
          </div>

          <!-- Checklist list -->
          <div v-if="!selectedChecklist" class="grid grid-cols-2 gap-3 p-4">
            <button
              v-for="cl in checklists"
              :key="cl.id"
              class="bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl p-4 text-left transition-colors"
              @click="selectedChecklist = cl"
            >
              <div class="flex items-center gap-2 mb-2">
                <i :class="['pi text-sm', checklistIcon(cl.id)]" />
                <span class="font-semibold text-slate-700 text-sm">{{ cl.title }}</span>
              </div>
              <p class="text-xs text-slate-500 line-clamp-2">{{ cl.description }}</p>
              <p class="text-xs text-slate-400 mt-1.5">{{ cl.items.length }} items</p>
            </button>
            <div v-if="checklistLoading" class="col-span-2 text-center py-8 text-slate-400 text-sm">
              <i class="pi pi-spin pi-spinner text-xl" />
            </div>
          </div>

          <!-- Checklist detail -->
          <div v-else class="p-4">
            <button
              class="flex items-center gap-1.5 text-sm text-blue-500 hover:text-blue-700 mb-4"
              @click="selectedChecklist = null"
            >
              <i class="pi pi-arrow-left text-xs" /> Back to checklists
            </button>

            <div class="mb-4">
              <h4 class="text-lg font-bold text-slate-800">{{ selectedChecklist.title }}</h4>
              <p class="text-sm text-slate-500 mt-1">{{ selectedChecklist.description }}</p>
            </div>

            <!-- Interactive checklist (local state only — no server) -->
            <div class="space-y-2">
              <label
                v-for="(item, i) in selectedChecklist.items"
                :key="i"
                class="flex items-start gap-3 p-3 rounded-lg border border-slate-100 hover:border-slate-200 cursor-pointer transition-colors"
                :class="checked[selectedChecklist!.id + ':' + i] ? 'bg-emerald-50 border-emerald-200' : 'bg-white'"
              >
                <input
                  type="checkbox"
                  :checked="!!checked[selectedChecklist!.id + ':' + i]"
                  class="mt-0.5 flex-shrink-0 accent-emerald-500"
                  @change="toggleCheck(selectedChecklist!.id + ':' + i)"
                />
                <span :class="[
                  'text-sm leading-relaxed',
                  checked[selectedChecklist!.id + ':' + i] ? 'line-through text-slate-400' : 'text-slate-700'
                ]">{{ item }}</span>
              </label>
            </div>

            <div class="mt-4 flex items-center justify-between">
              <span class="text-sm text-slate-500">
                {{ Object.keys(checked).filter(k => k.startsWith(selectedChecklist!.id + ':') && checked[k]).length }}
                / {{ selectedChecklist.items.length }} completed
              </span>
              <Button
                label="Reset"
                severity="secondary"
                text size="small"
                icon="pi pi-refresh"
                @click="resetChecklist(selectedChecklist!.id)"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive, onMounted } from 'vue'
import { useToast }     from 'primevue/usetoast'
import { usePermission } from '@/composables/usePermission'
import { releaseApi }   from '@/api/release'
import type { FeatureFlagState } from '@/types'

import Button      from 'primevue/button'
import InputSwitch from 'primevue/inputswitch'

const toast   = useToast()
const { can } = usePermission()

// ── Version info ──────────────────────────────────────────────────────────────

const info        = ref<Record<string, unknown> | null>(null)
const infoLoading = ref(false)

const flatInfo = computed(() => {
  if (!info.value) return {}
  const flat: Record<string, string> = {}
  function flatten(obj: Record<string, unknown>, prefix = '') {
    for (const [k, v] of Object.entries(obj)) {
      const key = prefix ? `${prefix}.${k}` : k
      if (v && typeof v === 'object') flatten(v as any, key)
      else flat[key] = String(v)
    }
  }
  flatten(info.value)
  return flat
})

async function loadInfo() {
  infoLoading.value = true
  try {
    const { data } = await releaseApi.info()
    info.value = data.data as Record<string, unknown>
  } catch { /* not critical */ }
  finally { infoLoading.value = false }
}

// ── Feature flags ─────────────────────────────────────────────────────────────

const flags       = ref<Record<string, FeatureFlagState>>({})
const flagsLoading = ref(false)

async function loadFeatures() {
  flagsLoading.value = true
  try {
    const { data } = await releaseApi.features()
    flags.value = data.data as Record<string, FeatureFlagState>
  } catch {
    toast.add({ severity: 'error', summary: 'Error', detail: 'Failed to load feature flags', life: 3000 })
  } finally {
    flagsLoading.value = false
  }
}

async function toggleFlag(name: string, enabled: boolean) {
  try {
    const { data } = await releaseApi.toggleFlag(name, enabled)
    const state = data.data as FeatureFlagState
    flags.value = { ...flags.value, [name]: state }
    toast.add({
      severity: 'success',
      summary: `Flag ${enabled ? 'Enabled' : 'Disabled'}`,
      detail: name,
      life: 2500
    })
  } catch (e: any) {
    toast.add({ severity: 'error', summary: 'Error', detail: e.response?.data?.message ?? 'Toggle failed', life: 4000 })
  }
}

// ── Checklists ────────────────────────────────────────────────────────────────

const checklists       = ref<Array<{ id: string; title: string; description: string; items: string[] }>>([])
const checklistLoading = ref(false)
const selectedChecklist = ref<{ id: string; title: string; description: string; items: string[] } | null>(null)
const checked           = reactive<Record<string, boolean>>({})

async function loadChecklists() {
  checklistLoading.value = true
  try {
    const { data } = await releaseApi.checklists()
    checklists.value = Array.isArray(data.data) ? data.data : Object.values(data.data as any)
  } catch {
    toast.add({ severity: 'error', summary: 'Error', detail: 'Failed to load checklists', life: 3000 })
  } finally {
    checklistLoading.value = false
  }
}

function toggleCheck(key: string) {
  checked[key] = !checked[key]
}

function resetChecklist(id: string) {
  Object.keys(checked).filter(k => k.startsWith(id + ':')).forEach(k => delete checked[k])
}

function checklistIcon(id: string) {
  const icons: Record<string, string> = {
    'pre-release':        'pi-tag text-blue-500',
    'db-migration':       'pi-database text-indigo-500',
    'staging-validation': 'pi-server text-amber-500',
    'production-go-live': 'pi-rocket text-green-600',
    'rollback':           'pi-undo text-red-500',
    'api-change':         'pi-code text-purple-500'
  }
  return icons[id] ?? 'pi-list text-slate-400'
}

onMounted(() => {
  loadInfo()
  loadFeatures()
  loadChecklists()
})
</script>
