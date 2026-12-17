const form = inquiry.querySelector('form')
const send = form.querySelector('button')
const label = send.querySelector('span')
const note = form.querySelector('output')
const reply = inquiry.querySelector('#reply')

// Closing a draft keeps it intact. Dismiss the receipt only after it was seen.
inquiry.addEventListener('close', () => {
  if (reply.hidden || inquiry.open) return
  reply.hidden = true
  form.hidden = false
  inquiry.setAttribute('aria-labelledby', 'invitation')
})

form.onsubmit = async event => {
  event.preventDefault()
  if (send.disabled || form.hidden) return
  const body = new URLSearchParams(new FormData(form))
  const fields = [form.elements.namedItem('name'), form.elements.namedItem('message')]
  const empty = fields.find(field => !field.value.trim())
  if (empty) {
    note.textContent = empty === fields[0] ? 'Please add your name.' : 'Tell Lisa a little about your space.'
    empty.focus()
    return
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 20000)
  send.disabled = true
  for (const field of form.querySelectorAll('input,textarea')) field.readOnly = true
  label.textContent = 'Sending…'
  note.textContent = ''
  try {
    const response = await fetch(form.action, {
      method: 'POST',
      body,
      signal: controller.signal
    })
    // Some static hosts return the form definition or the homepage with a 200.
    if (!response.ok || /<form\b|<div id="root"/i.test(await response.text())) {
      throw new Error('Inquiry not confirmed')
    }
    form.reset()
    form.hidden = true
    reply.hidden = false
    inquiry.setAttribute('aria-labelledby', 'reply')
    if (inquiry.open) reply.focus()
  } catch {
    note.textContent = 'We couldn’t confirm your note was sent. Your words are still here. Please try again.'
  } finally {
    clearTimeout(timeout)
    for (const field of form.querySelectorAll('input,textarea')) field.readOnly = false
    send.disabled = false
    label.textContent = 'Send to Lisa'
  }
}
