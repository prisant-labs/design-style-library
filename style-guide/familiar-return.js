// Remember the invoking link on this history entry only.
(() => {
  const compare = document.querySelector('a[href="../interfaces/familiar/index.html"]')
  if (!compare) return
  const marker = 'guide:compare-eight'
  window.addEventListener('pageshow', event => {
    if (history.state !== marker) return
    if (event.persisted || performance.getEntriesByType('navigation')[0]?.type === 'back_forward') {
      compare.focus({preventScroll: true})
    } else {
      history.replaceState(null, '')
    }
  })
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]')
    if (!link || link.hasAttribute('download') || link.target || event.defaultPrevented ||
        event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (link === compare && history.state === null) history.replaceState(marker, '')
    else if (link !== compare && history.state === marker) history.replaceState(null, '')
  })
})()
