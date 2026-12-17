// Cast the silhouette of this particular branch onto the plaster first.
// Sample once at reduced resolution to get a soft, naturally irregular edge.
let silhouette
function branchShadow(base, mobile) {
  const layer = document.createElement('canvas')
  layer.width = mobile ? 400 : 760
  layer.height = Math.round(layer.width * base.naturalHeight / base.naturalWidth)
  const c = layer.getContext('2d')
  const w = layer.width, h = layer.height
  c.drawImage(base, 0, 0, w, h)
  const pixels = c.getImageData(0, 0, w, h)
  const rgba = pixels.data
  for (let i = 0; i < rgba.length; i += 4) {
    const y = i / (4 * w * h)
    const ink = 1 - fade(rgba[i+1], 66, 115)
    const shelf = mobile ? .887 : .786
    rgba[i+3] = 255 * Math.max(ink, fade(y, shelf - .004, shelf))
    rgba[i] = 57
    rgba[i+1] = 36
    rgba[i+2] = 22
  }
  c.putImageData(pixels, 0, 0)
  const soft = document.createElement('canvas')
  soft.width = w
  soft.height = h
  const shadow = soft.getContext('2d')
  shadow.shadowColor = '#392315'
  shadow.shadowBlur = Math.max(w, h) * .012
  shadow.shadowOffsetX = w
  shadow.drawImage(layer, -w, 0)
  return soft
}

// The room's moving shade, cast on the bare plaster. It takes its shape from the
// live canvas underneath, so the wall already carries the same diagonal when the
// reveal arrives and no second edge appears behind it.
let wall
function plasterShade(live, shade, w, h, mobile) {
  wall ??= document.createElement('canvas')
  if (wall.width !== w || wall.height !== h) {
    wall.width = w
    wall.height = h
  }
  const c = wall.getContext('2d')
  c.globalCompositeOperation = 'copy'
  c.drawImage(live, 0, 0, w, h)
  c.globalCompositeOperation = 'source-in'
  const sw = shade.naturalWidth, sh = shade.naturalHeight
  c.drawImage(shade, 0, 0, sw * (mobile ? 1 : .43), sh * (mobile ? .39 : .76), 0, 0, w, h)
  return wall
}

export default function paintOpening({ ctx, width: w, height: h, progress: p, mobile, base, shade }) {
  silhouette ??= branchShadow(base, mobile)
  // The shadow finishes straightening onto the objects before the reveal reaches them.
  const settle = fade(p, .06, .6)
  const scale = Math.max(w / base.naturalWidth, h / base.naturalHeight)
  const dw = mobile ? w : base.naturalWidth * scale
  const dh = mobile ? h : base.naturalHeight * scale
  const cropX = (w - dw) / 2, cropY = (h - dh) * .6
  const sw = base.naturalWidth, sh = base.naturalHeight
  ctx.drawImage(base, 0, 0, sw * (mobile ? 1 : .43), sh * (mobile ? .39 : .76), 0, 0, w, h)
  const live = ctx.canvas.parentNode?.querySelector('canvas')
  const dusk = fade(p, .12, .62)
  if (dusk && live && live !== ctx.canvas && live.width && shade?.naturalWidth) {
    ctx.globalAlpha = dusk
    ctx.drawImage(plasterShade(live, shade, w, h, mobile), 0, 0)
    ctx.globalAlpha = 1
  }
  const warm = ctx.createLinearGradient(0, h, w * .64, 0)
  warm.addColorStop(0, '#653d24aa')
  warm.addColorStop(.38, '#a96c3312')
  warm.addColorStop(.89, '#ffdc9f24')
  warm.addColorStop(1, '#503c2f33')
  ctx.globalAlpha = 1 - .8 * dusk
  ctx.fillStyle = warm
  ctx.fillRect(0, 0, w, h)

  ctx.save()
  const shelf = cropY + dh * (mobile ? .887 : .786)
  const tilt = (mobile ? -.14 : .21) * (1 - settle)
  ctx.translate(0, shelf)
  ctx.transform(1, 0, tilt, .91 + .09 * settle, 0, 0)
  // The silhouette never fades on its own. The reveal dissolves it in place,
  // so the shadow becomes the vase and branch instead of trailing them.
  ctx.globalAlpha = .42 + .24 * fade(p, 0, .29)
  ctx.drawImage(silhouette, cropX, cropY - shelf, dw, dh)
  ctx.restore()

  // One wide, eased band climbs the room at constant speed. Every pixel
  // dissolves along the same smooth curve, and the last is clear before the end.
  const band = h * 1.1
  const edge = h + band * .5 - (h + band) * clamp((p - .13) / .85)
  const reveal = ctx.createLinearGradient(0, edge - band * .5, 0, edge + band * .5)
  for (let k = 0; k <= 12; k++) reveal.addColorStop(k / 12, `rgba(0,0,0,${fade(k / 12, 0, 1)})`)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = reveal
  ctx.fillRect(0, 0, w, h)
}
