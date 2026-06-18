<template>
  <div class="dsn">
    <div class="dsn-pills">
      <button
        v-for="it in items" :key="it.title"
        class="dsn-pill" :class="{ active: activeSlug === slugify(it.title) }"
        @click="scrollTo(it.title)"
      >
        <i v-if="it.icon" :class="['pi', it.icon]" />
        <span>{{ it.title }}</span>
      </button>
    </div>
    <div class="dsn-actions">
      <button class="dsn-act" @click="setAll(false)"><i class="pi pi-angle-double-down" /> Expand all</button>
      <button class="dsn-act" @click="setAll(true)"><i class="pi pi-angle-double-up" /> Collapse all</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps<{ items: { title: string; icon?: string }[] }>()

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

const activeSlug = ref<string>('')

function scrollTo(title: string) {
  document.getElementById('sec-' + slugify(title))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function setAll(collapsed: boolean) {
  window.dispatchEvent(new CustomEvent('sections:set-all', { detail: { collapsed } }))
}

// Scroll-spy: highlight the section currently nearest the top.
let observer: IntersectionObserver | null = null
const visible = new Map<string, number>()   // slug -> top offset

onMounted(() => {
  observer = new IntersectionObserver(
    entries => {
      for (const e of entries) {
        const slug = e.target.id.replace(/^sec-/, '')
        if (e.isIntersecting) visible.set(slug, e.boundingClientRect.top)
        else visible.delete(slug)
      }
      // active = first item (in declared order) that is currently visible
      const order = props.items.map(i => slugify(i.title))
      activeSlug.value = order.find(s => visible.has(s)) ?? activeSlug.value
    },
    { rootMargin: '-80px 0px -55% 0px', threshold: 0 },
  )
  // Observe after the sections have rendered.
  requestAnimationFrame(() => {
    for (const it of props.items) {
      const el = document.getElementById('sec-' + slugify(it.title))
      if (el) observer!.observe(el)
    }
  })
})

onBeforeUnmount(() => observer?.disconnect())
</script>

<style scoped>
.dsn {
  position: sticky; top: 0; z-index: 20;
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 10px 4px; margin-bottom: 14px; flex-wrap: wrap;
  background: rgba(6, 11, 24, 0.85); backdrop-filter: blur(8px);
  border-bottom: 1px solid rgba(255,255,255,0.06);
}
.dsn-pills { display: flex; gap: 6px; flex-wrap: wrap; min-width: 0; }
.dsn-pill {
  display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 11px;
  border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; white-space: nowrap;
  background: transparent; border: 1px solid transparent; color: #64748b; transition: all 0.14s;
}
.dsn-pill:hover { color: #cbd5e1; background: rgba(255,255,255,0.05); }
.dsn-pill.active { color: #a5b4fc; background: rgba(99,102,241,0.14); border-color: rgba(99,102,241,0.3); }
.dsn-pill i { font-size: 11px; }

.dsn-actions { display: flex; gap: 4px; flex-shrink: 0; }
.dsn-act {
  display: inline-flex; align-items: center; gap: 5px; height: 30px; padding: 0 10px;
  border-radius: 8px; font-size: 11.5px; font-weight: 600; cursor: pointer;
  background: transparent; border: none; color: #64748b; transition: color 0.14s, background 0.14s;
}
.dsn-act:hover { color: #cbd5e1; background: rgba(255,255,255,0.05); }
.dsn-act i { font-size: 11px; }

@media (max-width: 640px) { .dsn-act span, .dsn-act { font-size: 11px; } }
</style>
