<template>
  <div>
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-slate-800">Dashboard</h1>
      <p class="text-slate-400 text-sm mt-0.5">Payment Orchestration — Admin Backoffice</p>
    </div>

    <!-- Stats -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      <StatCard icon="pi-building"     color="blue"   label="Merchants"    :value="stats.merchants" to="/business-entities" />
      <StatCard icon="pi-server"       color="purple" label="Providers"    :value="stats.providers" to="/business-entities" />
      <StatCard icon="pi-tablet"       color="teal"   label="PSP Terminals":value="stats.terminals" to="/terminals" />
      <StatCard icon="pi-shopping-bag" color="emerald"label="Shops"        :value="stats.shops"     to="/shops" />
    </div>

    <!-- Quick links -->
    <div class="bg-white rounded-xl border border-slate-200 p-6">
      <h2 class="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Quick Setup Flow</h2>
      <div class="flex items-center gap-3 flex-wrap text-sm">
        <router-link to="/business-entities"
          class="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-medium transition-colors">
          <i class="pi pi-building text-sm" /> Merchant / Provider
        </router-link>
        <i class="pi pi-arrow-right text-slate-300" />
        <router-link to="/terminals"
          class="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 font-medium transition-colors">
          <i class="pi pi-tablet text-sm" /> PSP Terminal
        </router-link>
        <i class="pi pi-arrow-right text-slate-300" />
        <router-link to="/shops"
          class="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-medium transition-colors">
          <i class="pi pi-shopping-bag text-sm" /> Shop
        </router-link>
        <i class="pi pi-arrow-right text-slate-300" />
        <span class="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-50 text-slate-500 font-medium">
          <i class="pi pi-sitemap text-sm" /> Connectors
        </span>
        <i class="pi pi-arrow-right text-slate-300" />
        <span class="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-50 text-slate-500 font-medium">
          <i class="pi pi-key text-sm" /> API Keys
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, defineComponent, h } from 'vue'
import { useRouter } from 'vue-router'
import { businessEntityApi } from '@/api/businessEntities'
import { terminalApi }        from '@/api/terminals'
import { shopApi }            from '@/api/shops'

const router = useRouter()
const stats  = ref({ merchants: 0, providers: 0, terminals: 0, shops: 0 })

onMounted(async () => {
  const [mRes, pRes, termRes, shopRes] = await Promise.allSettled([
    businessEntityApi.list({ page: 0, size: 1, entityType: 'MERCHANT' }),
    businessEntityApi.list({ page: 0, size: 1, entityType: 'PROVIDER' }),
    terminalApi.list({ page: 0, size: 1 }),
    shopApi.list({ page: 0, size: 1 })
  ])
  if (mRes.status    === 'fulfilled') stats.value.merchants = mRes.value.data.data.totalElements
  if (pRes.status    === 'fulfilled') stats.value.providers = pRes.value.data.data.totalElements
  if (termRes.status === 'fulfilled') stats.value.terminals = termRes.value.data.data.totalElements
  if (shopRes.status === 'fulfilled') stats.value.shops     = shopRes.value.data.data.totalElements
})

const StatCard = defineComponent({
  props: ['icon', 'color', 'label', 'value', 'to'],
  setup(props) {
    const bg: Record<string, string> = { blue:'bg-blue-50', purple:'bg-purple-50', teal:'bg-teal-50', emerald:'bg-emerald-50' }
    const ic: Record<string, string> = { blue:'text-blue-600', purple:'text-purple-600', teal:'text-teal-600', emerald:'text-emerald-600' }
    return () => h('div', {
      class: 'bg-white rounded-xl border border-slate-200 p-5 flex items-center gap-4 cursor-pointer hover:shadow-sm transition-shadow',
      onClick: () => props.to && router.push(props.to)
    }, [
      h('div', { class: `w-10 h-10 rounded-xl ${bg[props.color]} flex items-center justify-center flex-shrink-0` }, [
        h('i', { class: `pi ${props.icon} text-base ${ic[props.color]}` })
      ]),
      h('div', {}, [
        h('p', { class: 'text-2xl font-black text-slate-800 leading-tight' }, props.value),
        h('p', { class: 'text-xs text-slate-400 mt-0.5' }, props.label)
      ])
    ])
  }
})
</script>
