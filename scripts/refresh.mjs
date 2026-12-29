import { writeFile, rename } from 'node:fs/promises'
import { projects, repository } from '../src/projects.mjs'

// Only public metadata. Do not forward runner or personal credentials.
async function latest(p) {
  const url = 'https://api.github.com/repos/poryatlas/' + p.repo + '/releases?per_page=30'
  const res = await fetch(url, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'PoryAtlas-site' },
    signal: AbortSignal.timeout(15000)
  })
  if (!res.ok) throw new Error(p.repo + ' returned HTTP ' + res.status)
  const releases = await res.json()
  return releases.filter(r => !r.draft && !r.prerelease && r.published_at).map(r => {
    if (!r.html_url.startsWith(repository(p) + '/releases/tag/')) throw new Error('Unexpected release URL')
    return { project: p.id, tag: r.tag_name, date: r.published_at, url: r.html_url,
      title: (r.name || r.tag_name).split(' — ').at(-1) }
  })
}

const data = (await Promise.all(projects.map(latest))).flat().sort((a, b) => b.date.localeCompare(a.date))
await writeFile('src/releases.tmp', JSON.stringify(data, null, 2) + '\n')
await rename('src/releases.tmp', 'src/releases.json')
console.log('Read %d public releases across %d projects', data.length, projects.length)
