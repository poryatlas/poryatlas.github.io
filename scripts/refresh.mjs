import { writeFile, rename } from 'node:fs/promises'
import { projects, repository } from '../src/projects.mjs'
import { activity } from './activity-data.mjs'

// Only public metadata. Do not forward runner or personal credentials.
async function load(p, path) {
  const url = 'https://api.github.com/repos/poryatlas/' + p.repo + '/' + path
  const res = await fetch(url, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'PoryAtlas-site' },
    signal: AbortSignal.timeout(15000)
  })
  if (!res.ok) throw new Error(p.repo + ' returned HTTP ' + res.status)
  return res.json()
}

async function latest(p) {
  const releases = await load(p, 'releases?per_page=30')
  return releases.filter(r => !r.draft && !r.prerelease && r.published_at).map(r => {
    if (!r.html_url.startsWith(repository(p) + '/releases/tag/')) throw new Error('Unexpected release URL')
    return { project: p.id, tag: r.tag_name, date: r.published_at, url: r.html_url,
      title: (r.name || r.tag_name).split(' — ').at(-1) }
  })
}

// Finish both network reads before replacing either offline snapshot.
const data = (await Promise.all(projects.map(latest))).flat().sort((a, b) => b.date.localeCompare(a.date))
const { through, commits } = await activity(load)
const lines = commits.map(c => '    ' + JSON.stringify(c)).join(',\n')
await writeFile('src/releases.tmp', JSON.stringify(data, null, 2) + '\n')
await writeFile('src/activity.tmp', `{
  "through": "${through}",
  "commits": [
${lines}
  ]
}
`)
await rename('src/releases.tmp', 'src/releases.json')
await rename('src/activity.tmp', 'src/activity.json')
console.log('Read %d public releases and %d non-merge commits across %d projects through %s UTC',
  data.length, commits.length, projects.length, through)
