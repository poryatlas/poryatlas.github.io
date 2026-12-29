(() => {
  const root = document.querySelector('.history')
  const repo = root.querySelector('#repo')
  const period = root.querySelector('#period')
  const calendar = root.querySelector('#calendar')
  const sections = [...root.querySelectorAll('[data-day]')]
  const last = Date.parse(root.dataset.through)
  const day = 86400000
  const zh = document.documentElement.lang === 'zh-CN'
  const format = options => new Intl.DateTimeFormat(zh ? 'zh-CN' : 'en-GB', { ...options, timeZone: 'UTC' })
  const month = format({ month: 'long', year: 'numeric' })
  const full = format({ dateStyle: 'long' })
  const countText = n => zh ? n + ' 次提交' : n + (n === 1 ? ' commit' : ' commits')

  function select(date, focus) {
    for (const section of sections) section.hidden = section.dataset.day !== date
    for (const button of calendar.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.date === date))
    }
    root.querySelector('.empty').hidden = !!date
    if (focus) {
      const heading = root.querySelector('[data-day]:not([hidden]) h2')
      if (matchMedia('(max-width: 760px)').matches || heading.getBoundingClientRect().top < 0) {
        heading.focus({ preventScroll: true })
        heading.scrollIntoView({ block: 'start' })
      }
    }
  }

  function update() {
    const selected = calendar.querySelector('[aria-pressed=true]')?.dataset.date
    const first = last - (Number(period.value) - 1) * day
    const counts = new Map()
    let total = 0
    for (const section of sections) {
      const date = section.dataset.day
      if (Date.parse(date) < first) continue
      let n = 0
      for (const link of section.querySelectorAll('.commit')) {
        link.hidden = !!repo.value && link.dataset.project !== repo.value
        if (!link.hidden) n++
      }
      section.querySelector('h2 span').textContent = n
      counts.set(date, n)
      total += n
    }
    root.querySelector('[role=status]').textContent = countText(total)
    calendar.replaceChildren()
    let grid, latest
    for (let ms = first; ms <= last; ms += day) {
      const d = new Date(ms)
      const date = d.toISOString().slice(0, 10)
      const n = counts.get(date) || 0
      if (!grid || d.getUTCDate() === 1) {
        const heading = document.createElement('h2')
        heading.textContent = month.format(ms)
        grid = document.createElement('div')
        grid.className = 'month'
        for (const name of zh ? '一二三四五六日' : ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']) {
          const weekday = document.createElement('small')
          weekday.textContent = name
          weekday.setAttribute('aria-hidden', 'true')
          grid.append(weekday)
        }
        calendar.append(heading, grid)
      }
      const el = document.createElement(n ? 'button' : 'span')
      if (grid.childElementCount === 7) el.style.gridColumnStart = (d.getUTCDay() + 6) % 7 + 1
      el.textContent = d.getUTCDate()
      if (n) {
        el.dataset.date = date
        el.dataset.level = n >= 10 ? '3' : n >= 4 ? '2' : '1'
        el.title = full.format(ms) + ' · ' + countText(n)
        el.setAttribute('aria-label', el.title)
        el.addEventListener('click', () => select(date, true))
        latest = date
      }
      grid.append(el)
    }
    select(counts.get(selected) ? selected : latest, false)
  }

  for (const field of [repo, period]) field.addEventListener('change', update)
  update()
  root.querySelector('#filters').hidden = false
})()
