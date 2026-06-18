<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="instance" class="modal-root" @click.self="close">
        <div class="s-modal">
          <header class="s-head">
            <div>
              <h2 class="s-title">{{ def?.title }} settings</h2>
              <p class="s-sub">{{ def?.description }}</p>
            </div>
            <button class="s-close" @click="close"><i class="pi pi-times" /></button>
          </header>

          <div class="s-body">
            <div v-for="f in def?.settings ?? []" :key="f.key" class="s-field">
              <label class="s-label">{{ f.label }}</label>

              <select v-if="f.type === 'select'" v-model="local[f.key]" class="s-select">
                <option v-for="o in f.options" :key="o.value" :value="o.value">{{ o.label }}</option>
              </select>

              <button v-else-if="f.type === 'toggle'" type="button"
                      class="s-toggle" :class="{ on: local[f.key] }" @click="local[f.key] = !local[f.key]">
                <span class="s-knob" />
              </button>
            </div>
            <p v-if="!def?.settings?.length" class="s-none">This widget has no configurable settings.</p>
          </div>

          <footer class="s-foot">
            <button class="s-btn ghost" @click="close">Cancel</button>
            <button class="s-btn primary" @click="apply">Apply</button>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { getWidget } from '@/views/dashboard/widgetCatalog'
import { useDashboardStore, type WidgetInstance } from '@/stores/dashboard'

const props = defineProps<{ instance: WidgetInstance | null }>()
const emit = defineEmits<{ close: [] }>()

const store = useDashboardStore()
const def = ref(props.instance ? getWidget(props.instance.widgetKey) : undefined)
const local = ref<Record<string, any>>({})

watch(() => props.instance, inst => {
  def.value = inst ? getWidget(inst.widgetKey) : undefined
  local.value = { ...(inst?.settings ?? {}) }
}, { immediate: true })

function apply() {
  if (props.instance) store.updateSettings(props.instance.i, { ...local.value })
  close()
}
function close() { emit('close') }
</script>

<style scoped>
.modal-root { position: fixed; inset: 0; z-index: 110; display: flex; align-items: center; justify-content: center; padding: 20px; background: rgba(2,6,16,0.65); backdrop-filter: blur(3px); }
.s-modal { width: 420px; max-width: 100%; background: #0b1120; border: 1px solid rgba(255,255,255,0.09); border-radius: 18px; box-shadow: 0 30px 80px rgba(0,0,0,0.5); }
.s-head { display: flex; align-items: flex-start; justify-content: space-between; padding: 20px; border-bottom: 1px solid rgba(255,255,255,0.07); }
.s-title { font-size: 16px; font-weight: 800; color: #f1f5f9; letter-spacing: -0.02em; }
.s-sub { font-size: 11.5px; color: #64748b; margin-top: 3px; line-height: 1.4; max-width: 320px; }
.s-close { width: 30px; height: 30px; border-radius: 8px; background: rgba(255,255,255,0.05); border: none; color: #94a3b8; cursor: pointer; flex-shrink: 0; }
.s-close:hover { background: rgba(255,255,255,0.1); color: #e2e8f0; }

.s-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 14px; }
.s-field { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.s-label { font-size: 13px; color: #cbd5e1; font-weight: 500; }
.s-select { appearance: none; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.12); color: #e2e8f0; font-size: 12.5px; border-radius: 9px; padding: 8px 30px 8px 12px; cursor: pointer; outline: none; min-width: 160px; }
.s-select option { background: #0b1120; }
.s-toggle { width: 42px; height: 24px; border-radius: 20px; background: rgba(255,255,255,0.1); border: none; cursor: pointer; position: relative; transition: background 0.18s; flex-shrink: 0; }
.s-toggle.on { background: #6366f1; }
.s-knob { position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%; background: #fff; transition: transform 0.18s; }
.s-toggle.on .s-knob { transform: translateX(18px); }
.s-none { font-size: 13px; color: #475569; }

.s-foot { display: flex; justify-content: flex-end; gap: 10px; padding: 16px 20px; border-top: 1px solid rgba(255,255,255,0.07); }
.s-btn { height: 36px; padding: 0 16px; border-radius: 9px; font-size: 13px; font-weight: 600; cursor: pointer; border: 1px solid transparent; }
.s-btn.ghost { background: transparent; border-color: rgba(255,255,255,0.12); color: #cbd5e1; }
.s-btn.ghost:hover { background: rgba(255,255,255,0.05); }
.s-btn.primary { background: linear-gradient(135deg, #3b82f6, #6366f1); color: #fff; }

.modal-enter-active, .modal-leave-active { transition: opacity 0.18s; }
.modal-enter-from, .modal-leave-to { opacity: 0; }
</style>
