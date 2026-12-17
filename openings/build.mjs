// Generate the five previews from the live study, without changing /light/ itself.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const out = process.argv.includes('--dist') ? 'dist' : '.'
const read = name => readFileSync(join('openings', name), 'utf8')
const variants = [
  ['threshold', 'Threshold', 2900, '#858182'],
  ['dawn', 'First Light', 2550, '#797883'],
  ['arch', 'The Doorway', 2650, '#e1d1be'],
  ['focus', 'Eyes Adjusting', 2500, '#f3eadd'],
  ['shadow', 'Shadow First', 2800, '#d7bfa6'],
]
let page = readFileSync('public/light/index.html', 'utf8')
function replace(source, replacement) {
  if (!page.includes(source)) throw new Error('Missing light study anchor: ' + source)
  page = page.replace(source, () => replacement)
}

// Share the photographic plates across previews. Only the current screen's
// morning pair needs to download before the first moving frame.
const assets = join(out, 'light-plates')
mkdirSync(assets, { recursive: true })
cpSync('public/light/before', join(assets, 'before'), { recursive: true })
const embedded = page.match(/const images=(\{.*\});/)[1]
const images = JSON.parse(embedded)
for (const [key, uri] of Object.entries(images)) {
  const name = key + '.webp'
  writeFileSync(join(assets, name), Buffer.from(uri.split(',')[1], 'base64'))
  images[key] = '/light-plates/' + name
}
replace(embedded, JSON.stringify(images))
replace('src="lisa.webp"', 'src="/light/lisa.webp" loading="lazy"')
page = page.replaceAll('"before/', '"/light-plates/before/')
replace('before.src=beforeImages[i]', "before.loading=after.loading='lazy';before.src=beforeImages[i]")
const mobile = '(orientation:portrait) and (max-width:760px)'
const preload = ['hero', 'hShade', 'phone', 'pShade'].map((key, i) =>
  `<link rel="preload" as="image" fetchpriority="high" href="${images[key]}" media="${i<2?'not all and ':''}${mobile}">`
).join('\n')
replace('<style>', preload + '\n<style>\n' + read('entrance.css'))
replace('<body>', `<body>
<script>
if (!matchMedia('(prefers-reduced-motion: reduce)').matches &&
    (!location.hash || location.hash === '#home')) {
  document.documentElement.classList.add('arriving')
}
</script>`)
replace('setPause(paused);fit();', 'setPause(paused);fit();\n/* entrance */')
const runner = read('entrance.js')
for (const [key, name, duration, tone] of variants) {
  const dir = join(out, 'light-' + key)
  mkdirSync(dir, { recursive: true })
  const effect = read(key + '.js').replace('export default ', '')
  const script = `;(() => {\nconst duration = ${duration}\n${effect}\n${runner}\n})()`
  const html = page.replace('/* entrance */', () => script)
    .replace('<html lang="en">', `<html lang="en" data-opening="${key}" style="--tone:${tone}">`)
    .replace('Studio Macaya · Interior Design in Vancouver, Washington', 'Studio Macaya · ' + name)
  writeFileSync(join(dir, 'index.html'), html)
}
