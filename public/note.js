const zh = document.documentElement.lang.startsWith('zh')
const copyLabel = zh ? '复制' : 'Copy'
const copiedLabel = zh ? '已复制' : 'Copied'

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(text); return true } catch {}
  }
  const el = document.createElement('textarea')
  el.value = text
  el.setAttribute('readonly', '')
  el.style.cssText = 'position:fixed;top:-9999px;opacity:0'
  document.body.append(el)
  el.select()
  let ok = false
  try { ok = document.execCommand('copy') } catch {}
  el.remove()
  return ok
}

function makeButton(getText, cls = 'copy-btn') {
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.className = cls
  btn.textContent = copyLabel
  let timer
  btn.addEventListener('click', async () => {
    if (!await copyText(getText())) return
    btn.textContent = copiedLabel
    btn.dataset.state = 'copied'
    clearTimeout(timer)
    timer = setTimeout(() => { btn.textContent = copyLabel; delete btn.dataset.state }, 1800)
  })
  return btn
}

for (const pre of document.querySelectorAll('.prose pre')) {
  const code = pre.querySelector('code')
  if (!code) continue
  const wrap = document.createElement('div')
  wrap.className = 'code-box'
  const bar = document.createElement('div')
  bar.className = 'code-bar'
  const tag = document.createElement('span')
  tag.textContent = pre.closest('[data-prompt]')?.dataset.prompt || (zh ? '可复制 Prompt' : 'Prompt')
  bar.append(tag, makeButton(() => code.textContent.replace(/\n$/, '')))
  pre.before(wrap)
  wrap.append(bar, pre)
}

for (const item of document.querySelectorAll('.prose .suffix-list li')) {
  const code = item.querySelector('code')
  if (!code) continue
  item.append(makeButton(() => code.textContent, 'copy-btn copy-inline'))
}
