// First Light: the room starts in cool, dim dawn (the shade plate under a blue
// tint). A soft-edged front of sunlight sweeps in from the window side and
// erases that plate, uncovering the live scene. Desktop sweeps left to right on
// a diagonal and reaches the vase late; mobile sweeps top to bottom.
export default function paintOpening({ctx, width, height, progress, mobile, base, shade}) {
  const w = width, h = height;
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const p = clamp(progress);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  const plate = shade && shade.naturalWidth ? shade : base;
  if (p >= 1 || !plate || !plate.naturalWidth) return;

  // 1. Dawn plate, aligned with the hero (stretch on mobile, cover at 50% / 60%).
  if (mobile) ctx.drawImage(plate, 0, 0, w, h);
  else {
    const f = Math.max(w / plate.naturalWidth, h / plate.naturalHeight);
    const dw = plate.naturalWidth * f, dh = plate.naturalHeight * f;
    ctx.drawImage(plate, (w - dw) * .5, (h - dh) * .6, dw, dh);
  }

  // 2. Cool, dim cast. It relaxes toward neutral as the sky brightens, so the
  // unlit side of the room lifts a little before the sun reaches it.
  const day = smooth(.08, .9, p);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = 'rgb(' + Math.round(mix(150, 232, day)) + ',' + Math.round(mix(170, 226, day)) + ',' + Math.round(mix(214, 224, day)) + ')';
  ctx.fillRect(0, 0, w, h);

  // 3. The front. s = ax*x/w + ay*y/h grows along the direction the light
  // travels. The lit side is s < front, with a wide penumbra behind the edge.
  const ax = mobile ? .14 : 1, ay = mobile ? 1 : .24, sMax = ax + ay;
  const soft = mobile ? .3 : .36;
  const front = mix(-.04, sMax + soft + .02, smooth(.03, .9, p) * .6 + clamp((p - .03) / .87) * .4);
  const nx = ax / w, ny = ay / h, nn = nx * nx + ny * ny;
  const band = (s0, s1) => ctx.createLinearGradient(nx * s0 / nn, ny * s0 / nn, nx * s1 / nn, ny * s1 / nn);

  // Early sun is weak: lit plaster keeps a thin veil of the dawn plate, which
  // lifts as the light strengthens. Leaf shadows gain contrast as it goes.
  const power = mix(.76, 1, smooth(.45, .96, p));
  const cut = band(front - soft, front);
  for (const [t, a] of [[0, 1], [.2, .9], [.4, .65], [.6, .35], [.8, .1], [1, 0]]) cut.addColorStop(t, 'rgba(0,0,0,' + (a * power) + ')');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = cut;
  ctx.fillRect(0, 0, w, h);

  // 4. Low-sun warmth riding just behind the edge. It cools to nothing by the end.
  const warm = .17 * (1 - smooth(.5, .95, p));
  if (warm > .002) {
    const glow = band(front - soft * 2.6, front + .03);
    for (const [t, a] of [[0, 0], [.35, .3], [.62, .8], [.78, 1], [.92, .4], [1, 0]]) glow.addColorStop(t, 'rgba(255,150,74,' + (a * warm) + ')');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.globalCompositeOperation = 'source-over';
}
