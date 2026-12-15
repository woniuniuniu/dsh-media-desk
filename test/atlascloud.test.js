// Atlas Cloud 异步生图：端点归一、提交、轮询、成功后下载，失败不重复提交。
import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { atlasSubmitEndpoint, atlasTaskEndpoint, generateImage } from '../src/images.js'
import { imageReady, publicSettings, Settings } from '../src/settings.js'

const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')
const KEY = 'atlas-secret-key-1234'
const SUBMIT = 'https://api.atlascloud.ai/api/v1/model/generateImage'
const IMAGE = { protocol: 'atlascloud', baseUrl: 'https://api.atlascloud.ai', model: 'bytedance/seedream-v5.0-flash/text-to-image', apiKey: KEY, size: '2048x1152', quality: '', extra: '{"output_format":"png"}' }
const task = (data) => new Response(JSON.stringify({ code: 200, message: 'success', data }))

test('Atlas Cloud 端点：域名、/v1、/api/v1、完整提交或查询地址都归一成域名', () => {
  for (const baseUrl of [
    'https://api.atlascloud.ai',
    'https://api.atlascloud.ai/',
    'https://api.atlascloud.ai/v1',
    'https://api.atlascloud.ai/api/v1',
    SUBMIT,
    'https://api.atlascloud.ai/api/v1/model/prediction/abc123',
  ]) assert.equal(atlasSubmitEndpoint(baseUrl), SUBMIT)
  assert.equal(atlasTaskEndpoint('https://api.atlascloud.ai/v1', 'abc123'), 'https://api.atlascloud.ai/api/v1/model/prediction/abc123')
})

test('Atlas Cloud：提交 generateImage，轮询 prediction 到 completed 后下载 outputs[0]', async () => {
  const calls = []
  let polls = 0
  const fetchImpl = async (url, init) => {
    calls.push([String(url), init])
    if (init?.method === 'POST') return task({ id: 'p1', status: 'created', outputs: [] })
    if (String(url).endsWith('/api/v1/model/prediction/p1')) {
      polls += 1
      return polls === 1 ? task({ id: 'p1', status: 'processing', outputs: [] }) : task({ id: 'p1', status: 'completed', outputs: ['https://93.184.216.34/a.png'] })
    }
    return new Response(PNG)
  }
  const result = await generateImage(IMAGE, 'a paper boat', { fetchImpl, pollIntervalMs: 1 })
  assert.equal(result.ext, '.png')
  assert.equal(calls[0][0], SUBMIT)
  assert.equal(calls[0][1].headers.authorization, `Bearer ${KEY}`)
  assert.equal(calls[0][1].redirect, 'error')
  assert.deepEqual(JSON.parse(calls[0][1].body), { model: 'bytedance/seedream-v5.0-flash/text-to-image', prompt: 'a paper boat', size: '2048*1152', output_format: 'png' })
  assert.equal(calls[1][0], 'https://api.atlascloud.ai/api/v1/model/prediction/p1')
  assert.equal(calls[1][1].headers.authorization, `Bearer ${KEY}`)
  assert.equal(calls[1][1].redirect, 'error')
  assert.equal(polls, 2)
  assert.equal(calls[3][0], 'https://93.184.216.34/a.png')
  assert.equal(calls[3][1].headers, undefined)
})

test('Atlas Cloud：任务失败、缺少编号、密钥无效都有明确提示，且不带出密钥', async () => {
  const failed = async (url, init) => (init?.method === 'POST'
    ? task({ id: 'p2', status: 'processing' })
    : task({ id: 'p2', status: 'failed', error: 'content policy violation' }))
  await assert.rejects(generateImage(IMAGE, 'p', { fetchImpl: failed, pollIntervalMs: 1 }), /生图任务失败：content policy violation/)

  const noId = async () => task({ status: 'processing' })
  await assert.rejects(generateImage(IMAGE, 'p', { fetchImpl: noId }), /任务编号无效/)

  const denied = async () => new Response(JSON.stringify({ code: 401, message: `bad key ${KEY}` }), { status: 401 })
  await assert.rejects(generateImage(IMAGE, 'p', { fetchImpl: denied }), err => /密钥无效/.test(err.message) && !err.message.includes(KEY))

  const envelope = async () => new Response(JSON.stringify({ code: 400, message: 'size is not supported' }))
  await assert.rejects(generateImage(IMAGE, 'p', { fetchImpl: envelope }), /size is not supported/)
})

test('Atlas Cloud：拿到编号后查询出错只重试查询，不再提交计费任务', async () => {
  let submits = 0
  let polls = 0
  const flaky = async (url, init) => {
    if (init?.method === 'POST') {
      submits += 1
      return task({ id: 'p3', status: 'processing' })
    }
    if (String(url).includes('/prediction/')) {
      polls += 1
      if (polls === 1) throw new TypeError('fetch failed')
      if (polls === 2) return new Response('bad gateway', { status: 502 })
      return task({ id: 'p3', status: 'completed', outputs: ['https://93.184.216.34/b.png'] })
    }
    return new Response(PNG)
  }
  const result = await generateImage(IMAGE, 'p', { fetchImpl: flaky, pollIntervalMs: 1 })
  assert.equal(result.ext, '.png')
  assert.equal(submits, 1)
  assert.equal(polls, 3)

  submits = 0
  const down = async (url, init) => {
    if (init?.method === 'POST') {
      submits += 1
      return task({ id: 'p4', status: 'processing' })
    }
    return new Response('unavailable', { status: 503 })
  }
  await assert.rejects(generateImage(IMAGE, 'p', { fetchImpl: down, pollIntervalMs: 1 }), /503/)
  assert.equal(submits, 1)
})

test('设置：protocol 支持 atlascloud，/v1 和完整提交地址都归一成域名', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'media-desk-atlas-'))
  try {
    const settings = new Settings(dir)
    const saved = await settings.update({ image: { protocol: 'atlascloud', baseUrl: `${SUBMIT}/`, model: IMAGE.model, apiKey: KEY } })
    assert.equal(saved.image.protocol, 'atlascloud')
    assert.equal(saved.image.baseUrl, 'https://api.atlascloud.ai')
    assert.equal(imageReady(saved), true)
    assert.equal(publicSettings(saved).image.protocol, 'atlascloud')
    const v1 = await settings.update({ image: { baseUrl: 'https://api.atlascloud.ai/v1' } })
    assert.equal(v1.image.baseUrl, 'https://api.atlascloud.ai')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
