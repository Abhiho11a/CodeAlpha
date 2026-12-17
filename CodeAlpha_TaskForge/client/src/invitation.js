export function readInvite() {
  const raw = sessionStorage.getItem('invite')
  if (!raw) return null
  try {
    const link = JSON.parse(raw)
    if (
      typeof link?.id === 'string' &&
      typeof link.token === 'string' &&
      /^[a-f0-9]{24}$/.test(link.id) &&
      /^[a-f0-9]{64}$/.test(link.token)
    )
      return link
  } catch {
    // A partial storage write must not prevent login or rendering the inbox.
  }
  sessionStorage.removeItem('invite')
  return null
}
