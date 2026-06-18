<template>
  <div class="qa-grid">
    <button v-for="a in actions" :key="a.label" class="qa-btn" @click="go(a.to)">
      <span class="qa-icon" :style="{ color: a.color, background: a.color + '1f' }"><i :class="['pi', a.icon]" /></span>
      <span class="qa-label">{{ a.label }}</span>
      <i class="pi pi-arrow-right qa-arrow" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

const actions = [
  { label: 'Create Merchant',        icon: 'pi-building',       color: '#60a5fa', to: '/business-entities' },
  { label: 'Create Provider',        icon: 'pi-server',         color: '#a78bfa', to: '/business-entities' },
  { label: 'Create PSP Terminal',    icon: 'pi-tablet',         color: '#2dd4bf', to: '/terminals' },
  { label: 'Create Shop',            icon: 'pi-shopping-bag',   color: '#4ade80', to: '/shops' },
  { label: 'Create Connector',       icon: 'pi-link',           color: '#38bdf8', to: '/shops' },
  { label: 'Create Checkout Option', icon: 'pi-credit-card',    color: '#fbbf24', to: '/shops' },
  { label: 'Generate API Key',       icon: 'pi-key',            color: '#f472b6', to: '/api-keys' },
]

function go(to: string) { router.push(to) }
</script>

<style scoped>
.qa-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 10px; height: 100%; align-content: start; }
.qa-btn {
  display: flex; align-items: center; gap: 11px; padding: 11px 13px; border-radius: 12px;
  background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); cursor: pointer;
  transition: border-color 0.15s, background 0.15s, transform 0.12s; text-align: left;
}
.qa-btn:hover { border-color: rgba(255,255,255,0.18); background: rgba(255,255,255,0.06); transform: translateY(-1px); }
.qa-icon { width: 32px; height: 32px; border-radius: 9px; display: flex; align-items: center; justify-content: center; font-size: 14px; flex-shrink: 0; }
.qa-label { flex: 1; font-size: 12.5px; font-weight: 600; color: #cbd5e1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.qa-arrow { font-size: 11px; color: #475569; flex-shrink: 0; }
.qa-btn:hover .qa-arrow { color: #94a3b8; }
</style>
