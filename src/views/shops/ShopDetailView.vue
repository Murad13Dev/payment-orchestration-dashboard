<template>
  <div v-if="shop">
    <!-- Header -->
    <div class="detail-header">
      <button class="back-btn" @click="router.push('/shops')"><i class="pi pi-arrow-left" /></button>
      <span class="entity-chip"><i class="pi pi-shopping-bag" /></span>
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-3 flex-wrap">
          <h1 class="text-2xl font-bold" style="color:#f1f5f9;letter-spacing:-0.03em">{{ shop.displayName || shop.name }}</h1>
          <Tag :value="shop.status" :severity="shop.status === 'ACTIVE' ? 'success' : 'warn'" />
        </div>
        <button
          class="text-indigo-400 hover:text-indigo-300 hover:underline text-sm transition-colors text-left mt-1"
          @click="router.push(`/merchants/${shop.merchantId}`)"
        >{{ shop.merchantName }}</button>
      </div>
      <Button label="Preview Checkout" icon="pi pi-eye" outlined size="small"
              @click="router.push(`/shops/${shopId}/checkout-preview`)" />
      <Button
        :label="shop.status === 'ACTIVE' ? 'Disable' : 'Enable'"
        :severity="shop.status === 'ACTIVE' ? 'danger' : 'success'"
        outlined size="small" :loading="togglingStatus" @click="toggleShopStatus"
      />
      <Button label="Edit" icon="pi pi-pencil" outlined size="small" @click="showEditDialog = true" />
    </div>

    <!-- ── Sticky section navigation ── -->
    <DetailSectionNav :items="sectionNav" />

    <!-- ── Stacked collapsible sections ── -->
    <div class="detail-sections">
        <CollapsibleSection title="Setup Health" icon="pi-verified">
          <div class="health-panel">
            <HealthRing :value="setupScore" :size="118" label="Ready" />
            <div class="health-checks">
              <div v-for="ch in setupChecks" :key="ch.label" class="health-check">
                <span class="hc-ic" :class="ch.ok ? 'ok' : 'bad'"><i :class="['pi', ch.ok ? 'pi-check' : 'pi-times']" /></span>
                <div class="min-w-0">
                  <p class="hc-label">{{ ch.label }}</p>
                  <p class="hc-hint">{{ ch.hint }}</p>
                </div>
              </div>
            </div>
          </div>
        </CollapsibleSection>

        <CollapsibleSection title="Basic Info" icon="pi-info-circle">
          <div class="max-w-2xl space-y-4">
            <div class="rounded-xl p-5" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08)">
              <h3 class="font-semibold mb-4" style="color:#cbd5e1">Shop Information</h3>
              <div class="grid grid-cols-2 gap-3 text-sm">
                <div><span style="color:#475569">Name: </span><span class="font-medium" style="color:#cbd5e1">{{ shop.name }}</span></div>
                <div><span style="color:#475569">Display: </span><span class="font-medium" style="color:#cbd5e1">{{ shop.displayName || '—' }}</span></div>
                <div><span style="color:#475569">URL: </span><span class="font-medium" style="color:#cbd5e1">{{ shop.url || '—' }}</span></div>
                <div><span style="color:#475569">Country: </span><span class="font-medium" style="color:#cbd5e1">{{ shop.addressCountry || '—' }}</span></div>
                <div><span style="color:#475569">Return URL: </span><span class="font-medium" style="color:#cbd5e1">{{ shop.returnUrl || '—' }}</span></div>
                <div><span style="color:#475569">Webhook: </span><span class="font-medium" style="color:#cbd5e1">{{ shop.webhookUrl || '—' }}</span></div>
              </div>
            </div>
            <div class="rounded-xl p-5" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08)">
              <h3 class="font-semibold mb-2" style="color:#cbd5e1">Signing Key</h3>
              <div class="flex items-center gap-3">
                <code class="flex-1 px-3 py-2 rounded-lg text-sm font-mono" style="background:rgba(255,255,255,0.06);color:#cbd5e1">{{ shop.signingKeyMasked }}</code>
                <Button label="Regenerate" icon="pi pi-refresh" severity="danger" outlined size="small"
                        :loading="regenerating" @click="regenerateKey" />
              </div>
            </div>
          </div>
        </CollapsibleSection>

        <CollapsibleSection title="Processing" icon="pi-cog">
          <div class="max-w-xl rounded-xl p-5" v-if="processing" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08)">
            <h3 class="font-semibold mb-4" style="color:#cbd5e1">Processing Settings</h3>
            <div class="space-y-3">
              <div v-for="(label, key) in processingFields" :key="key"
                   class="flex items-start gap-3 p-3 rounded-lg" style="border:1px solid rgba(255,255,255,0.08)">
                <ToggleSwitch v-model="(processing as any)[key]" @change="saveProcessing" />
                <div>
                  <p class="font-medium text-sm" style="color:#cbd5e1">{{ label.title }}</p>
                  <p class="text-xs" style="color:#64748b">{{ label.desc }}</p>
                </div>
              </div>
            </div>
          </div>
        </CollapsibleSection>

        <CollapsibleSection title="Checkout Settings" icon="pi-sliders-h">
          <div class="max-w-2xl rounded-xl p-5" v-if="checkout" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08)">
            <h3 class="font-semibold mb-4" style="color:#cbd5e1">Checkout Settings</h3>
            <form @submit.prevent="saveCheckout">
              <div class="grid grid-cols-2 gap-3 mb-4">
                <div v-for="(label, key) in booleanCheckoutFields" :key="key"
                     class="flex items-center gap-2">
                  <ToggleSwitch v-model="(checkout as any)[key]" />
                  <span class="text-sm">{{ label }}</span>
                </div>
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium" style="color:#cbd5e1">Checkout Timeout (min)</label>
                  <InputNumber v-model="checkout.checkoutTimeoutMinutes" :min="1" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium" style="color:#cbd5e1">In Progress Timeout (sec)</label>
                  <InputNumber v-model="checkout.inProgressTimeoutSec" :min="1" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium" style="color:#cbd5e1">Cascade Confirm Timeout (sec)</label>
                  <InputNumber v-model="checkout.cascadingConfirmationTimeoutSec" :min="1" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium" style="color:#cbd5e1">Result Redirect Timeout (sec)</label>
                  <InputNumber v-model="checkout.resultPageRedirectTimeoutSec" :min="1" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium" style="color:#cbd5e1">Checkout URL</label>
                  <InputText v-model="checkout.checkoutUrl" placeholder="https://checkout.example.com/pay/{id}" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium" style="color:#cbd5e1">Theme Code</label>
                  <InputText v-model="checkout.checkoutThemeCode" placeholder="default" />
                </div>
              </div>
              <Button label="Save Settings" type="submit" :loading="savingCheckout" size="small" class="mt-4" />
            </form>
          </div>
        </CollapsibleSection>

        <CollapsibleSection title="Payment Routing" icon="pi-sitemap">
          <RoutingMap :shop-name="shop.displayName || shop.name" :connectors="connectors" />
        </CollapsibleSection>

        <CollapsibleSection title="Connectors" icon="pi-link" :count="connectors.length">
          <template #actions>
            <Button label="Add Connector" icon="pi pi-plus" size="small" @click="openAddConnector" />
          </template>
          <div class="overflow-hidden -mx-2">
            <DataTable :value="connectors" :loading="loadingConnectors"
                       row-hover class="cursor-pointer"
                       @row-click="e => openConnectorDetail(e.data)">
              <Column field="name" header="Name" />
              <Column field="paymentMethod" header="Method" style="width:110px">
                <template #body="{ data }"><Tag :value="data.paymentMethod || '—'" severity="info" /></template>
              </Column>
              <Column field="terminalCurrency" header="Curr." style="width:70px" />
              <Column field="priority" header="Pri." style="width:55px" />
              <Column field="weight" header="Wt." style="width:55px" />
              <Column header="DP Comm" style="width:100px">
                <template #body="{ data }">
                  <span class="text-xs">{{ data.dpMinCommission || 0 }} / {{ data.dpCommissionPercent || 0 }}%</span>
                </template>
              </Column>
              <Column header="WD Comm" style="width:100px">
                <template #body="{ data }">
                  <span class="text-xs">{{ data.wdMinCommission || 0 }} / {{ data.wdCommissionPercent || 0 }}%</span>
                </template>
              </Column>
              <Column header="Status" style="width:100px">
                <template #body="{ data }">
                  <Tag :value="data.status" :severity="data.status === 'ACTIVE' ? 'success' : 'danger'" />
                </template>
              </Column>
              <Column header="" style="width:50px">
                <template #body="{ data }">
                  <div class="flex items-center gap-1" @click.stop>
                    <Button :icon="data.status === 'ACTIVE' ? 'pi pi-ban' : 'pi pi-check'"
                            :severity="data.status === 'ACTIVE' ? 'danger' : 'success'"
                            text rounded size="small" @click="toggleConnectorStatus(data)" />
                  </div>
                </template>
              </Column>
              <template #empty><EmptyState icon="pi-link" title="No connectors" message="Add a connector to route this shop's payments to a PSP terminal." /></template>
            </DataTable>
          </div>

          <!-- Connector Detail Dialog (inline — no page navigation needed) -->
          <Dialog v-model:visible="showConnectorDetail"
                  :header="activeConnector?.name ?? 'Connector'"
                  :modal="true" :style="{ width: '620px' }">
            <div v-if="activeConnector" class="pt-2 space-y-4">
              <!-- Status + breadcrumb -->
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-2 text-xs" style="color:#475569">
                  <span>{{ activeConnector.pspTerminalName }}</span>
                  <i class="pi pi-angle-right" />
                  <span>{{ activeConnector.providerName }}</span>
                </div>
                <div class="flex items-center gap-2">
                  <Tag :value="activeConnector.status" :severity="activeConnector.status === 'ACTIVE' ? 'success' : 'danger'" />
                  <Button :label="activeConnector.status === 'ACTIVE' ? 'Disable' : 'Enable'"
                          :severity="activeConnector.status === 'ACTIVE' ? 'danger' : 'success'"
                          size="small" outlined @click="toggleActiveConnectorStatus" />
                </div>
              </div>

              <!-- Routing + Commission grid -->
              <div class="grid grid-cols-2 gap-3 text-sm rounded-xl p-4" style="background:rgba(255,255,255,0.04)">
                <div><span class="text-xs" style="color:#475569">Method</span><p class="font-medium" style="color:#cbd5e1">{{ activeConnector.paymentMethod || '—' }}</p></div>
                <div><span class="text-xs" style="color:#475569">Currency</span><p class="font-medium font-mono" style="color:#cbd5e1">{{ activeConnector.terminalCurrency || '—' }}</p></div>
                <div><span class="text-xs" style="color:#475569">Priority</span><p class="font-medium" style="color:#cbd5e1">{{ activeConnector.priority }}</p></div>
                <div><span class="text-xs" style="color:#475569">Weight</span><p class="font-medium" style="color:#cbd5e1">{{ activeConnector.weight }}</p></div>
                <div><span class="text-xs" style="color:#475569">DP Min / %</span><p class="font-medium font-mono" style="color:#cbd5e1">{{ activeConnector.dpMinCommission ?? 0 }} / {{ activeConnector.dpCommissionPercent ?? 0 }}%</p></div>
                <div><span class="text-xs" style="color:#475569">WD Min / %</span><p class="font-medium font-mono" style="color:#cbd5e1">{{ activeConnector.wdMinCommission ?? 0 }} / {{ activeConnector.wdCommissionPercent ?? 0 }}%</p></div>
              </div>

              <!-- Filters -->
              <div>
                <div class="flex items-center justify-between mb-2">
                  <p class="text-sm font-semibold" style="color:#cbd5e1">Routing Filters</p>
                  <Button v-if="!editingConnectorFilters" label="Edit" icon="pi pi-pencil"
                          text size="small" @click="startEditConnectorFilters" />
                </div>
                <div v-if="!editingConnectorFilters">
                  <div v-if="activeConnector.filters?.length" class="space-y-1.5">
                    <div v-for="f in activeConnector.filters" :key="f.id"
                         class="flex items-center justify-between px-3 py-2 rounded-lg text-xs"
                         style="background:rgba(255,255,255,0.04)">
                      <span class="font-medium uppercase tracking-wide" style="color:#94a3b8">{{ f.filterType.replace(/_/g, ' ') }}</span>
                      <code class="px-2 py-0.5 rounded font-mono" style="color:#cbd5e1;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08)">{{ f.filterValue }}</code>
                    </div>
                  </div>
                  <p v-else class="text-xs" style="color:#475569">No filters — connector accepts all traffic</p>
                </div>
                <div v-else class="space-y-2">
                  <div v-for="(f, i) in connectorFilterRows" :key="i" class="flex gap-2 items-start">
                    <Select v-model="f.filterType" :options="connectorFilterTypeOptions"
                            option-label="label" option-value="value" placeholder="Type" class="flex-1" />
                    <InputText v-model="f.filterValue" placeholder="Value" class="flex-1" />
                    <Button icon="pi pi-trash" severity="danger" text rounded size="small"
                            @click="connectorFilterRows.splice(i, 1)" />
                  </div>
                  <Button label="Add Filter" icon="pi pi-plus" text size="small"
                          @click="connectorFilterRows.push({ filterType: '', filterValue: '' })" />
                  <div class="flex gap-2 pt-1" style="border-top:1px solid rgba(255,255,255,0.07)">
                    <Button label="Cancel" severity="secondary" text size="small"
                            @click="editingConnectorFilters = false" />
                    <Button label="Save Filters" size="small" :loading="savingConnectorFilters"
                            @click="saveActiveConnectorFilters" />
                  </div>
                </div>
              </div>
            </div>
          </Dialog>

          <Dialog v-model:visible="showAddConnector" header="Add Connector" :modal="true" :style="{ width: '580px' }">
            <form class="pt-2" @submit.prevent="handleAddConnector">
              <div class="grid grid-cols-2 gap-4">
                <div class="col-span-2 flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Terminal *</label>
                  <Select v-model="connectorForm.pspTerminalId" :options="terminals"
                          option-label="name" option-value="id"
                          :loading="loadingTerminals" placeholder="Select terminal" required
                          @change="onTerminalSelect">
                    <template #option="{ option }">
                      <div class="flex flex-col">
                        <span class="text-sm font-medium">{{ option.name }}</span>
                        <span class="text-xs" style="color:#64748b">{{ option.providerBrand }} · {{ option.providerName }}</span>
                      </div>
                    </template>
                  </Select>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Payment Method</label>
                  <Select v-model="connectorForm.paymentMethod" :options="paymentMethodOptions"
                          option-label="label" option-value="value" show-clear />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Terminal Currency</label>
                  <InputText v-model="connectorForm.terminalCurrency" maxlength="3" placeholder="USD" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Priority</label>
                  <InputNumber v-model="connectorForm.priority" :min="1" :max="100" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Weight</label>
                  <InputNumber v-model="connectorForm.weight" :min="1" :max="1000" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">DP Min Commission</label>
                  <InputNumber v-model="connectorForm.dpMinCommission" mode="decimal" :min="0" :min-fraction-digits="2" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">DP Commission %</label>
                  <InputNumber v-model="connectorForm.dpCommissionPercent" mode="decimal" :min="0" :max="100" :min-fraction-digits="4" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">WD Min Commission</label>
                  <InputNumber v-model="connectorForm.wdMinCommission" mode="decimal" :min="0" :min-fraction-digits="2" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">WD Commission %</label>
                  <InputNumber v-model="connectorForm.wdCommissionPercent" mode="decimal" :min="0" :max="100" :min-fraction-digits="4" />
                </div>
              </div>
              <div class="flex justify-end gap-2 pt-4">
                <Button label="Cancel" severity="secondary" text @click="showAddConnector = false" />
                <Button label="Add" type="submit" :loading="savingConnector" />
              </div>
            </form>
          </Dialog>
        </CollapsibleSection>

        <CollapsibleSection title="Checkout Options" icon="pi-credit-card" :count="checkoutOptions.length">
          <template #actions>
            <Button label="Add Option" icon="pi pi-plus" size="small" @click="openAddOption" />
          </template>
          <div class="overflow-hidden -mx-2">
            <DataTable :value="checkoutOptions" :loading="loadingOptions">
              <Column field="name" header="Name" />
              <Column field="paymentMethod" header="Method" style="width:110px">
                <template #body="{ data }"><Tag :value="data.paymentMethod" severity="info" /></template>
              </Column>
              <Column field="paymentType" header="Type" style="width:100px">
                <template #body="{ data }"><Tag :value="data.paymentType" severity="secondary" /></template>
              </Column>
              <Column field="currency" header="Curr." style="width:70px" />
              <Column field="sortOrder" header="Sort" style="width:60px" />
              <Column header="Status" style="width:110px">
                <template #body="{ data }">
                  <Tag :value="data.status" :severity="data.status === 'ENABLED' ? 'success' : 'danger'" />
                </template>
              </Column>
              <Column header="" style="width:110px">
                <template #body="{ data }">
                  <div class="flex items-center gap-1">
                    <Button icon="pi pi-pencil" text rounded size="small" v-tooltip="'Edit'"
                            @click="openEditOption(data)" />
                    <Button icon="pi pi-list" text rounded size="small" v-tooltip="'Additional Fields'"
                            @click="openAdditionalFields(data)" />
                    <Button :icon="data.status === 'ENABLED' ? 'pi pi-ban' : 'pi pi-check'"
                            :severity="data.status === 'ENABLED' ? 'danger' : 'success'"
                            text rounded size="small" @click="toggleOptionStatus(data)" />
                  </div>
                </template>
              </Column>
              <template #empty><EmptyState icon="pi-credit-card" title="No checkout options" message="Add a checkout option to offer a payment method on this shop." /></template>
            </DataTable>
          </div>

          <!-- Edit Checkout Option -->
          <Dialog v-model:visible="showEditOption" header="Edit Checkout Option" :modal="true" :style="{ width: '440px' }">
            <form class="pt-2 flex flex-col gap-4" @submit.prevent="saveEditOption">
              <div class="flex flex-col gap-1.5">
                <label class="text-sm font-medium text-slate-700">Name *</label>
                <InputText v-model="editOptionForm.name" required />
              </div>
              <div class="flex flex-col gap-1.5">
                <label class="text-sm font-medium text-slate-700">Sort Order</label>
                <InputNumber v-model="editOptionForm.sortOrder" :min="0" />
              </div>
              <div class="flex justify-end gap-2 pt-2">
                <Button label="Cancel" severity="secondary" text @click="showEditOption = false" />
                <Button label="Save" type="submit" :loading="savingEditOption" />
              </div>
            </form>
          </Dialog>

          <!-- Additional Fields -->
          <Dialog v-model:visible="showAdditionalFields" header="Additional Fields" :modal="true" :style="{ width: '560px' }">
            <div class="pt-2">
              <p class="text-xs mb-3" style="color:#475569">Select which fields will appear on the checkout page for this option.</p>
              <div v-if="loadingAdditionalFields" class="py-6 text-center text-sm" style="color:#475569">Loading…</div>
              <div v-else class="space-y-1.5 max-h-[420px] overflow-auto pr-1">
                <div v-for="f in additionalFieldSelections" :key="f.fieldType"
                     class="flex items-center justify-between p-2.5 rounded-lg border border-transparent"
                     :class="f.checked ? 'border-blue-900/30' : ''"
                     :style="f.checked ? 'background:rgba(59,130,246,0.08)' : ''">
                  <div class="flex items-center gap-2.5">
                    <Checkbox v-model="f.checked" :binary="true" />
                    <span class="text-sm" style="color:#cbd5e1">{{ f.label }}</span>
                  </div>
                  <div v-if="f.checked" class="flex items-center gap-2">
                    <span class="text-xs" style="color:#475569">Required</span>
                    <ToggleSwitch v-model="f.required" />
                  </div>
                </div>
              </div>
              <div class="flex justify-end gap-2 pt-4 mt-3" style="border-top:1px solid rgba(255,255,255,0.07)">
                <Button label="Cancel" severity="secondary" text @click="showAdditionalFields = false" />
                <Button label="Save Fields" :loading="savingAdditionalFields" @click="saveAdditionalFields" />
              </div>
            </div>
          </Dialog>

          <Dialog v-model:visible="showAddOption" header="Add Checkout Option" :modal="true" :style="{ width: '640px' }">
            <form class="pt-2" @submit.prevent="handleAddOption">
              <div class="grid grid-cols-2 gap-4">
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Name *</label>
                  <InputText v-model="optionForm.name" required />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">State *</label>
                  <Select v-model="optionForm.status" :options="checkoutStatusOptions"
                          option-label="label" option-value="value" required />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Custom Name</label>
                  <InputText v-model="optionForm.customName" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Payment Method *</label>
                  <Select v-model="optionForm.paymentMethod" :options="paymentMethodOptions"
                          option-label="label" option-value="value" required />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Payment Type *</label>
                  <Select v-model="optionForm.paymentType" :options="paymentTypeOptions"
                          option-label="label" option-value="value" required />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Currency (ISO 3)</label>
                  <InputText v-model="optionForm.currency" maxlength="3" placeholder="USD" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Customer Country (ISO 2)</label>
                  <InputText v-model="optionForm.customerCountry" maxlength="2" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Min Amount</label>
                  <InputNumber v-model="optionForm.minAmount" mode="decimal" :min="0" :min-fraction-digits="2" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Max Amount</label>
                  <InputNumber v-model="optionForm.maxAmount" mode="decimal" :min="0" :min-fraction-digits="2" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Default Amount</label>
                  <InputNumber v-model="optionForm.defaultAmount" mode="decimal" :min="0" :min-fraction-digits="2" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Predefined Amount 1</label>
                  <InputNumber v-model="optionForm.predefinedAmount1" mode="decimal" :min="0" :min-fraction-digits="2" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Predefined Amount 2</label>
                  <InputNumber v-model="optionForm.predefinedAmount2" mode="decimal" :min="0" :min-fraction-digits="2" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Predefined Amount 3</label>
                  <InputNumber v-model="optionForm.predefinedAmount3" mode="decimal" :min="0" :min-fraction-digits="2" />
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Sort Order</label>
                  <InputNumber v-model="optionForm.sortOrder" :min="0" />
                </div>
                <div class="col-span-2 flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Connector (optional)</label>
                  <Select v-model="optionForm.connectorId" :options="connectors"
                          option-label="name" option-value="id"
                          placeholder="Link to connector…" show-clear />
                </div>
                <div class="col-span-2 flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Routing Group</label>
                  <InputText v-model="optionForm.routingGroup" />
                </div>
                <div class="col-span-2 flex flex-col gap-1.5">
                  <label class="text-sm font-medium text-slate-700">Footer Text</label>
                  <InputText v-model="optionForm.footerText" />
                </div>
                <div class="col-span-2 flex items-center gap-2">
                  <ToggleSwitch v-model="optionForm.exitIframe" />
                  <span class="text-sm">Exit Iframe</span>
                </div>
              </div>
              <div class="flex justify-end gap-2 pt-4">
                <Button label="Cancel" severity="secondary" text @click="showAddOption = false" />
                <Button label="Add" type="submit" :loading="savingOption" />
              </div>
            </form>
          </Dialog>
        </CollapsibleSection>

        <CollapsibleSection title="API Keys" icon="pi-key" :count="apiKeys.length">
          <template #actions>
            <Button label="Create API Key" icon="pi pi-plus" size="small" @click="openCreateKey" />
          </template>
          <div class="overflow-hidden -mx-2">
            <DataTable :value="apiKeys" :loading="loadingKeys">
              <Column field="name" header="Name" />
              <Column header="Public Key" style="width:230px">
                <template #body="{ data }">
                  <code class="text-xs px-2 py-0.5 rounded font-mono" style="background:rgba(59,130,246,0.15);color:#93c5fd">{{ data.publicKey || '—' }}</code>
                </template>
              </Column>
              <Column header="Secret Key" style="width:180px">
                <template #body="{ data }">
                  <code class="text-xs px-2 py-0.5 rounded font-mono" style="background:rgba(255,255,255,0.06);color:#94a3b8">{{ data.secretKeyMasked }}</code>
                </template>
              </Column>
              <Column header="Status" style="width:100px">
                <template #body="{ data }">
                  <Tag :value="data.status" :severity="data.status === 'ACTIVE' ? 'success' : 'danger'" />
                </template>
              </Column>
              <Column header="" style="width:60px">
                <template #body="{ data }">
                  <Button :icon="data.status === 'ACTIVE' ? 'pi pi-ban' : 'pi pi-check'"
                          :severity="data.status === 'ACTIVE' ? 'danger' : 'success'"
                          text rounded size="small" @click="toggleKeyStatus(data)" />
                </template>
              </Column>
              <template #empty><EmptyState icon="pi-key" title="No API keys" message="Generate an API key to give this shop programmatic access." /></template>
            </DataTable>
          </div>

          <Dialog v-model:visible="showCreateKey" header="Create API Key" :modal="true" :style="{ width: '400px' }">
            <form class="pt-2" @submit.prevent="handleCreateKey">
              <div class="flex flex-col gap-1.5">
                <label class="text-sm font-medium text-slate-700">Key Name *</label>
                <InputText v-model="keyForm.name" placeholder="Production Key" required />
              </div>
              <div class="flex justify-end gap-2 pt-4">
                <Button label="Cancel" severity="secondary" text @click="showCreateKey = false" />
                <Button label="Create" type="submit" :loading="savingKey" />
              </div>
            </form>
          </Dialog>

          <Dialog v-model:visible="showNewKeyDialog" header="API Key Created" :modal="true" :style="{ width: '560px' }">
            <Message severity="warn" :closable="false" class="mb-4">
              Secret key shown only once — store both keys securely.
            </Message>
            <div class="space-y-3">
              <div>
                <label class="text-xs font-medium uppercase tracking-wide" style="color:#64748b">Public Key (always visible)</label>
                <div class="rounded-lg p-3 font-mono text-sm break-all mt-1" style="background:rgba(59,130,246,0.12);color:#93c5fd">{{ newPublicKey }}</div>
              </div>
              <div>
                <label class="text-xs font-medium uppercase tracking-wide" style="color:#64748b">Secret Key (shown once only)</label>
                <div class="bg-slate-900 rounded-lg p-3 font-mono text-sm text-green-400 break-all mt-1">{{ newSecretKey }}</div>
              </div>
            </div>
            <template #footer>
              <Button label="I copied both keys" @click="showNewKeyDialog = false" />
            </template>
          </Dialog>
        </CollapsibleSection>

        <CollapsibleSection title="Audit Logs" icon="pi-history" :count="shopAuditLogs.length" :default-open="false">
          <ActivityTimeline :events="shopAuditLogs" />
        </CollapsibleSection>
    </div>

    <!-- Edit Dialog -->
    <Dialog v-model:visible="showEditDialog" header="Edit Shop" :modal="true" :style="{ width: '560px' }">
      <form class="pt-2" @submit.prevent="saveShop">
        <div class="grid grid-cols-2 gap-4">
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Name *</label>
            <InputText v-model="editForm.name" required />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Display Name</label>
            <InputText v-model="editForm.displayName" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Shop URL</label>
            <InputText v-model="editForm.url" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Address Country</label>
            <InputText v-model="editForm.addressCountry" maxlength="2" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Return URL</label>
            <InputText v-model="editForm.returnUrl" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-sm font-medium text-slate-700">Webhook URL</label>
            <InputText v-model="editForm.webhookUrl" />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-4">
          <Button label="Cancel" severity="secondary" text @click="showEditDialog = false" />
          <Button label="Save" type="submit" :loading="savingShop" />
        </div>
      </form>
    </Dialog>
  </div>

  <DetailSkeleton v-else-if="loadingShop" :sections="4" />
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { shopApi } from '@/api/shops'
import { connectorApi } from '@/api/connectors'
import { checkoutOptionApi } from '@/api/checkoutOptions'
import { apiKeyApi } from '@/api/apiKeys'
import { terminalApi } from '@/api/terminals'
import { auditLogApi } from '@/api/auditLogs'
import type { ShopResponse, ProcessingSettingsResponse, CheckoutSettingsResponse, ConnectorResponse, CheckoutOptionResponse, ApiKeyResponse, TerminalResponse, AuditLogResponse } from '@/types'
import CollapsibleSection from '@/components/ui/CollapsibleSection.vue'
import DetailSectionNav from '@/components/ui/DetailSectionNav.vue'
import DetailSkeleton from '@/components/ui/DetailSkeleton.vue'
import ActivityTimeline from '@/components/ui/ActivityTimeline.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import HealthRing from '@/components/ui/HealthRing.vue'
import RoutingMap from '@/components/dashboard/RoutingMap.vue'

const sectionNav = [
  { title: 'Setup Health',      icon: 'pi-verified' },
  { title: 'Basic Info',        icon: 'pi-info-circle' },
  { title: 'Processing',        icon: 'pi-cog' },
  { title: 'Checkout Settings', icon: 'pi-sliders-h' },
  { title: 'Payment Routing',   icon: 'pi-sitemap' },
  { title: 'Connectors',        icon: 'pi-link' },
  { title: 'Checkout Options',  icon: 'pi-credit-card' },
  { title: 'API Keys',          icon: 'pi-key' },
  { title: 'Audit Logs',        icon: 'pi-history' },
]
import Button from 'primevue/button'; import InputText from 'primevue/inputtext'; import InputNumber from 'primevue/inputnumber'
import ToggleSwitch from 'primevue/toggleswitch'; import Select from 'primevue/select'
import DataTable from 'primevue/datatable'; import Column from 'primevue/column'
import Tag from 'primevue/tag'; import Dialog from 'primevue/dialog'; import Message from 'primevue/message'
import Checkbox from 'primevue/checkbox'

const route = useRoute(); const router = useRouter(); const toast = useToast()
const shopId = route.params.id as string
const shop = ref<ShopResponse | null>(null); const loadingShop = ref(true)
const showEditDialog = ref(false); const savingShop = ref(false); const regenerating = ref(false)
const togglingStatus = ref(false)
const editForm = reactive({ name: '', displayName: '', url: '', addressCountry: '', returnUrl: '', webhookUrl: '' })

const processing = ref<ProcessingSettingsResponse | null>(null)
const processingFields = {
  acceptCardData: { title: 'Accept Card Data', desc: 'System can receive raw card data through API' },
  terminalViaApi: { title: 'Terminal Via API', desc: 'Merchant can specify terminal identifier via API request' },
  terminalAmountViaApi: { title: 'Terminal Amount Via API', desc: 'Amount can be determined via terminal/API logic' }
}

const checkout = ref<CheckoutSettingsResponse | null>(null); const savingCheckout = ref(false)
const booleanCheckoutFields: Record<string, string> = {
  exitIframe: 'Exit Iframe', backToShopButton: 'Back to Shop', cancelButton: 'Cancel Button',
  showLogo: 'Show Logo', showShopInfo: 'Show Shop Info', showDeclineReason: 'Show Decline Reason',
  showCreationDate: 'Show Creation Date', skipCheckoutPage: 'Skip Checkout Page',
  customerCards: 'Customer Cards', customerProfile: 'Customer Profile',
  useJwt: 'Use JWT', preFillCheckoutFields: 'Pre-fill Fields'
}

const connectors = ref<ConnectorResponse[]>([]); const loadingConnectors = ref(false)
const showAddConnector = ref(false); const savingConnector = ref(false)

// Inline connector detail
const showConnectorDetail = ref(false)
const activeConnector = ref<ConnectorResponse | null>(null)
const editingConnectorFilters = ref(false)
const savingConnectorFilters = ref(false)
const connectorFilterRows = ref<{ filterType: string; filterValue: string }[]>([])
const connectorFilterTypeOptions = [
  { label: 'Currency',        value: 'CURRENCY'       },
  { label: 'Payment Method',  value: 'PAYMENT_METHOD' },
  { label: 'Payment Type',    value: 'PAYMENT_TYPE'   },
  { label: 'Country',         value: 'COUNTRY'        },
  { label: 'Amount Min',      value: 'AMOUNT_MIN'     },
  { label: 'Amount Max',      value: 'AMOUNT_MAX'     },
  { label: 'IP Version',      value: 'IP_VERSION'     },
  { label: 'IP Country',      value: 'IP_COUNTRY'     },
  { label: 'Email Whitelist', value: 'EMAIL_WHITELIST'},
  { label: 'Email Blacklist', value: 'EMAIL_BLACKLIST'},
  { label: 'Routing Group',   value: 'ROUTING_GROUP'  }
]
const connectorForm = reactive({ pspTerminalId: '', name: '', paymentMethod: '', terminalCurrency: '', priority: 1, weight: 100, dpMinCommission: 0, dpCommissionPercent: 0, wdMinCommission: 0, wdCommissionPercent: 0 })
const terminals = ref<TerminalResponse[]>([]); const loadingTerminals = ref(false)

const checkoutOptions = ref<CheckoutOptionResponse[]>([]); const loadingOptions = ref(false)
const showAddOption = ref(false); const savingOption = ref(false)
const optionForm = reactive({ name: '', customName: '', status: 'ENABLED' as any, paymentMethod: '' as any, paymentType: 'DEPOSIT' as any, currency: '', customerCountry: '', minAmount: undefined as any, maxAmount: undefined as any, predefinedAmount1: undefined as any, predefinedAmount2: undefined as any, predefinedAmount3: undefined as any, defaultAmount: undefined as any, routingGroup: '', footerText: '', exitIframe: false, sortOrder: 0, connectorId: undefined as string | undefined })

const apiKeys = ref<ApiKeyResponse[]>([]); const loadingKeys = ref(false)

// ── Setup health (completeness) ──────────────────────────────────────────────
const setupChecks = computed(() => {
  const s = shop.value
  return [
    { label: 'Active connector linked',   ok: connectors.value.some(c => c.status === 'ACTIVE'), hint: 'Required to route payments' },
    { label: 'Active API key issued',     ok: apiKeys.value.some(k => k.status === 'ACTIVE'),     hint: 'Required for API access' },
    { label: 'Webhook URL configured',    ok: !!s?.webhookUrl, hint: 'For payment status callbacks' },
    { label: 'Return URL configured',     ok: !!s?.returnUrl,  hint: 'Where the customer returns after checkout' },
    { label: 'Checkout option available', ok: checkoutOptions.value.length > 0, hint: 'At least one payment option' },
  ]
})
const setupScore = computed(() => {
  const c = setupChecks.value
  return c.length ? Math.round((c.filter(x => x.ok).length / c.length) * 100) : 0
})
const shopAuditLogs = ref<AuditLogResponse[]>([]); const loadingAuditLogs = ref(false)
const showCreateKey = ref(false); const savingKey = ref(false)
const showNewKeyDialog = ref(false); const newPublicKey = ref(''); const newSecretKey = ref('')
const keyForm = reactive({ name: '' })

// Edit checkout option
const showEditOption = ref(false); const savingEditOption = ref(false)
const editingOptionId = ref('')
const editOptionForm = reactive({ name: '', sortOrder: 0 })

// Additional fields
const showAdditionalFields = ref(false); const loadingAdditionalFields = ref(false); const savingAdditionalFields = ref(false)
const editingAdditionalOptionId = ref('')

const ADDITIONAL_FIELD_LABELS: Record<string, string> = {
  CUSTOMER_CITIZENSHIP_COUNTRY: 'Customer Citizenship Country',
  CUSTOMER_FIRST_NAME: 'Customer First Name',
  CUSTOMER_LAST_NAME: 'Customer Last Name',
  CUSTOMER_DATE_OF_BIRTH: 'Customer Date of Birth',
  CUSTOMER_EMAIL: 'Customer Email',
  CUSTOMER_PHONE: 'Customer Phone',
  CUSTOMER_ACCOUNT_NUMBER: 'Customer Account Number',
  BILLING_COUNTRY: 'Billing Country',
  BILLING_ADDRESS_LINE_1: 'Billing Address Line 1',
  BILLING_ADDRESS_LINE_2: 'Billing Address Line 2',
  BILLING_CITY: 'Billing City',
  BILLING_POSTAL_CODE: 'Billing Postal Code',
  BILLING_STATE: 'Billing State',
  BILLING_STATE_CODE_CA: 'Billing State Code (CA)',
  BILLING_STATE_CODE_US: 'Billing State Code (US)',
  DOCUMENT_NUMBER_BR_CPF: 'Document Number BR_CPF',
  DOCUMENT_NUMBER_MX_CURP: 'Document Number MX_CURP',
  DOCUMENT_NUMBER_VN_TIN: 'Document Number VN_TIN',
  OPTIONAL_PIN: 'Optional PIN'
}

const additionalFieldSelections = ref(
  Object.keys(ADDITIONAL_FIELD_LABELS).map(ft => ({ fieldType: ft, label: ADDITIONAL_FIELD_LABELS[ft], checked: false, required: false }))
)

const paymentMethodOptions = [
  { label: 'Card', value: 'CARD' }, { label: 'Bank Transfer', value: 'BANK_TRANSFER' },
  { label: 'Wallet', value: 'WALLET' }, { label: 'BNPL', value: 'BNPL' }, { label: 'Crypto', value: 'CRYPTO' }
]
const paymentTypeOptions = [
  { label: 'Deposit', value: 'DEPOSIT' }, { label: 'Withdrawal', value: 'WITHDRAWAL' }, { label: 'Refund', value: 'REFUND' }
]
const checkoutStatusOptions = [
  { label: 'Enabled', value: 'ENABLED' }, { label: 'Disabled', value: 'DISABLED' }
]

async function toggleShopStatus() {
  if (!shop.value) return
  togglingStatus.value = true
  const next = shop.value.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
  try {
    const { data } = await shopApi.updateStatus(shopId, next)
    shop.value = data.data
    toast.add({ severity: 'success', summary: next === 'ACTIVE' ? 'Shop enabled' : 'Shop disabled', life: 2000 })
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e?.response?.data?.message ?? 'Error', life: 4000 })
  } finally { togglingStatus.value = false }
}

async function loadShop() {
  loadingShop.value = true
  try {
    const { data } = await shopApi.getById(shopId); shop.value = data.data
    Object.assign(editForm, { name: data.data.name, displayName: data.data.displayName || '', url: data.data.url || '', addressCountry: data.data.addressCountry || '', returnUrl: data.data.returnUrl || '', webhookUrl: data.data.webhookUrl || '' })
  } finally { loadingShop.value = false }
}

async function saveShop() {
  savingShop.value = true
  try {
    const { data } = await shopApi.update(shopId, editForm); shop.value = data.data; showEditDialog.value = false
    toast.add({ severity: 'success', summary: 'Saved', life: 2000 })
  } finally { savingShop.value = false }
}

async function regenerateKey() {
  regenerating.value = true
  try {
    const { data } = await shopApi.regenerateSigningKey(shopId); shop.value = data.data
    toast.add({ severity: 'warn', summary: 'New signing key generated — save it now!', detail: data.data.signingKeyPlaintext, life: 15000 })
  } finally { regenerating.value = false }
}

async function loadProcessing() {
  const { data } = await shopApi.getProcessingSettings(shopId); processing.value = data.data
}
async function saveProcessing() {
  if (!processing.value) return
  await shopApi.updateProcessingSettings(shopId, { acceptCardData: processing.value.acceptCardData, terminalViaApi: processing.value.terminalViaApi, terminalAmountViaApi: processing.value.terminalAmountViaApi })
  toast.add({ severity: 'success', summary: 'Processing settings saved', life: 2000 })
}

async function loadCheckout() {
  const { data } = await shopApi.getCheckoutSettings(shopId); checkout.value = data.data
}
async function saveCheckout() {
  savingCheckout.value = true
  try {
    const { data } = await shopApi.updateCheckoutSettings(shopId, checkout.value!); checkout.value = data.data
    toast.add({ severity: 'success', summary: 'Checkout settings saved', life: 2000 })
  } finally { savingCheckout.value = false }
}

async function loadConnectors() {
  loadingConnectors.value = true
  try { const { data } = await connectorApi.list({ shopId, size: 100 }); connectors.value = data.data.content }
  finally { loadingConnectors.value = false }
}
async function openConnectorDetail(c: ConnectorResponse) {
  // Load full connector with filters
  const { data } = await connectorApi.getById(c.id)
  activeConnector.value = data.data
  editingConnectorFilters.value = false
  showConnectorDetail.value = true
}
function startEditConnectorFilters() {
  connectorFilterRows.value = (activeConnector.value?.filters ?? []).map(f => ({ filterType: f.filterType as string, filterValue: f.filterValue }))
  editingConnectorFilters.value = true
}
async function saveActiveConnectorFilters() {
  if (!activeConnector.value) return
  savingConnectorFilters.value = true
  try {
    const { data } = await connectorApi.updateFilters(activeConnector.value.id, connectorFilterRows.value.filter(f => f.filterType && f.filterValue))
    activeConnector.value = data.data
    editingConnectorFilters.value = false
    toast.add({ severity: 'success', summary: 'Filters saved', life: 2000 })
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e?.response?.data?.message ?? 'Error', life: 4000 })
  } finally { savingConnectorFilters.value = false }
}
async function toggleActiveConnectorStatus() {
  if (!activeConnector.value) return
  const next = activeConnector.value.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE'
  await connectorApi.updateStatus(activeConnector.value.id, next)
  activeConnector.value.status = next as any
  const c = connectors.value.find(x => x.id === activeConnector.value!.id)
  if (c) c.status = next as any
}

function onTerminalSelect(e: any) {
  const terminal = terminals.value.find(t => t.id === e.value)
  if (terminal) connectorForm.name = terminal.name
}

async function openAddConnector() {
  Object.assign(connectorForm, { pspTerminalId: '', name: '', paymentMethod: '', terminalCurrency: '', priority: 1, weight: 100, dpMinCommission: 0, dpCommissionPercent: 0, wdMinCommission: 0, wdCommissionPercent: 0 })
  // name auto-fills from terminal selection via onTerminalSelect
  if (!terminals.value.length) {
    loadingTerminals.value = true
    try { const { data } = await terminalApi.list({ size: 200, status: 'ACTIVE' }); terminals.value = data.data.content }
    finally { loadingTerminals.value = false }
  }
  showAddConnector.value = true
}
async function handleAddConnector() {
  savingConnector.value = true
  try {
    await connectorApi.create({ shopId, pspTerminalId: connectorForm.pspTerminalId, name: connectorForm.name, paymentMethod: connectorForm.paymentMethod || undefined, terminalCurrency: connectorForm.terminalCurrency || undefined, priority: connectorForm.priority, weight: connectorForm.weight, dpMinCommission: connectorForm.dpMinCommission, dpCommissionPercent: connectorForm.dpCommissionPercent, wdMinCommission: connectorForm.wdMinCommission, wdCommissionPercent: connectorForm.wdCommissionPercent })
    showAddConnector.value = false; toast.add({ severity: 'success', summary: 'Connector added', life: 2000 }); loadConnectors()
  } catch (e: any) {
    const d = e?.response?.data
    const detail = d?.data ? Object.entries(d.data).map(([k, v]) => `${k}: ${v}`).join(', ') : undefined
    toast.add({ severity: 'error', summary: d?.message ?? 'Error', detail, life: 6000 })
  } finally { savingConnector.value = false }
}
async function toggleConnectorStatus(c: ConnectorResponse) {
  const next = c.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE'
  try { await connectorApi.updateStatus(c.id, next); c.status = next as any } catch {}
}

async function loadCheckoutOptions() {
  loadingOptions.value = true
  try { const { data } = await checkoutOptionApi.list({ shopId, size: 100 }); checkoutOptions.value = data.data.content }
  finally { loadingOptions.value = false }
}
async function openAddOption() {
  Object.assign(optionForm, { name: '', customName: '', status: 'ENABLED', paymentMethod: '', paymentType: 'DEPOSIT', currency: '', customerCountry: '', minAmount: undefined, maxAmount: undefined, predefinedAmount1: undefined, predefinedAmount2: undefined, predefinedAmount3: undefined, defaultAmount: undefined, routingGroup: '', footerText: '', exitIframe: false, sortOrder: 0, connectorId: undefined })
  if (!connectors.value.length) await loadConnectors()
  showAddOption.value = true
}
async function handleAddOption() {
  savingOption.value = true
  try {
    await checkoutOptionApi.create({ shopId, name: optionForm.name, customName: optionForm.customName || undefined, status: optionForm.status, paymentMethod: optionForm.paymentMethod, paymentType: optionForm.paymentType, currency: optionForm.currency || undefined, customerCountry: optionForm.customerCountry || undefined, minAmount: optionForm.minAmount, maxAmount: optionForm.maxAmount, predefinedAmount1: optionForm.predefinedAmount1, predefinedAmount2: optionForm.predefinedAmount2, predefinedAmount3: optionForm.predefinedAmount3, defaultAmount: optionForm.defaultAmount, routingGroup: optionForm.routingGroup || undefined, footerText: optionForm.footerText || undefined, exitIframe: optionForm.exitIframe, sortOrder: optionForm.sortOrder, connectorId: optionForm.connectorId || undefined })
    showAddOption.value = false; toast.add({ severity: 'success', summary: 'Option added', life: 2000 }); loadCheckoutOptions()
  } finally { savingOption.value = false }
}
function openEditOption(o: CheckoutOptionResponse) {
  editingOptionId.value = o.id
  Object.assign(editOptionForm, { name: o.name, sortOrder: o.sortOrder ?? 0 })
  showEditOption.value = true
}
async function saveEditOption() {
  savingEditOption.value = true
  try {
    const updated = await checkoutOptionApi.update(editingOptionId.value, { name: editOptionForm.name, sortOrder: editOptionForm.sortOrder })
    const idx = checkoutOptions.value.findIndex(o => o.id === editingOptionId.value)
    if (idx !== -1) checkoutOptions.value[idx] = updated.data.data
    showEditOption.value = false
    toast.add({ severity: 'success', summary: 'Option updated', life: 2000 })
  } catch (e: any) {
    const d = e?.response?.data
    toast.add({ severity: 'error', summary: d?.message ?? 'Error', life: 4000 })
  } finally { savingEditOption.value = false }
}

async function openAdditionalFields(o: CheckoutOptionResponse) {
  editingAdditionalOptionId.value = o.id
  loadingAdditionalFields.value = true
  showAdditionalFields.value = true
  try {
    const { data } = await checkoutOptionApi.getById(o.id)
    const active = new Map<string, typeof data.data.additionalFields[0]>((data.data.additionalFields ?? []).map(f => [f.fieldType as string, f]))
    additionalFieldSelections.value = Object.keys(ADDITIONAL_FIELD_LABELS).map(ft => ({
      fieldType: ft,
      label: ADDITIONAL_FIELD_LABELS[ft],
      checked: active.has(ft),
      required: active.get(ft)?.required ?? false
    }))
  } finally { loadingAdditionalFields.value = false }
}
async function saveAdditionalFields() {
  savingAdditionalFields.value = true
  try {
    const fields = additionalFieldSelections.value
      .filter(f => f.checked)
      .map((f, i) => ({ fieldType: f.fieldType, required: f.required, sortOrder: i }))
    await checkoutOptionApi.updateAdditionalFields(editingAdditionalOptionId.value, fields)
    showAdditionalFields.value = false
    toast.add({ severity: 'success', summary: 'Additional fields saved', life: 2000 })
  } catch (e: any) {
    toast.add({ severity: 'error', summary: e?.response?.data?.message ?? 'Error', life: 4000 })
  } finally { savingAdditionalFields.value = false }
}

async function toggleOptionStatus(o: CheckoutOptionResponse) {
  const next = o.status === 'ENABLED' ? 'DISABLED' : 'ENABLED'
  try { await checkoutOptionApi.updateStatus(o.id, next); o.status = next as any } catch {}
}

async function loadApiKeys() {
  loadingKeys.value = true
  try { const { data } = await apiKeyApi.list({ shopId, size: 100 }); apiKeys.value = data.data.content }
  finally { loadingKeys.value = false }
}
function openCreateKey() { keyForm.name = ''; showCreateKey.value = true }
async function handleCreateKey() {
  savingKey.value = true
  try {
    const { data } = await apiKeyApi.create({ shopId, name: keyForm.name }); showCreateKey.value = false
    if (data.data.secretKeyPlaintext) {
      newPublicKey.value = data.data.publicKey || ''
      newSecretKey.value = data.data.secretKeyPlaintext
      showNewKeyDialog.value = true
    }
    toast.add({ severity: 'success', summary: 'API key created', life: 2000 }); loadApiKeys()
  } finally { savingKey.value = false }
}
async function toggleKeyStatus(k: ApiKeyResponse) {
  const next = k.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE'
  try { await apiKeyApi.updateStatus(k.id, next); k.status = next as any } catch {}
}

async function loadShopAuditLogs() {
  loadingAuditLogs.value = true
  try {
    const { data } = await auditLogApi.list({ entityId: shopId, size: 50 })
    shopAuditLogs.value = data.data.content
  } finally { loadingAuditLogs.value = false }
}

onMounted(async () => {
  await loadShop()
  // All sections are visible on one page now — load their data up-front.
  loadProcessing()
  loadCheckout()
  loadConnectors()
  loadCheckoutOptions()
  loadApiKeys()
  loadShopAuditLogs()
})
</script>

<style scoped>
.health-panel { display: flex; align-items: center; gap: 28px; flex-wrap: wrap; }
.health-checks { flex: 1; min-width: 240px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px 18px; }
.health-check { display: flex; align-items: center; gap: 10px; min-width: 0; }
.hc-ic { width: 24px; height: 24px; border-radius: 7px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-size: 11px; }
.hc-ic.ok { color: #4ade80; background: rgba(74,222,128,0.14); }
.hc-ic.bad { color: #f87171; background: rgba(248,113,113,0.14); }
.hc-label { font-size: 13px; font-weight: 600; color: #cbd5e1; }
.hc-hint { font-size: 10.5px; color: #64748b; }
@media (max-width: 640px) { .health-checks { grid-template-columns: 1fr; } }
</style>
