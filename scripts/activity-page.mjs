import { esc } from './content.mjs'
import { project, projects, repository } from '../src/projects.mjs'

// Leave all days and their original commit links browsable without JavaScript.
export function activityPage({ history, t, date, asset }) {
  const { through, commits } = history
  const byDay = Map.groupBy(commits, c => c.date)
  const groups = [...byDay].map(([day, items]) => {
    const links = items.map(c => {
      const p = project(c.project)
      return `<a class="commit" data-project="${p.id}" href="${repository(p)}/commit/${esc(c.sha)}">
        <img alt="" width="32" height="32" src="${asset('art/' + p.id + '.svg')}">
        <div><b>${p.name}</b> <code>${esc(c.sha.slice(0, 7))}</code><p>${esc(c.title)}</p></div></a>`
    }).join('')
    return `<section data-day="${day}"><h2 tabindex="-1">${date(day)} <span>${items.length}</span></h2>${links}</section>`
  }).join('')
  return `<div class="history" data-through="${through}">
    <div class="chooser">
      <h1>${t('Project activity', '项目动态')}</h1>
      <p>${t('Non-merge commits on main through', '主分支提交，不含合并提交。统计至')} <span>${date(through)} UTC</span></p>
      <div id="filters" hidden>
        <div class="selects">
          <select id="repo" aria-label="${t('Project', '项目')}">
            <option value="">${t('All projects', '全部项目')}</option>
            ${projects.map(p => `<option value="${p.id}">${p.name}</option>`).join('')}
          </select>
          <select id="period" aria-label="${t('Period', '时间范围')}">
            ${[7, 28, 90].map(n => `<option value="${n}"${n === 28 ? ' selected' : ''}>${n}${t(' days', ' 天')}</option>`).join('')}
          </select>
        </div>
        <p role="status"></p>
        <div id="calendar" role="group" aria-label="${t('Choose a day to see commits', '选择日期查看提交')}"></div>
      </div>
    </div>
    <div id="history-days">${groups}<p class="empty"${commits.length ? ' hidden' : ''}>${t('No commits in this period.', '该时段暂无提交。')}</p></div>
  </div>`
}
