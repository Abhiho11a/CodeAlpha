import { randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
if (!existsSync('server/.env'))
  writeFileSync(
    'server/.env',
    readFileSync('server/.env.example', 'utf8').replaceAll('GENERATE', () =>
      randomBytes(32).toString('hex'),
    ),
    { flag: 'wx', mode: 0o600 },
  )
