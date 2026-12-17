// Focus the picture and its moving shadows together, leaving the copy still.
const portrait = scenes[1]
const wall = portrait.el.querySelector('.wall')
let portraitFocus
let portraitSeen = false
// One sprite contains the bare wall and all three shadows. A missing
// sprite leaves the original portrait intact.
portrait.base.addEventListener('load', () => { wall.hidden = false })

// Sample the lit photograph twice. The first layer lights the room; this
// masked copy lets the shade illuminate just ahead of the reflected light.
const shadeLight = lit.cloneNode()
shadeLight.className = 'shade-light'
shadeLight.style.opacity = '0'
shadeLight.style.display = 'none'
lit.after(shadeLight)
let dimmer = 0

// Match the mask to object-fit: cover, including the phone's tighter crop.
function fitShade() {
  const w = lit.clientWidth, h = lit.clientHeight
  if (!w || !h || !lit.naturalWidth) return
  const scale = Math.max(w / lit.naturalWidth, h / lit.naturalHeight)
  const dw = scale * lit.naturalWidth, dh = scale * lit.naturalHeight
  const y = h / 2 - dh * .17
  const mask = `radial-gradient(ellipse ${dw * .208}px ${dh * .256}px at 74.5% ${y}px, black 16%, #000c 48%, transparent)`
  shadeLight.style.maskImage = mask
  shadeLight.style.webkitMaskImage = mask
}
new ResizeObserver(fitShade).observe(lit)
lit.addEventListener('load', fitShade)

function easeLight(x) {
  const u = clamp(x)
  return u * u * (3 - 2 * u)
}

export default function updateRooms(bounds, roomBounds, dt) {
  wall.classList.toggle('still', paused || !isVisible(bounds))
  if (portrait.loaded && !portraitFocus) {
    portraitFocus = portrait.el.animate([
      { filter: 'blur(clamp(4px, .5vw, 7px)) brightness(1.1)', opacity: .76 },
      { filter: 'blur(0px) brightness(1)', opacity: 1 }
    ], { duration: 1650, easing: 'cubic-bezier(.35,0,.2,1)' })
    portraitFocus.pause()
  }
  if (paused && portraitFocus) {
    portraitSeen = true
    if (portraitFocus.playState !== 'finished') portraitFocus.finish()
  } else if (!portraitSeen && portrait.base.naturalWidth && isVisible(bounds)) {
    const entered = innerHeight - bounds.top
    if (entered >= .3 * Math.min(bounds.height, innerHeight)) {
      portraitSeen = true
      portraitFocus.play()
    }
  }

  // One continuous position also lets a click reverse a fade in progress.
  if (!lightOn && dimmer === 0) return
  if (!lit.naturalWidth || !scenes[2].base.naturalWidth) return
  const target = Number(lightOn)
  if (!isVisible(roomBounds) && dimmer === target) return
  const step = dt / (manual ? .72 : 1.85)
  if (paused) dimmer = target
  else if (lightOn) dimmer = Math.min(1, dimmer + step)
  else dimmer = Math.max(0, dimmer - step)
  if (dimmer !== target) frame()

  glow = easeLight((dimmer - .12) / .88)
  const direct = easeLight(dimmer / .68)
  const strength = .969 + .021 * sin(t * .467) + .008 * cos(t * .973)
  const room = strength * glow
  lit.style.opacity = room.toFixed(4)
  // Compensate for the room layer below so the shade never flashes brighter
  // than the final image. At rest the extra layer is fully transparent.
  if (direct > glow) {
    shadeLight.style.display = 'block'
    shadeLight.style.opacity = (.82 * strength * (direct - glow) / (1 - room)).toFixed(4)
  } else if (shadeLight.style.display !== 'none') {
    shadeLight.style.display = 'none'
    shadeLight.style.opacity = '0'
  }
}
