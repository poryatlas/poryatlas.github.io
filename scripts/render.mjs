import { dirname, relative } from 'node:path/posix'
import { esc, prefix, postPath, site } from './content.mjs'
import { projects, project, repository } from '../src/projects.mjs'
import { chartLayout } from './activity-chart.mjs'
import { activityPage } from './activity-page.mjs'

const personal = 'https://github.com/poryatlas'
const moon = '<path d="M20.5 14.1A9 9 0 0 1 9.9 3.5a8.8 8.8 0 1 0 10.6 10.6Z"/>'
const sun = '<circle cx="12" cy="12" r="4.3"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2.2 2.2M18 18l2 2M4 20l2-2M18 6l2-2"/>'
const rssIcon = '<path d="M4 4a16 16 0 0 1 16 16M4 10a10 10 0 0 1 10 10"/><circle cx="5.5" cy="18.5" r="1.3"/>'
const out = '<path d="M5 19 19 5M6 5h13v13"/>'
const icon = (path, cls = '') => `<svg class="${cls}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`
export const current = data => data.filter((r, i) => data.findIndex(a => a.project === r.project) === i)

export function render({ file, lang, allNotes, releases, note, selected, history }) {
  const notes = allNotes.filter(n => n.lang === lang)
  const zh = lang === 'zh'
  const t = (en, cn) => zh ? cn : en
  const page = prefix(lang) + file
  const asset = path => relative(dirname(page), path)
  const link = path => asset(prefix(lang) + path)
  const altLang = zh ? 'en' : 'zh'
  const locale = t('en', 'zh-CN')
  const altPath = note && !allNotes.some(n => n.lang === altLang && n.slug === note.slug) ? null : asset(prefix(altLang) + file)
  const art = p => asset('art/' + p)
  const writing = 'writing/index.html'
  const archive = 'updates/index.html'
  const activity = 'activity/index.html'
  const activityTitle = t('Activity', '动态')
  const work = p => 'projects/' + p.id + '/index.html'
  const projectsTitle = t('Projects', '项目')
  const notesTitle = t('Writing', '手记')
  const releasesTitle = t('Releases', '发布')
  const isWriting = file === writing || !!note
  const main = 'index.html'
  const date = d => `<time datetime="${esc(d)}">${new Date(d).toLocaleDateString(t('en-GB', 'zh-CN'), {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'})}</time>`
  const tag = p => p.stage?.[lang] ?? p.language
  const artwork = (p, ext, width, height, alt) => {
    const img = `<img width="${width}" height="${height}" src="${art(p.id + ext)}" alt="${esc(alt)}">`
    return p.darkArt
      ? `<picture><source data-scene media="(prefers-color-scheme: dark)" srcset="${art(p.darkArt + ext)}">${img}</picture>`
      : img
  }
  const emblem = (p, size = 52) => artwork(p, '.svg', size, size, '')
  const section = (text, tail = '') => `<div class="label"><h2>${text}</h2><i></i>${tail}</div>`
  const nav = (href, name, active) => `<a href="${link(href)}"${active ? ' aria-current="page"' : ''}>${name}</a>`
  const toggle = altPath ? `<a class="lang" href="${altPath}" lang="${t('zh-CN', 'en')}" hreflang="${t('zh-CN', 'en')}">${t('中文', 'EN')}</a>` : ''
  const theme = `<button type="button" id="theme" aria-label="${t('Night mode', '夜间模式')}" aria-pressed="false">${icon(moon, 'moon')}${icon(sun, 'sun')}</button>`
  const header = `<header>
    <a class="brand" href="${link(main)}"><img src="${asset('mark.svg')}" width="35" height="35" alt="Pory Atlas"></a>
    <nav>${nav(main, projectsTitle, file === main || !!selected)}${notes.length ? nav(writing, notesTitle, isWriting) : ''}${nav(archive, releasesTitle, file === archive)}${nav(activity, activityTitle, file === activity)}</nav>
    <div class="tools"><a class="git" href="${personal}">GitHub ${icon(out)}</a>${toggle}${theme}</div>
  </header>`
  const footer = `<footer><a href="${link(main)}">Pory Atlas</a>
    <a href="${personal}">GitHub ${icon(out)}</a>
    <a href="${link('feed.xml')}">${icon(rssIcon)} RSS</a></footer>`
  const hero = `<picture class="hero"><source data-scene media="(prefers-color-scheme: dark)" srcset="${art('night.webp')}"><img width="2172" height="724" src="${art('day.webp')}" alt="${t('Pory Atlas — Red and Porygon on a hill by day, Mash and Fou by a window at night', 'Pory Atlas · 日间山坡上的赤红与多边兽，夜间窗边的玛修与芙芙')}"></picture>`
  const more = (href, name) => `<a class="more" href="${link(href)}">${name} <span aria-hidden="true">→</span></a>`
  const entries = (items, featured = false) => items.map((n, i) => `<a href="${link(postPath(n))}" class="note ${i === 0 && featured ? 'lead' : ''}">
    <div class="meta">${date(n.date)}${n.draft ? `<small>${t('Draft', '样稿')}</small>` : ''}</div>
    <h3>${esc(n.title)}</h3><p>${esc(n.summary)}</p>
    ${i === 0 && featured ? `<span class="read">${t('Read the note', '阅读全文')} →</span>` : ''}</a>`).join('')
  const empty = `<p class="empty">${t('New notes will appear here and in the RSS feed.', '文章发布后会同时收录在这里和 RSS 中。')}</p>`
  const rows = items => items.map(r => {
    const p = project(r.project)
    return `<a class="release" href="${esc(r.url)}">${emblem(p)}<div>
      <b>${p.name}</b> <span class="tag">${esc(r.tag)}</span>
      <p>${esc(r.title)}</p>${date(r.date)}</div>${icon(out)}</a>`
  }).join('')
  const latest = `<section>${section(t('Latest releases', '最近发布'))}${rows(current(releases).slice(0, 3))}${more(archive, t('All releases', '全部版本'))}</section>`
  const chart = `<section class="activity-card">${section(t('Project activity', '项目动态'))}
    <a href="${link(activity)}"><img src="${link('activity-small.svg')}" width="960" height="${chartLayout(projects.length, true).height}"
      alt="${t('Daily non-merge commits on main for the past 28 days', '近 28 天各项目主分支的每日提交，不含合并提交')}"></a>
    ${more(activity, t('View commits', '查看提交'))}</section>`
  const listing = projects.map(p => `<a class="project" href="${link(work(p))}">
    ${emblem(p)}<div><h3>${p.name}</h3><span class="tag">${tag(p)}</span><p>${p[lang]}</p></div><span class="arrow" aria-hidden="true">→</span></a>`).join('')
  const stamps = `<nav class="stamps" aria-label="${projectsTitle}">${projects.map(p => `<a href="${link(work(p))}"${p === selected ? ' aria-current="page"' : ''}>${emblem(p)}<span>${p.name.replace('.nvim', '')}</span></a>`).join('')}</nav>`
  let body, title
  if (note) {
    title = note.title
    const related = note.tags.length
      ? section(t('Related projects', '相关项目')) + `<div class="related">${note.tags.map(id => `<a href="${link(work(project(id)))}">${emblem(project(id))}${project(id).name}</a>`).join('')}</div>`
      : ''
    body = `<article>${more(writing, t('All writing', '全部手记'))}<h1>${esc(title)}</h1>
      <div class="meta">${date(note.date)}${note.draft ? `<small>${t('Draft', '样稿')}</small>` : ''}</div>
      <div class="prose">${note.html}</div>${related}</article>`
  } else if (selected) {
    title = selected.name
    const related = notes.filter(n => n.tags.includes(selected.id))
    const versions = releases.filter(r => r.project === selected.id)
    const home = repository(selected)
    const study = selected.id === 'alola' ? `<section>${section(t('Palette study', '配色试样'))}
      <p>${t('Sun and Moon show the same Lua snippet and diff. These are design previews. No theme is available to install yet.', '日版和月版展示同一段 Lua 代码及其改动。两图均为设计样稿，暂未发布可安装的主题。')}</p>
      <a class="more" href="${home}/blob/main/docs/PALETTE${t('', '.zh-CN')}.md">${t('View palette roles and values', '查看配色用途与色值')} ${icon(out)}</a></section>` : ''
    const samples = study ? `<div class="samples">
      <img width="388" height="268" src="${art('alola-sample-sun.svg')}" alt="${t('Alola Sun · Lua and diff on warm ivory', 'Alola 日版 · 米白底色上的 Lua 代码和增删行')}">
      <img width="388" height="268" src="${art('alola-sample-moon.svg')}" alt="${t('Alola Moon · Lua and diff on deep blue', 'Alola 月版 · 深蓝底色上的 Lua 代码和增删行')}"></div>` : ''
    const writingLinks = related.length ? section(t('Related writing', '相关手记')) + entries(related) : ''
    body = `<h1 class="hero">${artwork(selected, '.webp', 2172, 724, title + ' — ' + selected.scene[zh ? 1 : 0])}</h1>
      <div class="split"><section>${section(tag(selected))}<p class="intro">${selected[lang]}</p>
      <a class="more" href="${home + t('', '/blob/main/README.zh-CN.md')}">${t('Open on GitHub', '在 GitHub 查看')} ${icon(out)}</a>
      ${versions.length ? `<div class="versions">${section(releasesTitle)}${rows(versions)}</div>` : ''}</section>
      <aside>${study || writingLinks || section(projectsTitle) + stamps}</aside></div>
      ${samples}${study ? writingLinks : ''}${study || writingLinks ? stamps : ''}`
  } else if (file === activity) {
    title = activityTitle
    body = activityPage({ history, t, date, emblem })
  } else if (file === archive) {
    title = releasesTitle
    body = `<div class="archive"><h1>${t('Release archive', '版本记录')}</h1>${section(t('GitHub Releases', 'GitHub 正式版本'))}${rows(releases)}</div>${stamps}`
  } else if (file === writing) {
    title = notesTitle
    body = `<h1 class="sr">${title}</h1>${hero}<div class="split"><section>${section(t('Field notes', '手记'))}${entries(notes, true) || empty}</section><aside>${latest}</aside></div>${stamps}`
  } else {
    title = projectsTitle
    body = `<h1 class="sr">Pory Atlas</h1>${hero}<div class="split"><section>${section(t('Projects', '项目'), '<span>' + String(projects.length).padStart(2, '0') + '</span>')}${listing}</section>
      <aside>${notes.length ? `<section>${section(t('Field notes', '手记'))}${entries(notes.slice(0, 1))}${more(writing, t('All writing', '全部手记'))}</section>` : ''}${latest}${chart}</aside></div>`
  }
  return `<!doctype html>
<html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · Pory Atlas</title>
<link rel="canonical" href="${site + page.replace(/index\.html$/, '')}"><link rel="alternate" type="application/rss+xml" title="Pory Atlas" href="${link('feed.xml')}">
<link rel="icon" href="${asset('mark.svg')}"><link rel="stylesheet" href="${asset('site.css')}">
<script src="${asset('theme.js')}" defer></script>
${file === activity ? `<script src="${asset('activity.js')}" defer></script>` : ''}${note ? `<script src="${asset('note.js')}" defer></script>` : ''}</head>
<body><a class="skip" href="#content">${t('Skip to content', '跳到正文')}</a>
<div class="sheet">${header}<main id="content">${body}</main>${footer}</div></body></html>`
}
