<template>
  <div class="page-header">
    <div class="ph-main">
      <div class="ph-icon"><i :class="['pi', icon]" /></div>
      <div class="ph-text">
        <h1 class="ph-title">{{ title }}</h1>
        <p v-if="subtitle" class="ph-subtitle">{{ subtitle }}</p>
      </div>
    </div>
    <div v-if="$slots.default" class="ph-actions"><slot /></div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ icon: string; title: string; subtitle?: string }>()
</script>

<style scoped>
.page-header {
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  flex-wrap: wrap; margin-bottom: 22px;
}
.ph-main { display: flex; align-items: center; gap: 14px; min-width: 0; }
.ph-icon {
  width: 46px; height: 46px; border-radius: 13px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center; font-size: 19px; color: #fff;
  background: linear-gradient(135deg, #3b82f6, #6366f1);
  box-shadow: 0 6px 18px rgba(99, 102, 241, 0.32);
}
.ph-text { min-width: 0; }
.ph-title { font-size: 24px; font-weight: 800; color: #f1f5f9; letter-spacing: -0.035em; line-height: 1.1; }
.ph-subtitle { font-size: 13px; color: #64748b; margin-top: 3px; }
.ph-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }

@media (max-width: 640px) {
  .ph-actions { width: 100%; }
}
</style>
