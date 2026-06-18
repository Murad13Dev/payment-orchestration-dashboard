<template>
  <div :class="sizeClass"
       :style="{ background: (logoUrl && !imgError) ? 'rgba(255,255,255,0.1)' : color }"
       class="rounded-lg overflow-hidden flex items-center justify-center flex-shrink-0">
    <img v-if="logoUrl && !imgError"
         :src="logoUrl"
         :alt="brand"
         class="w-full h-full object-contain p-1"
         @error="imgError = true" />
    <span v-else
          class="flex items-center justify-center text-white font-bold leading-none w-full h-full"
          :class="initialsSize">
      {{ initials }}
    </span>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { providerLogoUrl, brandColor, brandInitials } from '@/composables/useBrand'

const props = defineProps<{
  brand?:  string
  name?:   string
  size?:   'xs' | 'sm' | 'md' | 'lg'
}>()

const imgError = ref(false)
const logoUrl  = computed(() => providerLogoUrl(props.brand ?? props.name))
const color    = computed(() => brandColor(props.brand ?? props.name))
const initials = computed(() => brandInitials(props.brand ?? props.name))

const sizeClass    = computed(() => ({
  xs: 'w-6 h-6',
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-12 h-12'
}[props.size ?? 'sm']))

const initialsSize = computed(() => ({
  xs: 'text-[9px]',
  sm: 'text-[11px]',
  md: 'text-xs',
  lg: 'text-sm'
}[props.size ?? 'sm']))
</script>
