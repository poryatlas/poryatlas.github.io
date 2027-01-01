import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { parseNote, rss } from '../scripts/content.mjs'
import { project, projects } from '../src/projects.mjs'
import { current, render } from '../scripts/render.mjs'

const sample = `{"title": "A & B", "summary": "One < two", "date": "2026-01-02", "tags": ["sheba"]}

A **short** note.`
test('validates dates, slugs, Markdown and known project names', () => {
  assert.match(parseNote('first.en.md', sample).html, /<strong>short<\/strong>/)
  assert.throws(() => parseNote('bad name.en.md', sample))
  assert.throws(() => parseNote('first.en.md', sample.replace('01-02','02-30')))
  assert.throws(() => parseNote('first.en.md', sample.replace('sheba','missing')))
})
test('generates unique heading anchors, wraps tables, and omits empty related links', () => {
  const rich = `{"title": "Anchors", "summary": "Heading and table test", "date": "2027-01-01", "tags": []}

## 4. Multi-Model: Evidence

## 4. 多模型协作：证据与策略

## 4. Multi-Model: Evidence

| A | B |
|---|---|
| 1 | 2 |`
  const note = parseNote('anchors.en.md', rich)
  assert.match(note.html, /<h2 id="4-multi-model-evidence">/)
  assert.match(note.html, /<h2 id="4-多模型协作证据与策略">/)
  assert.match(note.html, /<h2 id="4-multi-model-evidence-1">/)
  assert.match(note.html, /<div class="table-wrap"><table>/)
  const page = render({ file: 'notes/anchors/index.html', lang: 'en', releases: [], allNotes: [note], note })
  assert.match(page, /<script src="\.\.\/\.\.\/note\.js" defer><\/script>/)
  assert.doesNotMatch(page, /class="related"/)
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

test('the public landing page starts with projects and has no empty Writing tab', () => {
  const releases = JSON.parse(readFileSync('src/releases.json'))
  for (const lang of ['en', 'zh']) {
    const page = render({ file: 'index.html', lang, releases, allNotes: [] })
    assert.deepEqual([...page.matchAll(/class="project" href="projects\/([^/]+)/g)].map(m => m[1]),
      projects.map(p => p.id))
    assert.ok(page.indexOf('class="project"') < page.indexOf('class="release"'))
    assert.doesNotMatch(page, /href="writing\/index.html"/)
    assert.match(page, /rel="canonical" href="https:\/\/poryatlas\.github\.io\/(zh-CN\/)?"/)
    const note = parseNote('first.' + lang + '.md', sample)
    const withWriting = render({ file: 'index.html', lang, releases, allNotes: [note] })
    assert.match(withWriting, /href="writing\/index.html"/)
    assert.ok(withWriting.indexOf('class="project"') < withWriting.indexOf('class="note '))
  }
})

test('Alola shows both design samples, themed artwork and no placeholder release', () => {
  const selected = project('alola')
  assert.equal(selected.language, undefined)
  const index = projects.indexOf(selected)
  assert.deepEqual(projects.slice(index - 1, index + 2).map(p => p.id), ['devon', 'alola', 'sheba'])
  for (const lang of ['en', 'zh']) {
    const options = { lang, allNotes: [], releases: [] }
    const home = render({ ...options, file: 'index.html' })
    const page = render({ ...options, file: 'projects/alola/index.html', selected })
    const stage = lang === 'en' ? 'Design' : '设计中'
    assert.ok(home.includes(`<h3>Alola</h3><span class="tag">${stage}</span>`))
    assert.ok(page.includes(`<h2>${stage}</h2>`))
    assert.match(page, /source data-scene [^>]*alola-moon\.webp"><img [^>]*alola\.webp"/)
    for (const doc of [home, page, render({ ...options, file: 'updates/index.html' })]) {
      assert.match(doc, /source data-scene [^>]*alola-moon\.svg"><img [^>]*alola\.svg"/)
    }
    for (const variant of ['sun', 'moon']) assert.ok(page.includes('alola-sample-' + variant + '.svg'))
    assert.ok(page.includes('docs/PALETTE' + (lang === 'en' ? '' : '.zh-CN') + '.md'))
    assert.doesNotMatch(page, /class="versions"|class="release"|undefined/)
  }
})
