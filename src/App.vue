<template>
  <RouterView />
  <Toast position="top-right" />
  <ConfirmDialog />
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import Toast        from 'primevue/toast'
import ConfirmDialog from 'primevue/confirmdialog'
import { useToast }  from 'primevue/usetoast'

const toast = useToast()

function onAccessDenied(event: Event) {
  const detail = (event as CustomEvent).detail
  toast.add({
    severity: 'error',
    summary:  'Access Denied',
    detail:   detail?.message ?? 'You do not have permission to perform this action.',
    life:     4000
  })
}

onMounted(()    => window.addEventListener('api-access-denied', onAccessDenied))
onUnmounted(()  => window.removeEventListener('api-access-denied', onAccessDenied))
</script>
