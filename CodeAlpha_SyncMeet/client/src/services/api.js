export const origin = import.meta.env.VITE_API_ORIGIN || ''
export const base = origin + '/api/v1'
export async function api(path, body, method = body ? 'POST' : 'GET') {
  const form = body instanceof FormData
  const res = await fetch(base + path, {
    method,
    credentials: 'include',
    headers: body && !form ? { 'Content-Type': 'application/json' } : {},
    body: form ? body : JSON.stringify(body),
  })
  if (res.status === 204) return
  if (!res.ok) {
    const data = await res.json().catch(() => null)
    throw Object.assign(Error(data?.error || 'Request failed. Please retry.'), {
      status: res.status,
    })
  }
  const data = await res.json()
  return data
}
export function send(socket, event, data = {}) {
  return socket
    .timeout(10000)
    .emitWithAck(event, data)
    .then(
      (r) => {
        if (r.error) throw Error(r.error)
        return r.result
      },
      () => {
        throw Error('Signalling timeout. Retry the meeting.')
      },
    )
}
