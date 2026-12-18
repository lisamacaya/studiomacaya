// Re-use the same optical effect as the opening, but only the soft-to-sharp
// portion. The first entrance still owns the initial exposure and text fades.
const homeTravel = travel(direct ? 0 : 1, 2.15, 1.2)
let returnLayer
export default function homeFocus(clear, visible, now) {
  // Don't wind the return effect behind a still-playing initial entrance.
  if (document.documentElement.classList.contains('arriving')) return
  const position = homeTravel(paused || clear, visible, now)
  const home = scenes[0]
  if (!visible || position === 1 || !home.shadeReady) {
    if (returnLayer) {
      returnLayer.ctx.canvas.remove()
      returnLayer = null
      paintOpening.dispose()
    }
    return
  }
  const mobile = home.portrait
  const {width, height} = home.c.canvas
  const ratio = min(1, 640 / max(width, height))
  const w = Math.round(width * ratio), h = Math.round(height * ratio)
  if (!returnLayer) {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', {alpha:false})
    if (!ctx) return
    returnLayer = {ctx}
    home.el.append(canvas)
  }
  const {ctx} = returnLayer
  if (returnLayer.mobile !== mobile || ctx.canvas.width !== w || ctx.canvas.height !== h) {
    ctx.canvas.width = w
    ctx.canvas.height = h
    // A deep link or an orientation change may have skipped the small preview.
    const openingPreview = home.preview
    const source = openingPreview?.naturalWidth && (openingPreview.naturalHeight > openingPreview.naturalWidth) === mobile
      ? openingPreview : home.base
    paintOpening.prepare(source, w, h, mobile)
    returnLayer.mobile = mobile
    returnLayer.position = null
  }
  if (position === returnLayer.position) return
  returnLayer.position = position
  const progress = .46 + .54 * position
  paintOpening({ctx, width:w, height:h, progress})
}
