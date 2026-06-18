<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="modelValue" class="modal-root" @click.self="close">
        <div class="modal">
          <header class="modal-head">
            <div>
              <h2 class="modal-title">Dashboard Templates</h2>
              <p class="modal-sub">Apply a starting layout, then customize it freely</p>
            </div>
            <button class="modal-close" @click="close"><i class="pi pi-times" /></button>
          </header>

          <div class="tpl-grid">
            <button
              v-for="t in templates"
              :key="t.id"
              class="tpl-card"
              :class="{ active: store.template === t.id }"
              @click="apply(t.id)"
            >
              <span class="tpl-icon"><i :class="['pi', t.icon]" /></span>
              <span class="tpl-name">{{ t.name }}</span>
              <span class="tpl-desc">{{ t.description }}</span>
              <span class="tpl-meta">{{ t.widgets.length }} widgets</span>
              <span v-if="store.template === t.id" class="tpl-current">Current</span>
            </button>
          </div>

          <p class="modal-foot-note"><i class="pi pi-info-circle" /> Applying a template replaces your current arrangement. Save to keep it.</p>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ALL_TEMPLATES } from '@/views/dashboard/templates'
import { useDashboardStore } from '@/stores/dashboard'

defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [v: boolean] }>()

const store = useDashboardStore()
const templates = ALL_TEMPLATES

function apply(id: string) { store.applyTemplate(id); close() }
function close() { emit('update:modelValue', false) }
</script>

<style scoped>
.modal-root { position: fixed; inset: 0; z-index: 100; display: flex; align-items: center; justify-content: center; padding: 20px; background: rgba(2,6,16,0.65); backdrop-filter: blur(3px); }
.modal { width: 760px; max-width: 100%; max-height: 88vh; overflow: auto; background: #0b1120; border: 1px solid rgba(255,255,255,0.09); border-radius: 20px; box-shadow: 0 30px 80px rgba(0,0,0,0.5); }
.modal-head { display: flex; align-items: flex-start; justify-content: space-between; padding: 22px 24px; border-bottom: 1px solid rgba(255,255,255,0.07); }
.modal-title { font-size: 18px; font-weight: 800; color: #f1f5f9; letter-spacing: -0.02em; }
.modal-sub { font-size: 12.5px; color: #64748b; margin-top: 3px; }
.modal-close { width: 32px; height: 32px; border-radius: 9px; background: rgba(255,255,255,0.05); border: none; color: #94a3b8; cursor: pointer; }
.modal-close:hover { background: rgba(255,255,255,0.1); color: #e2e8f0; }

.tpl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; padding: 22px 24px; }
.tpl-card { position: relative; display: flex; flex-direction: column; gap: 5px; padding: 18px; border-radius: 14px; background: rgba(255,255,255,0.025); border: 1px solid rgba(255,255,255,0.08); cursor: pointer; text-align: left; transition: border-color 0.15s, transform 0.15s, background 0.15s; }
.tpl-card:hover { border-color: rgba(99,102,241,0.45); transform: translateY(-2px); background: rgba(99,102,241,0.06); }
.tpl-card.active { border-color: rgba(99,102,241,0.7); background: rgba(99,102,241,0.08); }
.tpl-icon { width: 40px; height: 40px; border-radius: 11px; background: linear-gradient(135deg, rgba(59,130,246,0.2), rgba(99,102,241,0.2)); color: #a5b4fc; display: flex; align-items: center; justify-content: center; font-size: 17px; margin-bottom: 4px; }
.tpl-name { font-size: 14px; font-weight: 700; color: #f1f5f9; }
.tpl-desc { font-size: 11.5px; color: #64748b; line-height: 1.4; min-height: 32px; }
.tpl-meta { font-size: 10.5px; color: #475569; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }
.tpl-current { position: absolute; top: 14px; right: 14px; font-size: 9px; font-weight: 800; letter-spacing: 0.06em; color: #a5b4fc; background: rgba(99,102,241,0.18); padding: 3px 8px; border-radius: 20px; }
.modal-foot-note { display: flex; align-items: center; gap: 7px; padding: 0 24px 22px; font-size: 12px; color: #64748b; }

.modal-enter-active, .modal-leave-active { transition: opacity 0.2s; }
.modal-enter-active .modal, .modal-leave-active .modal { transition: transform 0.22s cubic-bezier(0.4,0,0.2,1); }
.modal-enter-from, .modal-leave-to { opacity: 0; }
.modal-enter-from .modal, .modal-leave-to .modal { transform: scale(0.96) translateY(10px); }
</style>
