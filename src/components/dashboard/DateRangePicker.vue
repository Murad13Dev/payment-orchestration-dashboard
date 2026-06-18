<template>
  <div ref="root" class="drp">
    <!-- Trigger -->
    <button class="drp-trigger" :class="{ open }" @click="toggle">
      <i class="pi pi-calendar drp-cal-ic" />
      <span class="drp-label">{{ triggerLabel }}</span>
      <i class="pi pi-chevron-down drp-chev" />
    </button>

    <!-- Popover -->
    <Transition name="drp-pop">
      <div v-if="open" class="drp-pop">
        <!-- Presets -->
        <div class="drp-presets">
          <button
            v-for="p in presets" :key="p.label"
            class="drp-preset" :class="{ active: isActivePreset(p) }"
            @click="applyPreset(p)"
          >{{ p.label }}</button>
        </div>

        <!-- Calendar -->
        <div class="drp-cal">
          <div class="drp-cal-head">
            <button class="drp-nav" @click="shiftMonth(-1)"><i class="pi pi-chevron-left" /></button>
            <span class="drp-month">{{ monthLabel }}</span>
            <button class="drp-nav" @click="shiftMonth(1)"><i class="pi pi-chevron-right" /></button>
          </div>

          <div class="drp-weekdays">
            <span v-for="d in weekdays" :key="d">{{ d }}</span>
          </div>

          <div class="drp-grid" @mouseleave="hover = null">
            <button
              v-for="(cell, idx) in cells" :key="idx"
              class="drp-day"
              :class="cellClass(cell)"
              :disabled="!cell.inMonth"
              @click="pick(cell.date)"
              @mouseenter="hover = cell.date"
            >{{ cell.day }}</button>
          </div>
        </div>

        <!-- Footer -->
        <div class="drp-foot">
          <span class="drp-range-text">
            <template v-if="selStart">{{ fmtShort(selStart) }}</template>
            <span v-else class="muted">Start</span>
            <i class="pi pi-arrow-right drp-arrow" />
            <template v-if="selEnd">{{ fmtShort(selEnd) }}</template>
            <span v-else class="muted">End</span>
          </span>
          <div class="drp-actions">
            <button class="drp-btn ghost" @click="close">Cancel</button>
            <button class="drp-btn primary" :disabled="!selStart || !selEnd" @click="apply">Apply</button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps<{ from: string; to: string }>()
const emit = defineEmits<{ apply: [from: string, to: string] }>()

const open = ref(false)
const root = ref<HTMLElement | null>(null)

const weekdays = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

// ── Date helpers ────────────────────────────────────────────────────────────
function parse(s: string): Date { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
function iso(d: Date): string { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
function sameDay(a: Date | null, b: Date | null): boolean { return !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate() }
function startOfDay(d: Date): Date { return new Date(d.getFullYear(), d.getMonth(), d.getDate()) }
function addDays(d: Date, n: number): Date { const x = new Date(d); x.setDate(x.getDate() + n); return x }

const selStart = ref<Date | null>(parse(props.from))
const selEnd = ref<Date | null>(parse(props.to))
const hover = ref<Date | null>(null)
const viewMonth = ref<Date>(new Date(selEnd.value!.getFullYear(), selEnd.value!.getMonth(), 1))

watch(() => [props.from, props.to], () => {
  selStart.value = parse(props.from)
  selEnd.value = parse(props.to)
})

// ── Calendar grid ───────────────────────────────────────────────────────────
const cells = computed(() => {
  const y = viewMonth.value.getFullYear(), m = viewMonth.value.getMonth()
  const first = new Date(y, m, 1)
  const offset = (first.getDay() + 6) % 7   // Monday-first
  const start = addDays(first, -offset)
  return Array.from({ length: 42 }, (_, i) => {
    const date = addDays(start, i)
    return { date, day: date.getDate(), inMonth: date.getMonth() === m }
  })
})

const monthLabel = computed(() => viewMonth.value.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }))

const triggerLabel = computed(() => {
  const a = parse(props.from), b = parse(props.to)
  const sameYear = a.getFullYear() === b.getFullYear()
  const fmt = (d: Date, withYear: boolean) => d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) })
  if (sameDay(a, b)) return fmt(a, true)
  return `${fmt(a, !sameYear)} – ${fmt(b, true)}`
})

function fmtShort(d: Date) { return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) }

// ── Range selection ─────────────────────────────────────────────────────────
function pick(date: Date) {
  const d = startOfDay(date)
  if (!selStart.value || (selStart.value && selEnd.value)) {
    selStart.value = d; selEnd.value = null
  } else {
    if (d < selStart.value) { selEnd.value = selStart.value; selStart.value = d }
    else selEnd.value = d
  }
}

const rangeEnd = computed(() => selEnd.value ?? (selStart.value && hover.value && hover.value > selStart.value ? hover.value : null))

function cellClass(cell: { date: Date; inMonth: boolean }) {
  const d = startOfDay(cell.date)
  const s = selStart.value, e = rangeEnd.value
  const isStart = sameDay(d, s)
  const isEnd = sameDay(d, selEnd.value)
  const inRange = s && e && d >= startOfDay(s) && d <= startOfDay(e)
  return {
    'out': !cell.inMonth,
    'today': sameDay(d, startOfDay(new Date())),
    'in-range': inRange && !isStart && !isEnd,
    'sel-start': isStart,
    'sel-end': isEnd || (isStart && !selEnd.value),
  }
}

function shiftMonth(n: number) {
  viewMonth.value = new Date(viewMonth.value.getFullYear(), viewMonth.value.getMonth() + n, 1)
}

// ── Presets ─────────────────────────────────────────────────────────────────
interface Preset { label: string; range: () => [Date, Date] }
const today = () => startOfDay(new Date())
const presets: Preset[] = [
  { label: 'Today',        range: () => [today(), today()] },
  { label: 'Yesterday',    range: () => [addDays(today(), -1), addDays(today(), -1)] },
  { label: 'Last 7 days',  range: () => [addDays(today(), -6), today()] },
  { label: 'Last 30 days', range: () => [addDays(today(), -29), today()] },
  { label: 'Last 90 days', range: () => [addDays(today(), -89), today()] },
  { label: 'This month',   range: () => [new Date(today().getFullYear(), today().getMonth(), 1), today()] },
  { label: 'Last month',   range: () => { const f = new Date(today().getFullYear(), today().getMonth() - 1, 1); const t = new Date(today().getFullYear(), today().getMonth(), 0); return [f, t] } },
]

function applyPreset(p: Preset) {
  const [f, t] = p.range()
  selStart.value = f; selEnd.value = t
  viewMonth.value = new Date(t.getFullYear(), t.getMonth(), 1)
  emit('apply', iso(f), iso(t))
  close()
}

function isActivePreset(p: Preset) {
  const [f, t] = p.range()
  return iso(f) === props.from && iso(t) === props.to
}

// ── Open / close ────────────────────────────────────────────────────────────
function toggle() { open.value ? close() : openPop() }
function openPop() {
  selStart.value = parse(props.from); selEnd.value = parse(props.to)
  viewMonth.value = new Date(selEnd.value.getFullYear(), selEnd.value.getMonth(), 1)
  open.value = true
}
function close() { open.value = false; hover.value = null }
function apply() {
  if (!selStart.value || !selEnd.value) return
  emit('apply', iso(selStart.value), iso(selEnd.value))
  close()
}

function onDocClick(e: MouseEvent) {
  if (open.value && root.value && !root.value.contains(e.target as Node)) close()
}
onMounted(() => document.addEventListener('mousedown', onDocClick))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDocClick))
</script>

<style scoped>
.drp { position: relative; }

.drp-trigger {
  display: inline-flex; align-items: center; gap: 8px; height: 38px; padding: 0 12px;
  background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 9px;
  color: #cbd5e1; font-size: 12.5px; font-weight: 600; cursor: pointer; transition: border-color 0.15s, background 0.15s;
  white-space: nowrap;
}
.drp-trigger:hover { border-color: rgba(255,255,255,0.2); }
.drp-trigger.open { border-color: rgba(99,102,241,0.6); background: rgba(99,102,241,0.08); }
.drp-cal-ic { font-size: 12px; color: #64748b; }
.drp-chev { font-size: 9px; color: #64748b; transition: transform 0.2s; }
.drp-trigger.open .drp-chev { transform: rotate(180deg); }

.drp-pop {
  position: absolute; top: calc(100% + 8px); right: 0; z-index: 60;
  display: flex; background: #0b1120; border: 1px solid rgba(255,255,255,0.1);
  border-radius: 14px; box-shadow: 0 20px 50px rgba(0,0,0,0.5); overflow: hidden;
}

/* Presets */
.drp-presets { display: flex; flex-direction: column; gap: 2px; padding: 12px; width: 130px; border-right: 1px solid rgba(255,255,255,0.07); }
.drp-preset { text-align: left; padding: 8px 10px; border-radius: 8px; background: transparent; border: none; color: #94a3b8; font-size: 12px; font-weight: 500; cursor: pointer; white-space: nowrap; transition: background 0.12s, color 0.12s; }
.drp-preset:hover { background: rgba(255,255,255,0.05); color: #e2e8f0; }
.drp-preset.active { background: rgba(99,102,241,0.15); color: #a5b4fc; font-weight: 600; }

/* Calendar */
.drp-cal { padding: 14px; width: 280px; }
.drp-cal-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.drp-month { font-size: 13px; font-weight: 700; color: #e2e8f0; }
.drp-nav { width: 28px; height: 28px; border-radius: 8px; background: rgba(255,255,255,0.05); border: none; color: #94a3b8; cursor: pointer; display: flex; align-items: center; justify-content: center; }
.drp-nav:hover { background: rgba(255,255,255,0.1); color: #e2e8f0; }
.drp-nav i { font-size: 11px; }

.drp-weekdays { display: grid; grid-template-columns: repeat(7, 1fr); margin-bottom: 6px; }
.drp-weekdays span { text-align: center; font-size: 10px; font-weight: 700; color: #475569; text-transform: uppercase; }

.drp-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; }
.drp-day { height: 34px; border: none; background: transparent; color: #cbd5e1; font-size: 12.5px; cursor: pointer; border-radius: 8px; transition: background 0.1s; position: relative; }
.drp-day:hover:not(:disabled) { background: rgba(255,255,255,0.08); }
.drp-day.out { color: #334155; cursor: default; }
.drp-day.today { font-weight: 800; color: #fff; }
.drp-day.today::after { content: ''; position: absolute; bottom: 4px; left: 50%; transform: translateX(-50%); width: 4px; height: 4px; border-radius: 50%; background: #6366f1; }
.drp-day.in-range { background: rgba(99,102,241,0.15); border-radius: 0; }
.drp-day.sel-start, .drp-day.sel-end { background: #6366f1; color: #fff; font-weight: 700; }
.drp-day.sel-start { border-radius: 8px 0 0 8px; }
.drp-day.sel-end { border-radius: 0 8px 8px 0; }
.drp-day.sel-start.sel-end { border-radius: 8px; }

/* Footer */
.drp-foot { position: absolute; bottom: 0; left: 130px; right: 0; display: flex; align-items: center; justify-content: space-between; padding: 12px 14px; border-top: 1px solid rgba(255,255,255,0.07); background: #0b1120; }
.drp-range-text { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 600; color: #cbd5e1; }
.drp-range-text .muted { color: #475569; font-weight: 500; }
.drp-arrow { font-size: 10px; color: #475569; }
.drp-actions { display: flex; gap: 8px; }
.drp-btn { height: 30px; padding: 0 14px; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; border: 1px solid transparent; }
.drp-btn.ghost { background: transparent; border-color: rgba(255,255,255,0.12); color: #cbd5e1; }
.drp-btn.ghost:hover { background: rgba(255,255,255,0.05); }
.drp-btn.primary { background: linear-gradient(135deg, #3b82f6, #6366f1); color: #fff; }
.drp-btn.primary:disabled { opacity: 0.5; cursor: default; }

/* Make room for the absolute footer */
.drp-cal { padding-bottom: 56px; }

.drp-pop-enter-active, .drp-pop-leave-active { transition: opacity 0.16s, transform 0.16s; }
.drp-pop-enter-from, .drp-pop-leave-to { opacity: 0; transform: translateY(-6px); }

@media (max-width: 560px) {
  .drp-pop { flex-direction: column; right: auto; left: 0; }
  .drp-presets { flex-direction: row; flex-wrap: wrap; width: 280px; border-right: none; border-bottom: 1px solid rgba(255,255,255,0.07); }
  .drp-foot { position: static; left: 0; }
  .drp-cal { padding-bottom: 14px; }
}
</style>
