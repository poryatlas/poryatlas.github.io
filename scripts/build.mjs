import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { projects, project } from '../src/projects.mjs'
import { esc, languages, loadNotes, postPath, prefix, rss } from './content.mjs'
import { series, chart } from './activity-chart.mjs'
import { current, render } from './render.mjs'

const preview = process.argv.includes('--preview')
const dest = preview ? 'preview' : 'dist'
const allNotes = loadNotes(preview)
const releases = JSON.parse(readFileSync('src/releases.json', 'utf8'))
const history = JSON.parse(readFileSync('src/activity.json', 'utf8'))
const chartData = series(history)
rmSync(dest, { recursive: true, force: true })
function write(file, source) {
  const path = join(dest, file)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, source)
}
for (const path of readdirSync('public', { recursive: true, withFileTypes: true })) {
  if (!path.isFile()) continue
  const file = join(path.parentPath, path.name)
  write(file.slice('public/'.length), readFileSync(file))
}

// A narrow, self-contained SVG works in GitHub's image proxy. The entire image
// links to the archive. The dates below are publication dates in UTC.
function recent(items, dark, zh) {
  const ink = dark ? '#dfebee' : '#183850'
  const accent = dark ? '#ff9972' : '#ac4328'
  const soft = dark ? '#a1b8cd' : '#4f687a'
  const lines = items.slice(0, 3).map((r, i) =>
    `<g transform="translate(0 ${i * 42 + 20})">
    <path d="M4 3q7-9 14 0t14 0m-28 6q7-9 14 0t14 0" stroke="${soft}" stroke-width="1.3" fill="none"/>
    <circle cx="18" cy="-6" r="5" fill="${accent}"/>
    <text x="46" y="6" font-size="18" font-weight="600">${esc(project(r.project).name)} <tspan font-size="15" font-weight="400" fill="${accent}">${esc(r.tag)}</tspan></text>
    <text x="370" y="6" fill="${soft}" font-size="15" text-anchor="end">${esc(r.date.slice(0,10))}</text></g>`).join('')
  const h = Math.max(1, Math.min(3, items.length)) * 42
  return `<svg xmlns="http://www.w3.org/2000/svg" width="380" height="${h}" viewBox="0 0 380 ${h}" fill="${ink}" font-family="system-ui,sans-serif"><title>${zh ? '最近发布' : 'Recent releases'}</title>${lines}</svg>`
}

for (const lang of languages) {
  const notes = allNotes.filter(n => n.lang === lang)
  const put = (file, data) => write(prefix(lang) + file, data)
  function page(file, options = {}) {
    put(file, render({ file, lang, releases, history, allNotes, ...options }))
  }
  page('index.html')
  page('writing/index.html')
  page('updates/index.html')
  page('activity/index.html')
  for (const theme of ['light', 'dark', 'small']) {
    put('activity-' + theme + '.svg', chart(chartData, theme, lang))
  }
  for (const selected of projects) page('projects/' + selected.id + '/index.html', { selected })
  for (const note of notes) page(postPath(note), { note })
  put('feed.xml', rss(notes, lang))
  for (const theme of ['light', 'dark']) put('recent-' + theme + '.svg', recent(current(releases), theme === 'dark', lang === 'zh'))
}
console.log('Built %s with %d articles and translations, %d releases', dest, allNotes.length, releases.length)
