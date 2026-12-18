// Load only after the visitor opens the stationery. The managed challenge
// occupies space only when Cloudflare needs the visitor to interact.
export default function protectInquiry(dialog, form) {
  const box = document.createElement('div')
  form.querySelector('.send').before(box)
  let script, widget, submission, submittedText
  function load() {
    if (!script) {
      script = new Promise((resolve, reject) => {
        const tag = document.createElement('script')
        tag.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
        tag.onload = () => resolve(window.turnstile)
        tag.onerror = () => { script = null; tag.remove(); reject(new Error('Challenge unavailable')) }
        document.head.append(tag)
      })
    }
    return script
  }
  new MutationObserver(() => {
    if (dialog.open) load().catch(() => {})
  }).observe(dialog, { attributes: true, attributeFilter: ['open'] })
  function remove() {
    if (widget !== undefined) window.turnstile.remove(widget)
    widget = undefined
  }
  async function verify(body, signal) {
    const turnstile = await load()
    signal.throwIfAborted()
    if (!dialog.open) throw new Error('Dialog closed')
    const text = body.toString()
    if (submittedText !== text) {
      submission = crypto.randomUUID()
      submittedText = text
    }
    const token = await new Promise((resolve, reject) => {
      const fail = () => reject(new Error('Verification incomplete'))
      signal.addEventListener('abort', fail, {once: true})
      dialog.addEventListener('close', fail, {once: true, signal})
      widget = turnstile.render(box, {
        sitekey: '0x4AAAAAAG1Q0dtO-OhL9oGt',
        action: 'inquiry', appearance: 'interaction-only', size: 'flexible',
        callback: resolve, 'error-callback': fail, 'timeout-callback': fail,
        'before-interactive-callback': () => box.scrollIntoView({block:'nearest'}),
      })
    })
    body.set('id', submission)
    body.set('cf-turnstile-response', token)
  }
  return {verify, remove}
}
