<template>
  <div>
    <h1 class="text-2xl font-bold text-slate-800 mb-6">Risk Management</h1>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6">
      <!-- Blocked Emails -->
      <div class="bg-white rounded-xl border border-slate-200 p-5">
        <div class="flex items-center justify-between mb-4">
          <h2 class="font-semibold text-slate-700">Blocked Emails</h2>
          <Button icon="pi pi-plus" text rounded size="small" @click="addEmailDialog = true" />
        </div>
        <div class="space-y-2 max-h-64 overflow-y-auto">
          <div v-for="e in blockedEmails" :key="e.id"
               class="flex items-center justify-between py-1.5 border-b border-slate-50 text-sm">
            <span class="text-slate-700">{{ e.email }}</span>
            <Button icon="pi pi-trash" text rounded size="small" severity="danger" @click="deleteEmail(e.id)" />
          </div>
          <div v-if="!blockedEmails.length" class="text-slate-400 text-sm text-center py-4">No blocked emails</div>
        </div>
      </div>

      <!-- Blocked Countries -->
      <div class="bg-white rounded-xl border border-slate-200 p-5">
        <div class="flex items-center justify-between mb-4">
          <h2 class="font-semibold text-slate-700">Blocked Countries</h2>
          <Button icon="pi pi-plus" text rounded size="small" @click="addCountryDialog = true" />
        </div>
        <div class="space-y-2 max-h-64 overflow-y-auto">
          <div v-for="c in blockedCountries" :key="c.id"
               class="flex items-center justify-between py-1.5 border-b border-slate-50 text-sm">
            <span class="font-mono font-semibold text-slate-700">{{ c.countryCode }}</span>
            <Button icon="pi pi-trash" text rounded size="small" severity="danger" @click="deleteCountry(c.id)" />
          </div>
          <div v-if="!blockedCountries.length" class="text-slate-400 text-sm text-center py-4">No blocked countries</div>
        </div>
      </div>

      <!-- Velocity Limits -->
      <div class="bg-white rounded-xl border border-slate-200 p-5">
        <div class="flex items-center justify-between mb-4">
          <h2 class="font-semibold text-slate-700">Velocity Limits</h2>
          <Button icon="pi pi-plus" text rounded size="small" @click="addVelocityDialog = true" />
        </div>
        <div class="space-y-2 max-h-64 overflow-y-auto">
          <div v-for="v in velocityLimits" :key="v.id"
               class="flex items-center justify-between py-1.5 border-b border-slate-50 text-sm">
            <div>
              <span class="font-semibold text-slate-700">{{ v.dimension }}</span>
              <span class="text-slate-500"> — max {{ v.maxAttempts }} / {{ v.windowMinutes }}min</span>
            </div>
            <div class="flex items-center gap-1">
              <Tag :value="v.riskDecision" :severity="v.riskDecision === 'BLOCK' ? 'danger' : 'warn'" class="text-xs" />
              <Button icon="pi pi-trash" text rounded size="small" severity="danger" @click="deleteVelocity(v.id)" />
            </div>
          </div>
          <div v-if="!velocityLimits.length" class="text-slate-400 text-sm text-center py-4">No velocity limits</div>
        </div>
      </div>
    </div>

    <!-- Add Email -->
    <Dialog v-model:visible="addEmailDialog" header="Block Email" :modal="true" :style="{ width: '360px' }">
      <div class="space-y-3 pt-2">
        <InputText v-model="emailForm.email" class="w-full" placeholder="email@example.com" />
        <InputText v-model="emailForm.reason" class="w-full" placeholder="Reason (optional)" />
        <div class="flex justify-end gap-2">
          <Button label="Cancel" text @click="addEmailDialog = false" />
          <Button label="Block" severity="danger" @click="doBlockEmail" />
        </div>
      </div>
    </Dialog>

    <!-- Add Country -->
    <Dialog v-model:visible="addCountryDialog" header="Block Country" :modal="true" :style="{ width: '360px' }">
      <div class="space-y-3 pt-2">
        <InputText v-model="countryForm.countryCode" class="w-full" placeholder="US" maxlength="2" />
        <InputText v-model="countryForm.reason" class="w-full" placeholder="Reason (optional)" />
        <div class="flex justify-end gap-2">
          <Button label="Cancel" text @click="addCountryDialog = false" />
          <Button label="Block" severity="danger" @click="doBlockCountry" />
        </div>
      </div>
    </Dialog>

    <!-- Add Velocity Limit -->
    <Dialog v-model:visible="addVelocityDialog" header="Add Velocity Limit" :modal="true" :style="{ width: '400px' }">
      <div class="space-y-3 pt-2">
        <Select v-model="velocityForm.dimension" :options="['EMAIL','IP']" class="w-full" placeholder="Dimension" />
        <div class="grid grid-cols-2 gap-3">
          <InputText v-model.number="velocityForm.maxAttempts" class="w-full" placeholder="Max attempts" type="number" />
          <InputText v-model.number="velocityForm.windowMinutes" class="w-full" placeholder="Window (min)" type="number" />
        </div>
        <Select v-model="velocityForm.riskDecision" :options="['BLOCK','REVIEW','REQUIRE_3DS']" class="w-full" />
        <div class="flex justify-end gap-2">
          <Button label="Cancel" text @click="addVelocityDialog = false" />
          <Button label="Create" @click="doAddVelocity" />
        </div>
      </div>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { riskApi } from '@/api/risk'
import type { BlockedEmail, BlockedCountry, VelocityLimit } from '@/types'
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'

const blockedEmails    = ref<BlockedEmail[]>([])
const blockedCountries = ref<BlockedCountry[]>([])
const velocityLimits   = ref<VelocityLimit[]>([])
const addEmailDialog   = ref(false)
const addCountryDialog = ref(false)
const addVelocityDialog = ref(false)
const emailForm    = ref({ email: '', reason: '' })
const countryForm  = ref({ countryCode: '', reason: '' })
const velocityForm = ref({ dimension: 'EMAIL', maxAttempts: 10, windowMinutes: 60, riskDecision: 'BLOCK' })

async function load() {
  const [e, c, v] = await Promise.all([
    riskApi.listBlockedEmails(), riskApi.listBlockedCountries(), riskApi.listVelocityLimits()
  ])
  blockedEmails.value    = e.data.data
  blockedCountries.value = c.data.data
  velocityLimits.value   = v.data.data
}

async function doBlockEmail()   { await riskApi.blockEmail(emailForm.value);   addEmailDialog.value   = false; load() }
async function doBlockCountry() { await riskApi.blockCountry(countryForm.value); addCountryDialog.value = false; load() }
async function doAddVelocity()  { await riskApi.createVelocityLimit(velocityForm.value); addVelocityDialog.value = false; load() }
async function deleteEmail(id: string)   { await riskApi.unblockEmail(id);   load() }
async function deleteCountry(id: string) { await riskApi.unblockCountry(id); load() }
async function deleteVelocity(id: string){ await riskApi.deleteVelocityLimit(id); load() }

onMounted(() => load())
</script>
