// Eyes Adjusting. Build a small pyramid of the same view, from broad shapes
// to fine detail. The original moving scene supplies the final, sharp image.
let lens

function makeLens(base, width, height, mobile) {
  const scale = Math.min(1, 640 / Math.max(width, height))
  const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale))
  const cover = Math.max(w / base.naturalWidth, h / base.naturalHeight)
  const dw = mobile ? w : base.naturalWidth * cover
  const dh = mobile ? h : base.naturalHeight * cover
  const dx = (w - dw) * .5, dy = (h - dh) * .6

  function resample(source, width, height) {
    const image = document.createElement('canvas')
    image.width = Math.max(1, Math.round(width))
    image.height = Math.max(1, Math.round(height))
    const c = image.getContext('2d')
    if (source === base) c.drawImage(base, dx, dy, dw, dh)
    else c.drawImage(source, 0, 0, image.width, image.height)
    return image
  }

  const levels = [resample(base, w, h)]
  while (Math.max(levels[0].width, levels[0].height) > 20) {
    const image = levels[0]
    levels.unshift(resample(image, image.width / 2, image.height / 2))
  }

  // Let the branches lag slightly behind the vase. Bake that difference into
  // each level so there is no separate soft spot to switch off at the end.
  const cx = dx + dw * (mobile ? .55 : .69)
  const cy = dy + dh * (mobile ? .56 : .28)
  const rx = dw * (mobile ? .7 : .35), ry = dh * (mobile ? .22 : .42)
  for (let i = levels.length - 1; i >= 0; i--) {
    let image = levels[i]
    // Upscale in two small steps to soften pixel boundaries in the coarsest views.
    for (let pass = 0; pass < 2 && image.width < w; pass++) {
      image = resample(image, Math.min(w, image.width * 2), Math.min(h, image.height * 2))
    }
    if (i > 0) {
      const soft = resample(levels[Math.max(0, i - 2)], image.width, image.height)
      const c = soft.getContext('2d')
      c.setTransform(rx * image.width / w, 0, 0, ry * image.height / h,
        cx * image.width / w, cy * image.height / h)
      const mask = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      mask.addColorStop(0, '#000')
      mask.addColorStop(.48, '#000d')
      mask.addColorStop(1, 'transparent')
      c.globalCompositeOperation = 'destination-in'
      c.fillStyle = mask
      c.fillRect(-1, -1, 2, 2)
      image.getContext('2d').drawImage(soft, 0, 0)
    }
    levels[i] = image
  }
  const frame = document.createElement('canvas')
  frame.width = w
  frame.height = h
  return { levels, mix: frame.getContext('2d') }
}

export default function paintOpening({ ctx, width, height, progress: p, mobile, base }) {
  if (p >= 1) return
  lens ??= makeLens(base, width, height, mobile)
  const { levels, mix } = lens
  const { width: w, height: h } = mix.canvas
  // Quadratic B-spline weights keep the rate of change continuous at
  // each focus distance. Only three neighbouring levels contribute.
  const last = levels.length - 1
  const position = (last + 1) * (.8 * p + .2 * fade(p, .04, .94))
  const i = Math.min(last, Math.floor(position)), u = position - i
  const near = .5 * (1 - u) ** 2, far = .5 * u ** 2
  mix.globalAlpha = 1
  mix.drawImage(levels[Math.max(0, i - 1)], 0, 0, w, h)
  if (i > 0) {
    mix.globalAlpha = 1 - near / (1 - far)
    mix.drawImage(levels[i], 0, 0, w, h)
  }
  if (i < last) {
    mix.globalAlpha = far
    mix.drawImage(levels[i + 1], 0, 0, w, h)
  }

  // Exposure settles first. Let the moving light in gradually while
  // fine detail is still coming into focus.
  mix.fillStyle = '#ffedd2'
  mix.globalAlpha = .44 * (1 - fade(p, .015, .74))
  mix.fillRect(0, 0, w, h)
  ctx.globalAlpha = 1 - fade(p, .39, 1)
  ctx.drawImage(mix.canvas, 0, 0, width, height)
}

paintOpening.prepare = (base, width, height, mobile) => {
  lens = makeLens(base, width, height, mobile)
}
