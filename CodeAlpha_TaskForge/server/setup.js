import { randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
if (!existsSync('server/.env')) {
  const generate = () => randomBytes(32).toString('hex')
  writeFileSync(
    'server/.env',
    readFileSync('server/.env.example', 'utf8')
      .replace('JWT_SECRET=', 'JWT_SECRET=' + generate())
      .replace('SEED_PASSWORD=', 'SEED_PASSWORD=' + generate().slice(0, 18)),
    { flag: 'wx', mode: 0o600 },
  )
  console.log('Created server/.env with local secrets')
} else console.log('Kept existing server/.env')
