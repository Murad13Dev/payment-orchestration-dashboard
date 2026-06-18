<template>
  <section :id="anchorId" class="sec-card" :class="{ 'is-collapsed': collapsed }">
    <header class="sec-head" @click="toggle">
      <span v-if="icon" class="sec-ic"><i :class="['pi', icon]" /></span>
      <span class="sec-title">{{ title }}</span>
      <span v-if="count !== undefined && count !== null" class="sec-count">{{ count }}</span>
      <span class="sec-spacer" />
      <!-- Optional header actions (e.g. an "Add" button). Clicks here don't toggle. -->
      <span v-if="$slots.actions" class="sec-actions" @click.stop><slot name="actions" /></span>
      <i class="sec-chevron pi" :class="collapsed ? 'pi-chevron-down' : 'pi-chevron-up'" />
    </header>

    <Transition name="sec-expand">
      <div v-show="!collapsed" class="sec-body-wrap">
        <div class="sec-body"><slot /></div>
      </div>
    </Transition>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

const props = withDefaults(defineProps<{
  title: string
  icon?: string
  count?: number | null
  defaultOpen?: boolean
  /** Set false to not remember the collapsed state across visits. */
  persist?: boolean
}>(), { defaultOpen: true, persist: true })

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

const anchorId = computed(() => 'sec-' + slugify(props.title))
const storeKey = computed(() => (props.persist ? `sec:${slugify(props.title)}` : null))

function readPersisted(): boolean | null {
  if (!storeKey.value) return null
  const v = localStorage.getItem(storeKey.value)
  return v === null ? null : v === '1'
}

const collapsed = ref(readPersisted() ?? !props.defaultOpen)

function toggle() {
  collapsed.value = !collapsed.value
  if (storeKey.value) {
    try { localStorage.setItem(storeKey.value, collapsed.value ? '1' : '0') } catch { /* ignore */ }
  }
}

function onSetAll(e: Event) {
  const v = (e as CustomEvent).detail?.collapsed
  if (typeof v === 'boolean') {
    collapsed.value = v
    if (storeKey.value) { try { localStorage.setItem(storeKey.value, v ? '1' : '0') } catch { /* ignore */ } }
  }
}

onMounted(() => window.addEventListener('sections:set-all', onSetAll))
onUnmounted(() => window.removeEventListener('sections:set-all', onSetAll))
</script>

<style scoped>
.sec-card {
  background: rgba(255,255,255,0.035);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 16px;
  margin-bottom: 14px;
  overflow: hidden;
  transition: border-color 0.18s;
  scroll-margin-top: 64px;
}
.sec-card:hover { border-color: rgba(255,255,255,0.12); }

.sec-head {
  display: flex; align-items: center; gap: 12px;
  width: 100%; padding: 16px 18px; cursor: pointer;
  background: none; border: none; text-align: left;
  transition: background 0.14s;
}
.sec-head:hover { background: rgba(255,255,255,0.02); }
.sec-ic {
  width: 34px; height: 34px; border-radius: 10px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center; font-size: 15px;
  color: #a5b4fc; background: rgba(99,102,241,0.12);
}
.sec-title { font-size: 14.5px; font-weight: 700; color: #e2e8f0; letter-spacing: -0.01em; }
.sec-count {
  font-size: 11px; font-weight: 700; color: #94a3b8;
  background: rgba(255,255,255,0.08); padding: 2px 8px; border-radius: 20px; min-width: 22px; text-align: center;
}
.sec-spacer { flex: 1; }
.sec-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.sec-chevron { font-size: 12px; color: #64748b; flex-shrink: 0; transition: color 0.14s; }
.sec-head:hover .sec-chevron { color: #cbd5e1; }

.sec-body-wrap { overflow: hidden; }
.sec-body {
  padding: 4px 18px 20px;
  border-top: 1px solid rgba(255,255,255,0.06);
}

/* expand / collapse animation */
.sec-expand-enter-active, .sec-expand-leave-active { transition: opacity 0.2s ease, transform 0.2s ease; }
.sec-expand-enter-from, .sec-expand-leave-to { opacity: 0; transform: translateY(-6px); }
</style>
