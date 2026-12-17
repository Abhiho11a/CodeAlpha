import multer from 'multer'
import { model, id } from '../models/index.js'
import { env } from '../config/env.js'
import { check, failure } from '../utils/errors.js'
import { member, broadcast, serial } from '../services/presence.js'
import { store, retrieve, erase } from '../services/storage.js'
import { validate } from '../validators/files.js'
export const SharedFile = model('SharedFile', {
  meetingId: { type: id, index: true },
  uploaderId: id,
  name: String,
  originalName: String,
  mimeType: String,
  fileSize: Number,
  storageKey: String,
  encryptionMetadata: { iv: String, tag: String },
  expiresAt: { type: Date, index: true },
})
const mb = 1024 * 1024
export const upload = multer({
  storage: multer.memoryStorage(),
  preservePath: true,
  limits: { fileSize: Number(env.MAX_MB || 10) * mb, files: 1, fields: 0 },
}).single('file')
const visible = (f) => {
  const {
    _id,
    originalName,
    mimeType,
    fileSize,
    createdAt,
    expiresAt,
    name,
    uploaderId,
  } = f
  return {
    _id,
    originalName,
    mimeType,
    fileSize,
    createdAt,
    expiresAt,
    name,
    uploaderId,
  }
}
const filter = (req) => ({ meetingId: req.mid, expiresAt: { $gt: new Date() } })
export function files(router) {
  const path = '/:id/files'
  router.use(path, (req, res, next) => {
    member(req.mid, req.user.id)
    next()
  })
  router.get(path, async (req, res) =>
    res.json((await SharedFile.find(filter(req))).map(visible)),
  )
  router.post(path, upload, async (req, res) =>
    serial(req.mid, async () => {
      const meetingId = req.mid,
        uploaderId = req.user.id
      member(meetingId, uploaderId)
      const originalName = validate(req.file)
      const existing = await SharedFile.find({ meetingId }).select('fileSize')
      check(
        existing.length < 100 &&
          existing.reduce((n, f) => n + f.fileSize, req.file.size) <=
            Number(env.ROOM_MB || 50) * mb,
        413,
        'Room storage full',
      )
      const encrypted = await store(req.file.buffer)
      let file
      try {
        file = await SharedFile.create({
          meetingId,
          uploaderId,
          name: req.user.name,
          originalName,
          mimeType: req.file.mimetype,
          fileSize: req.file.size,
          ...encrypted,
          expiresAt: new Date(
            Date.now() + Number(env.RETENTION_HOURS || 24) * 3600000,
          ),
        })
      } catch (e) {
        await erase(encrypted.storageKey)
        throw e
      }
      broadcast(meetingId, 'file:shared', visible(file))
      res.status(201).json(visible(file))
    }),
  )
  const lookup = async (req) =>
    check(
      await SharedFile.findOne({ ...filter(req), _id: req.params.fid }),
      404,
      'File expired or missing',
    )
  router.get(path + '/:fid/download', async (req, res) => {
    const file = await lookup(req),
      bytes = await retrieve(file)
    member(req.mid, req.user.id)
    res
      .attachment(file.originalName)
      .type('application/octet-stream')
      .send(bytes)
  })
  router.delete(path + '/:fid', async (req, res) =>
    serial(req.mid, async () => {
      const f = await lookup(req)
      check(
        member(req.mid, req.user.id).person.role === 'host' ||
          String(f.uploaderId) === req.user.id,
      )
      await remove(f)
      res.sendStatus(204)
    }),
  )
}
async function remove(f) {
  await erase(f.storageKey)
  await f.deleteOne()
  broadcast(String(f.meetingId), 'file:deleted', { _id: f.id })
}
export async function cleanup() {
  try {
    for (const f of await SharedFile.find({
      expiresAt: { $lte: new Date() },
    }).limit(200))
      await serial(String(f.meetingId), () => remove(f))
  } catch (e) {
    failure(e)
  }
}
