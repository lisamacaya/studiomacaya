// Eyes Adjusting: stepping from darkness into a bright room. The overlay is the
// sunlit hero, heavily defocused and washed with glare. Exposure and focus
// settle together, the overlay thins to show the live scene with its leaf
// shadows, and the branches are the last thing to come sharp.
// Blur comes from cached downsampled copies (no canvas filter), built once per size.
export default function paintOpening({ctx, width, height, progress, mobile, base}) {
  const w = width, h = height;
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const p = clamp(progress);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  if (p >= 1 || !base || !base.naturalWidth || w < 8 || h < 8) return;

  // Hero placement: stretch on mobile, cover at 50% / 60% on desktop.
  let ix = 0, iy = 0, iw = w, ih = h;
  if (!mobile) {
    const f = Math.max(w / base.naturalWidth, h / base.naturalHeight);
    iw = base.naturalWidth * f; ih = base.naturalHeight * f; ix = (w - iw) * .5; iy = (h - ih) * .6;
  }

  const key = w + 'x' + h + (mobile ? 'm' : 'd') + base.naturalWidth;
  const host = ctx.canvas;
  let cache = host.__eyesAdjusting;
  if (!cache || cache.key !== key) {
    const sheet = (cw, ch) => { const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(cw)); c.height = Math.max(2, Math.round(ch)); return c; };
    const scaled = (src, cw, ch) => { const c = sheet(cw, ch), x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); return c; };
    const sw = Math.max(2, Math.round(w / 4)), sh = Math.max(2, Math.round(h / 4));
    // Halve in steps on the way down and double on the way up. Each step is a
    // small bilinear kernel, and stacked they give a smooth, lens-like blur.
    const half = sheet(w / 2, h / 2), hx = half.getContext('2d');
    hx.imageSmoothingEnabled = true; hx.imageSmoothingQuality = 'high';
    hx.drawImage(base, ix / 2, iy / 2, iw / 2, ih / 2);
    const quarter = scaled(half, sw, sh), long = Math.max(w, h);
    const level = cells => {
      const tw = Math.max(2, w * cells / long), th = Math.max(2, h * cells / long);
      let c = quarter;
      while (c.width > tw * 2 && c.height > th * 2) c = scaled(c, c.width / 2, c.height / 2);
      c = scaled(c, tw, th);
      while (c.width * 2 < sw) c = scaled(c, c.width * 2, c.height * 2);
      return scaled(c, sw, sh);
    };
    // levels[0] is the sharp hero itself. 1 to 3 are soft, softer, far out of focus.
    cache = host.__eyesAdjusting = {key, levels: [null, level(150), level(52), level(17)], patch: sheet(sw, sh)};
  }
  const {levels, patch} = cache;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  // Cross-fade between neighbouring blur levels: `blur` is a continuous 0 to 3.
  const lens = (x, tw, th, blur, alpha, k) => {
    const i = Math.min(2, Math.floor(blur)), f = blur - i;
    const put = n => n ? x.drawImage(levels[n], 0, 0, tw, th) : x.drawImage(base, ix * k, iy * k, iw * k, ih * k);
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = alpha; put(i);
    if (f > .004) { x.globalCompositeOperation = 'source-atop'; x.globalAlpha = f; put(i + 1); }
  };

  const glare = .44 * (1 - smooth(.06, .68, p));   // veiling glare, warm cream, never white
  const cream = 'rgb(255,237,210)';

  // 1. The room: focus pulls in over the first three quarters, then the layer
  // thins out and the live light and leaf shadows come through.
  const blur = 3 * (1 - smooth(.04, .76, p));
  const hold = 1 - smooth(.58, .9, p);
  if (hold > .003) {
    lens(ctx, w, h, blur, hold, 1);
    if (glare > .003) { ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = glare; ctx.fillStyle = cream; ctx.fillRect(0, 0, w, h); }
  }

  // 2. The branches: a feathered patch that stays soft longest and lets go last.
  const linger = 1 - smooth(.8, 1, p);
  if (linger > .003) {
    const q = patch.width / w, qy = patch.height / h, x = patch.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    x.clearRect(0, 0, patch.width, patch.height);
    lens(x, patch.width, patch.height, Math.max(blur, 3 - 2 * smooth(.04, .88, p)), 1, q);
    if (glare > .003) { x.globalCompositeOperation = 'source-atop'; x.globalAlpha = glare; x.fillStyle = cream; x.fillRect(0, 0, patch.width, patch.height); }
    const cx = ix + iw * (mobile ? .53 : .685), cy = iy + ih * (mobile ? .565 : .3);
    const rx = iw * (mobile ? .62 : .3), ry = ih * (mobile ? .23 : .42);
    x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in';
    x.setTransform(rx * q, 0, 0, ry * qy, cx * q, cy * qy);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.45, 'rgba(0,0,0,.86)'); g.addColorStop(.75, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(-9, -9, 18, 18);
    x.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = linger;
    ctx.drawImage(patch, 0, 0, w, h);
  }

  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}
