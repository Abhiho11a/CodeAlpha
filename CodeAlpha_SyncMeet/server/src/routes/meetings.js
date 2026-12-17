import { Router } from 'express'
import { randomBytes, createHmac } from 'node:crypto'
import { z } from 'zod'
import { Meeting } from '../models/index.js'
import { check } from '../utils/errors.js'
import {
  serial,
  member,
  available,
  roster,
  leave,
  live,
} from '../services/presence.js'
import { env } from '../config/env.js'
import { lock, remove, end, history } from '../controllers/host.js'
import { messages } from '../sockets/chat/index.js'
import { files } from '../controllers/files.js'
import { readBoard } from '../sockets/whiteboard/index.js'
export const meetings = Router()
meetings.post('/', async (req, res) => {
  const input = z
    .object({
      title: z.string().trim().max(80).optional(),
      clientRequestId: z.uuid().optional(),
    })
    .parse(req.body === undefined ? {} : req.body)
  const title = input.title || 'Instant meeting'
  const key = { hostId: req.user.id, clientRequestId: input.clientRequestId }
  try {
    const created = await Meeting.create({
      ...key,
      title,
      meetingCode: randomBytes(16).toString('hex'),
    })
    return res.status(201).json(created)
  } catch (e) {
    if (e.code !== 11000 || !key.clientRequestId) throw e
    const previous = await Meeting.findOne(key)
    check(
      previous?.title === title,
      409,
      'This request was already used for another meeting',
    )
    return res.json(previous)
  }
})
meetings.get('/code/:code', async (req, res) =>
  res.json(
    await available(
      await Meeting.findOne({ meetingCode: req.params.code }),
      req.user.id,
    ),
  ),
)
meetings.get('/me', history)
meetings.use('/:id', (req, res, next) => {
  req.mid = z
    .string()
    .regex(/^[a-f0-9]{24}$/)
    .parse(req.params.id)
  next()
})
meetings.patch('/:id/settings', lock)
meetings.post('/:id/participants/:user/remove', remove)
meetings.post('/:id/end', end)
meetings.post('/:id/join', async (req, res) =>
  res.json(
    await available(
      await Meeting.findOne({
        _id: req.mid,
        meetingCode: z.string().parse(req.body?.meetingCode),
      }),
      req.user.id,
    ),
  ),
)
meetings.post('/:id/leave', async (req, res) => {
  await serial(req.mid, () => leave(live(req.mid).get(req.user.id)))
  res.sendStatus(204)
})
meetings.get('/:id/participants', (req, res) => {
  member(req.mid, req.user.id)
  res.json(roster(req.mid))
})
meetings.get('/:id/ice-config', (req, res) => {
  member(req.mid, req.user.id)
  const iceServers = []
  if (env.STUN_URLS) iceServers.push({ urls: env.STUN_URLS.split(',') })
  if (env.TURN_URLS && env.TURN_SECRET) {
    const username = Math.floor(Date.now() / 1000 + 28800) + ':' + req.user.id
    iceServers.push({
      urls: env.TURN_URLS.split(','),
      username,
      credential: createHmac('sha1', env.TURN_SECRET)
        .update(username)
        .digest('base64'),
    })
  }
  check(env.RELAY_ONLY !== 'true' || env.TURN_URLS, 503, 'TURN unavailable')
  res.json({
    iceServers,
    iceTransportPolicy: env.RELAY_ONLY === 'true' ? 'relay' : 'all',
  })
})
meetings.get('/:id/messages', messages)
files(meetings)
meetings.get('/:id/whiteboard', readBoard)
