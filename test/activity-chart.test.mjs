import test from 'node:test'
import assert from 'node:assert/strict'
import { series, chart } from '../scripts/activity-chart.mjs'
import { render } from '../scripts/render.mjs'
import { projects } from '../src/projects.mjs'

const through = '2027-01-10'
const batch = (project, date, n) => Array.from({ length: n }, () => ({ date, project }))

test('28 calendar days end on the snapshot date and preserve the project order and quiet days', () => {
  const data = series({ through, commits: [
    ...batch('lapra', '2026-12-13', 99), ...batch('hoopa', '2026-12-14', 4),
    ...batch('lapra', '2026-12-14', 7), ...batch('sheba', '2026-12-15', 9),
    ...batch('azalea', through, 8), ...batch('devon', '2027-01-11', 3)
  ] })
  assert.deepEqual(data.dates.slice(0, 2), ['2026-12-14', '2026-12-15'])
  assert.equal(data.dates.at(-1), through)
  assert.deepEqual(data.rows.map(r => r.name), projects.map(p => p.name))
  assert.deepEqual(data.values, [11, 9, ...Array(25).fill(0), 8])
  assert.equal(data.total, 28)
  assert.equal(data.active, 3)
  assert.deepEqual(data.peaks, [0, 27])
  for (const lang of ['en','zh']) for (const theme of ['light','dark','small']) {
    const svg = chart(data, theme, lang)
    assert.match(svg, /2026-12-14 – 2027-01-10 UTC/)
    assert.match(svg, /prefers-reduced-motion:no-preference/)
    assert.doesNotMatch(svg, /NaN|undefined|Infinity|infinite|<script|href=/)
    assert.equal(svg.includes('prefers-color-scheme:dark'), theme === 'small')
    const ridgeX = svg.match(/class="tracer" points="([^"]+)"/)[1].split(' ').map(p => p.split(',')[0])
    const dots = [...svg.matchAll(/<circle cx="([^"]+)"[^>]*fill="[^"]+" opacity=/g)].map(m => m[1])
    assert.equal(ridgeX.length, 28)
    assert.deepEqual(dots.slice(0, -4), projects.flatMap(() => ridgeX))
  }
})

test('empty and quiet windows never invent peaks or use stale dates', () => {
  const empty = series({ through, commits: [] })
  assert.deepEqual(empty.peaks, [])
  assert.doesNotMatch(chart(empty, 'light', 'en'), /NaN|Infinity/)
  const one = series({ through: '2024-02-29', commits: batch('devon', '2024-02-29', 1) })
  assert.equal(one.dates[0], '2024-02-02')
  assert.deepEqual(one.peaks, [27])
  assert.match(chart(one, 'small', 'en'), />1 commit</)
})

test('each edition has a self-contained activity page with escaped public titles and canonical links', () => {
  const sha = 'a'.repeat(40), title = 'Title <script> & "text"'
  const history = { through, commits: [{ project: 'alola', date: through, title, sha }] }
  for (const lang of ['en', 'zh']) {
    const options = { lang, history, allNotes: [], releases: [] }
    const home = render({ ...options, file: 'index.html' })
    const page = render({ ...options, file: 'activity/index.html' })
    assert.match(home, /href="activity\/index.html"><img src="activity-small.svg"/)
    assert.ok(page.includes('href="https://github.com/poryatlas/alola/commit/' + sha + '"'))
    const svg = chart(series(history), 'small', lang)
    const [size] = svg.match(/width="960" height="\d+"/)
    assert.ok(home.includes(`src="activity-small.svg" ${size}`))
    assert.match(page, /<option value="alola">Alola<\/option>/)
    assert.match(page, /source data-scene [^>]*alola-moon\.svg"><img width="32" [^>]*alola\.svg"/)
    assert.match(page, /Title &lt;script&gt; &amp; &quot;text&quot;/)
    assert.match(page, /<select id="period"/)
    assert.match(page, /data-day="2027-01-10"/)
    assert.doesNotMatch(page, /<script>/)
    assert.ok(page.includes('https://poryatlas.github.io/' + (lang === 'zh' ? 'zh-CN/' : '') + 'activity/'))
  }
})
