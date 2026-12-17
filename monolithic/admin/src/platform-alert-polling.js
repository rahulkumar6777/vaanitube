// Keep one summary request in flight for the signed-in console.
export function createPlatformAlertPolling({ request, onUpdate, onError, intervalMs = 30000 }) {
  let active = false
  let timer
  let pending
  let refreshAgain = false

  async function refresh() {
    if (!active || document.hidden) return
    clearTimeout(timer)
    if (pending) {
      refreshAgain = true
      return
    }
    const controller = new AbortController()
    pending = controller
    try {
      const data = await request(controller.signal)
      if (active && !controller.signal.aborted) onUpdate(data)
    } catch (error) {
      if (active && !controller.signal.aborted) {
        if (error.status === 401 || error.status === 403) stop()
        onError(error)
      }
    } finally {
      pending = null
      if (active && !document.hidden) timer = setTimeout(refresh, refreshAgain ? 0 : intervalMs)
      refreshAgain = false
    }
  }

  function visibilityChanged() {
    clearTimeout(timer)
    if (!document.hidden) refresh()
  }

  function start() {
    if (active) return
    active = true
    document.addEventListener('visibilitychange', visibilityChanged)
    timer = setTimeout(refresh, 0)
  }

  function stop() {
    active = false
    clearTimeout(timer)
    pending?.abort()
    document.removeEventListener('visibilitychange', visibilityChanged)
  }

  return { start, stop, refresh }
}
