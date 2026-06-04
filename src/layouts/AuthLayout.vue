<template>
  <div class="min-h-screen flex items-center justify-center p-6" style="background: #0f172a">
    <!-- Subtle background blobs -->
    <div class="fixed inset-0 overflow-hidden pointer-events-none">
      <div class="absolute -top-40 -left-40 w-96 h-96 rounded-full opacity-10"
           style="background: radial-gradient(circle, #3b82f6, transparent)" />
      <div class="absolute -bottom-40 -right-40 w-96 h-96 rounded-full opacity-10"
           style="background: radial-gradient(circle, #8b5cf6, transparent)" />
    </div>

    <div class="w-full max-w-sm relative z-10">
      <RouterView />
    </div>
  </div>
</template>
