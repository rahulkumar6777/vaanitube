const apiUrl = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:3000/api' : '/api')).replace(/\/$/, '')
const baseUrl = apiUrl + '/v1/admin'
export const legalUrl = apiUrl + '/v1/legal'

async function request(path, method, token, body, signal) {
  const headers = {}
  if (token) headers.Authorization = 'Bearer ' + token
  if (method !== 'GET') headers['X-CSRF-Protection'] = '1'
  if (body) headers['Content-Type'] = 'application/json'

  let response
  try {
    response = await fetch(baseUrl + path, {
      method, headers, credentials: 'include', cache: 'no-store',
      body: body ? JSON.stringify(body) : undefined,
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(12000)]) : AbortSignal.timeout(12000),
    })
  } catch {
    throw new Error('Cannot reach the admin API. Check your connection and try again.')
  }

  if (response.status === 204) return
  const payload = await response.json().catch(() => null)
  if (!response.ok || !payload) {
    const error = new Error(payload?.message || 'The admin API is unavailable. Please try again.')
    error.status = response.status
    error.code = payload?.code
    throw error
  }
  return payload
}

async function session(path, credentials) {
  const { accessToken } = await request(path, 'POST', null, credentials)
  // Only used for display and detecting account switches. The server checks access.
  const encoded = accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
  const { _id, role, scope } = JSON.parse(atob(encoded))
  if (role !== 'admin' || scope !== 'admin' || !_id) throw new Error('Administrator access required.')
  return { token: accessToken, id: _id }
}

export const signIn = credentials => session('/auth/login', credentials)
export const signOut = () => request('/auth/logout', 'POST')

// The refresh cookie rotates on every use. Share one request across React renders.
let refreshing
export function refreshSession() {
  if (!refreshing) {
    const refresh = () => session('/auth/refresh/token')
    const pending = navigator.locks ? navigator.locks.request('vaanitube-admin-refresh', refresh) : refresh()
    refreshing = pending.finally(() => { refreshing = null })
  }
  return refreshing
}

export const getHealth = token => request('/health', 'GET', token).then(result => result.data)

export async function getSettings(token) {
  const [flags, schedule] = await Promise.all([
    request('/platform/features', 'GET', token),
    request('/platform/maintenances', 'GET', token),
  ])
  return { flags: flags.data, schedule: schedule.data }
}

export const saveSetting = (token, type, body) =>
  request('/platform/' + type, 'PATCH', token, body).then(result => result.data)

export async function getPlatform(token, path, query = {}, signal) {
  const params = new URLSearchParams(query).toString()
  const result = await request('/platform/' + path + (params ? '?' + params : ''), 'GET', token, null, signal)
  return result.data
}

export const restoreLegal = (token, type, id, body) =>
  request('/platform/legal/' + type + '/' + id + '/restore', 'POST', token, body).then(result => result.data)

export const testChannel = (token, channel, reason) =>
  request('/platform/notification-channels/test', 'POST', token, { channel, reason }).then(result => result.data)

export async function getMonitoring(token, resource, id, query) {
  if (resource === 'notification-channels') {
    const [status, workers] = await Promise.all([getPlatform(token, resource), getPlatform(token, 'workers')])
    return { ...status, workers }
  }
  if (id) {
    const [alert, history] = await Promise.all([
      getPlatform(token, 'alerts/' + id),
      getPlatform(token, 'notification-deliveries', { alertId: id, limit: 5 }),
    ])
    return { ...alert, deliveries: history.deliveries }
  }
  return getPlatform(token, resource, query)
}
