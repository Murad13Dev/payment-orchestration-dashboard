<template>
  <div class="min-h-screen bg-slate-100 flex items-center justify-center p-4">
    <div class="w-full max-w-md">
      <div class="text-center mb-8">
        <div class="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-600 mb-4">
          <i class="pi pi-credit-card text-white text-2xl" />
        </div>
        <h1 class="text-2xl font-bold text-slate-800">Payment Orchestration</h1>
        <p class="text-slate-500 text-sm mt-1">Admin Dashboard</p>
      </div>
      <RouterView />
    </div>
  </div>
</template>
