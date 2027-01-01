import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { Marked } from 'marked'
import { project } from '../src/projects.mjs'

export const esc = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
export const site = 'https://poryatlas.github.io/'
export const languages = ['en', 'zh']
export const prefix = lang => lang === 'zh' ? 'zh-CN/' : ''
export const postPath = note => 'notes/' + note.slug + '/index.html'

const unesc = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'")

function renderMarkdown(body) {
  const seen = new Map()
  const md = new Marked()
  const baseRenderer = new md.Renderer()
  md.use({
    renderer: {
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens)
        const plain = unesc(html.replace(/<[^>]+>/g, ''))
        const base = plain.trim().toLowerCase()
          .replace(/[^\p{L}\p{N}\s_-]/gu, '')
          .replace(/\s+/g, '-')
        let attr = ''
        if (base) {
          const n = seen.get(base) ?? 0
          seen.set(base, n + 1)
          attr = ` id="${esc(n ? `${base}-${n}` : base)}"`
        }
        return `<h${depth}${attr}>${html}</h${depth}>\n`
      },
      table(token) {
        return `<div class="table-wrap">${baseRenderer.table.call(this, token)}</div>\n`
      }
    }
  })
  return md.parse(body)
}

export function parseNote(filename, text, draft) {
  const match = /^([a-z0-9]+(?:-[a-z0-9]+)*)\.(en|zh)\.md$/.exec(filename)
  if (!match) throw new Error('Expected slug.en.md or slug.zh.md in ' + filename)
  const [header, ...rest] = text.trim().replace(/\r\n/g, '\n').split(/\n\n/)
  const { title, summary, date, tags = [] } = JSON.parse(header)
  const body = rest.join('\n\n').trim()
  if (!body || !title?.trim() || !summary?.trim() || !/^\d{4}-\d\d-\d\d$/.test(date)
    || new Date(date).toISOString().slice(0, 10) !== date || !Array.isArray(tags) || tags.some(id => !project(id))) {
    throw new Error('Invalid metadata or missing Markdown in ' + filename)
  }
  const [, slug, lang] = match
  return { slug, lang, title, summary, tags, date, draft, html: renderMarkdown(body) }
}

export function loadNotes(preview) {
  const notes = []
  for (const dir of ['content', ...(preview ? ['.local/notes'] : [])]) {
    if (!existsSync(dir)) continue
    for (const file of readdirSync(dir).filter(f => f.endsWith('.md'))) {
      const note = parseNote(file, readFileSync(dir + '/' + file, 'utf8'), dir !== 'content')
      if (notes.some(n => n.slug === note.slug && n.lang === note.lang)) throw new Error('Duplicate ' + file)
      notes.push(note)
    }
  }
  for (const note of notes) {
    if (!notes.some(n => n.slug === note.slug && n.lang === 'en')) throw new Error('Missing English post for ' + note.slug)
  }
  return notes.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
}

export function rss(notes, lang) {
  const base = site + prefix(lang)
  const items = notes.filter(n => !n.draft).map(n => {
    const url = base + postPath(n).replace(/index\.html$/, '')
    return `<item><title>${esc(n.title)}</title><link>${url}</link><guid>${url}</guid>
    <pubDate>${new Date(n.date).toUTCString()}</pubDate><description>${esc(n.summary)}</description></item>`
  }).join('\n')
  return `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0"><channel><title>Pory Atlas</title><link>${base}</link>
<language>${lang === 'zh' ? 'zh-CN' : 'en'}</language><description>${lang === 'zh' ? '项目手记' : 'Project notes'}</description>
${items}</channel></rss>`
}
