// Focus the picture and its moving shadows together, leaving the copy still.
const portrait = scenes[1]
const wall = portrait.el.querySelector('.wall')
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
const night = document.createElement('div')
night.className = 'night'
scenes[2].el.append(night)
const paintEvening = setupEvening(night)
let dimmer = 0

// Match the mask to object-fit: cover, including the phone's tighter crop.
function fitShade() {
  const {width: w, height: h} = lit.getBoundingClientRect()
  if (!w || !h || !lit.naturalWidth) return
  const scale = Math.max(w / lit.naturalWidth, h / lit.naturalHeight)
  const dw = scale * lit.naturalWidth, dh = scale * lit.naturalHeight
  // Olive shadows are drawn in the 1900 × 1159 photograph's coordinates.
  night.style.transform = `translate(${(w - dw) * .745}px, ${(h - dh) / 2}px) scale(${dw / 1900})`
  const y = h / 2 - dh * .195
  const mask = `radial-gradient(ellipse ${dw * .134}px ${dh * .19}px at 74.5% ${y}px, black 22%, #000c 54%, transparent)`
  shadeLight.style.maskImage = mask
  shadeLight.style.webkitMaskImage = mask
}
new ResizeObserver(fitShade).observe(lit)
lit.addEventListener('load', fitShade)

function easeLight(x) {
  const u = clamp(x)
  return u * u * (3 - 2 * u)
}

// As the invitation rises, dim the entire still life together. Measure
// travel from the section, since the room itself is sticky on phones.
const contact = document.getElementById('contact')
const lampRoom = contact.querySelector('.room')
let lastTravel, lastRoomHeight
scenes[2].onLayout = roomBounds => {
  if (paused || !phone.matches) return
  const height = Math.round(roomBounds.height)
  if (!height) return
  const travel = clamp(-contact.getBoundingClientRect().top / (height * .72))
  if (travel === lastTravel && height === lastRoomHeight) return
  lastTravel = travel
  lastRoomHeight = height
  const eased = easeLight(travel)
  const shade = easeLight(min((travel - .22) / .21, (.83 - travel) / .34))
  lampRoom.style.setProperty('--presence', (1 - .74 * eased).toFixed(4))
  lampRoom.style.setProperty('--book-shade', shade.toFixed(4))
  lampRoom.style.setProperty('--recede', (-.075 * height * eased).toFixed(2) + 'px')
}

// Each scene has its own playhead. Scroll sets a destination, never a frame.
// A short acceleration ramp lets a reversal keep its position and velocity.
function travel(initial, forward, backward) {
  let position = initial
  let velocity = 0
  let speed = 0
  let previous = 0
  let running = false
  const ramp = .095
  return function move(on, visible, now, duration) {
    const target = Number(on)
    if (paused) {
      position = target
      velocity = 0
    } else if (running) {
      // Integrate the previous speed first. This also accounts for time spent
      // offscreen when the page's existing animation loop goes to sleep.
      const seconds = (now - previous) / 1000
      const remaining = Math.exp(-seconds / ramp)
      position = clamp(position + speed * seconds + (velocity - speed) * ramp * (1 - remaining))
      velocity = position === 0 || position === 1 ? 0 : speed + (velocity - speed) * remaining
    }
    previous = now
    running = position !== target
    speed = (on ? 1 : -1) / ((duration || (on ? forward : backward)) - ramp)
    if (running && visible) frame()
    return position
  }
}

const focusTime = 1.5, lampTime = 1.85
const portraitTravel = travel(0, focusTime, 1.2)
let lastFocus = null
function lisaFocus(clear, visible, now, pace) {
  const position = portraitTravel(paused || clear, visible, now,
    clear ? focusTime - pace * .97 : 0)
  if (!portrait.loaded || (visible ? position === lastFocus : lastFocus === null)) return
  if (!visible || position === 1) {
    portrait.el.style.removeProperty('filter')
    portrait.el.style.removeProperty('opacity')
    lastFocus = visible ? 1 : null
    return
  }
  lastFocus = position
  const soft = 1 - easeLight(position)
  portrait.el.style.filter = 'blur(' + (6 * soft).toFixed(2) + 'px) brightness(' + (1 + .1 * soft).toFixed(4) + ')'
  portrait.el.style.opacity = String(1 - .24 * soft)
}

const lampFade = travel(0, lampTime, 1.15)
let homeClear = !direct
let lisaClear = false

// Smooth the velocity of a downward scroll in screens per second. Let it
// decay between gestures and ignore jumps to anchor links and resize events.
let lastScroll = scrollY, lastHeight = innerHeight, lastSample = 0, pace = 0
function approachSpeed(now) {
  const elapsed = (now - lastSample) / 1000
  const distance = (scrollY - lastScroll) / innerHeight
  if (paused || elapsed > .2 || distance < 0 || distance > .4 || lastHeight !== innerHeight) {
    pace = 0
  } else if (elapsed > 0) {
    const target = easeLight((distance / elapsed - .6) / .45)
    pace += (target - pace) * (1 - Math.exp(-elapsed / (target > pace ? .09 : .32)))
  }
  lastSample = now
  lastScroll = scrollY
  lastHeight = innerHeight
  return pace
}

export default function updateRooms(picture, roomBounds, now) {
  const speed = approachSpeed(now)
  const home = bounds[0]
  const homeVisible = isVisible(home)
  const portraitVisible = isVisible(picture)
  const roomVisible = isVisible(roomBounds)
  wall.classList.toggle('still', paused || !portraitVisible)

  // Separate the two thresholds a little so tiny scroll movements do not
  // repeatedly retrigger a transition. Keep Lisa clear below her section.
  const homeShare = home.bottom / min(home.height, innerHeight)
  const lisaShare = (innerHeight - picture.top) / min(picture.height, innerHeight)
  const roomShare = (innerHeight - roomBounds.top) / min(roomBounds.height, innerHeight)
  if (homeShare >= .64) homeClear = true
  else if (homeShare <= .54) homeClear = false
  if (lisaShare >= .50 - speed * .06) lisaClear = true
  else if (lisaShare <= .42) lisaClear = false

  homeFocus(homeClear, homeVisible, now)
  // A direct visit to Contact skips the portrait download. Still let its
  // focus settle so she is already sharp when returning from below.
  lisaFocus(lisaClear && (lisaShare >= 1 || !!portrait.base.naturalWidth), portraitVisible, now, speed)
  updateLamp(roomShare, roomVisible, now, speed)
  scenes[0].stir?.()
  return paintEvening(now, roomBounds)
}

function updateLamp(roomShare, roomVisible, now, speed) {
  // Respect a tap for this visit. Let the next approach light the lamp again.
  if (roomShare <= 0) manual = false
  if (!manual) {
    if (!lightOn && roomShare >= .68 - speed * .1) setLamp(true)
    else if (lightOn && roomShare <= .56) setLamp(false)
  }
  if (!lit.naturalWidth || !scenes[2].base.naturalWidth) return
  const prior = dimmer
  dimmer = lampFade(lightOn, roomVisible, now, manual ? .72 : lightOn ? lampTime - speed * 1.25 : 0)
  if (prior === dimmer) return

  glow = easeLight((dimmer - .12) / .88)
  const direct = easeLight(dimmer / .68)
  const room = glow
  lit.style.opacity = room.toFixed(4)
  // Compensate for the room layer below so the shade never flashes brighter
  // than the final image. At rest the extra layer is fully transparent.
  if (direct > glow) {
    shadeLight.style.display = 'block'
    shadeLight.style.opacity = (.82 * (direct - glow) / (1 - room)).toFixed(4)
  } else if (shadeLight.style.display !== 'none') {
    shadeLight.style.display = 'none'
    shadeLight.style.opacity = '0'
  }
}
