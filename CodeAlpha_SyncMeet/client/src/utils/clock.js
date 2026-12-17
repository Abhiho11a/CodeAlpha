export function elapsed(start) {
  if (!start) return '00:00'
  const seconds = Math.max(
    0,
    Math.floor((Date.now() - Date.parse(start)) / 1000),
  )
  return [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
}
