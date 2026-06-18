<template>
  <div>
    <!-- Header -->
    <div class="ds-head">
      <Skeleton width="40px" height="40px" radius="11px" />
      <Skeleton width="46px" height="46px" radius="13px" />
      <div class="ds-head-text">
        <Skeleton width="180px" height="22px" />
        <Skeleton width="120px" height="12px" />
      </div>
      <span style="flex:1" />
      <Skeleton width="100px" height="36px" radius="9px" />
    </div>

    <!-- Section cards -->
    <div v-for="n in sections" :key="n" class="ds-card">
      <div class="ds-card-head">
        <Skeleton width="34px" height="34px" radius="10px" />
        <Skeleton width="140px" height="15px" />
      </div>
      <div class="ds-card-body">
        <Skeleton v-for="i in 3" :key="i" height="13px" :width="['90%','75%','60%'][i-1]" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import Skeleton from './Skeleton.vue'
withDefaults(defineProps<{ sections?: number }>(), { sections: 3 })
</script>

<style scoped>
.ds-head { display: flex; align-items: center; gap: 14px; margin-bottom: 22px; }
.ds-head-text { display: flex; flex-direction: column; gap: 8px; }
.ds-card { background: rgba(255,255,255,0.035); border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; margin-bottom: 14px; overflow: hidden; }
.ds-card-head { display: flex; align-items: center; gap: 12px; padding: 16px 18px; border-bottom: 1px solid rgba(255,255,255,0.06); }
.ds-card-body { padding: 18px; display: flex; flex-direction: column; gap: 12px; }
</style>
