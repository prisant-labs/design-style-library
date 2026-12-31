/* Keep the static panels reachable until their controls are ready. Browser
   navigation restores the native inputs without persisting a visitor profile. */
for (const gallery of document.querySelectorAll('[data-gallery]')) {
  const controls = gallery.querySelector('[data-switch]')
  const panels = gallery.querySelectorAll('[data-panel]')
  const changes = document.createElement('span')
  changes.className = 'sr'
  changes.setAttribute('role', 'status')
  controls.after(changes)
  function select() {
    const selected = controls.querySelector('input:checked') || controls.querySelector('input')
    for (const panel of panels) {
      panel.hidden = selected.value !== panel.dataset.panel
      if (!panel.hidden) changes.textContent = panel.querySelector('h2').innerText
    }
  }
  controls.addEventListener('change', select)
  window.addEventListener('pageshow', select)
  controls.hidden = false
  select()
}

for (const frame of document.querySelectorAll('.comparison')) {
  const slider = frame.querySelector('input')
  function move() {
    frame.style.setProperty('--split', slider.value + '%')
    slider.setAttribute('aria-valuetext', slider.value + '% first pass, ' + (100 - slider.value) + '% revision')
  }
  slider.addEventListener('input', move)
  window.addEventListener('pageshow', move)
  move()
  frame.classList.add('interactive')
  slider.hidden = false
  frame.parentElement.querySelector('.drag-text').hidden = false
}

const files = document.querySelector('.files')
if (files) {
  const filters = files.querySelector('.file-filters')
  const select = filters.querySelector('select')
  const entries = files.querySelectorAll('[data-files]')
  function filter() {
    let n = 0
    for (const a of entries) {
      a.hidden = Boolean(select.value && !a.dataset.files.split(' ').includes(select.value))
      if (!a.hidden) n++
    }
    filters.querySelector('[role=status]').textContent = n + (n === 1 ? ' entry' : ' entries')
  }
  select.addEventListener('change', filter)
  window.addEventListener('pageshow', filter)
  filter()
  filters.hidden = false
}
