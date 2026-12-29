import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { activity } from '../scripts/activity-data.mjs'
import { projects } from '../src/projects.mjs'

const now = new Date('2024-03-01T23:59:59Z')
const sha = n => n.toString(16).padStart(40, '0')
const entry = (n, date = '2024-02-28T12:00:00Z', parents = 1) => ({
  sha: sha(n), parents: Array(parents).fill({}),
  commit: { message: 'First line\r\nOther text', author: { date: '2000-01-01T00:00:00Z' },
    committer: { name: 'Anonymous', date } }
})

test('90 complete UTC days include roots and leap day, without merges or author metadata', async () => {
  const seen = []
  const result = await activity(async (p, path) => {
    seen.push(p.id)
    const query = new URLSearchParams(path.split('?')[1])
    assert.equal(query.get('sha'), 'main')
    assert.equal(query.get('since'), '2023-12-02T00:00:00Z')
    assert.equal(query.get('until'), '2024-02-29T23:59:59Z')
    if (p.id === 'lapra') return [
      entry(1, '2023-12-01T23:59:59Z'), entry(2, '2023-12-02T00:00:00Z', 0),
      entry(3, '2024-02-29T12:00:00Z', 2), entry(4, '2024-03-01T00:00:00Z')
    ]
    return p.id === 'hoopa' ? [entry(5, '2024-02-29T23:59:59Z')] : []
  }, now)
  assert.deepEqual(seen, projects.map(p => p.id))
  assert.deepEqual(result, { through: '2024-02-29', commits: [
    { project: 'hoopa', date: '2024-02-29', sha: sha(5), title: 'First line' },
    { project: 'lapra', date: '2023-12-02', sha: sha(2), title: 'First line' }
  ] })
})

test('pagination uses the original batch size before filtering out merges', async () => {
  const batch = Array.from({ length: 100 }, (_, i) => entry(i, undefined, i === 0 ? 2 : 1))
  const { commits } = await activity(async (p, path) => {
    if (p.id !== 'lapra') return []
    const query = new URLSearchParams(path.split('?')[1])
    assert.equal(query.get('per_page'), '100')
    return query.get('page') === '1' ? batch : [entry(100, '2024-02-28T13:00:00Z')]
  }, now)
  assert.equal(commits.length, 100)
  assert.equal(commits[0].sha, sha(100))
})

test('reject invalid metadata or repeated pages rather than publish incomplete counts', async () => {
  for (const batch of [{}, [entry(1, '2024-02-30T00:00:00Z')], [{ ...entry(2), sha: 'bad' }]]) {
    await assert.rejects(activity(async () => batch, now), /Invalid commit/)
  }
  const repeated = Array.from({ length: 100 }, (_, i) => entry(i))
  await assert.rejects(activity(async () => repeated, now), /Repeated commit/)
})

test('failed HTTP response during history refresh leaves both snapshots untouched', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'atlas-refresh-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  mkdirSync(join(cwd, 'src'))
  const files = ['releases', 'activity'].map(name => join(cwd, 'src', name + '.json'))
  for (const path of files) writeFileSync(path, 'previous')
  const script = new URL('../scripts/refresh.mjs', import.meta.url)
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', `
    globalThis.fetch = async (url, options) => {
      if (new Headers(options.headers).has('authorization')) throw new Error('Unexpected credentials')
      return Response.json([], { status: url.includes('/sheba/commits?') ? 403 : 200 })
    }
    await import(${JSON.stringify(script.href)})
  `], { cwd, encoding: 'utf8' })
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /sheba returned HTTP 403/)
  for (const path of files) assert.equal(readFileSync(path, 'utf8'), 'previous')
})
