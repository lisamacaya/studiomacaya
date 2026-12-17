// The projected arch climbs the plaster, bends at the console and opens out
// into the moving sunlight. Successively softer edges echo the studio mark.
export default function paintOpening({ ctx, width: w, height: h, progress: p, mobile, base, shade }) {
  const bloom = fade(p, .08, .46)
  const open = fade(p, .435, .965)
  const x = w * (mobile ? .59 - .09 * open : .687 - .18 * open)
  const top = h * ((mobile ? .78 : .59) - (mobile ? .44 : .52) * bloom - .58 * open)
  const radius = w * (.012 + (mobile ? .31 : .15) * bloom + .54 * open)
  const cap = Math.min(radius, h * (.21 + open * .54))
  const y = top + cap
  const intensity = fade(p, .095, .225)
  const scale = Math.max(w / base.naturalWidth, h / base.naturalHeight)
  const dw = mobile ? w : base.naturalWidth * scale
  const dh = mobile ? h : base.naturalHeight * scale
  const dx = (w - dw) / 2, dy = (h - dh) * .6
  const shelf = dy + dh * (mobile ? .884 : .782)
  const falloff = 1 - fade(p, .5, .94)

  ctx.drawImage(shade, dx, dy, dw, dh)
  ctx.fillStyle = 'rgba(29,49,88,' + (.39 * (1 - bloom)) + ')'
  ctx.fillRect(0, 0, w, h)

  // A diffuse amber penumbra around the first sliver of light.
  const halo = ctx.createRadialGradient(x, y, 0, x, y, radius + .23 * h)
  halo.addColorStop(0, 'rgba(255,187,100,.62)')
  halo.addColorStop(1, 'rgba(255,170,74,0)')
  ctx.globalCompositeOperation = 'screen'
  ctx.globalAlpha = intensity * falloff
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, w, h)
  ctx.globalCompositeOperation = 'destination-out'
  // Feather both halves with matching gradients, avoiding per-frame blur.
  for (const offset of [-1, 1, 0]) {
    const cx = x + offset * radius * .15 * falloff
    const strength = offset ? .23 : 1
    const feather = Math.min(.88, .012 * h / radius + .19 * open + (offset ? .1 : 0))
    ctx.save()
    ctx.translate(cx, y)
    ctx.scale(radius, cap)
    const crown = ctx.createRadialGradient(0, 0, 0, 0, 0, 1 + feather)
    const sides = ctx.createLinearGradient(-1 - feather, 0, 1 + feather, 0)
    const edge = feather / (1 + feather)
    crown.addColorStop(0, '#000')
    crown.addColorStop(1 - 2 * edge, '#000')
    crown.addColorStop(1, 'transparent')
    sides.addColorStop(0, 'transparent')
    sides.addColorStop(edge, '#000')
    sides.addColorStop(1 - edge, '#000')
    sides.addColorStop(1, 'transparent')
    ctx.globalAlpha = strength * intensity
    ctx.fillStyle = crown
    ctx.fillRect(-2, -2, 4, 2)
    ctx.fillStyle = sides
    const bend = (shelf - y) / cap
    ctx.fillRect(-2, 0, 4, bend)
    ctx.translate(0, bend)
    ctx.transform(1, 0, -.57 * cap / radius, 1, 0, 0)
    ctx.fillRect(-2, 0, 4, h / cap)
    ctx.restore()
  }
  // Full sun behind the arch gives way to the existing leaf animation.
  ctx.globalCompositeOperation = 'destination-over'
  ctx.globalAlpha = 1 - fade(p, .36, .91)
  ctx.drawImage(base, dx, dy, dw, dh)
  ctx.globalCompositeOperation = 'destination-out'
  ctx.globalAlpha = fade(p, .6, 1)
  ctx.fillRect(0, 0, w, h)
}
