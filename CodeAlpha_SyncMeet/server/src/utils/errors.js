import { log } from '../config/env.js'
export function check(value, status = 403, message = 'Access denied') {
  if (!value) throw Object.assign(Error(message), { codeHttp: status })
  return value
}
export function failure(e) {
  if (e.codeHttp) return [e.codeHttp, e.message]
  if (e.code === 11000) return [409, 'Already registered or duplicated request']
  if (e.name === 'MulterError')
    return [
      400,
      e.code === 'LIMIT_FILE_SIZE'
        ? 'File exceeds size limit'
        : 'Invalid file upload',
    ]
  if (
    e.name === 'ZodError' &&
    e.issues.some((issue) => issue.path[0] === 'name')
  )
    return [400, 'Enter a display name of 1 to 50 characters.']
  if (['CastError', 'ZodError'].includes(e.name) || e.status === 400)
    return [400, 'Invalid input']
  if (e.status === 413) return [413, 'Request too large']
  log.error({ type: e.name }, 'Request failed')
  return [500, 'Service unavailable. Please retry.']
}
