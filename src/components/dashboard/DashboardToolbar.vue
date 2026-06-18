<template>
  <div class="toolbar">
    <!-- Title -->
    <div class="tb-title-block">
      <h1 class="tb-title">Platform Dashboard</h1>
      <p class="tb-sub">
        <i class="pi pi-th-large" style="font-size:10px" />
        {{ templateName }}
        <span v-if="store.dirty && store.customizeMode" class="tb-dirty">• Unsaved changes</span>
      </p>
    </div>

    <!-- Controls -->
    <div class="tb-controls">
      <!-- Normal-mode filters -->
      <template v-if="!store.customizeMode">
        <DateRangePicker :from="store.filters.from" :to="store.filters.to" @apply="onDateRange" />

        <button class="tb-icon-btn" :class="{ spinning: store.summaryLoading }" v-tooltip.bottom="'Refresh'" @click="$emit('refresh')">
          <i class="pi pi-refresh" />
        </button>

        <button class="tb-btn tb-btn-primary" @click="$emit('customize')">
          <i class="pi pi-pencil" /> <span class="tb-btn-label">Customize</span>
        </button>
      </template>

      <!-- Customize-mode actions -->
      <template v-else>
        <button class="tb-btn" @click="$emit('add')"><i class="pi pi-plus" /> <span class="tb-btn-label">Add Widget</span></button>
        <button class="tb-btn" @click="$emit('templates')"><i class="pi pi-clone" /> <span class="tb-btn-label">Templates</span></button>
        <button class="tb-btn tb-btn-ghost" @click="$emit('reset')"><i class="pi pi-replay" /> <span class="tb-btn-label">Reset</span></button>
        <span class="tb-divider" />
        <button class="tb-btn tb-btn-ghost" @click="$emit('cancel')">Cancel</button>
        <button class="tb-btn tb-btn-primary" :disabled="store.saving" @click="$emit('save')">
          <i :class="['pi', store.saving ? 'pi-spinner pi-spin' : 'pi-check']" /> <span class="tb-btn-label">Save Layout</span>
        </button>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useDashboardStore } from '@/stores/dashboard'
import { getTemplate } from '@/views/dashboard/templates'
import DateRangePicker from './DateRangePicker.vue'

const store = useDashboardStore()
defineEmits(['refresh', 'customize', 'add', 'templates', 'reset', 'cancel', 'save'])

const templateName = computed(() => getTemplate(store.template).name)

function onDateRange(from: string, to: string) { store.setDateRange(from, to) }
</script>

<style scoped>
.toolbar { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.tb-title-block { min-width: 0; }
.tb-title { font-size: 24px; font-weight: 800; color: #f1f5f9; letter-spacing: -0.04em; line-height: 1.1; }
.tb-sub { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #64748b; margin-top: 5px; }
.tb-dirty { color: #fbbf24; font-weight: 600; }

.tb-controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

.tb-field { position: relative; display: flex; align-items: center; }
.tb-field-ic { position: absolute; left: 10px; font-size: 11px; color: #64748b; pointer-events: none; }
.tb-select {
  appearance: none; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
  color: #cbd5e1; font-size: 12.5px; font-weight: 500; border-radius: 9px;
  padding: 8px 28px 8px 28px; cursor: pointer; outline: none; transition: border-color 0.15s;
}
.tb-select.compact { padding-right: 24px; }
.tb-select:hover { border-color: rgba(255,255,255,0.2); }
.tb-select:focus { border-color: rgba(99,102,241,0.6); }
.tb-select option { background: #0b1120; color: #cbd5e1; }
.tb-field::after {
  content: ''; position: absolute; right: 11px; width: 6px; height: 6px;
  border-right: 1.5px solid #64748b; border-bottom: 1.5px solid #64748b; transform: rotate(45deg) translateY(-2px);
  pointer-events: none;
}

.tb-icon-btn {
  width: 38px; height: 38px; border-radius: 9px; background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.1); color: #94a3b8; cursor: pointer;
  display: flex; align-items: center; justify-content: center; transition: background 0.15s, color 0.15s;
}
.tb-icon-btn:hover { background: rgba(255,255,255,0.1); color: #e2e8f0; }
.tb-icon-btn.spinning i { animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.tb-btn {
  display: inline-flex; align-items: center; gap: 7px; height: 38px; padding: 0 15px;
  border-radius: 9px; font-size: 12.5px; font-weight: 600; cursor: pointer;
  background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: #cbd5e1;
  transition: background 0.15s, border-color 0.15s, opacity 0.15s; white-space: nowrap;
}
.tb-btn:hover { background: rgba(255,255,255,0.09); border-color: rgba(255,255,255,0.18); }
.tb-btn i { font-size: 12px; }
.tb-btn:disabled { opacity: 0.6; cursor: default; }
.tb-btn-primary { background: linear-gradient(135deg, #3b82f6, #6366f1); border-color: transparent; color: #fff; box-shadow: 0 4px 14px rgba(99,102,241,0.3); }
.tb-btn-primary:hover { background: linear-gradient(135deg, #2563eb, #4f46e5); }
.tb-btn-ghost { background: transparent; }
.tb-divider { width: 1px; height: 24px; background: rgba(255,255,255,0.1); margin: 0 2px; }

@media (max-width: 560px) {
  .tb-btn-label { display: none; }
  .tb-btn { padding: 0 12px; }
}
</style>
