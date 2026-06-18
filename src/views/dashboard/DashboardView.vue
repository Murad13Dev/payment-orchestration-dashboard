<template>
  <div class="dash">
    <!-- Toolbar -->
    <DashboardToolbar
      @refresh="onRefresh"
      @customize="store.enterCustomize()"
      @add="catalogOpen = true"
      @templates="templatesOpen = true"
      @reset="onReset"
      @cancel="store.cancelCustomize()"
      @save="onSave"
    />

    <!-- Customize hint banner -->
    <Transition name="banner">
      <div v-if="store.customizeMode" class="cust-banner">
        <i class="pi pi-arrows-alt" />
        <span class="cust-text">
          <strong>Customize mode.</strong>
          <span class="hide-sm"> Drag widgets by their handle, resize from the bottom-right corner, add or remove widgets, then Save.</span>
        </span>
        <span v-if="isMobile" class="cust-mobile-note">Drag &amp; resize are available on larger screens.</span>
      </div>
    </Transition>

    <!-- Loading skeleton for the very first paint -->
    <div v-if="store.layoutLoading" class="boot-grid">
      <div v-for="n in 8" :key="n" class="boot-card" :style="{ height: n <= 4 ? '116px' : '260px', gridColumn: n <= 4 ? 'span 3' : 'span 6' }" />
    </div>

    <!-- Empty board -->
    <div v-else-if="store.visibleWidgets.length === 0" class="board-empty">
      <i class="pi pi-th-large" />
      <h3>Your dashboard is empty</h3>
      <p>Add widgets from the catalog or apply a template to get started.</p>
      <div class="board-empty-actions">
        <button class="be-btn primary" @click="store.customizeMode ? (catalogOpen = true) : startAndAdd()"><i class="pi pi-plus" /> Add Widget</button>
        <button class="be-btn" @click="templatesOpen = true"><i class="pi pi-clone" /> Apply Template</button>
        <button class="be-btn ghost" @click="store.resetToDefault()"><i class="pi pi-replay" /> Restore Default</button>
      </div>
    </div>

    <!-- The grid -->
    <DashboardGrid
      v-else
      :key="store.structureNonce"
      :editable="editable"
      @settings="settingsInstance = $event"
    />

    <!-- Overlays -->
    <WidgetCatalogDrawer v-model="catalogOpen" />
    <DashboardTemplateSelector v-model="templatesOpen" />
    <WidgetSettingsDialog :instance="settingsInstance" @close="settingsInstance = null" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useConfirm } from 'primevue/useconfirm'
import { useDashboardStore, type WidgetInstance } from '@/stores/dashboard'
import DashboardToolbar from '@/components/dashboard/DashboardToolbar.vue'
import DashboardGrid from '@/components/dashboard/DashboardGrid.vue'
import WidgetCatalogDrawer from '@/components/dashboard/WidgetCatalogDrawer.vue'
import DashboardTemplateSelector from '@/components/dashboard/DashboardTemplateSelector.vue'
import WidgetSettingsDialog from '@/components/dashboard/WidgetSettingsDialog.vue'

const store = useDashboardStore()
const toast = useToast()
const confirm = useConfirm()

const catalogOpen = ref(false)
const templatesOpen = ref(false)
const settingsInstance = ref<WidgetInstance | null>(null)

// Drag/resize is desktop-only; on phones the grid is a single responsive column.
const isMobile = ref(false)
const editable = computed(() => store.customizeMode && !isMobile.value)

// Editing is enabled at ≥1024px, where the responsive grid keeps all 12 columns so
// authored positions map 1:1. Below that the board is read-only and stacks responsively.
function checkMobile() { isMobile.value = window.innerWidth < 1024 }

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
  store.init()
})
onUnmounted(() => window.removeEventListener('resize', checkMobile))

function startAndAdd() { store.enterCustomize(); catalogOpen.value = true }

async function onRefresh() {
  await store.refresh()
  toast.add({ severity: 'success', summary: 'Refreshed', detail: 'Dashboard data updated.', life: 1800 })
}

async function onSave() {
  const ok = await store.save()
  toast.add(ok
    ? { severity: 'success', summary: 'Layout saved', detail: 'Your dashboard layout has been saved to your profile.', life: 2600 }
    : { severity: 'error', summary: 'Save failed', detail: 'Could not save your layout. Please try again.', life: 3000 })
}

function onReset() {
  confirm.require({
    header: 'Reset to default layout?',
    message: 'This replaces your current layout with the system default. This cannot be undone.',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Reset',
    rejectLabel: 'Cancel',
    acceptClass: 'p-button-danger',
    accept: async () => {
      await store.resetToDefault()
      toast.add({ severity: 'info', summary: 'Layout reset', detail: 'Restored the default dashboard layout.', life: 2400 })
    },
  })
}
</script>

<style scoped>
.dash { display: flex; flex-direction: column; gap: 18px; padding-bottom: 40px; }

/* Customize banner */
.cust-banner {
  display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
  padding: 12px 16px; border-radius: 13px;
  background: linear-gradient(90deg, rgba(99,102,241,0.12), rgba(59,130,246,0.06));
  border: 1px solid rgba(99,102,241,0.3);
}
.cust-banner > i { color: #a5b4fc; font-size: 15px; }
.cust-text { font-size: 13px; color: #c7d2fe; }
.cust-text strong { color: #e0e7ff; font-weight: 700; }
.cust-mobile-note { margin-left: auto; font-size: 11px; color: #fbbf24; font-weight: 600; }

/* Boot skeleton */
.boot-grid { display: grid; grid-template-columns: repeat(12, 1fr); gap: 16px; }
.boot-card { border-radius: 16px; background: linear-gradient(90deg, rgba(255,255,255,0.03) 25%, rgba(255,255,255,0.06) 50%, rgba(255,255,255,0.03) 75%); background-size: 200% 100%; animation: shimmer 1.4s infinite; }
@keyframes shimmer { 0% { background-position: 200% 0 } 100% { background-position: -200% 0 } }

/* Empty board */
.board-empty { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 70px 20px; }
.board-empty > i { font-size: 40px; color: #334155; margin-bottom: 16px; }
.board-empty h3 { font-size: 18px; font-weight: 700; color: #cbd5e1; }
.board-empty p { font-size: 13px; color: #64748b; margin-top: 6px; max-width: 360px; }
.board-empty-actions { display: flex; gap: 10px; margin-top: 22px; flex-wrap: wrap; justify-content: center; }
.be-btn { display: inline-flex; align-items: center; gap: 7px; height: 38px; padding: 0 16px; border-radius: 9px; font-size: 13px; font-weight: 600; cursor: pointer; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.12); color: #cbd5e1; }
.be-btn:hover { background: rgba(255,255,255,0.09); }
.be-btn.primary { background: linear-gradient(135deg, #3b82f6, #6366f1); border-color: transparent; color: #fff; }
.be-btn.ghost { background: transparent; }

.banner-enter-active, .banner-leave-active { transition: opacity 0.2s, transform 0.2s; }
.banner-enter-from, .banner-leave-to { opacity: 0; transform: translateY(-6px); }

@media (max-width: 720px) { .hide-sm { display: none; } }
</style>
