;(() => {
  const controls = document.getElementById('openings')
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return
    if (document.querySelector('dialog[open]') || event.target.matches('input,textarea,select,[contenteditable]')) return
    const direction = { ArrowLeft: 'prev', ArrowRight: 'next' }[event.key]
    if (!direction || controls.getBoundingClientRect().bottom <= 0) return
    event.preventDefault()
    controls.querySelector('a[rel="' + direction + '"]').click()
  })
})()
