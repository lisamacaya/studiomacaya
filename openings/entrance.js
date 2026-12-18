// This runs after fit() in the original study, in the same script scope.
const root = document.documentElement
if (!root.classList.contains('arriving')) return
const { el, base, shade } = scenes[0]
// The lens never samples more than 640px. Start with that small image while
// the full photograph and its shadow load behind the opaque opening.
const lensLink = [...document.querySelectorAll('[data-lens]')].find(link => matchMedia(link.media).matches)
const source = lensLink ? new Image() : base
if (lensLink && !shade) scenes[0].preview = source
if (lensLink) source.src = lensLink.dataset.src
scenes[0].covered = !!lensLink
const overlay = document.createElement('canvas')
const ctx = overlay.getContext('2d', { alpha: !lensLink })
const locationLine = $('#home .homebase')
const listeners = new AbortController()
const options = { signal: listeners.signal, passive: true }
let start, request, size
let finished = false

function finish() {
  if (finished) return
  finished = true
  scenes[0].covered = false
  frame()
  listeners.abort()
  clearTimeout(timeout)
  cancelAnimationFrame(request)
  root.classList.remove('arriving')
  overlay.remove()
  paintOpening.dispose?.()
  el.style.removeProperty('opacity')
  locationLine.style.removeProperty('opacity')
  scenes[0].onArrival?.()
}

// Keep the original early handoff on the comparison pages.
const leftOpening = () => shade ? scrollY > 4 : bounds?.[0]?.bottom <= 0

function render(now) {
  if (finished) return
  start ??= now
  const progress = (now - start) / duration
  if (progress >= 1 || paused || leftOpening()) return finish()
  scenes[0].focusProgress = progress
  if (scenes[0].covered && progress >= .30) {
    scenes[0].covered = false
    frame()
  }
  const { width, height } = overlay
  if (!lensLink) ctx.clearRect(0, 0, width, height)
  ctx.save()
  paintOpening({ ctx, width, height, progress, mobile: phone.matches, base: source, shade })
  ctx.restore()
  const intro = fade(progress, 0, .16)
  el.style.opacity = String(intro)
  locationLine.style.opacity = String(fade(progress, .58, .92))
  request = requestAnimationFrame(render)
}

const timeout = setTimeout(finish, 7000)
window.addEventListener('scroll', () => { if (leftOpening()) finish() }, options)
window.addEventListener('pagehide', finish, options)
document.addEventListener('visibilitychange', () => { if (document.hidden) finish() }, options)
document.addEventListener('focusin', finish, options)
quiet.addEventListener('change', finish, options)
window.addEventListener('resize', () => { if (size && size !== el.offsetWidth) finish() }, options)
const ready = lensLink ? source.decode() : Promise.all([base.decode(), shade?.decode()])
Promise.all([ready, document.fonts.ready]).then(() => {
  if (finished || !ctx || document.hidden || paused || leftOpening()) return finish()
  if (lensLink && !base.naturalWidth) {
    el.style.background = `url("${source.src}") 50% ${100 * heroAnchor(phone.matches)}% / cover no-repeat`
    base.addEventListener('load', () => el.style.removeProperty('background'), { once: true })
  }
  size = el.offsetWidth
  const scale = lensLink ? Math.min(1, 640 / Math.max(size, el.offsetHeight))
    : Math.min(devicePixelRatio, Math.sqrt(1150000 / (size * el.offsetHeight)))
  overlay.width = Math.round(size * scale)
  overlay.height = Math.round(el.offsetHeight * scale)
  paintOpening.prepare?.(source, overlay.width, overlay.height, phone.matches)
  el.append(overlay)
  request = requestAnimationFrame(render)
  // Eyes Adjusting stays opaque during the first 750 ms. Use the gap
  // after its first paint to prepare the moving shadows behind it.
  if (lensLink) {
    const warm = () => {
      if (finished || !scenes[0].covered) return
      if (prepareTree()) requestAnimationFrame(warm)
      else preparePlate(scenes[0])
    }
    requestAnimationFrame(warm)
  }
}).catch(finish)
