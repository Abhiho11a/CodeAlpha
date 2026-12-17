import { it, expect } from 'vitest'
import request from 'supertest'
import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { randomUUID } from 'node:crypto'
import dotenv from 'dotenv'

it('D01 production mode enforces HTTPS and issues a secure cookie behind one proxy', async () => {
  dotenv.config({ path: 'server/.env', quiet: true })
  const mongo = await MongoMemoryServer.create()
  try {
    const origin = 'https://syncmeet.example.test'
    const uri = mongo.getUri('syncmeet_qa_prod_config')
    if (!uri.startsWith('mongodb://127.0.0.1:'))
      throw Error('Local fixture required')
    Object.assign(process.env, {
      NODE_ENV: 'production',
      ORIGIN: origin,
      MONGO_URI: uri,
      STUN_URLS: '',
      TURN_URLS: '',
      TURN_SECRET: '',
      RELAY_ONLY: 'false',
    })
    const { app } = await import('../src/app.js')
    await mongoose.connect(uri)
    await request(app).get('/api/v1/health').expect(403)
    const response = await request(app)
      .post('/api/v1/auth/register')
      .set('Origin', origin)
      .set('X-Forwarded-Proto', 'https')
      .send({
        name: 'Tara North',
        email: randomUUID() + '@example.test',
        password: randomUUID(),
      })
      .expect(200)
    const cookie = response.headers['set-cookie'][0]
    expect(
      ['Secure', 'HttpOnly', 'SameSite=Lax'].every((key) =>
        cookie.includes(key),
      ),
    ).toBe(true)
    expect(response.headers['strict-transport-security']).toBeTruthy()
    expect(response.headers['content-security-policy']).toBeTruthy()
    expect(response.headers['access-control-allow-origin']).toBe(origin)
  } finally {
    await mongoose.disconnect()
    await mongo.stop()
  }
})
