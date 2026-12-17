export function check(condition, message, status = 409) {
  if (!condition) throw Object.assign(new Error(message), { status });
}
