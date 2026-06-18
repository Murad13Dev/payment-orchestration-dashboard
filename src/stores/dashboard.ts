import { defineStore } from 'pinia'
import { dashboardApi } from '@/api/dashboard'
import type { DashboardStats, PersistedLayout, PersistedWidget } from '@/api/dashboard'
import { getWidget, defaultSettings, type WidgetDef } from '@/views/dashboard/widgetCatalog'
import { DEFAULT_TEMPLATE, DEFAULT_TEMPLATE_ID, getTemplate } from '@/views/dashboard/templates'
import type { DateRange } from '@/views/dashboard/demo'

export type WidgetInstance = PersistedWidget

const LAYOUT_VERSION = 1
const FILTERS_KEY = 'dashboard_filters'
const COLLAPSED_H = 1   // grid rows a collapsed widget occupies (header only)

function uid(key: string): string {
  const rand = (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`).slice(0, 8)
  return `${key}__${rand}`
}

/** Build live widget instances from a template definition. */
function instancesFromTemplate(templateId: string): WidgetInstance[] {
  const tpl = getTemplate(templateId)
  return tpl.widgets
    .filter(p => getWidget(p.widgetKey))
    .map(p => {
      const def = getWidget(p.widgetKey) as WidgetDef
      return {
        i: uid(p.widgetKey),
        widgetKey: p.widgetKey,
        x: p.x, y: p.y, w: p.w, h: p.h,
        visible: true,
        collapsed: false,
        settings: defaultSettings(def),
      }
    })
}

/** Sanitize a persisted layout: drop unknown widgets, backfill settings. */
function materialize(layout: PersistedLayout): WidgetInstance[] {
  return (layout.widgets ?? [])
    .filter(w => getWidget(w.widgetKey))
    .map(w => {
      const def = getWidget(w.widgetKey) as WidgetDef
      return {
        i: w.i || uid(w.widgetKey),
        widgetKey: w.widgetKey,
        x: w.x ?? 0, y: w.y ?? 0,
        w: w.w ?? def.defaultSize.w, h: w.h ?? def.defaultSize.h,
        visible: w.visible !== false,
        collapsed: !!w.collapsed,
        settings: { ...defaultSettings(def), ...(w.settings ?? {}) },
      }
    })
}

export interface DateFilter { from: string; to: string }   // 'YYYY-MM-DD'

function toISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function defaultFilters(): DateFilter {
  const to = new Date()
  const from = new Date()
  from.setDate(to.getDate() - 6)   // last 7 days inclusive
  return { from: toISO(from), to: toISO(to) }
}

function loadFilters(): DateFilter {
  try {
    const raw = localStorage.getItem(FILTERS_KEY)
    if (raw) {
      const p = JSON.parse(raw)
      if (p.from && p.to) return { from: p.from, to: p.to }
    }
  } catch { /* ignore */ }
  return defaultFilters()
}

/** Map a from→to span to a demo bucket granularity (until real APIs use the dates directly). */
function bucketFor(from: string, to: string): DateRange {
  const days = Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1)
  if (days <= 1)  return '24h'
  if (days <= 10) return '7d'
  if (days <= 45) return '30d'
  return '90d'
}

export const useDashboardStore = defineStore('dashboard', {
  state: () => ({
    summary:       null as DashboardStats | null,
    summaryLoading: false,
    summaryError:  false,

    widgets:       [] as WidgetInstance[],
    template:      DEFAULT_TEMPLATE_ID as string,
    layoutLoading: true,

    customizeMode: false,
    dirty:         false,
    saving:        false,
    snapshot:      null as string | null,   // widgets JSON captured on entering customize

    filters:       loadFilters(),
    refreshNonce:  0,                        // bump to re-roll demo jitter / reload
    structureNonce: 0,                       // bump to remount the grid (add/remove/collapse/template)
  }),

  getters: {
    /** Only the widgets that should render (visible). */
    visibleWidgets(state): WidgetInstance[] {
      return state.widgets.filter(w => w.visible)
    },
    /** Widget keys currently on the board (for the catalog "added" badge). */
    activeKeys(state): Set<string> {
      return new Set(state.widgets.map(w => w.widgetKey))
    },
    /** Demo bucket granularity derived from the selected date range. */
    rangeBucket(state): DateRange {
      return bucketFor(state.filters.from, state.filters.to)
    },
  },

  actions: {
    async init() {
      await Promise.all([this.loadSummary(), this.loadLayout()])
    },

    async loadSummary() {
      this.summaryLoading = true
      this.summaryError = false
      try {
        const { data } = await dashboardApi.getSummary()
        this.summary = data.data
      } catch {
        // Backend without the /summary alias yet → fall back to /stats.
        try {
          const { data } = await dashboardApi.getStats()
          this.summary = data.data
        } catch {
          this.summaryError = true
          this.summary = null
        }
      } finally {
        this.summaryLoading = false
      }
    },

    async loadLayout() {
      this.layoutLoading = true
      try {
        const { data } = await dashboardApi.getLayout()
        const persisted = data.data.layout
        if (persisted && persisted.widgets?.length) {
          this.widgets = materialize(persisted)
          this.template = persisted.template || DEFAULT_TEMPLATE_ID
        } else {
          this.widgets = instancesFromTemplate(DEFAULT_TEMPLATE_ID)
          this.template = DEFAULT_TEMPLATE_ID
        }
      } catch {
        // Offline / error → still show the default so the page is useful.
        this.widgets = instancesFromTemplate(DEFAULT_TEMPLATE_ID)
        this.template = DEFAULT_TEMPLATE_ID
      } finally {
        this.dirty = false
        this.layoutLoading = false
        this.structureNonce++
      }
    },

    toPersisted(): PersistedLayout {
      return {
        version: LAYOUT_VERSION,
        template: this.template,
        widgets: this.widgets.map(w => ({ ...w })),
      }
    },

    async save() {
      this.saving = true
      try {
        await dashboardApi.saveLayout(this.toPersisted())
        this.dirty = false
        this.customizeMode = false
        this.snapshot = null
        return true
      } catch {
        return false
      } finally {
        this.saving = false
      }
    },

    async resetToDefault() {
      try { await dashboardApi.resetLayout() } catch { /* still reset locally */ }
      this.widgets = instancesFromTemplate(DEFAULT_TEMPLATE_ID)
      this.template = DEFAULT_TEMPLATE_ID
      this.dirty = false
      this.structureNonce++
    },

    applyTemplate(id: string) {
      this.widgets = instancesFromTemplate(id)
      this.template = id
      this.dirty = true
      this.structureNonce++
    },

    // ── Customize mode ──────────────────────────────────────────────────────
    enterCustomize() {
      this.snapshot = JSON.stringify(this.widgets)
      this.customizeMode = true
    },
    cancelCustomize() {
      if (this.snapshot) {
        try { this.widgets = JSON.parse(this.snapshot) } catch { /* keep */ }
      }
      this.snapshot = null
      this.customizeMode = false
      this.dirty = false
      this.structureNonce++
    },

    // ── Widget operations ───────────────────────────────────────────────────
    addWidget(key: string) {
      const def = getWidget(key)
      if (!def) return
      const maxY = this.widgets.reduce((m, w) => Math.max(m, w.y + w.h), 0)
      this.widgets.push({
        i: uid(key),
        widgetKey: key,
        x: 0, y: maxY,
        w: def.defaultSize.w, h: def.defaultSize.h,
        visible: true, collapsed: false,
        settings: defaultSettings(def),
      })
      this.dirty = true
      this.structureNonce++
    },
    removeWidget(i: string) {
      this.widgets = this.widgets.filter(w => w.i !== i)
      this.dirty = true
      this.structureNonce++
    },
    toggleCollapse(i: string) {
      const w = this.widgets.find(x => x.i === i)
      if (!w) return
      if (w.collapsed) {
        w.h = w.prevH ?? w.h
        w.prevH = undefined
        w.collapsed = false
      } else {
        w.prevH = w.h
        w.h = COLLAPSED_H
        w.collapsed = true
      }
      this.dirty = true
      this.structureNonce++
    },
    updateSettings(i: string, settings: Record<string, string | boolean>) {
      const w = this.widgets.find(x => x.i === i)
      if (w) { w.settings = { ...settings }; this.dirty = true }
    },

    /** Apply geometry changes coming from the grid (drag / resize). */
    applyGeometry(items: { i: string; x: number; y: number; w: number; h: number }[]) {
      let changed = false
      for (const it of items) {
        const w = this.widgets.find(x => x.i === it.i)
        if (!w) continue
        if (w.x !== it.x || w.y !== it.y || w.w !== it.w || w.h !== it.h) {
          w.x = it.x; w.y = it.y; w.w = it.w; w.h = it.h
          changed = true
        }
      }
      if (changed) this.dirty = true
    },

    // ── Filters / refresh ───────────────────────────────────────────────────
    setDateRange(from: string, to: string) {
      this.filters = { from, to }
      try { localStorage.setItem(FILTERS_KEY, JSON.stringify(this.filters)) } catch { /* ignore */ }
      this.refreshNonce++
    },
    async refresh() {
      this.refreshNonce++
      await this.loadSummary()
    },
  },
})
