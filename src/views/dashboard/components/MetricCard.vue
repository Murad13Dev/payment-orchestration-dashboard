<template>
  <div class="metric-card" :style="cardStyle">
    <div class="flex items-start justify-between mb-4">
      <div class="metric-icon" :style="iconStyle">
        <i :class="['pi', icon]" style="font-size:16px" />
      </div>
      <span :class="['trend-badge', trend === 'warning' ? 'badge-warning' : 'badge-up']">
        <i :class="['pi', trend === 'warning' ? 'pi-clock' : 'pi-arrow-up']" style="font-size:9px" />
        {{ change }}
      </span>
    </div>

    <p class="metric-value">{{ value }}</p>
    <p class="metric-label">{{ label }}</p>
    <p class="metric-sub">{{ changeLabel }}</p>

    <div class="metric-glow" :style="glowStyle" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  label:       string
  value:       string
  change:      string
  changeLabel: string
  trend:       'up' | 'warning'
  icon:        string
  color:       string
}>()

const palette: Record<string, { icon: string; bg: string; glow: string }> = {
  blue:   { icon: '#60a5fa', bg: 'rgba(59,130,246,0.18)',   glow: 'rgba(59,130,246,0.12)' },
  green:  { icon: '#4ade80', bg: 'rgba(34,197,94,0.18)',    glow: 'rgba(34,197,94,0.12)' },
  purple: { icon: '#a78bfa', bg: 'rgba(139,92,246,0.18)',   glow: 'rgba(139,92,246,0.12)' },
  teal:   { icon: '#2dd4bf', bg: 'rgba(20,184,166,0.18)',   glow: 'rgba(20,184,166,0.12)' },
  orange: { icon: '#fbbf24', bg: 'rgba(245,158,11,0.18)',   glow: 'rgba(245,158,11,0.12)' },
}

const p = computed(() => palette[props.color] ?? palette.blue)

const cardStyle = computed(() => ({
  background: 'rgba(255,255,255,0.04)',
  border:     '1px solid rgba(255,255,255,0.08)',
  borderRadius: '18px',
  padding:    '22px',
  position:   'relative',
  overflow:   'hidden',
  cursor:     'default',
  transition: 'border-color 0.2s, transform 0.2s',
}))

const iconStyle = computed(() => ({
  width:          '42px',
  height:         '42px',
  borderRadius:   '12px',
  background:     p.value.bg,
  display:        'flex',
  alignItems:     'center',
  justifyContent: 'center',
  color:          p.value.icon,
  flexShrink:     '0',
}))

const glowStyle = computed(() => ({
  position:     'absolute',
  bottom:       '-30px',
  right:        '-30px',
  width:        '100px',
  height:       '100px',
  borderRadius: '50%',
  background:   p.value.glow,
  filter:       'blur(40px)',
  pointerEvents:'none',
}))
</script>

<style scoped>
.metric-card:hover {
  border-color: rgba(255,255,255,0.15) !important;
  transform: translateY(-1px);
}
.metric-value {
  font-size: 26px;
  font-weight: 900;
  color: #f1f5f9;
  letter-spacing: -0.04em;
  line-height: 1.1;
  margin-bottom: 4px;
}
.metric-label {
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin-bottom: 2px;
}
.metric-sub {
  font-size: 11px;
  color: #475569;
}
.trend-badge {
  display: flex;
  align-items: center;
  gap: 3px;
  font-size: 10px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 20px;
  flex-shrink: 0;
}
.badge-up {
  background: rgba(34,197,94,0.15);
  color: #4ade80;
}
.badge-warning {
  background: rgba(245,158,11,0.15);
  color: #fbbf24;
}
</style>
