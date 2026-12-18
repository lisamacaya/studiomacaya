// Build the homepage and the six draft-only studies from a common template.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildSync, transformSync } from 'esbuild'

const out = process.argv.includes('--dist') ? 'dist' : '.'
const read = name => readFileSync(join('openings', name), 'utf8')
const cloudflare = out === 'dist' && process.argv.includes('--cloudflare')
const live = cloudflare || (process.env.VITE_APP_ENV === 'live' &&
  (!process.env.NETLIFY || (process.env.CONTEXT === 'production' && process.env.BRANCH === 'Live')))
if (cloudflare) {
  rmSync(join(out, '__forms.html'), { force: true })
  writeFileSync(join(out, '_headers'), read('../worker/headers'))
}

function render(source, acceptInquiries = false) {
  const form = read(acceptInquiries ? 'inquiry.html' : 'draft-inquiry.html')
  const client = acceptInquiries && cloudflare ? inlineScript('turnstile.js') + '\n' : ''
  return compact(source
    .replace('<!-- head -->', () => read(acceptInquiries ? 'home-head.html' : 'draft-head.html'))
    .replace('<!-- inquiry -->', () => cloudflare ? form.replace('/__forms.html', '/api/inquiry') : form)
    .replace('/* submit */', () => client + read(acceptInquiries ? 'inquiry.js' : 'draft-submit.js'))
    .replace('</style>', () => (acceptInquiries ? read('inquiry.css') : '') + '</style>'))
}
// Keep critical code inline so a second round trip never blocks the opening.
function compact(html) {
  return html.replace(/<(style|script)>([\s\S]*?)<\/\1>/g, (_, tag, source) => {
    const js = tag === 'script'
    const { code } = transformSync(source, {
      loader: js ? 'js' : 'css',
      target: 'esnext',
      charset: 'utf8',
      minifyWhitespace: true,
      minifyIdentifiers: js,
      minifySyntax: js,
    })
    return `<${tag}>${code}</${tag}>`
  })
}
const variants = [
  ['threshold', 'Threshold', 2900, '#858182'],
  ['dawn', 'First Light', 2550, '#797883'],
  ['arch', 'The Doorway', 2650, '#e1d1be'],
  ['focus', 'Eyes Adjusting', 2500, '#f3eadd'],
  ['shadow', 'Shadow First', 2800, '#d7bfa6'],
]
let page = read('study.html')
function replace(source, replacement) {
  if (!page.includes(source)) throw new Error('Missing light study anchor: ' + source)
  page = page.replace(source, () => replacement)
}

// Share the photographic plates across previews. Only the current screen's
// morning pair needs to download before the first moving frame.
const assets = join(out, 'light-plates/cache')
mkdirSync(assets, { recursive: true })
function publishAssets(name, extensions, content) {
  const hash = createHash('sha256')
  for (const bytes of content) hash.update(bytes)
  const id = hash.digest('hex').slice(0, 12)
  const files = extensions.map(ext => `${name}-${id}.${ext}`)
  files.forEach((file, i) => writeFileSync(join(assets, file), content[i]))
  return '/light-plates/cache/' + files[0]
}
function publish(name, ...sources) {
  return publishAssets(name, sources.map(file => file.split('.').pop()), sources.map(file => readFileSync(file)))
}

// Each AVIF and its WebP fallback share a fingerprint. Updating either
// changes both URLs, so cached media never needs an extra validation trip.
function photo(key) {
  return publish(key, `openings/media/${key}.avif`, `openings/media/${key}.webp`)
}
const roomsAndLamp = Object.fromEntries(['end', 'dark', 0, 1, 2, 3, 4, 5].map(key => [key, photo(key)]))
// The comparison entrances still use their original two photographic exposures.
const images = { ...roomsAndLamp, hero: photo('hero'), hShade: photo('hShade'), phone: photo('phone'), pShade: photo('pShade') }
const olive = { ...roomsAndLamp, hero: photo('olive-hero'), phone: photo('olive-phone') }
// Keep the worker and its motion curves together under one immutable URL.
const worker = buildSync({
  entryPoints: ['openings/sprigs.js'], bundle: true, minify: true, write: false, target: 'esnext',
})
const workerPath = publishAssets('sprigs', ['js'], [worker.outputFiles[0].contents])
replace('/light/lisa.webp', publish('lisa', 'public/light/lisa.webp'))
page = page.replace(/"before\/([a-z-]+)\.webp"/g, (_, name) =>
  JSON.stringify(publish(name, `public/light/before/${name}.webp`)))
replace('/light-plates/grain.png', publish('grain', 'openings/media/grain.png'))
const mobile = '(orientation:portrait) and (max-width:760px)'
const fonts = ['regular', 'italic', 'hanken'].map(name => {
  const url = publish(name, `openings/media/${name}.woff2`)
  replace(`/light-plates/${name}.woff2`, url)
  return `<link rel="preload" as="font" href="${url}" type="font/woff2" crossorigin>`
})
const preload = ['hero', 'hShade', 'phone', 'pShade'].map((key, i) =>
  `<link as="image" type="image/avif" fetchpriority="high" data-src="${images[key]}" media="${i<2?'not all and ':''}${mobile}">`
)
function lensLinks(prefix) {
  return ['hero', 'phone'].map((key, i) => {
    const name = prefix + key + '-lens'
    const src = publish(name, 'openings/media/' + name + '.webp')
    return `<link as="image" data-lens fetchpriority="high" data-src="${src}" media="${i?'':'not all and '}${mobile}">`
  }).join('\n')
}
// Vite timestamps font URLs in development. Preload only the immutable build URLs.
replace('<style>', (out === 'dist' ? fonts.join('\n') : '') + `
<!-- preload -->
<script>
if (!matchMedia('(prefers-reduced-motion: reduce)').matches &&
    (!location.hash || location.hash === '#home')) {
  document.documentElement.classList.add('arriving')
  for (const link of document.querySelectorAll('link[as="image"][data-src]')) {
    if (!matchMedia(link.media).matches) continue
    link.href = link.dataset.src
    link.rel = 'preload'
  }
}
</script>
<style>
` + read('entrance.css'))
replace('setPause(paused);fit();', 'setPause(paused);fit();\n/* entrance */')
const runner = read('entrance.js')
const inlineScript = file => read(file).replace('export default ', '')
const rooms = inlineScript('rooms.js')
const leaves = publish('leaves', 'openings/media/leaves.avif', 'openings/media/leaves.webp')
const portraitStyle = read('portrait.css').replaceAll('/light/leaves.avif', leaves)
  .replaceAll('/light/leaves.webp', leaves.replace('.avif', '.webp'))
const lamp = page.match(/\/\* lamp start \*\/([\s\S]+?)\/\* lamp end \*\//)
if (!lamp || !page.includes('/* room setup */')) throw new Error('Missing room animation hook')
for (const [key, name, duration, tone] of variants) {
  const dir = join(out, 'light-' + key)
  mkdirSync(dir, { recursive: true })
  const effect = inlineScript(key + '.js')
  const entrance = code => `;(() => {\nconst duration = ${duration}\n${code}\n${runner}\n})()`
  const study = page.replace('<html lang="en">', `<html lang="en" data-opening="${key}" style="--tone:${tone}">`)
  const preview = study
    .replace('/* entrance */', () => entrance(effect))
    .replace('/* image paths */{}', JSON.stringify(images))
    .replace('<!-- preload -->', key === 'focus' ? lensLinks('') : preload.join('\n'))
    .replace('<!-- portrait effect -->', '<canvas aria-hidden="true"></canvas>')
    .replace('/* room setup */', '')
    .replace(lamp[0], lamp[1])
    .replace('Studio Macaya · Interior Design in Vancouver, Washington', 'Studio Macaya · ' + name)
  writeFileSync(join(dir, 'index.html'), render(preview))

  // Keep the original comparison motion intact when iterating on the primary study.
  if (key === 'focus') {
    const primary = study
      .replace('/* image paths */{}', JSON.stringify(olive))
      .replace('<!-- preload -->', lensLinks('olive-'))
      .replace('</style>', () => portraitStyle + read('evening.css') + '</style>')
      .replace('<!-- portrait effect -->', '<div class="wall still" aria-hidden="true" hidden><div class="bough"><div class="sprig"></div></div></div>')
      // Share the same optical effect between the first entrance and return trips.
      .replace('/* room setup */', () => [
        inlineScript('evening.js'), rooms, effect, inlineScript('return.js'),
        inlineScript('cuttings.js'), `setupCuttings(scenes[0], '${workerPath}')\n`,
      ].join('\n'))
      .replace('/* entrance */', () => entrance(''))
      .replace(lamp[0], 'needsFrame = updateRooms(bounds[1], bounds[2], now);')
    const draft = render(primary)
    mkdirSync(join(out, 'light'), { recursive: true })
    writeFileSync(join(out, 'light/index.html'), draft)
    // Vite resolves extensionless /light differently from /light/.
    if (out === '.') {
      writeFileSync('light.html', draft)
      writeFileSync('index.html', draft)
    } else writeFileSync(join(out, 'index.html'), live ? render(primary, true) : draft)
  }
}
