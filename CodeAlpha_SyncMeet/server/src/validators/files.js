import { isUtf8 } from 'node:buffer'
import { check } from '../utils/errors.js'
export function validate(file) {
  check(file?.size, 400, 'Select a nonempty file')
  const { buffer: b, originalname: name, mimetype } = file
  check(
    /^[\w -][\w .()-]{0,119}$/.test(name) && !name.includes('..'),
    400,
    'Use a simple filename without paths',
  )
  const ext = name.split('.').pop().toLowerCase()
  const matches = (mime, ...hex) =>
    mimetype === mime &&
    hex.some((h) => b.subarray(0, h.length / 2).equals(Buffer.from(h, 'hex')))
  check(
    (ext === 'pdf' &&
      matches('application/pdf', '255044462d') &&
      b.subarray(-1024).includes('%%EOF')) ||
      (ext === 'png' &&
        matches('image/png', '89504e470d0a1a0a') &&
        b.subarray(-12).includes('IEND')) ||
      (['jpg', 'jpeg'].includes(ext) &&
        matches('image/jpeg', 'ffd8ff') &&
        b.subarray(-2).toString('hex') === 'ffd9') ||
      (ext === 'txt' &&
        mimetype === 'text/plain' &&
        isUtf8(b) &&
        !b.includes(0)),
    415,
    'Choose a valid TXT, PDF, PNG or JPEG',
  )
  return name
}
