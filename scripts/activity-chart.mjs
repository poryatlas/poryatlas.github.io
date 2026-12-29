import { readFileSync } from 'node:fs'
import { esc } from './content.mjs'
import { projects } from '../src/projects.mjs'

const font = readFileSync(new URL('../src/chart-sc.woff2', import.meta.url)).toString('base64')
const license = readFileSync(new URL('../public/fonts/noto-sc-OFL.txt', import.meta.url), 'utf8')
const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const show = fn => many(28, fn)
const sum = values => values.reduce((a, n) => a + n, 0)

// Anchor every build, including offline rebuilds, to the last complete UTC day in the snapshot.
export function series({ through, commits }) {
  const dates = Array.from({ length: 28 }, (_, i) =>
    new Date(Date.parse(through) - (27 - i) * 86400000).toISOString().slice(0, 10))
  const rows = projects.map(p => {
    const days = Array(28).fill(0)
    for (const entry of commits) {
      if (entry.project !== p.id) continue
      const index = dates.indexOf(entry.date)
      if (index >= 0) days[index]++
    }
    return { name: p.name, days, total: sum(days) }
  })
  const values = dates.map((_, i) => sum(rows.map(p => p.days[i])))
  // Label at most two separate crests. Avoid crowding the date axis with nearby ticks.
  const peaks = []
  const ranked = [...values.keys()].sort((a, b) => values[b] - values[a])
  for (const i of ranked) {
    if (!values[i] || peaks.length === 2) break
    if (values[i] < values[i - 1] || values[i] < values[i + 1]) continue
    if (peaks.every(j => Math.abs(i - j) >= 7)) peaks.push(i)
  }
  const ticks = [...peaks, ...[0, 6, 13, 20, 27].filter(i => peaks.every(j => Math.abs(i - j) >= 3))]
  return { dates, rows, values, peaks, ticks, total: sum(values), active: values.filter(Boolean).length }
}

const colors = {
  paper: ['#fbf0da','#0d253f'], ink: ['#143754','#f5e6c9'], mute: ['#3a5666','#bdd0d9'],
  red: ['#b63d25','#ff9270'], haze: ['#f7d7aa','#203e5b'], dawn: ['#f9b06f','#294f73'],
  far: ['#98b1ae','#36597a'], near: ['#497682','#557e9a'], navy: ['#164862','#081e32'],
  line: ['#f9edce','#b2dfde'], base: ['#fcf2de','#162f46'], skyTop: ['#d94823','#fff2cc'],
  skyLow: ['#ee8346','#fcd8a6'], beam: ['#bc4027','#f6c880'], glow: ['#ffbc64','#fff2c8'],
  teal: ['#487e84','#9dd6db'], stars: [0,1], mist: [.82,.32]
}
const palette = n => 'svg{' + Object.entries(colors).map(([k,v]) => '--' + k + ':' + v[n]).join(';') + '}'

function styles(theme, zh) {
  // The small image inherits the embedding page’s color scheme. Wide images also
  // support explicit themes so that GitHub's own theme switch can select them.
  return `<style>
    ${zh ? `@font-face{font-family:ChartSC;src:url(data:font/woff2;base64,${font})}` : ''}
    ${palette(theme === 'dark' ? 1 : 0)}
    ${theme === 'small' ? '@media(prefers-color-scheme:dark){' + palette(1) + '}' : ''}
    @media(prefers-reduced-motion:no-preference) {
      .birds{animation:glide 3.9s ease-out 1 both}
      @keyframes glide{from{transform:translate(-160px,11px)}to{transform:translate(0,0)}}
      .tracer{stroke-dasharray:10 100;animation:trace 3.7s ease-in-out .25s 1 both}
      @keyframes trace{0%{stroke-dashoffset:10;opacity:0}8%,90%{opacity:1}100%{stroke-dashoffset:-100;opacity:0}}
    }
  </style>`
}

function landscape(x, y, values) {
  const coords = values.map((_, i) => x(i) + ',' + y(i)).join(' ')
  const ridge = `M-10 172 L${x(0)-134},165 ${x(0)-87},138 ${x(0)-56},151 ${coords} ${x(27)+35},195 970,170 V220H-10Z`
  return `<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="var(--paper)"/><stop offset=".58" stop-color="var(--haze)"/><stop offset="1" stop-color="var(--dawn)"/></linearGradient>
 <linearGradient id="sun" x2="0" y2="1"><stop stop-color="var(--skyTop)"/><stop offset="1" stop-color="var(--skyLow)"/></linearGradient>
 <pattern id="hatch" patternUnits="userSpaceOnUse" width="4" height="4" patternTransform="rotate(31)"><path d="M0 0V4" stroke="var(--line)" stroke-width="1.3" opacity=".35"/></pattern>
 <pattern id="grain" patternUnits="userSpaceOnUse" width="151" height="79">${many(134,i=>`<path d="M${(i*i*37+17*i+31)%151} ${(41*i+37*(i%7))%79}h${i%4+1}" stroke="var(--ink)" opacity=".07"/>`)}</pattern>
 <clipPath id="ridge"><path d="${ridge}"/></clipPath></defs>
 <path d="M0 0H960V220H0Z" fill="url(#sky)"/>
 <circle cx="613" cy="128" r="60" fill="url(#sun)"/>
 ${many(27,i=>`<circle cx="${72+(i*i*33+13*i)%827}" cy="${62+i*17%59}" opacity="var(--stars)" r="${.55+(i%3)*.27}" fill="var(--line)"/>`)}
 <g opacity="var(--mist)" stroke="var(--paper)" stroke-linecap="round" fill="none">
 <path d="M480 96h105m-50-6h-110m308 28h-83m30-6h128m-579 0h116m-147-5h95" stroke-width="2"/>
 <path d="M520 93h48m-176 0h26m222 22h103m-499-5h58" stroke-width="3.4"/>
 <path d="M0 73h130m-109 4h75m707 13h164m-204 4h105m-28-7h68"/></g>
 <g fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round" class="birds">
 <path d="M475 75q8 0 12 6 5-8 12-9m7 18q5 0 8 4 2-5 8-6m-72 2q6 0 9 4 3-5 8-6"/></g>
 <path d="M0 144L54 113 87 129 107 124 175 150 227 137 261 145 319 115 347 128 383 117 442 151 471 136 481 140 501 131 562 151 584 149 618 162 656 145 702 123 730 136 755 119 796 143 872 108 886 115 941 101 966 112V220H0Z" fill="var(--far)"/>
 <path d="M206 170l81-36 32-19-23 26 2 4-21 10-30 31m106-49 30-20-9 14 4-2 22 23m227 27 75-56-25 32 24-9-28 34m70-56 3-4 18 21-11-5 7 10" fill="url(#hatch)"/>
 <path d="M0 171l96-31 39 9 27-6 41 18 47-14 56 23 58-20 11 5 65-26 18 12 21 7 36 21 42-12 54 25 56-17 29 5 81-27 14 6 17-2 68 17 86-35v91H0Z" fill="var(--near)"/>
 <path d="M309 185l75-31 56-25-13 12 2 4-11 6-3 7-65 44m374-36 53-23-18 17 14-2-62 42" fill="url(#hatch)"/>
 <path d="M0 184h960v36H0Z" fill="var(--haze)"/>
 <g stroke="var(--near)" fill="none" opacity=".8">${many(30,i=>`<path d="M${(23+i*101)%960} ${186+(i*13)%24}h${18+11*(i%6)}"/>`)}</g>
 <g fill="var(--navy)">
 ${many(43,i=>{const xx=(i*137+31)%960, yy=184-Math.max(0,20-Math.abs(xx-736)/3)-Math.max(0,8-Math.abs(xx-375)/5);const h=3+(i%7)*1.6;return `<path d="M${xx} ${yy.toFixed(1)}l3 -${h} 3 ${h}Z"/>`})}
 <path d="M644 184q58-8 70-23l30-2 51 21 44 4zm76-23 5-24h6l4 24zm1-24h14v-3h-14zm1-12 6-5 7 5zM723 134v-8h2v8m6 0v-8h2v8"/>
 <circle cx="728" cy="130" r="3" fill="var(--beam)"/></g>
 <path d="${ridge}" fill="var(--navy)"/>
 <g clip-path="url(#ridge)" fill="none" stroke="var(--line)" stroke-width="1" opacity=".27">${many(17,j=>`<polyline points="${coords}" transform="translate(${-j*2} ${6+j*5})"/>`)}</g>
 <path d="M0 0h960v220H0Z" fill="url(#grain)"/>
 <polyline points="${coords}" stroke="var(--navy)" stroke-width="5" stroke-linejoin="round" fill="none"/>
 <polyline points="${coords}" stroke="var(--line)" stroke-width="2" stroke-linejoin="round" fill="none"/>
 <polyline class="tracer" points="${coords}" pathLength="100" stroke="var(--glow)" opacity="0" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
 ${show(i=>values[i]?`<circle cx="${x(i)}" cy="${y(i)}" r="${i===27?6:3.7}" fill="${i===27?'var(--red)':'var(--line)'}" stroke="var(--navy)" stroke-width="1.6"/>`:'')}
`
}

function interval(dates, zh) {
  const first = dates[0], last = dates.at(-1)
  if (first.slice(0, 7) === last.slice(0, 7)) {
    if (zh) return first.replaceAll('-', '.') + ' – ' + last.slice(-2)
    const month = new Date(last).toLocaleString('en', { timeZone: 'UTC', month: 'short' })
    return first.slice(-2) + '–' + last.slice(-2) + ' ' + month.toUpperCase() + ' ' + last.slice(0, 4)
  }
  if (zh) {
    const crossYear = first.slice(0, 4) !== last.slice(0, 4)
    return [first.slice(crossYear ? 2 : 0), last.slice(crossYear ? 2 : 5)].join(' – ').replaceAll('-', '.')
  }
  const dayMonth = date => new Date(date).toLocaleString('en-GB', {
    timeZone: 'UTC', day: '2-digit', month: 'short'
  }).toUpperCase()
  return dayMonth(first) + ' – ' + dayMonth(last) + ' ' + last.slice(0, 4)
}

export function chartLayout(count, mobile) {
  const row = j => mobile ? 332 + 62*j : 288 + 36.5*j
  const bottom = row(count - 1)
  const height = Math.ceil(bottom + (mobile ? 102 : 68))
  return { row, bottom, height }
}

export function chart(data, theme, lang) {
  const { rows, values, dates, ticks, peaks, total, active } = data
  const mobile = theme === 'small'
  const zh = lang === 'zh'
  const t = (a, b) => zh ? b : a
  const desc = `${dates[0]} – ${dates.at(-1)} UTC · ${total} ${t('non-merge commits on main', '次主分支提交，不含合并提交')}`
  const label = (x, y, text, size, fill = 'ink', extra = '') =>
    `<text x="${x}" y="${y}" fill="var(--${fill})" font-size="${size}" ${extra}>${esc(text)}</text>`
  const center = 'text-anchor="middle"', end = 'text-anchor="end"'
  const step = (mobile ? 512 : 644) / 27
  const x = i => +((mobile ? 312 : 205) + i * step).toFixed(2)
  const scale = 113 / Math.max(10, ...values)
  const y = i => 213 - Math.round(values[i] * scale)
  const { row, bottom, height } = chartLayout(rows.length, mobile)
  const axisY = mobile ? 278 : 251, axisSize = mobile ? 36 : 20
  const size = mobile ? 39 : 23
  const activity = active + t(active === 1 ? ' active day' : ' active days', ' 个活跃日')
  const marker = (xx, yy, n) => {
    const [r, color] = n >= 10 ? [8.35, 'red'] : n >= 4 ? [7, 'ink'] : n ? [5.8, 'teal'] : [3.1, 'mute']
    return `<circle cx="${xx}" cy="${yy}" r="${r}" fill="var(--${color})" opacity="${n ? 1 : .29}"/>`
  }

  const title = total + t(total === 1 ? ' commit' : ' commits', ' 次提交')
  const summary = `<g font-family="Georgia, ChartSC, serif" font-weight="bold">
    ${label(26, mobile ? 57 : 44, title, mobile ? 52 : 33)}</g>
    ${mobile ? '' : label(332, 43, activity, 22, 'mute')}
    ${label(934, mobile ? 55 : 43, interval(dates, zh) + (mobile ? '' : '  ·  UTC'), mobile ? 34 : 21, 'ink', end)}`
  const axis = `${label(24, axisY, 'main', axisSize, 'mute')}
    ${label(934, axisY, zh || mobile ? 'Σ' : 'Total', axisSize, 'mute', end)}
    ${ticks.map(i => label(x(i), axisY, dates[i].slice(-2), axisSize, peaks.includes(i) ? 'red' : 'mute', center)).join('')}
    ${[6, 13, 20].map(i => `<path d="M${x(i) + step/2} ${row(0)-step}V${bottom+step}" stroke="var(--mute)" opacity=".18"/>`).join('')}
    ${peaks.map(i => `${mobile ? '' : label(x(i), y(i)-12, values[i], 20, 'ink',
      center + ' font-weight="bold" stroke="var(--paper)" stroke-width="4" stroke-linejoin="round" paint-order="stroke"')}
    <path d="M${x(i)} ${y(i)+6}V218" stroke="var(--line)" opacity=".45" stroke-width="1.6" stroke-dasharray="3 5"/>
    <path d="M${x(i)} ${mobile ? 293 : 265}V${bottom+13}" opacity=".09" stroke="var(--red)" stroke-width="${step-1}" stroke-linecap="round"/>`).join('')}`
  const matrix = rows.map((p, j) => {
    const baseline = row(j) + size * .34
    return label(24, baseline, p.name, size, 'ink', 'font-weight="600"') +
      label(934, baseline, p.total, mobile && p.total > 999 ? 32 : size, 'ink', end + ' font-weight="600"') +
      show(i => marker(x(i), row(j), p.days[i]))
  }).join('')
  const legendY = height - (mobile ? 18 : 14)
  const legend = `<path d="M24 ${height - (mobile ? 64 : 42)}H936" stroke="var(--mute)" opacity=".22"/>
    ${label(24, legendY, mobile ? activity : t('Non-merge commits', '不含合并提交'), mobile ? 35 : 19, 'mute')}
    ${[0, 1, 4, 10].map((n, j) => {
      const xx = (mobile ? [404,510,672,830] : [595,667,762,859])[j]
      return marker(xx, legendY - (mobile ? 11 : 7), n) +
        label(xx + (mobile ? 21 : 17), legendY, ['0','1–3','4–9','10+'][j], mobile ? 35 : 19, 'mute')
    }).join('')}`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="${height}" viewBox="0 0 960 ${height}" role="img" font-family="system-ui, ChartSC, sans-serif">
  <title>${esc(desc)}</title><desc>${rows.map(p => esc(p.name) + ' ' + p.total).join(', ')}</desc>
  ${zh ? '<metadata>' + esc(license) + '</metadata>' : ''}
  ${styles(theme, zh)}
  <path fill="var(--base)" d="M0 0h960v${height}H0z"/>
  ${landscape(x, y, values)}${summary}${axis}${matrix}${legend}</svg>`
}
