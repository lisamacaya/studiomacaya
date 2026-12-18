;(() => {
  const dialog = document.querySelector('#inquiry')
  const form = dialog.querySelector('form')
  const spam = typeof protectInquiry === 'function' ? protectInquiry(dialog, form) : null
  const reply = dialog.querySelector('#reply')
  const message = form.elements.namedItem('message')
  const fields = [...form.querySelectorAll('.field input, .field textarea')]
  const send = form.querySelector('.send')
  const label = send.querySelector('span').firstChild
  const status = form.querySelector('output')
  const grain = getComputedStyle(document.querySelector('#home .grain')).backgroundImage
  dialog.style.setProperty('--paper-grain', grain)

  // On older browsers measure only when typing or when wrapping changes.
  if (!CSS.supports('field-sizing', 'content')) {
    function sizeNote() {
      if (!dialog.open) return
      const top = dialog.scrollTop
      const caretScroll = message.scrollTop
      message.style.height = 'auto'
      message.style.height = message.scrollHeight + 'px'
      message.scrollTop = caretScroll
      dialog.scrollTop = top
    }
    let lastWidth = 0
    new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width
      if (width !== lastWidth) sizeNote()
      lastWidth = width
    }).observe(message)
    message.addEventListener('input', sizeNote)
    document.fonts.ready.then(sizeNote)
  }

  const prompts = {
    name: 'What should I call you?',
    email: 'Where can I write back to you?',
    message: 'Tell me a little about your space.'
  }
  function validate(field) {
    let text = ''
    if (!field.value.trim()) text = prompts[field.name]
    else if (field.type === 'email' && !field.validity.valid) text = 'Could you check your email address?'
    const hint = document.getElementById(field.getAttribute('aria-describedby'))
    if (hint.textContent !== text) hint.textContent = text
    if (text) field.setAttribute('aria-invalid', 'true')
    else field.removeAttribute('aria-invalid')
    return !text
  }
  for (const field of fields) {
    field.addEventListener('input', () => {
      if (field.hasAttribute('aria-invalid')) validate(field)
    })
  }

  dialog.addEventListener('close', () => {
    if (dialog.open || reply.hidden) return
    form.reset()
    message.style.removeProperty('height')
    reply.hidden = true
    form.inert = false
    form.classList.remove('finished')
    dialog.setAttribute('aria-labelledby','invitation')
  })
  form.onsubmit = async event => {
    event.preventDefault()
    if (send.disabled || form.inert) return
    status.textContent = ''
    const invalid = fields.filter(field => !validate(field))
    if (invalid.length) {
      invalid[0].focus()
      invalid[0].closest('.field').scrollIntoView({block:'nearest', behavior:'instant'})
      return
    }

    const body = new URLSearchParams(new FormData(form))
    const controller = new AbortController()
    let timeout = setTimeout(() => controller.abort(), spam ? 120000 : 20000)
    send.disabled = true
    for (const field of fields) field.readOnly = true
    label.nodeValue = 'Sending…'
    try {
      if (spam) {
        await spam.verify(body, controller.signal)
        clearTimeout(timeout)
        timeout = setTimeout(() => controller.abort(), 20000)
      }
      const response = await fetch(form.action, {
        method: 'POST',
        body,
        signal: controller.signal
      })
      // Some static hosts return the form definition or the homepage with a 200.
      if (!response.ok || (spam ? (await response.json()).ok !== true :
          /<form\b|<div id="root"/i.test(await response.text()))) {
        throw new Error('Inquiry not confirmed')
      }
      form.inert = true
      form.classList.add('finished')
      reply.hidden = false
      dialog.setAttribute('aria-labelledby','reply')
      if (dialog.open) reply.focus({preventScroll:true})
      dialog.scrollTop = 0
      reply.parentElement.scrollTop = 0
    } catch {
      status.textContent = 'We couldn’t confirm your note was sent. Your words are still here. Please try again.'
    } finally {
      clearTimeout(timeout)
      controller.abort()
      spam?.remove()
      for (const field of fields) field.readOnly = false
      send.disabled = false
      label.nodeValue = 'Send'
    }
  }
})()
