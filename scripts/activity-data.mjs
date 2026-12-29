import { projects } from '../src/projects.mjs'

const day = 86_400_000
const iso = ms => new Date(ms).toISOString().slice(0, 10)

// Use one UTC cutoff for all repositories, even if a refresh crosses midnight.
export async function activity(load, now = new Date()) {
  const today = Date.parse(iso(now))
  const since = iso(today - 90 * day) + 'T00:00:00Z'
  const through = iso(today - day)
  const until = through + 'T23:59:59Z'

  async function history(p) {
    const seen = new Set()
    const rows = []
    for (let page = 1; ; page++) {
      const query = new URLSearchParams({ sha: 'main', since, until, per_page: 100, page })
      const batch = await load(p, 'commits?' + query)
      if (!Array.isArray(batch)) throw new Error('Invalid commit list for ' + p.repo)
      for (const { sha, parents, commit } of batch) {
        const date = commit?.committer?.date
        if (typeof sha !== 'string' || !/^[0-9a-f]{40}$/.test(sha) || !Array.isArray(parents) ||
            typeof commit?.message !== 'string' || typeof date !== 'string' ||
            !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().replace('.000Z', 'Z') !== date) {
          throw new Error('Invalid commit for ' + p.repo)
        }
        if (seen.has(sha)) throw new Error('Repeated commit while paging ' + p.repo)
        seen.add(sha)
        if (parents.length > 1 || date < since || date > until) continue
        const title = commit.message.split(/[\r\n]/, 1)[0].trim() || sha.slice(0, 7)
        rows.push({ project: p.id, date, sha, title })
      }
      if (batch.length < 100) return rows
    }
  }

  const rows = (await Promise.all(projects.map(history))).flat()
  rows.sort((a, b) => b.date.localeCompare(a.date) || a.sha.localeCompare(b.sha))
  const commits = rows.map(row => ({ ...row, date: row.date.slice(0, 10) }))
  return { through, commits }
}
