import { randomBytes } from 'node:crypto'
Object.assign(process.env, {
  ORIGIN: 'http://localhost:5173',
  JWT_SECRET: randomBytes(32).toString('hex'),
  FILE_KEY: randomBytes(32).toString('hex'),
  S3_BUCKET: '',
  MAX_MB: '10',
  ROOM_MB: '50',
  STORAGE_DIR: '.private/test',
})
