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

export default function paintOpening({ ctx, width: w, height: h, progress: p, mobile, base }) {
  silhouette ??= branchShadow(base, mobile)
  const settle = fade(p, .1, .91)
  const scale = Math.max(w / base.naturalWidth, h / base.naturalHeight)
  const dw = mobile ? w : base.naturalWidth * scale
  const dh = mobile ? h : base.naturalHeight * scale
  const cropX = (w - dw) / 2, cropY = (h - dh) * .6
  const sw = base.naturalWidth, sh = base.naturalHeight
  ctx.drawImage(base, 0, 0, sw * (mobile ? 1 : .43), sh * (mobile ? .39 : .76), 0, 0, w, h)
  const warm = ctx.createLinearGradient(0, h, w * .64, 0)
  warm.addColorStop(0, '#653d24aa')
  warm.addColorStop(.38, '#a96c3312')
  warm.addColorStop(.89, '#ffdc9f24')
  warm.addColorStop(1, '#503c2f33')
  ctx.fillStyle = warm
  ctx.fillRect(0, 0, w, h)

  ctx.save()
  const shelf = cropY + dh * (mobile ? .887 : .786)
  const tilt = (mobile ? -.14 : .21) * (1 - settle)
  ctx.translate(0, shelf)
  ctx.transform(1, 0, tilt, .91 + .09 * settle, 0, 0)
  ctx.globalAlpha = (.42 + .24 * fade(p, 0, .29)) * (1 - fade(p, .33, .85))
  ctx.drawImage(silhouette, cropX, cropY - shelf, dw, dh)
  ctx.restore()

  // The console and vase resolve first. The moving shadow meets the leaves last.
  const edge = h * (1.34 - 1.68 * fade(p, .16, .99))
  const reveal = ctx.createLinearGradient(0, edge - h * .34, 0, edge + h * .34)
  reveal.addColorStop(0, 'transparent')
  reveal.addColorStop(1, '#000')
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = reveal
  ctx.fillRect(0, 0, w, h)
}
