<template>
  <GridLayout
    v-model:layout="layout"
    :col-num="12"
    :row-height="50"
    :margin="[16, 16]"
    :is-draggable="editable"
    :is-resizable="editable"
    :responsive="true"
    :cols="{ lg: 12, md: 12, sm: 6, xs: 1, xxs: 1 }"
    :breakpoints="{ lg: 1280, md: 1024, sm: 768, xs: 540, xxs: 0 }"
    :vertical-compact="true"
    :use-css-transforms="true"
    class="dash-grid"
    :class="{ editable }"
    @layout-updated="onLayoutUpdated"
  >
    <GridItem
      v-for="item in layout"
      :key="item.i"
      :i="item.i"
      :x="item.x" :y="item.y" :w="item.w" :h="item.h"
      :min-w="item.minW" :min-h="item.minH"
      drag-allow-from=".w-drag"
      drag-ignore-from=".w-no-drag, button, a, input, select"
    >
      <DashboardWidget
        v-if="instanceFor(item.i)"
        :instance="instanceFor(item.i)!"
        :customize="store.customizeMode"
        :draggable="editable"
        @settings="$emit('settings', $event)"
      />
    </GridItem>
  </GridLayout>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { GridLayout, GridItem } from 'grid-layout-plus'
import { useDashboardStore, type WidgetInstance } from '@/stores/dashboard'
import { getWidget } from '@/views/dashboard/widgetCatalog'
import DashboardWidget from './DashboardWidget.vue'

const props = defineProps<{ editable: boolean }>()
defineEmits<{ settings: [instance: WidgetInstance] }>()

const store = useDashboardStore()

// This component is keyed on store.structureNonce by the parent, so it re-mounts
// (and re-derives a fresh layout) whenever widgets are added/removed/collapsed or a
// template is applied. Between those events the grid owns geometry and reports back.
const layout = ref(
  store.visibleWidgets.map(w => {
    const def = getWidget(w.widgetKey)
    return { i: w.i, x: w.x, y: w.y, w: w.w, h: w.h, minW: def?.minSize.w ?? 2, minH: def?.minSize.h ?? 2 }
  }),
)

function instanceFor(i: string): WidgetInstance | undefined {
  return store.widgets.find(w => w.i === i)
}

function onLayoutUpdated(newLayout: { i: string; x: number; y: number; w: number; h: number }[]) {
  // Only persist geometry that comes from real editing on the desktop grid (12 cols).
  // Ignore reflow updates fired by responsive breakpoint changes so the saved
  // desktop layout is never overwritten with stacked mobile coordinates.
  if (!props.editable) return
  store.applyGeometry(newLayout.map(it => ({ i: it.i, x: it.x, y: it.y, w: it.w, h: it.h })))
}
</script>

<style scoped>
.dash-grid {
  /* grid-layout-plus theming hooks */
  --vgl-placeholder-bg: #6366f1;
  --vgl-placeholder-opacity: 0.18;
  --vgl-resizer-border-color: rgba(148, 163, 184, 0.6);
  --vgl-resizer-size: 12px;
  min-height: 200px;
}

:deep(.vgl-item:not(.vgl-item--placeholder)) { touch-action: none; }
:deep(.vgl-item--placeholder) { border-radius: 16px; }

/* Resize handle — only meaningful while editing */
:deep(.vgl-item__resizer) { display: none; }
.editable :deep(.vgl-item__resizer) {
  display: block; width: 18px; height: 18px; right: 4px; bottom: 4px;
}
.editable :deep(.vgl-item__resizer::after) {
  border-color: rgba(148, 163, 184, 0.65);
}
:deep(.vgl-item--dragging) { z-index: 30; }
:deep(.vgl-item--dragging .widget) { box-shadow: 0 12px 40px rgba(0, 0, 0, 0.45); border-color: rgba(99, 102, 241, 0.6) !important; }
:deep(.vgl-item) { transition: transform 0.18s ease, width 0.18s ease, height 0.18s ease; }
:deep(.vgl-item--dragging), :deep(.vgl-item--resizing) { transition: none; }
</style>
