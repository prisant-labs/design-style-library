const query = document.querySelector('#query')
const clear = document.querySelector('button')
const cards = [...document.querySelectorAll('li')]

function filter() {
  const words = query.value.toLowerCase().trim().split(/\s+/)
  for (const card of cards) {
    const text = card.textContent.toLowerCase()
    card.hidden = !words.every(word => text.includes(word))
  }
  const count = cards.filter(card => !card.hidden).length
  document.querySelector('[role=status]').textContent = count ? count + ' of ' + cards.length : 'No matches. Try another name.'
  clear.hidden = !query.value
}
document.querySelector('.lookup').hidden = false
query.addEventListener('input', filter)
clear.addEventListener('click', () => {
  query.value = ''
  filter()
  query.focus()
})
filter()

// Keep only the study key on this entry. Never serialize visitor input.
document.addEventListener('click', event => {
  const link = event.target.closest('a')
  if (link && !link.download && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey)
    history.replaceState({study: link.id}, '')
})
window.addEventListener('pageshow', event => {
  filter()
  if (event.persisted || performance.getEntriesByType('navigation')[0]?.type === 'back_forward')
    document.getElementById(history.state?.study)?.focus({preventScroll:true})
})
