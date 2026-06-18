<template>
  <Teleport to="body">
    <Transition name="cmdk">
      <div v-if="open" class="cmdk-root" @click.self="close">
        <div class="cmdk" role="dialog" aria-modal="true">
          <!-- Search input -->
          <div class="cmdk-search">
            <i class="pi pi-search" />
            <input
              ref="inputEl" v-model="query" type="text"
              placeholder="Search merchants, shops, terminals… or jump to a page"
              @keydown.down.prevent="move(1)"
              @keydown.up.prevent="move(-1)"
              @keydown.enter.prevent="runActive"
              @keydown.esc="close"
            />
            <kbd class="cmdk-esc">ESC</kbd>
          </div>

          <!-- Results -->
          <div ref="listEl" class="cmdk-body">
            <template v-for="group in groups" :key="group.label">
              <div v-if="group.items.length" class="cmdk-group">
                <div class="cmdk-group-label">
                  {{ group.label }}
                  <i v-if="group.loading" class="pi pi-spinner pi-spin" style="font-size:10px;margin-left:6px" />
                </div>
                <button
                  v-for="item in group.items" :key="item.uid"
                  class="cmdk-item" :class="{ active: item.flatIndex === activeIndex }"
                  @click="run(item)"
                  @mousemove="activeIndex = item.flatIndex"
                >
                  <span class="cmdk-ic" :class="item.tone"><i :class="['pi', item.icon]" /></span>
                  <span class="cmdk-text">
                    <span class="cmdk-label">{{ item.label }}</span>
                    <span v-if="item.sublabel" class="cmdk-sub">{{ item.sublabel }}</span>
                  </span>
                  <span v-if="item.badge" class="cmdk-badge">{{ item.badge }}</span>
                  <i class="pi pi-arrow-right cmdk-enter" />
                </button>
              </div>
            </template>

            <div v-if="!hasAnyItem && !anyLoading" class="cmdk-empty">
              <i class="pi pi-search" />
              <span>No results for “{{ query }}”</span>
            </div>
          </div>

          <!-- Footer hints -->
          <div class="cmdk-foot">
            <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
            <span><kbd>↵</kbd> open</span>
            <span><kbd>esc</kbd> close</span>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { shopApi } from '@/api/shops'
import { terminalApi } from '@/api/terminals'
import { businessEntityApi } from '@/api/businessEntities'

const router = useRouter()
const open = ref(false)
const query = ref('')
const activeIndex = ref(0)
const inputEl = ref<HTMLInputElement | null>(null)
const listEl = ref<HTMLElement | null>(null)

interface Cmd {
  uid: string
  label: string
  sublabel?: string
  icon: string
  tone?: string
  badge?: string
  keywords?: string
  run: () => void
  flatIndex: number
}

// ── Static commands ─────────────────────────────────────────────────────────
function go(path: string) { return () => { close(); router.push(path) } }

const ACTIONS: Omit<Cmd, 'flatIndex'>[] = [
  { uid: 'a-merchant', label: 'Create Merchant',     icon: 'pi-building',     tone: 't-blue',   keywords: 'new add', run: go('/business-entities') },
  { uid: 'a-provider', label: 'Create Provider',     icon: 'pi-server',       tone: 't-purple', keywords: 'new add psp', run: go('/business-entities') },
  { uid: 'a-terminal', label: 'Create PSP Terminal', icon: 'pi-tablet',       tone: 't-teal',   keywords: 'new add', run: go('/terminals') },
  { uid: 'a-shop',     label: 'Create Shop',         icon: 'pi-shopping-bag', tone: 't-green',  keywords: 'new add', run: go('/shops') },
  { uid: 'a-key',      label: 'Generate API Key',    icon: 'pi-key',          tone: 't-pink',   keywords: 'new add secret', run: go('/api-keys') },
]

const PAGES: Omit<Cmd, 'flatIndex'>[] = [
  { uid: 'p-dash',    label: 'Dashboard',             icon: 'pi-home',        tone: 't-blue',   run: go('/dashboard') },
  { uid: 'p-bus',     label: 'Merchants & Providers', icon: 'pi-building',    tone: 't-blue',   keywords: 'merchant provider', run: go('/business-entities') },
  { uid: 'p-term',    label: 'PSP Terminals',         icon: 'pi-tablet',      tone: 't-teal',   run: go('/terminals') },
  { uid: 'p-shop',    label: 'Shops',                 icon: 'pi-shopping-bag',tone: 't-green',  run: go('/shops') },
  { uid: 'p-keys',    label: 'API Keys',              icon: 'pi-key',         tone: 't-purple', run: go('/api-keys') },
  { uid: 'p-audit',   label: 'Audit Logs',            icon: 'pi-history',     tone: 't-slate',  run: go('/audit-logs') },
  { uid: 'p-admins',  label: 'Admin Users',           icon: 'pi-users',       tone: 't-amber',  run: go('/admin-users') },
  { uid: 'p-settings',label: 'Settings',              icon: 'pi-cog',         tone: 't-slate',  run: go('/settings') },
]

function match(c: { label: string; keywords?: string }, q: string) {
  const hay = (c.label + ' ' + (c.keywords ?? '')).toLowerCase()
  return q.split(/\s+/).every(t => hay.includes(t))
}

// ── Entity search (debounced) ───────────────────────────────────────────────
const entityResults = ref<Omit<Cmd, 'flatIndex'>[]>([])
const searching = ref(false)
let reqId = 0
let debounce: ReturnType<typeof setTimeout> | undefined

watch(query, q => {
  const term = q.trim()
  clearTimeout(debounce)
  if (term.length < 2) { entityResults.value = []; searching.value = false; return }
  searching.value = true
  debounce = setTimeout(() => searchEntities(term), 200)
})

async function searchEntities(term: string) {
  const myReq = ++reqId
  try {
    const [shops, entities, terminals] = await Promise.all([
      shopApi.list({ page: 0, size: 5, search: term }).then(r => r.data.data.content).catch(() => []),
      businessEntityApi.list({ page: 0, size: 5, search: term }).then(r => r.data.data.content).catch(() => []),
      terminalApi.list({ page: 0, size: 5, search: term }).then(r => r.data.data.content).catch(() => []),
    ])
    if (myReq !== reqId) return
    const out: Omit<Cmd, 'flatIndex'>[] = []
    for (const s of shops as any[]) out.push({
      uid: 'e-shop-' + s.id, label: s.displayName || s.name, sublabel: s.merchantName, icon: 'pi-shopping-bag', tone: 't-green', badge: 'Shop',
      run: go(`/shops/${s.id}`),
    })
    for (const e of entities as any[]) {
      const isMerchant = e.entityType === 'MERCHANT'
      out.push({
        uid: 'e-ent-' + e.id, label: e.name, sublabel: e.country || (isMerchant ? 'Merchant' : 'Provider'),
        icon: isMerchant ? 'pi-building' : 'pi-server', tone: isMerchant ? 't-blue' : 't-purple', badge: isMerchant ? 'Merchant' : 'Provider',
        run: go(isMerchant ? `/merchants/${e.merchantId}` : `/providers/${e.providerId}`),
      })
    }
    for (const t of terminals as any[]) out.push({
      uid: 'e-term-' + t.id, label: t.name, sublabel: t.providerName, icon: 'pi-tablet', tone: 't-teal', badge: 'Terminal',
      run: go(`/terminals/${t.id}`),
    })
    entityResults.value = out
  } finally {
    if (myReq === reqId) searching.value = false
  }
}

// ── Grouping + flat index for keyboard nav ──────────────────────────────────
const groups = computed(() => {
  const q = query.value.trim().toLowerCase()
  const actions = (q ? ACTIONS.filter(c => match(c, q)) : ACTIONS)
  const pages = (q ? PAGES.filter(c => match(c, q)) : PAGES)
  const raw = [
    { label: 'Results',      items: entityResults.value, loading: searching.value },
    { label: 'Quick Actions',items: actions,             loading: false },
    { label: 'Pages',        items: pages,               loading: false },
  ]
  let idx = 0
  return raw.map(g => ({
    ...g,
    items: g.items.map(it => ({ ...it, flatIndex: idx++ })),
  }))
})

const flat = computed<Cmd[]>(() => groups.value.flatMap(g => g.items as Cmd[]))
const hasAnyItem = computed(() => flat.value.length > 0)
const anyLoading = computed(() => searching.value)

watch(flat, () => { if (activeIndex.value >= flat.value.length) activeIndex.value = 0 })

function move(dir: number) {
  const n = flat.value.length
  if (!n) return
  activeIndex.value = (activeIndex.value + dir + n) % n
  nextTick(scrollActiveIntoView)
}
function scrollActiveIntoView() {
  const el = listEl.value?.querySelector('.cmdk-item.active') as HTMLElement | null
  el?.scrollIntoView({ block: 'nearest' })
}
function runActive() {
  const item = flat.value[activeIndex.value]
  if (item) run(item)
}
function run(item: Cmd) { item.run() }

// ── Open / close ────────────────────────────────────────────────────────────
function openPalette() {
  open.value = true
  query.value = ''
  activeIndex.value = 0
  nextTick(() => inputEl.value?.focus())
}
function close() { open.value = false }
function toggle() { open.value ? close() : openPalette() }

function onKeydown(e: KeyboardEvent) {
  if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
    e.preventDefault()
    toggle()
  }
}
function onOpenEvent() { openPalette() }

onMounted(() => {
  document.addEventListener('keydown', onKeydown)
  window.addEventListener('open-command-palette', onOpenEvent)
})
onUnmounted(() => {
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('open-command-palette', onOpenEvent)
})
</script>

<style scoped>
.cmdk-root {
  position: fixed; inset: 0; z-index: 200; display: flex; justify-content: center; align-items: flex-start;
  padding: 12vh 16px 16px; background: rgba(2, 6, 16, 0.6); backdrop-filter: blur(3px);
}
.cmdk {
  width: 640px; max-width: 100%; max-height: 70vh; display: flex; flex-direction: column;
  background: #0b1120; border: 1px solid rgba(255,255,255,0.1); border-radius: 16px;
  box-shadow: 0 30px 80px rgba(0,0,0,0.55); overflow: hidden;
}

.cmdk-search { display: flex; align-items: center; gap: 12px; padding: 16px 18px; border-bottom: 1px solid rgba(255,255,255,0.07); }
.cmdk-search > .pi-search { color: #64748b; font-size: 15px; }
.cmdk-search input { flex: 1; background: transparent; border: none; outline: none; color: #e2e8f0; font-size: 15px; }
.cmdk-search input::placeholder { color: #475569; }
.cmdk-esc { font-size: 9px; font-weight: 700; color: #64748b; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); border-radius: 5px; padding: 3px 6px; }

.cmdk-body { flex: 1; overflow-y: auto; padding: 8px; scrollbar-width: thin; }
.cmdk-body::-webkit-scrollbar { width: 7px; }
.cmdk-body::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }

.cmdk-group { margin-bottom: 6px; }
.cmdk-group-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.07em; color: #475569; padding: 8px 10px 5px; display: flex; align-items: center; }

.cmdk-item { display: flex; align-items: center; gap: 12px; width: 100%; padding: 9px 11px; border-radius: 10px; background: none; border: none; cursor: pointer; text-align: left; }
.cmdk-item.active { background: rgba(99,102,241,0.14); }
.cmdk-ic { width: 32px; height: 32px; border-radius: 9px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-size: 14px; }
.cmdk-ic.t-blue { color: #60a5fa; background: rgba(96,165,250,0.12); }
.cmdk-ic.t-green { color: #4ade80; background: rgba(74,222,128,0.12); }
.cmdk-ic.t-purple { color: #a78bfa; background: rgba(167,139,250,0.12); }
.cmdk-ic.t-teal { color: #2dd4bf; background: rgba(45,212,191,0.12); }
.cmdk-ic.t-amber { color: #fbbf24; background: rgba(251,191,36,0.12); }
.cmdk-ic.t-pink { color: #f472b6; background: rgba(244,114,182,0.12); }
.cmdk-ic.t-slate { color: #94a3b8; background: rgba(148,163,184,0.12); }
.cmdk-text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.cmdk-label { font-size: 13.5px; font-weight: 600; color: #e2e8f0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cmdk-sub { font-size: 11px; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cmdk-badge { font-size: 9.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #94a3b8; background: rgba(255,255,255,0.06); padding: 2px 7px; border-radius: 20px; flex-shrink: 0; }
.cmdk-enter { font-size: 11px; color: #475569; flex-shrink: 0; opacity: 0; }
.cmdk-item.active .cmdk-enter { opacity: 1; color: #a5b4fc; }

.cmdk-empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 40px 0; color: #475569; }
.cmdk-empty i { font-size: 22px; }
.cmdk-empty span { font-size: 13px; }

.cmdk-foot { display: flex; gap: 16px; padding: 9px 16px; border-top: 1px solid rgba(255,255,255,0.07); }
.cmdk-foot span { font-size: 11px; color: #475569; display: flex; align-items: center; gap: 5px; }
.cmdk-foot kbd { font-size: 9px; font-weight: 700; color: #64748b; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); border-radius: 4px; padding: 2px 5px; }

.cmdk-enter-active, .cmdk-leave-active { transition: opacity 0.15s; }
.cmdk-enter-active .cmdk, .cmdk-leave-active .cmdk { transition: transform 0.18s cubic-bezier(0.4,0,0.2,1); }
.cmdk-enter-from, .cmdk-leave-to { opacity: 0; }
.cmdk-enter-from .cmdk, .cmdk-leave-to .cmdk { transform: scale(0.97) translateY(-8px); }
</style>
