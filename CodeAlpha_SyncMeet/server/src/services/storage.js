import { mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { randomBytes, createCipheriv, createDecipheriv } from 'node:crypto'
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3'
import { getStore } from '@netlify/blobs'
import { env } from '../config/env.js'
import { check } from '../utils/errors.js'
const Bucket = env.S3_BUCKET
const remote =
  Bucket &&
  new S3Client({
    region: env.AWS_REGION,
    endpoint: env.S3_ENDPOINT || undefined,
  })
const key = Buffer.from(env.FILE_KEY, 'hex')
const dir = () => resolve(env.STORAGE_DIR || '.private/files')
const blobs = () => getStore('syncmeet-files')
const useBlobs = () => !remote && env.STORAGE_DRIVER === 'netlify-blobs'
function address(Key) {
  check(/^[0-9a-f]{48}$/.test(Key))
  return { Bucket, Key }
}
export async function store(data) {
  const storageKey = randomBytes(24).toString('hex'),
    iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  cipher.setAAD(Buffer.from(storageKey))
  const Body = Buffer.concat([cipher.update(data), cipher.final()])
  if (remote)
    await remote.send(new PutObjectCommand({ ...address(storageKey), Body }))
  else if (useBlobs()) await blobs().set(storageKey, Body)
  else {
    await mkdir(dir(), { recursive: true, mode: 0o700 })
    await writeFile(resolve(dir(), storageKey), Body, {
      flag: 'wx',
      mode: 0o600,
    })
  }
  return {
    storageKey,
    encryptionMetadata: {
      iv: iv.toString('hex'),
      tag: cipher.getAuthTag().toString('hex'),
    },
  }
}
export async function retrieve({
  storageKey,
  encryptionMetadata: { iv, tag },
}) {
  const location = address(storageKey)
  let bytes
  if (remote)
    bytes = await (
      await remote.send(new GetObjectCommand(location))
    ).Body.transformToByteArray()
  else if (useBlobs()) {
    const data = await blobs().get(storageKey, { type: 'arrayBuffer' })
    check(data, 404, 'File expired or missing')
    bytes = new Uint8Array(data)
  } else bytes = await readFile(resolve(dir(), storageKey))
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'hex'))
  decipher.setAAD(Buffer.from(storageKey))
  decipher.setAuthTag(Buffer.from(tag, 'hex'))
  return Buffer.concat([decipher.update(bytes), decipher.final()])
}
export async function erase(storageKey) {
  const location = address(storageKey)
  if (remote) await remote.send(new DeleteObjectCommand(location))
  else if (useBlobs()) await blobs().delete(storageKey)
  else await rm(resolve(dir(), storageKey), { force: true })
}
