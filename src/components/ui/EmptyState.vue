<template>
  <div class="empty-state">
    <div class="es-icon"><i :class="['pi', icon]" /></div>
    <h3 class="es-title">{{ title }}</h3>
    <p v-if="message" class="es-message">{{ message }}</p>
    <div v-if="$slots.default" class="es-actions"><slot /></div>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ icon?: string; title: string; message?: string }>(), { icon: 'pi-inbox' })
</script>

<style scoped>
.empty-state {
  display: flex; flex-direction: column; align-items: center; text-align: center;
  padding: 44px 20px;
}
.es-icon {
  width: 64px; height: 64px; border-radius: 18px; margin-bottom: 16px;
  display: flex; align-items: center; justify-content: center; font-size: 26px;
  color: #a5b4fc; background: rgba(99, 102, 241, 0.1); border: 1px solid rgba(99, 102, 241, 0.18);
}
.es-title { font-size: 15px; font-weight: 700; color: #cbd5e1; letter-spacing: -0.01em; }
.es-message { font-size: 12.5px; color: #64748b; margin-top: 6px; max-width: 320px; line-height: 1.5; }
.es-actions { margin-top: 18px; display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
</style>
