<template>
  <div class="sk" :style="{ width, height, borderRadius: radius }" />
</template>

<script setup lang="ts">
withDefaults(defineProps<{ width?: string; height?: string; radius?: string }>(), {
  width: '100%', height: '14px', radius: '7px',
})
</script>

<style scoped>
.sk {
  background: linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.04) 75%);
  background-size: 200% 100%;
  animation: sk-shimmer 1.4s ease-in-out infinite;
}
@keyframes sk-shimmer { 0% { background-position: 200% 0 } 100% { background-position: -200% 0 } }
</style>
