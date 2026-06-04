<template>
  <img
    v-if="src && !err"
    :src="src"
    :alt="code"
    :width="size === 'sm' ? 18 : size === 'md' ? 24 : 20"
    :height="size === 'sm' ? 13 : size === 'md' ? 18 : 15"
    class="rounded-sm object-cover flex-shrink-0 inline-block"
    :class="imgClass"
    @error="err = true"
  />
  <!-- Fallback: country code text -->
  <span v-else
        class="text-[10px] font-bold text-slate-500 bg-slate-100 px-1 rounded flex-shrink-0">
    {{ code?.toUpperCase() || '?' }}
  </span>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'

const props = defineProps<{
  code?:     string   // ISO 2-letter country code
  size?:     'sm' | 'md' | 'lg'
  imgClass?: string
}>()

const err = ref(false)

const src = computed(() => {
  if (!props.code || props.code.length !== 2) return null
  return `https://flagcdn.com/w40/${props.code.toLowerCase()}.png`
})
</script>
