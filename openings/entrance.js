// This runs after fit() in the original study, in the same script scope.
const root = document.documentElement
if (!root.classList.contains('arriving')) return
const { el, base, shade } = scenes[0]
const overlay = document.createElement('canvas')
const ctx = overlay.getContext('2d')
const title = $('#home h1')
const line = $('#home .heading p')
const locationLink = $('#home .homebase')
const listeners = new AbortController()
const options = { signal: listeners.signal, passive: true }
let start, request, size
let finished = false

function finish() {
  if (finished) return
  finished = true
  listeners.abort()
  clearTimeout(timeout)
  cancelAnimationFrame(request)
  root.classList.remove('arriving')
  overlay.remove()
  el.style.removeProperty('opacity')
  for (const element of [title, line, locationLink]) element.style.removeProperty('opacity')
}

function fade(p, from, to) {
  const u = clamp((p - from) / (to - from))
  return u * u * (3 - 2 * u)
}

function render(now) {
  if (finished) return
  start ??= now
  const progress = (now - start) / duration
  if (progress >= 1 || paused || window.scrollY > 4) return finish()
  const { width, height } = overlay
  ctx.clearRect(0, 0, width, height)
  ctx.save()
  paintOpening({ ctx, width, height, progress, mobile: phone.matches, base, shade })
  ctx.restore()
  const intro = fade(progress, 0, .16)
  el.style.opacity = String(intro)
  title.style.opacity = String(.86 + .14 * fade(progress, .18, .58))
  line.style.opacity = String(fade(progress, .42, .82))
  locationLink.style.opacity = String(fade(progress, .58, .92))
  request = requestAnimationFrame(render)
}

const timeout = setTimeout(finish, 7000)
window.addEventListener('scroll', () => { if (scrollY > 4) finish() }, options)
window.addEventListener('pagehide', finish, options)
document.addEventListener('visibilitychange', () => { if (document.hidden) finish() }, options)
document.addEventListener('focusin', finish, options)
toggle.addEventListener('click', finish, options)
quiet.addEventListener('change', finish, options)
window.addEventListener('resize', () => { if (size && size !== el.offsetWidth) finish() }, options)
Promise.all([base.decode(), shade.decode(), document.fonts.ready]).then(() => {
  if (finished || !ctx || document.hidden || paused || scrollY > 4) return finish()
  size = el.offsetWidth
  const scale = Math.min(devicePixelRatio, Math.sqrt(1150000 / (size * el.offsetHeight)))
  overlay.width = Math.round(size * scale)
  overlay.height = Math.round(el.offsetHeight * scale)
  el.append(overlay)
  request = requestAnimationFrame(render)
}).catch(finish)
