<template>
  <div class="min-h-screen flex" style="background: #0f172a">
    <!-- Left: decorative panel -->
    <div class="hidden lg:flex flex-1 items-center justify-center p-16 relative overflow-hidden">
      <!-- Background blobs -->
      <div class="absolute inset-0 overflow-hidden">
        <div class="absolute -top-40 -left-40 w-96 h-96 rounded-full opacity-20"
             style="background: radial-gradient(circle, #3b82f6, transparent)" />
        <div class="absolute -bottom-40 -right-40 w-96 h-96 rounded-full opacity-15"
             style="background: radial-gradient(circle, #8b5cf6, transparent)" />
        <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full opacity-5"
             style="background: radial-gradient(circle, #06b6d4, transparent)" />
      </div>

      <!-- Content -->
      <div class="relative z-10 max-w-md">
        <div class="flex items-center gap-3 mb-12">
          <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-xl">
            <i class="pi pi-credit-card text-white text-lg" />
          </div>
          <div>
            <p class="font-bold text-white text-xl leading-tight">Payment Orchestration</p>
            <p class="text-slate-400 text-sm leading-tight">Platform</p>
          </div>
        </div>

        <h2 class="text-4xl font-bold text-white mb-4 leading-tight">
          The complete<br/>
          <span style="background: linear-gradient(135deg, #3b82f6, #8b5cf6); -webkit-background-clip: text; -webkit-text-fill-color: transparent">
            payment platform
          </span>
        </h2>
        <p class="text-slate-400 text-lg leading-relaxed mb-12">
          Manage merchants, route payments, process settlements and monitor your entire payment ecosystem from one place.
        </p>

        <!-- Stats -->
        <div class="grid grid-cols-3 gap-4">
          <div v-for="stat in stats" :key="stat.label"
               class="p-4 rounded-xl border border-white/10"
               style="background: rgba(255,255,255,0.05)">
            <p class="text-2xl font-bold text-white">{{ stat.value }}</p>
            <p class="text-slate-400 text-xs mt-0.5">{{ stat.label }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Right: form -->
    <div class="flex-1 lg:max-w-md flex items-center justify-center p-8 relative"
         style="background: rgba(0,0,0,0.3); border-left: 1px solid rgba(255,255,255,0.06)">
      <div class="w-full max-w-sm">
        <RouterView />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const stats = [
  { value: '55+', label: 'Features' },
  { value: '4×',  label: 'Versions'  },
  { value: '99%', label: 'Uptime'    }
]
</script>
