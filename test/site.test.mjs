import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { parseNote, rss } from '../scripts/content.mjs'
import { current } from '../scripts/render.mjs'

const sample = `{"title": "A & B", "summary": "One < two", "date": "2026-01-02", "tags": ["sheba"]}

A **short** note.`
test('validates dates, slugs, Markdown and known project names', () => {
  assert.match(parseNote('first.en.md', sample).html, /<strong>short<\/strong>/)
  assert.throws(() => parseNote('bad name.en.md', sample))
  assert.throws(() => parseNote('first.en.md', sample.replace('01-02','02-30')))
  assert.throws(() => parseNote('first.en.md', sample.replace('sheba','missing')))
})
test('feeds escape text and never include drafts', () => {
  const feed = rss([parseNote('entry.zh.md',sample), parseNote('draft.zh.md', sample, true)], 'zh')
  assert.match(feed, /A &amp; B/)
  assert.match(feed, /One &lt; two/)
  assert.match(feed, /zh-CN\/notes\/entry\//)
  assert.doesNotMatch(feed, /draft/)
})
test('the front page uses one entry per project from the sorted snapshot', () => {
  const first = {project:'a', tag:'v2'}
  const other = {project:'b', tag:'v1'}
  assert.deepEqual(current([first, {project:'a',tag:'v1'},other]), [first,other])
})
test('standalone bilingual build and local preview keep separate outputs', t => {
  const root = mkdtempSync(join(tmpdir(), 'atlas-test-'))
  t.after(() => rmSync(root, {recursive:true,force:true}))
  function write(path, text) {
    mkdirSync(dirname(join(root, path)), { recursive:true })
    writeFileSync(join(root, path), text)
  }
  for (const f of readdirSync('public', { recursive:true, withFileTypes:true })) {
    if (f.isFile()) write(join(f.parentPath, f.name), '')
  }
  write('src/activity.json', readFileSync('src/activity.json'))
  write('src/releases.json', readFileSync('src/releases.json'))
  write('content/first.en.md', sample)
  write('.local/notes/hidden.en.md', sample.replace('A & B', 'Only a draft'))
  const run = (...args) => execFileSync(process.execPath, [resolve('scripts/build.mjs'), ...args], {cwd:root})
  run('--preview')
  run()
  const read = p => readFileSync(join(root, p),'utf8')
  assert.match(read('preview/writing/index.html'), /notes\/hidden\//)
  assert.doesNotMatch(read('preview/feed.xml'), /notes\/hidden\//)
  assert.doesNotMatch(read('dist/writing/index.html'), /notes\/hidden\//)
  assert.ok(!existsSync(join(root, 'dist/notes/hidden')))
  assert.doesNotMatch(read('dist/notes/first/index.html'), /class="lang"/)
  assert.match(read('dist/projects/sheba/index.html'), /notes\/first/)
  assert.match(read('dist/feed.xml'), /A &amp; B/)
  for (const f of readdirSync(join(root,'dist'), { recursive:true,withFileTypes:true })) {
    if (!f.name.endsWith('.html')) continue
    const doc = readFileSync(join(f.parentPath, f.name), 'utf8')
    for (const [,ref] of doc.matchAll(/\b(?:href|src|srcset)="([^"]+)"/g)) {
      if (!ref.startsWith('https:') && !ref.startsWith('#')) assert.ok(existsSync(join(f.parentPath,ref)), ref)
    }
  }
})

test('the public landing page starts with projects and has no empty Writing tab', async () => {
  const { render } = await import('../scripts/render.mjs')
  const releases = JSON.parse(readFileSync('src/releases.json'))
  for (const lang of ['en', 'zh']) {
    const page = render({ file: 'index.html', lang, releases, allNotes: [] })
    assert.equal((page.match(/class="project"/g) || []).length, 5)
    assert.ok(page.indexOf('class="project"') < page.indexOf('class="release"'))
    assert.doesNotMatch(page, /href="writing\/index.html"/)
    assert.match(page, /rel="canonical" href="https:\/\/poryatlas\.github\.io\/(zh-CN\/)?"/)
    const note = parseNote('first.' + lang + '.md', sample)
    const withWriting = render({ file: 'index.html', lang, releases, allNotes: [note] })
    assert.match(withWriting, /href="writing\/index.html"/)
    assert.ok(withWriting.indexOf('class="project"') < withWriting.indexOf('class="note '))
  }
})
