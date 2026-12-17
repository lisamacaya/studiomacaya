// Three shallow plaster reveals, lit from the left like the three arches
// in the mark. The view through them stays fixed as the opening grows.
export default function paintOpening({ ctx, width: w, height: h, progress: p, mobile, base }) {
  const rise = fade(p, .025, .4)
  const approach = fade(p, .32, .97) ** 1.45
  const x = w * ((mobile ? .59 : .704) - (mobile ? .09 : .204) * approach)
  const radius = w * (.008 + (mobile ? .295 : .133) * rise + .6 * approach)
  const top = h * ((mobile ? .65 : .36) - (mobile ? .27 : .215) * rise - .88 * approach)
  const bottom = h * ((mobile ? .91 : .86) + .26 * approach)
  const cap = Math.min(radius, (bottom - top) * .59)
  const rim = Math.min(w, h) * (.012 + .014 * rise + .04 * approach)
  // Use a bare part of the same wall for the plaster surrounding the opening.
  ctx.globalAlpha = 1 - fade(p, .73, 1)
  const sw = base.naturalWidth, sh = base.naturalHeight
  ctx.drawImage(base, .015 * sw, .015 * sh, (mobile ? .94 : .42) * sw, (mobile ? .37 : .75) * sh, 0, 0, w, h)
  const wall = ctx.createLinearGradient(0, 0, w, h)
  wall.addColorStop(0, 'rgba(255,239,206,.25)')
  wall.addColorStop(.6, 'rgba(128,79,42,.09)')
  wall.addColorStop(1, 'rgba(58,29,12,.31)')
  ctx.fillStyle = wall
  ctx.fillRect(0, 0, w, h)
  const a = fade(p, 0, .135)
  for (let i = 3; i >= 0; i--) {
    const inset = rim * i * a
    const r = radius + inset
    ctx.beginPath()
    ctx.moveTo(x - r, bottom)
    ctx.ellipse(x, top + cap, r, cap + inset, 0, Math.PI, 2 * Math.PI)
    ctx.lineTo(x + r, bottom)
    ctx.closePath()
    if (i) {
      const bevel = ctx.createLinearGradient(x - r, top, x + r, bottom - cap)
      bevel.addColorStop(0, 'rgba(60,34,16,.46)')
      bevel.addColorStop(.6, 'rgba(155,106,64,.19)')
      bevel.addColorStop(1, 'rgba(255,248,222,.55)')
      ctx.fillStyle = bevel
    } else {
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = '#000'
    }
    ctx.globalAlpha = i ? a * (1 - fade(p, .72, .91)) : a
    ctx.fill()
  }
}
