<template>
  <Teleport to="body">
    <Transition name="drawer">
      <div v-if="modelValue" class="drawer-root" @keydown.esc="close">
        <div class="drawer-backdrop" @click="close" />
        <aside class="drawer">
          <header class="drawer-head">
            <div>
              <h2 class="drawer-title">Add Widget</h2>
              <p class="drawer-sub">Pick from the controlled widget catalog</p>
            </div>
            <button class="drawer-close" @click="close"><i class="pi pi-times" /></button>
          </header>

          <div class="drawer-search">
            <i class="pi pi-search" />
            <input v-model="query" type="text" placeholder="Search widgets…" />
          </div>

          <div class="drawer-body">
            <div v-for="cat in groupedCategories" :key="cat.key" class="cat">
              <div class="cat-head">
                <i :class="['pi', cat.icon]" />
                <span>{{ cat.label }}</span>
                <span class="cat-count">{{ cat.items.length }}</span>
              </div>
              <div class="cat-items">
                <button v-for="w in cat.items" :key="w.key" class="cat-item" @click="add(w.key)">
                  <span class="ci-icon"><i :class="['pi', w.icon]" /></span>
                  <span class="ci-text">
                    <span class="ci-title">
                      {{ w.title }}
                      <span v-if="w.mode === 'demo'" class="ci-demo">DEMO</span>
                    </span>
                    <span class="ci-desc">{{ w.description }}</span>
                  </span>
                  <span class="ci-add">
                    <i class="pi pi-plus" />
                    <span v-if="store.activeKeys.has(w.key)" class="ci-on" v-tooltip.left="'Already on dashboard'">●</span>
                  </span>
                </button>
              </div>
            </div>
            <p v-if="groupedCategories.length === 0" class="drawer-empty">No widgets match “{{ query }}”.</p>
          </div>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { CATEGORIES, WIDGETS } from '@/views/dashboard/widgetCatalog'
import { useDashboardStore } from '@/stores/dashboard'

const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [v: boolean] }>()

const store = useDashboardStore()
const query = ref('')

const groupedCategories = computed(() => {
  const q = query.value.trim().toLowerCase()
  return CATEGORIES.map(c => ({
    ...c,
    items: WIDGETS.filter(w => w.category === c.key && (!q || w.title.toLowerCase().includes(q) || w.description.toLowerCase().includes(q))),
  })).filter(c => c.items.length > 0)
})

function add(key: string) { store.addWidget(key) }
function close() { emit('update:modelValue', false) }
</script>

<style scoped>
.drawer-root { position: fixed; inset: 0; z-index: 100; }
.drawer-backdrop { position: absolute; inset: 0; background: rgba(2,6,16,0.6); backdrop-filter: blur(2px); }
.drawer {
  position: absolute; top: 0; right: 0; bottom: 0; width: 420px; max-width: 92vw;
  background: #0b1120; border-left: 1px solid rgba(255,255,255,0.08);
  display: flex; flex-direction: column; box-shadow: -20px 0 60px rgba(0,0,0,0.4);
}
.drawer-head { display: flex; align-items: flex-start; justify-content: space-between; padding: 20px; border-bottom: 1px solid rgba(255,255,255,0.07); }
.drawer-title { font-size: 17px; font-weight: 800; color: #f1f5f9; letter-spacing: -0.02em; }
.drawer-sub { font-size: 12px; color: #64748b; margin-top: 2px; }
.drawer-close { width: 32px; height: 32px; border-radius: 9px; background: rgba(255,255,255,0.05); border: none; color: #94a3b8; cursor: pointer; display: flex; align-items: center; justify-content: center; }
.drawer-close:hover { background: rgba(255,255,255,0.1); color: #e2e8f0; }

.drawer-search { display: flex; align-items: center; gap: 9px; margin: 16px 20px; padding: 0 12px; height: 40px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); border-radius: 10px; }
.drawer-search i { color: #64748b; font-size: 13px; }
.drawer-search input { flex: 1; background: transparent; border: none; outline: none; color: #e2e8f0; font-size: 13px; }
.drawer-search input::placeholder { color: #475569; }

.drawer-body { flex: 1; overflow-y: auto; padding: 0 20px 24px; scrollbar-width: thin; }
.drawer-body::-webkit-scrollbar { width: 7px; }
.drawer-body::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }

.cat { margin-top: 18px; }
.cat-head { display: flex; align-items: center; gap: 8px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; margin-bottom: 8px; }
.cat-head i { font-size: 12px; color: #6366f1; }
.cat-count { margin-left: auto; background: rgba(255,255,255,0.06); color: #64748b; padding: 1px 7px; border-radius: 10px; font-size: 10px; }
.cat-items { display: flex; flex-direction: column; gap: 6px; }

.cat-item { display: flex; align-items: center; gap: 11px; padding: 10px 12px; border-radius: 11px; background: rgba(255,255,255,0.025); border: 1px solid rgba(255,255,255,0.06); cursor: pointer; text-align: left; transition: border-color 0.14s, background 0.14s; }
.cat-item:hover { background: rgba(99,102,241,0.08); border-color: rgba(99,102,241,0.3); }
.ci-icon { width: 34px; height: 34px; border-radius: 9px; background: rgba(255,255,255,0.05); color: #94a3b8; display: flex; align-items: center; justify-content: center; flex-shrink: 0; font-size: 14px; }
.cat-item:hover .ci-icon { color: #a5b4fc; }
.ci-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.ci-title { font-size: 13px; font-weight: 600; color: #e2e8f0; display: flex; align-items: center; gap: 6px; }
.ci-demo { font-size: 8px; font-weight: 800; letter-spacing: 0.06em; color: #fbbf24; background: rgba(251,191,36,0.14); padding: 1px 5px; border-radius: 4px; }
.ci-desc { font-size: 11px; color: #64748b; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ci-add { position: relative; width: 28px; height: 28px; border-radius: 8px; background: rgba(99,102,241,0.14); color: #a5b4fc; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.ci-on { position: absolute; top: -3px; right: -3px; color: #4ade80; font-size: 10px; }
.drawer-empty { text-align: center; color: #475569; font-size: 13px; padding: 40px 0; }

/* transitions */
.drawer-enter-active, .drawer-leave-active { transition: opacity 0.2s; }
.drawer-enter-active .drawer, .drawer-leave-active .drawer { transition: transform 0.25s cubic-bezier(0.4,0,0.2,1); }
.drawer-enter-from, .drawer-leave-to { opacity: 0; }
.drawer-enter-from .drawer, .drawer-leave-to .drawer { transform: translateX(100%); }
</style>
