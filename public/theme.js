function showTheme(theme) {
  document.documentElement.dataset.theme = theme
  for (const source of document.querySelectorAll('source[data-scene]')) {
    source.media = theme === 'dark' ? 'all' : 'not all'
  }
  document.querySelector('#theme').setAttribute('aria-pressed', String(theme === 'dark'))
}
const system = matchMedia('(prefers-color-scheme: dark)')
let preferred
try { preferred = localStorage.getItem('pory-color') } catch {}
showTheme(preferred || (system.matches ? 'dark' : 'light'))
system.addEventListener('change', e => {
  if (!preferred) showTheme(e.matches ? 'dark' : 'light')
})
document.querySelector('#theme').addEventListener('click', () => {
  preferred = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
  showTheme(preferred)
  try { localStorage.setItem('pory-color', preferred) } catch {}
})
