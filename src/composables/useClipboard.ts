import { ref } from 'vue'

/**
 * Copy-to-clipboard with transient "copied" feedback.
 * Usage: const { copy, copiedId } = useClipboard(); copy(value, 'some-id')
 */
export function useClipboard(resetMs = 1500) {
  const copiedId = ref<string | null>(null)

  async function copy(text: string, id = 'default') {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // Fallback for non-secure contexts
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      try { document.execCommand('copy') } catch { /* ignore */ }
      document.body.removeChild(ta)
    }
    copiedId.value = id
    setTimeout(() => { if (copiedId.value === id) copiedId.value = null }, resetMs)
  }

  return { copy, copiedId }
}
